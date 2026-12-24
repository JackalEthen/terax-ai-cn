import { t } from "@/i18n";
export const AGENT_LAUNCHERS = [
  {
    id: "claude",
    label: t("Claude"),
    defaultCommand: "claude",
    supportsHooks: true,
  },
  {
    id: "codex",
    label: t("Codex"),
    defaultCommand: "codex",
    supportsHooks: true,
  },
  {
    id: "gemini",
    label: t("Gemini"),
    defaultCommand: "gemini",
    supportsHooks: true,
  },
  {
    id: "pi",
    label: t("Pi"),
    defaultCommand: "pi",
    supportsHooks: true,
  },
  {
    id: "opencode",
    label: t("OpenCode"),
    defaultCommand: "opencode",
    supportsHooks: false,
  },
  {
    id: "grok",
    label: t("Grok"),
    defaultCommand: "grok",
    supportsHooks: false,
  },
] as const;

export type AgentLauncherId = (typeof AGENT_LAUNCHERS)[number]["id"];
export type AgentInstanceCount = 1 | 2 | 3 | 4;
export type AgentLaunchCommands = Record<AgentLauncherId, string>;

export type AgentLaunchRequest = {
  agent: AgentLauncherId;
  command: string;
  instances: AgentInstanceCount;
};

export const DEFAULT_AGENT_LAUNCH_COMMANDS: AgentLaunchCommands =
  Object.fromEntries(
    AGENT_LAUNCHERS.map((agent) => [agent.id, agent.defaultCommand]),
  ) as AgentLaunchCommands;

const MAX_AGENT_COMMAND_LENGTH = 256;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

export type AgentCommandValidation =
  | { ok: true; command: string }
  | { ok: false; error: string };

export function validateAgentLaunchCommand(
  value: unknown,
): AgentCommandValidation {
  if (typeof value !== "string") {
    return { ok: false, error: t("Enter a start command.") };
  }
  const command = value.trim();
  if (!command) return { ok: false, error: t("Enter a start command.") };
  if (command.length > MAX_AGENT_COMMAND_LENGTH) {
    return {
      ok: false,
      error: t("Keep the command under {0} characters.", [MAX_AGENT_COMMAND_LENGTH]),
    };
  }
  if (CONTROL_CHARACTERS.test(command)) {
    return { ok: false, error: t("Use a single-line command.") };
  }
  return { ok: true, command };
}

export function findAgentLauncher(id: AgentLauncherId) {
  return AGENT_LAUNCHERS.find((agent) => agent.id === id) ?? AGENT_LAUNCHERS[0];
}
