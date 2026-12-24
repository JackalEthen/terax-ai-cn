import type { Preview, SetupState } from "@/core/settingsBindings";
import { t } from "@/i18n";

export type SetupAgent = "claude" | "codex";

/** What the row says for each state the engine reports. */
const STATES: Record<
  SetupState,
  { text: string; action?: string; tone?: "good" | "attention" }
> = {
  notInstalled: { text: t("Not installed"), action: "Install" },
  tooOld: {
    text: t("Too old to set up"),
    action: "Update",
    tone: "attention",
  },
  notSignedIn: {
    text: t("Not signed in"),
    action: "Sign in",
    tone: "attention",
  },
  ready: { text: t("Ready to set up"), action: "Set up" },
  needsUpdate: {
    text: t("Setup needs an update"),
    action: "Review",
    tone: "attention",
  },
  changed: {
    text: t("Changed since you set it up"),
    action: "Review",
    tone: "attention",
  },
  setUp: { text: t("Setup saved"), tone: "good" },
  needsSession: {
    text: t("Open sessions need a restart"),
    tone: "attention",
  },
  unavailable: {
    text: t("Version unavailable"),
    action: "Try again",
    tone: "attention",
  },
};

export type AgentView = {
  state: SetupState | "checking" | "unread";
  text: string;
  conflict?: string;
  action?: string;
  tone?: "good" | "attention";
};

/** How to restart a session. Only this file says it. */
export const restartText = (agent: SetupAgent) =>
  agent === "claude"
    ? t("Let each session finish. Choose Exit instead of Background in Claude Code, then resume in the same folder.")
    : t("Let each session finish and exit Codex. Then resume in the same folder.");

/** A session without a pane lives in Claude's background service. */
export const BACKGROUND_RESTART =
  t("Runs in the background. Let it finish, then stop it and resume it in a Terax tab in the same folder.");

const needRestart = (count: number) =>
  count === 1
    ? t("One open session needs a restart")
    : t("{0} open sessions need a restart", [count]);

/** Turns the engine's status into the words of the row and the bell menu. */
export function agentView(
  current?: Preview,
  error = "",
  agent?: SetupAgent,
): AgentView {
  const status = current?.status;
  if (!status)
    return error
      ? {
          state: "unread",
          text: t("Its settings could not be read"),
          action: "Try again",
          tone: "attention",
        }
      : { state: "checking", text: t("Checking") };
  if (status.state === "changed" && !status.canApply)
    return {
      state: "changed",
      text: t("Setup conflict"),
      conflict: [status.reason, status.action ? t(status.action) : undefined].filter(Boolean).join(" "),
      tone: "attention",
      action: "Try again",
    };
  const view: AgentView = { state: status.state, ...STATES[status.state] };
  if (status.state === "setUp" && agent === "claude")
    view.text = current.coordination
      ? t("Ready. Alerts on, works with other agents")
      : t("Ready. Alerts on");
  if (status.state === "needsSession" && status.sessions.length)
    view.text = needRestart(status.sessions.length);
  return view;
}
