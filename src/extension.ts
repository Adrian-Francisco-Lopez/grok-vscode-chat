import * as vscode from "vscode";
import {
  isLoggedIn,
  openSignInTerminal,
  readCachedModels,
  resolveCliPath,
  runCli,
  safeInputTokenLimit,
} from "./cli";
import { GrokCliChatProvider } from "./provider";

const VENDOR = "grok-cli";

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel("Grok Chat");
  context.subscriptions.push(output);
  output.appendLine(
    `[${new Date().toISOString()}] Grok Chat extension activated; CLI=${resolveCliPath()}`,
  );
  const provider = new GrokCliChatProvider(output);
  context.subscriptions.push(
    vscode.lm.registerLanguageModelChatProvider(VENDOR, provider),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("grokChat.manage", async () => {
      const loggedIn = isLoggedIn();
      const models = readCachedModels()
        .map((m) => m.id)
        .join(", ");
      const choice = await vscode.window.showQuickPick(
        [
          {
            label: loggedIn ? "$(check) Signed in" : "$(warning) Not signed in",
            description: loggedIn
              ? "CLI subscription credentials found"
              : "Run Sign In",
            id: "status",
          },
          {
            label: "Sign In with Grok CLI",
            description: "grok login --device-auth",
            id: "signin",
          },
          {
            label: "Show CLI path & models",
            description: resolveCliPath(),
            id: "info",
          },
          {
            label: "Set reasoning effort",
            description: "Use the model default or choose a supported level",
            id: "reasoning",
          },
          {
            label: "Open subscription usage",
            description: "Open Grok's official usage page",
            id: "usage",
          },
          {
            label: "Open Chat",
            description: "Open VS Code Chat and pick Grok in the model dropdown",
            id: "chat",
          },
        ],
        { title: "Grok Chat (subscription)" },
      );

      if (!choice) {
        return;
      }
      if (choice.id === "signin") {
        await openSignInTerminal();
        return;
      }
      if (choice.id === "info") {
        await vscode.window.showInformationMessage(
          `CLI: ${resolveCliPath()}\nLogged in: ${loggedIn}\nModels: ${models || "(none cached)"}`,
          { modal: false },
        );
        return;
      }
      if (choice.id === "reasoning") {
        await vscode.commands.executeCommand("grokChat.setReasoningEffort");
        return;
      }
      if (choice.id === "usage") {
        await vscode.commands.executeCommand("grokChat.showUsage");
        return;
      }
      if (choice.id === "chat") {
        await vscode.commands.executeCommand("workbench.action.chat.open");
        return;
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "grokChat.setReasoningEffort",
      async () => {
        const config = vscode.workspace.getConfiguration("grokChat");
        const current = config.get<string>("reasoningEffort") ?? "auto";
        const supported = Array.from(
          new Set(readCachedModels().flatMap((model) => model.reasoningEfforts)),
        );
        const choices = [
          {
            label: "Auto (model default)",
            description: "Recommended; currently Grok 4.6 and 4.5 default to high (xhigh available on 4.6)",
            value: "auto",
          },
          ...supported.map((effort) => ({
            label: effort,
            description: `Force ${effort} reasoning when the selected model supports it`,
            value: effort,
          })),
        ];
        const choice = await vscode.window.showQuickPick(choices, {
          title: "Grok reasoning effort",
          placeHolder: `Current: ${current}`,
        });
        if (!choice) {
          return;
        }
        await config.update(
          "reasoningEffort",
          choice.value,
          vscode.ConfigurationTarget.Global,
        );
        await vscode.window.showInformationMessage(
          choice.value === "auto"
            ? "Grok Chat will use each model's default reasoning effort."
            : `Grok Chat reasoning effort set to ${choice.value}.`,
        );
      },
    ),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("grokChat.showUsage", async () => {
      // The CLI exposes /usage only in its interactive UI. Opening the official
      // account page avoids scraping auth tokens or relying on an internal API.
      const opened = await vscode.env.openExternal(
        vscode.Uri.parse("https://grok.com/?_s=usage"),
      );
      if (!opened) {
        await vscode.window.showWarningMessage(
          "Could not open Grok usage. Visit https://grok.com/?_s=usage in your browser.",
        );
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("grokChat.signIn", async () => {
      await openSignInTerminal();
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("grokChat.status", async () => {
      const cli = resolveCliPath();
      let version = "(unknown)";
      try {
        const result = await runCli(["--version"], { cwd: undefined });
        version = (result.stdout || result.stderr).trim() || version;
      } catch (err) {
        version = err instanceof Error ? err.message : String(err);
      }
      const models = readCachedModels()
        .map(
          (m) =>
            `${m.name} (${m.id}; ${safeInputTokenLimit(m).toLocaleString()} input tokens; reasoning ${m.defaultReasoningEffort ?? "model default"})`,
        )
        .join(", ");
      const configuredEffort =
        vscode.workspace
          .getConfiguration("grokChat")
          .get<string>("reasoningEffort") ?? "auto";
      await vscode.window.showInformationMessage(
        [
          `Grok CLI: ${cli}`,
          `Version: ${version}`,
          `Signed in: ${isLoggedIn() ? "yes" : "no"}`,
          `Models: ${models}`,
          `Reasoning setting: ${configuredEffort}`,
          "Agent tools: enabled (VS Code-owned tool loop)",
          "Image input: enabled",
          "",
          "In Copilot Chat, open the model dropdown and choose a model under “Grok (subscription)”.",
        ].join("\n"),
      );
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("grokChat.showLogs", () => {
      output.show(true);
    }),
  );
}

export function deactivate(): void {
  // no-op
}
