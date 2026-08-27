import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { spawn, type ChildProcessByStdio } from "child_process";
import type { Readable } from "stream";
import * as vscode from "vscode";

/**
 * Grok CLI tools stripped so the headless subprocess behaves as a pure LM.
 *
 * Use underlying tool ids as well as client-facing aliases. Grok's headless
 * entry point does not currently propagate the interactive --no-plan,
 * --no-subagents, or --no-ask-user switches, so the deny-list is the actual
 * isolation boundary between the CLI agent and VS Code's tool loop.
 */
export const CLI_INTERNAL_DISALLOWED_TOOLS = [
  // Default Grok Build toolset (underlying ids).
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

  // Interactive-only tools that have no coordinator/UI in headless mode.
  "ask_user_question",
  "enter_plan_mode",
  "exit_plan_mode",

  // Optional, hosted, media, and alternate-profile tools.
  "web_search",
  "web_fetch",
  "write",
  "read",
  "edit",
  "bash",
  "glob",
  "todowrite",
  "skill",
  "apply_patch",
  "lsp",
  "open_page",
  "open_page_with_find",
  "x_user_search",
  "x_semantic_search",
  "x_keyword_search",
  "x_thread_fetch",
  "Agent",
  "image_gen",
  "image_edit",
  "image_to_video",
  "reference_to_video",

  // Client-facing aliases used by current or older Grok CLI releases.
  "run_terminal_command",
  "kill_command_or_subagent",
  "get_command_or_subagent_output",
  "wait_commands_or_subagents",
  "spawn_subagent",
];

const DEFAULT_DISALLOWED_TOOLS = CLI_INTERNAL_DISALLOWED_TOOLS.join(",");

const LANGUAGE_MODEL_SYSTEM_PROMPT =
  "You are Grok acting only as the language-model backend for Visual Studio Code Chat. " +
  "Follow the conversation supplied by the client. Do not execute or refer to Grok CLI tools, " +
  "plan mode, permission UI, subagents, or the CLI ask_user_question channel. " +
  "Only VS Code can execute tools or collect interactive input in this bridge. " +
  "Never claim that an interactive channel is closed or that a tool ran.";

const ANSI_ESCAPE = /\u001b\[[0-?]*[ -\/]*[@-~]/g;

function parseGrokVersionSuffix(id: string): number[] | undefined {
  const match = /^grok-(\d+(?:\.\d+)*)/i.exec(id.trim());
  if (!match) {
    return undefined;
  }
  return match[1].split(".").map((part) => Number(part) || 0);
}

export function compareGrokIds(a: string, b: string): number {
  const pa = parseGrokVersionSuffix(a);
  const pb = parseGrokVersionSuffix(b);
  if (pa && pb) {
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i += 1) {
      const da = pa[i] ?? 0;
      const db = pb[i] ?? 0;
      if (da !== db) {
        return da - db;
      }
    }
    // Same numeric prefix (e.g. grok-4.6 vs grok-4.6-mini): sort lexicographically
    return a.localeCompare(b);
  }
  if (pa && !pb) {
    return 1;
  }
  if (!pa && pb) {
    return -1;
  }
  return a.localeCompare(b);
}

export interface GrokModelInfo {
  id: string;
  name: string;
  description?: string;
  contextWindow: number;
  maxOutputTokens: number;
  autoCompactThresholdPercent: number;
  supportsReasoningEffort: boolean;
  reasoningEfforts: string[];
  defaultReasoningEffort?: string;
}

export interface GrokImageInput {
  data: Uint8Array;
  mimeType: string;
}

export interface StreamHandlers {
  onText: (chunk: string) => void;
  onThought?: (chunk: string) => void;
  onError?: (message: string) => void;
}

export interface StructuredCompletionResult {
  output?: unknown;
  text?: string;
  sessionId?: string;
  error?: string;
}

export function appendLanguageModelIsolationArgs(args: string[]): void {
  args.push(
    "--no-auto-update",
    "--no-plan",
    "--no-subagents",
    "--no-memory",
    "--disable-web-search",
    "--system-prompt-override",
    LANGUAGE_MODEL_SYSTEM_PROMPT,
    "--verbatim",
    // A positive allowlist is also the final clamp for user-configured MCP or
    // future CLI tools. The single allowlisted tool is denied immediately
    // below, producing an intentionally empty CLI toolset.
    "--tools",
    "ask_user_question",
    "--disallowed-tools",
    DEFAULT_DISALLOWED_TOOLS,
  );
}

function clampPercent(value: number | undefined, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(50, Math.min(95, Math.round(value as number)));
}

/**
 * Advertise a conservative input budget. Grok's catalog context window is a
 * total budget; reserving the CLI's compaction headroom prevents VS Code from
 * filling it all with input before reasoning/output overhead is added.
 */
export function safeInputTokenLimit(model: GrokModelInfo): number {
  const thresholdLimit = Math.floor(
    model.contextWindow *
      (clampPercent(model.autoCompactThresholdPercent, 80) / 100),
  );
  const outputReservedLimit = model.contextWindow - model.maxOutputTokens;
  return Math.max(4_096, Math.min(thresholdLimit, outputReservedLimit));
}

export function reasoningEffortForModel(
  model: GrokModelInfo | undefined,
  configured: string,
): string | undefined {
  if (configured === "auto" || !model?.supportsReasoningEffort) {
    return undefined;
  }
  if (
    model.reasoningEfforts.length > 0 &&
    !model.reasoningEfforts.includes(configured)
  ) {
    return undefined;
  }
  return configured;
}

function configuredReasoningEffort(
  modelId: string,
  requestEffort?: string,
): string | undefined {
  const configured =
    requestEffort ??
    vscode.workspace
      .getConfiguration("grokChat")
      .get<string>("reasoningEffort") ??
    "auto";
  const model = readCachedModels().find((item) => item.id === modelId);
  return reasoningEffortForModel(model, configured);
}

function appendReasoningArgs(
  args: string[],
  modelId: string,
  requestEffort?: string,
): void {
  const effort = configuredReasoningEffort(modelId, requestEffort);
  if (effort) {
    args.push("--effort", effort);
  }
}

interface PreparedPrompt {
  args: string[];
  cleanup: () => void;
}

/**
 * The Grok CLI always receives the prompt as ACP JSON content blocks in a
 * private, short-lived prompt file, never as a command-line argument. An
 * inline `-p <prompt>` is unsafe on Windows: a full agent transcript (file
 * contents, search results, terminal output) routinely exceeds the 32,767
 * character command-line limit, which makes spawn() fail with ENAMETOOLONG.
 * The prompt file also carries base64 images, which would blow the same
 * limit on their own.
 */
function preparePrompt(
  prompt: string,
  images: readonly GrokImageInput[] = [],
): PreparedPrompt {
  const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "grok-vscode-chat-prompt-"),
  );
  const promptFile = path.join(tempDir, "prompt.json");
  const cleanup = () => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // Best effort: never turn a successful model response into a cleanup error.
    }
  };

  try {
    const blocks = [
      { type: "text", text: prompt },
      ...images.map((image) => ({
        type: "image",
        data: Buffer.from(image.data).toString("base64"),
        mimeType: image.mimeType,
      })),
    ];
    fs.writeFileSync(promptFile, JSON.stringify(blocks), {
      encoding: "utf8",
      mode: 0o600,
    });
  } catch (error) {
    cleanup();
    throw error;
  }

  return { args: ["--prompt-file", promptFile], cleanup };
}

function cleanCliText(value: string): string {
  return value.replace(ANSI_ESCAPE, "").trim();
}

export interface CliPathProbeOptions {
  platform?: NodeJS.Platform;
  homeDir?: string;
  pathEnv?: string;
  configuredPath?: string;
  isExecutable?: (candidate: string) => boolean;
  pathExists?: (candidate: string) => boolean;
}

function defaultIsExecutable(candidate: string): boolean {
  try {
    fs.accessSync(candidate, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function defaultPathExists(candidate: string): boolean {
  try {
    fs.accessSync(candidate, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Pure/testable CLI discovery. Prefer an explicit setting, then known install
 * locations, then PATH. Never recursively search the filesystem.
 */
export function discoverCliPath(options: CliPathProbeOptions = {}): string {
  const platform = options.platform ?? process.platform;
  const home = options.homeDir ?? os.homedir();
  const pathEnv = options.pathEnv ?? process.env.PATH ?? "";
  const isExecutable = options.isExecutable ?? defaultIsExecutable;
  const pathExists = options.pathExists ?? defaultPathExists;
  const isWin = platform === "win32";
  // Use platform path semantics so unit tests on macOS can validate Windows
  // candidates without the host path module rewriting separators.
  const pathMod = isWin ? path.win32 : path.posix;
  const pathSep = isWin ? ";" : ":";
  const executableNames = isWin
    ? ["grok.exe", "grok.cmd", "grok.bat", "grok"]
    : ["grok"];

  const configured = options.configuredPath?.trim();
  if (configured) {
    if (pathExists(configured) || isExecutable(configured)) {
      return configured;
    }
    // Still return the configured path so Status/Diagnostics can report it.
    return configured;
  }

  const candidates: string[] = [];
  if (isWin) {
    candidates.push(
      pathMod.join(home, ".grok", "bin", "grok.exe"),
      pathMod.join(home, ".grok", "bin", "grok.cmd"),
      pathMod.join(home, ".grok", "bin", "grok"),
    );
  } else {
    candidates.push(
      pathMod.join(home, ".grok", "bin", "grok"),
      pathMod.join(home, ".local", "bin", "grok"),
      "/usr/local/bin/grok",
      "/opt/homebrew/bin/grok",
    );
  }

  for (const dir of pathEnv.split(pathSep).filter(Boolean)) {
    for (const name of executableNames) {
      candidates.push(pathMod.join(dir, name));
    }
  }

  for (const candidate of candidates) {
    if (isExecutable(candidate) || (isWin && pathExists(candidate))) {
      return candidate;
    }
  }

  return isWin ? "grok.exe" : "grok";
}

export function resolveCliPath(): string {
  const configured = vscode.workspace
    .getConfiguration("grokChat")
    .get<string>("cliPath")
    ?.trim();
  return discoverCliPath({ configuredPath: configured });
}

/** Separate executable + args so login never depends on shell quoting. */
export function signInProcessArgs(cliPath: string): {
  executable: string;
  args: string[];
} {
  return {
    executable: cliPath,
    args: ["login", "--device-auth"],
  };
}

export function authFilePath(): string {
  return path.join(os.homedir(), ".grok", "auth.json");
}

export function isLoggedIn(): boolean {
  try {
    const raw = fs.readFileSync(authFilePath(), "utf8");
    const data = JSON.parse(raw) as Record<string, unknown>;
    return Object.keys(data).length > 0;
  } catch {
    return false;
  }
}

export function readCachedModels(): GrokModelInfo[] {
  const cachePath = path.join(os.homedir(), ".grok", "models_cache.json");
  try {
    const raw = fs.readFileSync(cachePath, "utf8");
    const data = JSON.parse(raw) as {
      models?: Record<
        string,
        {
          info?: {
            id?: string;
            name?: string;
            description?: string;
            context_window?: number;
            max_completion_tokens?: number | null;
            auto_compact_threshold_percent?: number | null;
            reasoning_effort?: string | null;
            supports_reasoning_effort?: boolean;
            reasoning_efforts?: Array<{
              id?: string;
              value?: string;
              default?: boolean;
            }>;
            hidden?: boolean;
          };
        }
      >;
    };

    const models: GrokModelInfo[] = [];
    for (const [id, entry] of Object.entries(data.models ?? {})) {
      const info = entry.info;
      if (!info || info.hidden) {
        continue;
      }
      const reasoningEfforts = (info.reasoning_efforts ?? [])
        .map((effort) => effort.value ?? effort.id)
        .filter((effort): effort is string => Boolean(effort));
      const defaultReasoningEffort =
        (info.reasoning_efforts ?? []).find((effort) => effort.default)?.value ??
        (info.reasoning_efforts ?? []).find((effort) => effort.default)?.id ??
        info.reasoning_effort ??
        undefined;
      models.push({
        id: info.id ?? id,
        name: info.name ?? id,
        description: info.description,
        contextWindow: info.context_window ?? 128_000,
        maxOutputTokens: info.max_completion_tokens ?? 16_384,
        autoCompactThresholdPercent: clampPercent(
          info.auto_compact_threshold_percent ?? undefined,
          80,
        ),
        supportsReasoningEffort: Boolean(info.supports_reasoning_effort),
        reasoningEfforts,
        defaultReasoningEffort,
      });
    }
    if (models.length > 0) {
      // Auto-detect latest: sort newest Grok version first so the model
      // picker prefers the current flagship (grok-4.6, then future grok-4.7 …).
      // Falls back to id-desc lexical if parsing fails.
      models.sort((a, b) => compareGrokIds(b.id, a.id));
      return models;
    }
  } catch {
    // fall through
  }

  // This fallback is only used when ~/.grok/models_cache.json cannot be read.
  // Normal operation is fully automatic: readCachedModels() parses whatever
  // the Grok CLI currently advertises (grok-4.6, grok-4.7, …) directly from
  // the cache, sorted newest-first, so new releases require no code change.
  // The reasoning levels below include xhigh because grok-4.6 introduced it.
  const rawFallback =
    vscode.workspace.getConfiguration("grokChat").get<string>("defaultModel") ??
    "";
  // Strip obvious placeholders; fall through to the current latest.
  const fallbackId = /^grok-/.test(rawFallback.trim()) ? rawFallback.trim() : "grok-4.6";
  const fallbackBase = fallbackId.replace(/^grok-/, "Grok ");
  return [
    {
      id: fallbackId,
      name: fallbackBase,
      description: "Grok via CLI subscription",
      contextWindow: 500_000,
      maxOutputTokens: 16_384,
      autoCompactThresholdPercent: 80,
      supportsReasoningEffort: true,
      reasoningEfforts: ["low", "medium", "high", "xhigh"],
      defaultReasoningEffort: "high",
    },
  ];
}

export function runCli(
  args: string[],
  options: {
    cwd?: string;
    token?: vscode.CancellationToken;
  } = {},
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  const cli = resolveCliPath();
  return new Promise((resolve, reject) => {
    let child: ChildProcessByStdio<null, Readable, Readable>;
    try {
      child = spawn(cli, args, {
        cwd: options.cwd ?? os.homedir(),
        env: { ...process.env },
        stdio: ["ignore", "pipe", "pipe"],
        shell: false,
      });
    } catch (err) {
      reject(err);
      return;
    }

    let stdout = "";
    let stderr = "";
    const onCancel = () => {
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
    };
    const sub = options.token?.onCancellationRequested(onCancel);

    child.stdout.on("data", (buf: Buffer) => {
      stdout += buf.toString("utf8");
    });
    child.stderr.on("data", (buf: Buffer) => {
      stderr += buf.toString("utf8");
    });
    child.on("error", (err) => {
      sub?.dispose();
      reject(err);
    });
    child.on("close", (code) => {
      sub?.dispose();
      resolve({ code, stdout, stderr });
    });
  });
}

/**
 * Stream a single headless Grok completion (subscription via CLI auth).
 * Parses `--output-format streaming-json` NDJSON lines.
 */
export function streamChatCompletion(options: {
  modelId: string;
  prompt: string;
  images?: readonly GrokImageInput[];
  reasoningEffort?: string;
  cwd?: string;
  token: vscode.CancellationToken;
  handlers: StreamHandlers;
}): Promise<{ sessionId?: string; error?: string }> {
  const cfg = vscode.workspace.getConfiguration("grokChat");
  const maxTurns = configuredMaxTurns(cfg.get<number>("maxTurns"));
  const preparedPrompt = preparePrompt(options.prompt, options.images);

  const args: string[] = [
    ...preparedPrompt.args,
    "-m",
    options.modelId,
    "--output-format",
    "streaming-json",
  ];
  if (maxTurns !== undefined) {
    args.push("--max-turns", String(maxTurns));
  }
  appendReasoningArgs(args, options.modelId, options.reasoningEffort);

  appendLanguageModelIsolationArgs(args);

  const cli = resolveCliPath();
  // Prefer a neutral local home cwd. Remote workspace fsPaths must not become
  // the working directory of a local Grok CLI process.
  const cwd = options.cwd ?? os.homedir();

  return new Promise((resolve, reject) => {
    let child: ChildProcessByStdio<null, Readable, Readable>;
    try {
      child = spawn(cli, args, {
        cwd,
        env: { ...process.env },
        stdio: ["ignore", "pipe", "pipe"],
        shell: false,
      });
    } catch (err) {
      preparedPrompt.cleanup();
      reject(err);
      return;
    }

    let stderr = "";
    let buffer = "";
    let sessionId: string | undefined;
    let lastError: string | undefined;
    let settled = false;

    const finish = (result: { sessionId?: string; error?: string }) => {
      if (settled) {
        return;
      }
      settled = true;
      sub?.dispose();
      preparedPrompt.cleanup();
      resolve(result);
    };

    const onCancel = () => {
      try {
        child.kill("SIGTERM");
      } catch {
        // ignore
      }
      finish({ sessionId, error: "Cancelled" });
    };
    const sub = options.token.onCancellationRequested(onCancel);

    const handleLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return;
      }
      let evt: {
        type?: string;
        data?: string;
        message?: string;
        sessionId?: string;
        stopReason?: string;
      };
      try {
        evt = JSON.parse(trimmed) as typeof evt;
      } catch {
        // Non-JSON line: treat as plain text fallback
        options.handlers.onText(trimmed + "\n");
        return;
      }

      switch (evt.type) {
        case "text":
          if (evt.data) {
            options.handlers.onText(evt.data);
          }
          break;
        case "thought":
          if (evt.data && options.handlers.onThought) {
            options.handlers.onThought(evt.data);
          }
          break;
        case "error":
          lastError = evt.message ?? "Grok CLI error";
          options.handlers.onError?.(lastError);
          break;
        case "end":
          sessionId = evt.sessionId ?? sessionId;
          break;
        default:
          break;
      }
      if (evt.sessionId) {
        sessionId = evt.sessionId;
      }
    };

    child.stdout.on("data", (buf: Buffer) => {
      buffer += buf.toString("utf8");
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 1);
        handleLine(line);
      }
    });

    child.stderr.on("data", (buf: Buffer) => {
      stderr += buf.toString("utf8");
    });

    child.on("error", (err) => {
      const msg =
        err.message.includes("ENOENT")
          ? `Grok CLI not found at "${cli}". Install it or set grokChat.cliPath.`
          : err.message;
      options.handlers.onError?.(msg);
      finish({ error: msg });
    });

    child.on("close", (code) => {
      if (buffer.trim()) {
        handleLine(buffer);
        buffer = "";
      }
      if (options.token.isCancellationRequested) {
        finish({ sessionId, error: "Cancelled" });
        return;
      }
      if (lastError) {
        finish({ sessionId, error: lastError });
        return;
      }
      if (code !== 0 && code !== null) {
        const msg =
          extractAuthHint(stderr) ||
          cleanCliText(stderr) ||
          `Grok CLI exited with code ${code}`;
        options.handlers.onError?.(msg);
        finish({ sessionId, error: msg });
        return;
      }
      finish({ sessionId });
    });
  });
}

/**
 * Run one schema-constrained model turn for the VS Code-owned Agent tool loop.
 * The CLI is only the authenticated transport; it never executes the tools.
 */
export async function runStructuredCompletion(options: {
  modelId: string;
  prompt: string;
  images?: readonly GrokImageInput[];
  reasoningEffort?: string;
  schema: object;
  cwd?: string;
  token: vscode.CancellationToken;
}): Promise<StructuredCompletionResult> {
  const maxTurns = configuredMaxTurns(
    vscode.workspace
      .getConfiguration("grokChat")
      .get<number>("agentDecisionMaxTurns"),
  );
  const preparedPrompt = preparePrompt(options.prompt, options.images);
  const args = [
    ...preparedPrompt.args,
    "-m",
    options.modelId,
    "--json-schema",
    JSON.stringify(options.schema),
  ];
  if (maxTurns !== undefined) {
    args.push("--max-turns", String(maxTurns));
  }
  appendReasoningArgs(args, options.modelId, options.reasoningEffort);
  appendLanguageModelIsolationArgs(args);

  let result: Awaited<ReturnType<typeof runCli>>;
  try {
    result = await runCli(args, {
      cwd: options.cwd ?? os.homedir(),
      token: options.token,
    });
  } finally {
    preparedPrompt.cleanup();
  }

  if (options.token.isCancellationRequested) {
    return { error: "Cancelled" };
  }
  if (result.code !== 0) {
    const rawError =
      extractAuthHint(result.stderr) ||
      cleanCliText(result.stderr) ||
      `Grok CLI exited with code ${result.code ?? "unknown"}`;
    return {
      error: /max turns reached/i.test(rawError)
        ? maxTurns === undefined
          ? "Grok CLI reported a max-turn limit even though the extension leaves turns unlimited. Check the Grok CLI agent configuration and retry."
          : `Grok CLI reached the configured Agent decision limit (${maxTurns} internal turns). Increase grokChat.agentDecisionMaxTurns, or set it to 0 for unlimited, and retry.`
        : rawError.replace(/^(?:error:\s*)+/i, ""),
    };
  }

  const stdout = cleanCliText(result.stdout);
  let payload: {
    structuredOutput?: unknown;
    structured_output?: unknown;
    text?: string;
    sessionId?: string;
    session_id?: string;
    type?: string;
    message?: string;
  };
  try {
    payload = JSON.parse(stdout) as typeof payload;
  } catch {
    return {
      error: stdout
        ? `Grok CLI returned invalid JSON: ${stdout.slice(0, 500)}`
        : "Grok CLI returned an empty structured response.",
    };
  }

  if (payload.type === "error") {
    return { error: payload.message ?? "Grok CLI structured request failed." };
  }

  let output = payload.structuredOutput ?? payload.structured_output;
  if (output === undefined && payload.text) {
    try {
      output = JSON.parse(payload.text) as unknown;
    } catch {
      // Keep the text fallback below. Older CLI versions may omit the parsed field.
    }
  }

  return {
    output,
    text: payload.text,
    sessionId: payload.sessionId ?? payload.session_id,
    error:
      output === undefined
        ? "Grok CLI did not return the requested structured output."
        : undefined,
  };
}

/**
 * A missing, zero, negative, or invalid value means "do not pass
 * --max-turns", which uses the Grok CLI's native unlimited behavior.
 */
export function configuredMaxTurns(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }
  const rounded = Math.round(value);
  return rounded > 0 ? Math.min(1_000_000, rounded) : undefined;
}

function extractAuthHint(stderr: string): string | undefined {
  const cleaned = cleanCliText(stderr);
  const lower = cleaned.toLowerCase();
  if (
    lower.includes("login") ||
    lower.includes("not authenticated") ||
    lower.includes("unauthorized") ||
    lower.includes("auth")
  ) {
    return (
      cleaned.split("\n").slice(-5).join("\n") ||
      "Not signed in. Run: Grok Chat: Sign In (CLI)"
    );
  }
  return undefined;
}

export async function openSignInTerminal(): Promise<void> {
  const cli = resolveCliPath();
  const { executable, args } = signInProcessArgs(cli);

  // Prefer ProcessExecution so the executable and args stay separate across
  // PowerShell, cmd, and POSIX shells. Fall back to a carefully quoted sendText
  // only if the task API is unavailable in the host.
  try {
    const definition: vscode.Task = new vscode.Task(
      { type: "grokChat.signIn" },
      vscode.TaskScope.Global,
      "Grok Sign In",
      "Grok Chat",
      new vscode.ProcessExecution(executable, args, {
        cwd: os.homedir(),
      }),
    );
    definition.presentationOptions = {
      reveal: vscode.TaskRevealKind.Always,
      panel: vscode.TaskPanelKind.Dedicated,
      focus: true,
      clear: false,
      echo: true,
      showReuseMessage: false,
    };
    await vscode.tasks.executeTask(definition);
    return;
  } catch {
    // Fall through to integrated terminal.
  }

  const term = vscode.window.createTerminal({
    name: "Grok Sign In",
    cwd: os.homedir(),
  });
  term.show(true);
  // Quote only the executable path; arguments remain separate tokens.
  const quoted =
    process.platform === "win32"
      ? `"${executable.replace(/"/g, '""')}"`
      : `'${executable.replace(/'/g, `'"'"'`)}'`;
  term.sendText(`${quoted} ${args.join(" ")}`, true);
}
