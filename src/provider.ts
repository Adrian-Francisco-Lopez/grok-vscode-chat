import { randomUUID } from "crypto";
import * as vscode from "vscode";
import {
  isLoggedIn,
  openSignInTerminal,
  readCachedModels,
  runStructuredCompletion,
  safeInputTokenLimit,
  streamChatCompletion,
  type GrokImageInput,
  type GrokModelInfo,
} from "./cli";

interface ModelConfigurationProperty {
  type: "string";
  title: string;
  description: string;
  enum: string[];
  enumItemLabels: string[];
  enumDescriptions: string[];
  default: string;
  group: "navigation";
}

interface ConfigurableLanguageModelChatInformation
  extends vscode.LanguageModelChatInformation {
  isUserSelectable: true;
  configurationSchema?: {
    type: "object";
    properties: { reasoningEffort: ModelConfigurationProperty };
  };
}

interface ResponseOptionsWithModelConfiguration
  extends vscode.ProvideLanguageModelChatResponseOptions {
  modelConfiguration?: Record<string, unknown>;
}

function reasoningConfigurationSchema(
  model: GrokModelInfo,
): ConfigurableLanguageModelChatInformation["configurationSchema"] {
  if (!model.supportsReasoningEffort) {
    return undefined;
  }
  const efforts = [...new Set(model.reasoningEfforts)].filter(Boolean);
  if (efforts.length < 2) {
    return undefined;
  }
  const defaultEffort =
    (model.defaultReasoningEffort &&
    efforts.includes(model.defaultReasoningEffort)
      ? model.defaultReasoningEffort
      : undefined) ??
    (efforts.includes("high")
      ? "high"
      : efforts[Math.floor((efforts.length - 1) / 2)]);
  const label = (effort: string) =>
    effort.charAt(0).toUpperCase() + effort.slice(1);
  return {
    type: "object",
    properties: {
      reasoningEffort: {
        type: "string",
        title: "Thinking Effort",
        description: "Reasoning effort passed to the Grok CLI for this model.",
        enum: efforts,
        enumItemLabels: efforts.map(label),
        enumDescriptions: efforts.map(
          (effort) => `${label(effort)} Grok reasoning effort`,
        ),
        default: defaultEffort,
        group: "navigation",
      },
    },
  };
}

function toChatInfo(model: GrokModelInfo): vscode.LanguageModelChatInformation {
  return {
    id: model.id,
    name: model.name,
    family: "grok",
    version: "1.0.4",
    maxInputTokens: safeInputTokenLimit(model),
    maxOutputTokens: model.maxOutputTokens,
    tooltip:
      model.description ??
      "Grok via official CLI (SuperGrok / X Premium+ subscription)",
    detail: `CLI subscription · images · reasoning ${model.defaultReasoningEffort ?? "model default"}`,
    capabilities: {
      // Agent-mode requests use a schema-constrained bridge. VS Code remains the
      // tool-loop owner and executes/approves every reported tool call.
      toolCalling: true,
      imageInput: true,
    },
    configurationSchema: reasoningConfigurationSchema(model),
    // The model picker only surfaces third-party provider models in the Copilot
    // Chat dropdown when this flag is set (microsoft/vscode#296786). Copilot's
    // own BYOK/CLI/Claude providers always set it to true; the field is not yet
    // part of the stable typings, hence the cast.
    isUserSelectable: true,
  } as ConfigurableLanguageModelChatInformation;
}

function requestReasoningEffort(
  options: vscode.ProvideLanguageModelChatResponseOptions,
): string | undefined {
  const value = (options as ResponseOptionsWithModelConfiguration)
    .modelConfiguration?.reasoningEffort;
  return typeof value === "string" ? value : undefined;
}

function dataPart(
  part: unknown,
): { data: Uint8Array; mimeType: string } | undefined {
  if (
    part instanceof vscode.LanguageModelDataPart ||
    (part &&
      typeof part === "object" &&
      "data" in part &&
      (part as { data?: unknown }).data instanceof Uint8Array &&
      "mimeType" in part &&
      typeof (part as { mimeType?: unknown }).mimeType === "string")
  ) {
    const candidate = part as { data: Uint8Array; mimeType: string };
    return { data: candidate.data, mimeType: candidate.mimeType };
  }
  return undefined;
}

function imagePart(part: unknown): GrokImageInput | undefined {
  const candidate = dataPart(part);
  if (!candidate?.mimeType.toLowerCase().startsWith("image/")) {
    return undefined;
  }
  return candidate;
}

function partText(part: unknown): string {
  if (part instanceof vscode.LanguageModelTextPart) {
    return part.value;
  }
  if (
    part &&
    typeof part === "object" &&
    "value" in part &&
    typeof (part as { value: unknown }).value === "string"
  ) {
    return (part as { value: string }).value;
  }
  return "";
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return "[unserializable value]";
  }
}

function partPromptText(part: unknown): string {
  const text = partText(part);
  if (text) {
    return text;
  }
  const binary = dataPart(part);
  if (binary) {
    if (binary.mimeType.toLowerCase().startsWith("image/")) {
      return `[Attached image: ${binary.mimeType}]`;
    }
    if (
      binary.mimeType.toLowerCase().startsWith("text/") ||
      binary.mimeType.toLowerCase().includes("json")
    ) {
      return Buffer.from(binary.data).toString("utf8");
    }
    return `[Attached data: ${binary.mimeType}]`;
  }
  if (part instanceof vscode.LanguageModelToolCallPart) {
    return [
      `Tool call ${part.callId}: ${part.name}`,
      `Arguments: ${safeJson(part.input)}`,
    ].join("\n");
  }
  if (part instanceof vscode.LanguageModelToolResultPart) {
    const content = part.content
      .map((item) => partPromptText(item))
      .filter(Boolean)
      .join("\n");
    return `Tool result ${part.callId}:\n${content || "(empty result)"}`;
  }
  if (part && typeof part === "object" && "value" in part) {
    return safeJson((part as { value: unknown }).value);
  }
  return "";
}

function collectPartImages(part: unknown, output: GrokImageInput[]): void {
  const image = imagePart(part);
  if (image) {
    output.push(image);
    return;
  }
  if (part instanceof vscode.LanguageModelToolResultPart) {
    for (const item of part.content) {
      collectPartImages(item, output);
    }
  }
}

export function messageImages(
  messages: ReadonlyArray<vscode.LanguageModelChatRequestMessage>,
): GrokImageInput[] {
  const images: GrokImageInput[] = [];
  for (const message of messages) {
    for (const part of message.content) {
      collectPartImages(part, images);
    }
  }
  return images;
}

function conversationTranscript(
  messages: ReadonlyArray<vscode.LanguageModelChatRequestMessage>,
): string[] {
  const lines: string[] = [];
  for (const msg of messages) {
    const role =
      msg.role === vscode.LanguageModelChatMessageRole.User
        ? "User"
        : msg.role === vscode.LanguageModelChatMessageRole.Assistant
          ? "Assistant"
          : "System";
    const chunks = msg.content.map(partPromptText).filter(Boolean);
    const body = chunks.join("\n").trim();
    if (body) {
      lines.push(`${role}:`, body, "");
    }
  }
  return lines;
}

/**
 * Flatten VS Code chat messages into a single headless prompt for the Grok CLI.
 */
export function messagesToPrompt(
  messages: ReadonlyArray<vscode.LanguageModelChatRequestMessage>,
): string {
  const lines: string[] = [
    "You are Grok, a helpful coding assistant inside Visual Studio Code Chat.",
    "Reply as the assistant. Do not invent tool results. Prefer concise, correct technical answers.",
    "",
    "Conversation:",
  ];

  lines.push(...conversationTranscript(messages));

  lines.push("Assistant:");
  return lines.join("\n");
}

interface ToolBridgeOutput {
  kind: "text" | "tool_calls";
  text: string;
  toolCalls: Array<{
    name: string;
    arguments: Record<string, unknown>;
  }>;
}

function toolBridgeSchema(
  tools: readonly vscode.LanguageModelChatTool[],
): object {
  return {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["text", "tool_calls"] },
      text: { type: "string" },
      toolCalls: {
        type: "array",
        maxItems: Math.min(8, tools.length),
        items: {
          type: "object",
          properties: {
            name: { type: "string", enum: tools.map((tool) => tool.name) },
            arguments: { type: "object" },
          },
          required: ["name", "arguments"],
          additionalProperties: false,
        },
      },
    },
    required: ["kind", "text", "toolCalls"],
    additionalProperties: false,
  };
}

function requiredToolBridgeSchema(
  tools: readonly vscode.LanguageModelChatTool[],
): object {
  return {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["tool_calls"] },
      text: { type: "string", enum: [""] },
      toolCalls: {
        type: "array",
        minItems: 1,
        maxItems: Math.min(8, tools.length),
        items: {
          type: "object",
          properties: {
            name: { type: "string", enum: tools.map((tool) => tool.name) },
            arguments: { type: "object" },
          },
          required: ["name", "arguments"],
          additionalProperties: false,
        },
      },
    },
    required: ["kind", "text", "toolCalls"],
    additionalProperties: false,
  };
}

/** Detect text that describes future work but would terminate VS Code's loop. */
export function isInterimStatusText(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) {
    return false;
  }
  if (
    [
      /\bcontinuing(?:\s+(?:now|next))?\b/i,
      /\bproceeding(?:\s+(?:now|next|with|to))?\b/i,
      /\bimplementing\b[^.\n]{0,120}\bnext\b/i,
      /\b(?:I|we)(?:'ll| will)\s+(?:continue|proceed)\b/i,
      /\bwithout\s+(?:pausing|stopping)\b/i,
      /\bthen\s+(?:continuing|(?:I|we)(?:'ll| will))\b/i,
    ].some((pattern) => pattern.test(normalized))
  ) {
    return true;
  }

  // Models also emit terse present-progress sentences such as "Fixing both."
  // These are not final answers, but they otherwise look like ordinary text to
  // VS Code and end the outer Agent loop. Match an action at a sentence/bullet
  // boundary while excluding explanatory statements such as "Fixing this
  // requires a backend change."
  const activeAction = normalized.match(
    /(?:^|[.!?:;]\s+|\n+\s*)(?:[-*]\s+)?(?:(?:I(?:['’]m| am)|we(?:['’]re| are))\s+)?(?:now\s+)?(?:fixing|updating|editing|changing|applying|implementing|adding|removing|refactoring|running|testing|checking|verifying|investigating|reviewing|preparing|building|addressing|starting|resuming|making|working\s+on|moving\s+(?:on\s+)?to)\b([^.!?\n]{0,160})(?=[.!?]|$)/i,
  );
  if (!activeAction) {
    return false;
  }
  return !/\b(?:requires?|means?|would|could|should|cannot|can't|is|are)\b/i.test(
    activeAction[1],
  );
}

export function toolAwarePrompt(
  messages: ReadonlyArray<vscode.LanguageModelChatRequestMessage>,
  tools: readonly vscode.LanguageModelChatTool[],
  toolMode: vscode.LanguageModelChatToolMode,
): string {
  const required = toolMode === vscode.LanguageModelChatToolMode.Required;
  const toolDefinitions = tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema ?? { type: "object" },
  }));
  return [
    "You are the language-model decision layer inside Visual Studio Code Agent mode.",
    "VS Code owns the tool loop. You must never execute tools yourself.",
    "Never call or refer to Grok CLI tools, plan mode, permissions, subagents, or the CLI ask_user_question channel.",
    "If clarification is genuinely required and vscode_askQuestions (or another VS Code question/input tool) is advertised below, call it by its exact name. If no such tool is available, ask one concise question as kind=text. Never claim that a question channel is closed.",
    "A VS Code tool batch is one step of the same task. After VS Code executes it, you will be called again with the results automatically.",
    "If the user's task is unfinished, you MUST return kind=tool_calls with at least one useful next action. Never return a progress-only kind=text response saying that you are continuing, proceeding, implementing, or starting the next step.",
    "Terse action updates such as 'Fixing both.', 'Updating the files now.', or 'Running tests next.' are unfinished progress, not final answers; perform that action with a VS Code tool call instead.",
    "Choose the next response from the conversation and available tools below.",
    required
      ? "Tool mode is REQUIRED: return one or more valid tool calls."
      : "Tool mode is AUTO: call tools when needed; otherwise return a final text answer.",
    "For kind=tool_calls, text MUST be empty; return the exact tool name and a JSON object matching its input schema. VS Code renders the active tool work.",
    "For kind=text, return a final answer or a blocking text question and an empty toolCalls array. This ends the current Agent loop, so use it only when the task is complete or cannot continue without the user.",
    "Do not invent tool results. Tool results already obtained appear in the conversation with their call IDs.",
    "",
    "Available VS Code tools (JSON):",
    safeJson(toolDefinitions),
    "",
    "Conversation:",
    ...conversationTranscript(messages),
    "Return only the schema-constrained response.",
  ].join("\n");
}

function isToolBridgeOutput(value: unknown): value is ToolBridgeOutput {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Partial<ToolBridgeOutput>;
  return (
    (candidate.kind === "text" || candidate.kind === "tool_calls") &&
    typeof candidate.text === "string" &&
    Array.isArray(candidate.toolCalls) &&
    candidate.toolCalls.every(
      (call) =>
        call !== null &&
        typeof call === "object" &&
        typeof call.name === "string" &&
        call.arguments !== null &&
        typeof call.arguments === "object" &&
        !Array.isArray(call.arguments),
    )
  );
}

function configuredAgentStructuredRetries(): number {
  const configured = vscode.workspace
    .getConfiguration("grokChat")
    .get<number>("agentStructuredRetries", 2);
  if (typeof configured !== "number" || !Number.isFinite(configured)) {
    return 2;
  }
  return Math.max(0, Math.min(5, Math.round(configured)));
}

function retryableStructuredFailure(
  result: Awaited<ReturnType<typeof runStructuredCompletion>>,
): string | undefined {
  if (!result.error && !isToolBridgeOutput(result.output)) {
    return "invalid structured response shape";
  }
  if (
    result.error &&
    /(?:did not return the requested structured output|invalid JSON|empty structured response)/i.test(
      result.error,
    )
  ) {
    return "missing or invalid structured output";
  }
  return undefined;
}

async function runAgentStructuredCompletion(
  options: Parameters<typeof runStructuredCompletion>[0],
  output: Pick<vscode.OutputChannel, "appendLine">,
): Promise<Awaited<ReturnType<typeof runStructuredCompletion>>> {
  const retryCount = configuredAgentStructuredRetries();
  const maxAttempts = retryCount + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const result = await runStructuredCompletion({
      ...options,
      prompt:
        attempt === 1
          ? options.prompt
          : options.prompt +
            "\n\nTRANSPORT RETRY: The previous attempt did not produce the required JSON-schema payload. Return only a response satisfying the supplied schema.",
    });
    if (options.token.isCancellationRequested) {
      return result;
    }
    const failure = retryableStructuredFailure(result);
    if (!failure || attempt === maxAttempts) {
      return result;
    }
    output.appendLine(
      `Agent bridge: transient ${failure}; retrying structured decision (${attempt + 1}/${maxAttempts})`,
    );
  }

  throw new Error("Grok Agent bridge exhausted structured retry attempts.");
}

export class GrokCliChatProvider implements vscode.LanguageModelChatProvider {
  constructor(private readonly output: vscode.OutputChannel) {}

  async provideLanguageModelChatInformation(
    options: { silent: boolean },
    _token: vscode.CancellationToken,
  ): Promise<vscode.LanguageModelChatInformation[]> {
    const loggedIn = isLoggedIn();

    if (!loggedIn) {
      if (!options.silent) {
        const pick = await vscode.window.showWarningMessage(
          "Grok Chat: not signed in. Sign in with the official Grok CLI (uses your SuperGrok / X Premium+ subscription).",
          "Sign In",
          "Show Status",
          "Cancel",
        );
        if (pick === "Sign In") {
          await openSignInTerminal();
        } else if (pick === "Show Status") {
          await vscode.commands.executeCommand("grokChat.status");
        }
      }
      // Still advertise models so the dropdown entry exists; request will re-check auth.
    }

    return readCachedModels().map(toChatInfo);
  }

  async provideLanguageModelChatResponse(
    model: vscode.LanguageModelChatInformation,
    messages: ReadonlyArray<vscode.LanguageModelChatRequestMessage>,
    options: vscode.ProvideLanguageModelChatResponseOptions,
    progress: vscode.Progress<vscode.LanguageModelResponsePart>,
    token: vscode.CancellationToken,
  ): Promise<void> {
    const reasoningEffort = requestReasoningEffort(options);
    this.output.appendLine(
      `[${new Date().toISOString()}] Request: model=${model.id}, tools=${options.tools?.length ?? 0}, images=${messageImages(messages).length}, toolMode=${options.toolMode}, reasoningEffort=${reasoningEffort ?? "extension default"}`,
    );
    if (!isLoggedIn()) {
      progress.report(
        new vscode.LanguageModelTextPart(
          "Not signed in to Grok. Run command **Grok Chat: Sign In (CLI)** (or `grok login` in a terminal), then try again.\n\nThis extension uses your CLI subscription — it does not ask for an API key.",
        ),
      );
      return;
    }

    const prompt = messagesToPrompt(messages);
    const images = messageImages(messages);
    if (!prompt.trim()) {
      progress.report(new vscode.LanguageModelTextPart("(empty prompt)"));
      return;
    }

    if (options.tools && options.tools.length > 0) {
      const agentPrompt = toolAwarePrompt(
        messages,
        options.tools,
        options.toolMode,
      );
      let result = await runAgentStructuredCompletion(
        {
          modelId: model.id,
          prompt: agentPrompt,
          images,
          reasoningEffort,
          schema: toolBridgeSchema(options.tools),
          token,
        },
        this.output,
      );
      if (token.isCancellationRequested) {
        return;
      }
      if (result.error) {
        this.output.appendLine(`Agent bridge error: ${result.error}`);
        throw new Error(`Grok Agent bridge: ${result.error}`);
      }
      if (!isToolBridgeOutput(result.output)) {
        this.output.appendLine("Agent bridge error: invalid response shape");
        throw new Error("Grok Agent bridge returned an invalid response shape.");
      }

      const availableTools = new Set(options.tools.map((tool) => tool.name));
      let calls = result.output.toolCalls.filter((call) =>
        availableTools.has(call.name),
      );

      if (
        calls.length === 0 &&
        isInterimStatusText(result.output.text) &&
        !token.isCancellationRequested
      ) {
        this.output.appendLine(
          "Agent bridge: repairing a progress-only response so the VS Code tool loop continues",
        );
        result = await runAgentStructuredCompletion(
          {
            modelId: model.id,
            prompt:
              agentPrompt +
              "\n\nCORRECTION: Your previous candidate was only a progress update and would stop the unfinished task. Return the next useful VS Code tool call now, with empty text.",
            images,
            reasoningEffort,
            schema: requiredToolBridgeSchema(options.tools),
            token,
          },
          this.output,
        );
        if (token.isCancellationRequested) {
          return;
        }
        if (result.error) {
          this.output.appendLine(
            `Agent bridge continuation repair error: ${result.error}`,
          );
          throw new Error(`Grok Agent bridge: ${result.error}`);
        }
        if (!isToolBridgeOutput(result.output)) {
          this.output.appendLine(
            "Agent bridge continuation repair error: invalid response shape",
          );
          throw new Error(
            "Grok Agent bridge continuation repair returned an invalid response shape.",
          );
        }
        calls = result.output.toolCalls.filter((call) =>
          availableTools.has(call.name),
        );
      }

      if (
        options.toolMode === vscode.LanguageModelChatToolMode.Required &&
        calls.length === 0
      ) {
        this.output.appendLine("Agent bridge error: required tool not selected");
        throw new Error("Grok Agent bridge did not select a required tool.");
      }
      this.output.appendLine(
        `Agent bridge response: kind=${result.output.kind}, toolCalls=${calls.map((call) => call.name).join(",") || "none"}`,
      );
      if (calls.length > 0) {
        if (result.output.kind !== "tool_calls" || result.output.text.trim()) {
          this.output.appendLine(
            "Agent bridge: normalized mixed text/tool output to tool calls only",
          );
        }
        for (const call of calls) {
          const input =
            call.arguments &&
            typeof call.arguments === "object" &&
            !Array.isArray(call.arguments)
              ? call.arguments
              : {};
          progress.report(
            new vscode.LanguageModelToolCallPart(
              `grok-${randomUUID()}`,
              call.name,
              input,
            ),
          );
        }
        return;
      }
      if (result.output.text.trim()) {
        progress.report(
          new vscode.LanguageModelTextPart(result.output.text.trim()),
        );
      } else {
        this.output.appendLine("Agent bridge error: empty response");
        throw new Error("Grok Agent bridge returned neither text nor a tool call.");
      }
      return;
    }

    let emitted = false;
    const result = await streamChatCompletion({
      modelId: model.id,
      prompt,
      images,
      reasoningEffort,
      token,
      handlers: {
        onText: (chunk) => {
          emitted = true;
          progress.report(new vscode.LanguageModelTextPart(chunk));
        },
        onThought: () => {
          // Thoughts stay internal; Copilot Chat has its own thinking UI for some models.
        },
        onError: (message) => {
          // Prefer surfacing via final error path below if nothing was streamed.
          if (!emitted) {
            progress.report(
              new vscode.LanguageModelTextPart(`Grok error: ${message}`),
            );
            emitted = true;
          }
        },
      },
    });

    if (result.error && !emitted) {
      this.output.appendLine(`Ask response error: ${result.error}`);
      progress.report(
        new vscode.LanguageModelTextPart(`Grok error: ${result.error}`),
      );
    }
  }

  async provideTokenCount(
    _model: vscode.LanguageModelChatInformation,
    text: string | vscode.LanguageModelChatRequestMessage,
    _token: vscode.CancellationToken,
  ): Promise<number> {
    if (typeof text === "string") {
      return Math.ceil(text.length / 4);
    }
    let textCharacters = 0;
    let imageTokens = 0;
    for (const part of text.content) {
      textCharacters += partPromptText(part).length;
      const images: GrokImageInput[] = [];
      collectPartImages(part, images);
      // Exact vision tokenization depends on decoded dimensions and the active
      // model. A conservative fixed estimate is better than the previous zero.
      imageTokens += images.length * 2_048;
    }
    return Math.ceil(textCharacters / 4) + imageTokens;
  }
}
