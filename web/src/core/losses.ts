import type { Loss } from "@/core/commands";
import { t } from "@/i18n";

const agentName = (agent: string | null | undefined) =>
  agent ? agent[0].toUpperCase() + agent.slice(1) : t("An agent");

/** One thing that quitting would end, by its real name. */
export function lossText({ kind, name, agent, folder }: Loss): string {
  const at = name ? ` on “${name}”` : folder ? ` in ${folder}` : "";
  const place = folder ? ` in ${folder}` : "";
  switch (kind) {
    case "working":
      return t("{0} is working{1}", [agentName(agent), at]);
    case "waiting":
      return t("{0} waits for your decision{1}", [agentName(agent), at]);
    case "session":
      return t("{0} is open{1} and cannot be continued later", [agentName(agent), place]);
    case "process":
      return t("{0} is running{1}", [name ?? t("A process"), place]);
    case "file":
      return t("{0} has unsaved changes", [name ?? "A file"]);
    case "answer":
      return t("Ask Terax is still answering");
    case "unsaved":
      return t("Results are not saved yet because the disk is full");
  }
}

const SHOWN = 4;

export function lossLines(losses: readonly Loss[]): string[] {
  const lines = losses.slice(0, SHOWN).map(lossText);
  const more = losses.length - lines.length;
  return more ? [...lines, t("and {0} more", [more])] : lines;
}
