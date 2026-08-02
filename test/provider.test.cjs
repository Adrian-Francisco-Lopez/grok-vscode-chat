const assert = require("node:assert/strict");
const Module = require("node:module");
const test = require("node:test");

class LanguageModelTextPart {
  constructor(value) {
    this.value = value;
  }
}

class LanguageModelToolCallPart {
  constructor(callId, name, input) {
    this.callId = callId;
    this.name = name;
    this.input = input;
  }
}

class LanguageModelToolResultPart {
  constructor(callId, content) {
    this.callId = callId;
    this.content = content;
  }
}

class LanguageModelDataPart {
  constructor(data, mimeType) {
    this.data = data;
    this.mimeType = mimeType;
  }

  static image(data, mimeType) {
    return new LanguageModelDataPart(data, mimeType);
  }
}

const vscode = {
  LanguageModelChatMessageRole: { User: 1, Assistant: 2 },
  LanguageModelChatToolMode: { Auto: 1, Required: 2 },
  LanguageModelTextPart,
  LanguageModelToolCallPart,
  LanguageModelToolResultPart,
  LanguageModelDataPart,
  workspace: {
    getConfiguration: () => ({ get: (_key, fallback) => fallback }),
    workspaceFolders: [{ uri: { fsPath: "/workspace" } }],
  },
  window: {},
};

const originalLoad = Module._load;
Module._load = function mockVscode(request, parent, isMain) {
  if (request === "vscode") {
    return vscode;
  }
  return originalLoad.call(this, request, parent, isMain);
};

const cli = require("../out/cli.js");
const {
  GrokCliChatProvider,
  messageImages,
  messagesToPrompt,
  toolAwarePrompt,
} = require("../out/provider.js");

test("discovers macOS Grok CLI install locations before PATH", () => {
  const found = cli.discoverCliPath({
    platform: "darwin",
    homeDir: "/Users/demo",
    pathEnv: "/opt/bin",
    isExecutable: (candidate) =>
      candidate === "/Users/demo/.grok/bin/grok",
    pathExists: () => false,
  });
  assert.equal(found, "/Users/demo/.grok/bin/grok");
});

test("discovers Windows Grok CLI install locations", () => {
  const found = cli.discoverCliPath({
    platform: "win32",
    homeDir: "C:\\Users\\demo",
    pathEnv: "C:\\Tools",
    isExecutable: () => false,
    pathExists: (candidate) =>
      candidate === "C:\\Users\\demo\\.grok\\bin\\grok.exe",
  });
  assert.equal(found, "C:\\Users\\demo\\.grok\\bin\\grok.exe");
});

test("prefers an explicit configured CLI path", () => {
  const found = cli.discoverCliPath({
    platform: "linux",
    homeDir: "/home/demo",
    configuredPath: "/custom/bin/grok",
    pathEnv: "",
    isExecutable: () => false,
    pathExists: (candidate) => candidate === "/custom/bin/grok",
  });
  assert.equal(found, "/custom/bin/grok");
});

test("keeps sign-in executable and args separate from shell quoting", () => {
  const signIn = cli.signInProcessArgs(
    "C:\\Program Files\\Grok\\grok.exe",
  );
  assert.equal(signIn.executable, "C:\\Program Files\\Grok\\grok.exe");
  assert.deepEqual(signIn.args, ["login", "--device-auth"]);
});

test("uses the CLI catalog's conservative context headroom", () => {
  assert.equal(
    cli.safeInputTokenLimit({
      contextWindow: 500_000,
      maxOutputTokens: 16_384,
      autoCompactThresholdPercent: 80,
    }),
    400_000,
  );
});

test("uses the model default reasoning unless a supported override is selected", () => {
  const model = {
    supportsReasoningEffort: true,
    reasoningEfforts: ["low", "medium", "high"],
  };
  assert.equal(cli.reasoningEffortForModel(model, "auto"), undefined);
  assert.equal(cli.reasoningEffortForModel(model, "high"), "high");
  assert.equal(cli.reasoningEffortForModel(model, "xhigh"), undefined);
});

test("leaves CLI turns unlimited unless a positive cap is configured", () => {
  assert.equal(cli.configuredMaxTurns(undefined), undefined);
  assert.equal(cli.configuredMaxTurns(0), undefined);
  assert.equal(cli.configuredMaxTurns(-1), undefined);
  assert.equal(cli.configuredMaxTurns(8), 8);
  assert.equal(cli.configuredMaxTurns(8.6), 9);
  assert.equal(cli.configuredMaxTurns(2_000_000), 1_000_000);
});

test("denies every current Grok CLI agent and interactive tool", () => {
  const denied = new Set(cli.CLI_INTERNAL_DISALLOWED_TOOLS);
  for (const name of [
    "run_terminal_cmd",
    "read_file",
    "search_replace",
    "list_dir",
    "grep",
    "kill_task",
    "todo_write",
    "get_task_output",
    "wait_tasks",
    "task",
    "scheduler_create",
    "scheduler_delete",
    "scheduler_list",
    "monitor",
    "search_tool",
    "use_tool",
    "update_goal",
    "workflow",
    "ask_user_question",
    "enter_plan_mode",
    "exit_plan_mode",
  ]) {
    assert.equal(denied.has(name), true, `${name} must be denied`);
  }
});

test("uses an empty-by-intersection allowlist to block custom and future CLI tools", () => {
  const args = [];
  cli.appendLanguageModelIsolationArgs(args);
  const allowed = args[args.indexOf("--tools") + 1].split(",");
  const denied = new Set(
    args[args.indexOf("--disallowed-tools") + 1].split(","),
  );

  assert.deepEqual(allowed, ["ask_user_question"]);
  assert.equal(denied.has("ask_user_question"), true);
});

test("collects VS Code image parts for the Grok CLI", () => {
  const image = LanguageModelDataPart.image(
    Uint8Array.from([137, 80, 78, 71]),
    "image/png",
  );
  const images = messageImages([
    {
      role: vscode.LanguageModelChatMessageRole.User,
      content: [new LanguageModelTextPart("Describe this image"), image],
    },
  ]);

  assert.equal(images.length, 1);
  assert.equal(images[0].mimeType, "image/png");
  assert.deepEqual(Array.from(images[0].data), [137, 80, 78, 71]);
});

test("advertises image input with the conservative model budget", async () => {
  cli.isLoggedIn = () => true;
  cli.readCachedModels = () => [
    {
      id: "grok-4.5",
      name: "Grok 4.5",
      contextWindow: 500_000,
      maxOutputTokens: 16_384,
      autoCompactThresholdPercent: 80,
      supportsReasoningEffort: true,
      reasoningEfforts: ["low", "medium", "high"],
      defaultReasoningEffort: "high",
    },
  ];
  const provider = new GrokCliChatProvider({ appendLine: () => undefined });
  const models = await provider.provideLanguageModelChatInformation(
    { silent: true },
    { isCancellationRequested: false },
  );

  assert.equal(models.length, 1);
  assert.equal(models[0].capabilities.imageInput, true);
  assert.equal(models[0].maxInputTokens, 400_000);
  const effort = models[0].configurationSchema.properties.reasoningEffort;
  assert.equal(effort.group, "navigation");
  assert.deepEqual(effort.enum, ["low", "medium", "high"]);
  assert.equal(effort.default, "high");
});

test("serializes prior tool calls and results into the next Grok prompt", () => {
  const prompt = messagesToPrompt([
    {
      role: vscode.LanguageModelChatMessageRole.Assistant,
      content: [
        new LanguageModelToolCallPart("call-1", "read_file", {
          path: "src/main.ts",
        }),
      ],
    },
    {
      role: vscode.LanguageModelChatMessageRole.User,
      content: [
        new LanguageModelToolResultPart("call-1", [
          new LanguageModelTextPart("export const answer = 42;"),
        ]),
      ],
    },
  ]);

  assert.match(prompt, /Tool call call-1: read_file/);
  assert.match(prompt, /Tool result call-1:/);
  assert.match(prompt, /export const answer = 42/);
});

test("builds a required-tool prompt with the VS Code tool schema", () => {
  const prompt = toolAwarePrompt(
    [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [new LanguageModelTextPart("What time is it in Madrid?")],
      },
    ],
    [
      {
        name: "vscode_get_time",
        description: "Get the time in an IANA timezone.",
        inputSchema: {
          type: "object",
          properties: { timezone: { type: "string" } },
          required: ["timezone"],
        },
      },
    ],
    vscode.LanguageModelChatToolMode.Required,
  );

  assert.match(prompt, /Tool mode is REQUIRED/);
  assert.match(prompt, /vscode_get_time/);
  assert.match(prompt, /timezone/);
});

test("routes clarification through VS Code instead of Grok's headless question channel", () => {
  const prompt = toolAwarePrompt(
    [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [new LanguageModelTextPart("Do the task, but ask if blocked.")],
      },
    ],
    [
      {
        name: "vscode_askQuestions",
        description: "Ask the user a short interactive question.",
        inputSchema: {
          type: "object",
          properties: { question: { type: "string" } },
          required: ["question"],
        },
      },
    ],
    vscode.LanguageModelChatToolMode.Auto,
  );

  assert.match(prompt, /another VS Code question\/input tool/);
  assert.match(prompt, /vscode_askQuestions/);
  assert.match(prompt, /Never claim that a question channel is closed/);
});

test("reports a structured Grok selection as a VS Code tool call", async () => {
  cli.isLoggedIn = () => true;
  let completionOptions;
  cli.runStructuredCompletion = async (options) => {
    completionOptions = options;
    return {
      output: {
        kind: "tool_calls",
        text: "",
        toolCalls: [
          {
            name: "vscode_get_time",
            arguments: { timezone: "Europe/Madrid" },
          },
        ],
      },
    };
  };

  const log = [];
  const provider = new GrokCliChatProvider({
    appendLine: (line) => log.push(line),
  });
  const parts = [];
  await provider.provideLanguageModelChatResponse(
    { id: "grok-4.5" },
    [
      {
        role: vscode.LanguageModelChatMessageRole.User,
        content: [
          new LanguageModelTextPart("What time is it in Madrid?"),
          LanguageModelDataPart.image(Uint8Array.from([1, 2, 3]), "image/png"),
        ],
      },
    ],
    {
      tools: [
        {
          name: "vscode_get_time",
          description: "Get the time.",
          inputSchema: { type: "object" },
        },
      ],
      toolMode: vscode.LanguageModelChatToolMode.Required,
      modelConfiguration: { reasoningEffort: "low" },
    },
    { report: (part) => parts.push(part) },
    { isCancellationRequested: false },
  );

  assert.equal(parts.length, 1);
  assert.ok(parts[0] instanceof LanguageModelToolCallPart);
  assert.match(parts[0].callId, /^grok-/);
  assert.equal(parts[0].name, "vscode_get_time");
  assert.deepEqual(parts[0].input, { timezone: "Europe/Madrid" });
  assert.equal(completionOptions.images.length, 1);
  assert.equal(completionOptions.images[0].mimeType, "image/png");
  assert.equal(completionOptions.reasoningEffort, "low");
  assert.ok(log.some((line) => line.includes("toolCalls=vscode_get_time")));
});
