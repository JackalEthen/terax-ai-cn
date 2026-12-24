import type {
  FolderTurns_Serialize,
  GaveUp,
  ReviewPage_Serialize,
  PageProblem,
  PageScope,
  TurnView_Serialize,
  UndoRefusal,
} from "@/core/commands";
import { t } from "@/i18n";

export type Turn = TurnView_Serialize;

export const who = ({ agent, name }: Pick<Turn, "agent" | "name">) =>
  name?.trim() ||
  (agent ? agent[0].toUpperCase() + agent.slice(1) : t("An agent"));

const list = new Intl.ListFormat("en", { type: "conjunction" });

export function clock(at: number, now = Date.now()) {
  const date = new Date(at);
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  if (date.toDateString() === new Date(now).toDateString()) return time;
  return `${date.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

export function ago(at: number, now = Date.now()) {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{0} min ago", [minutes]);
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? t("{0} h ago", [hours]) : `on ${clock(at, now)}`;
}

/** The turn to show when no other was picked: the running one, or the last. */
export const latestTurn = (turns: readonly Turn[]) =>
  turns.filter((turn) => turn.running).at(-1) ?? turns.at(-1);

export function turnSentence(turn: Turn) {
  const name = who(turn);
  const others = turn.others.length
    ? ` ${t("{0} {1} active here too, so some of this may be theirs.", [list.format(turn.others), turn.others.length > 1 ? t("were") : t("was")])}`
    : "";
  if (turn.running)
    return t("Changed since {0}, while {1} works.{2}", [clock(turn.startedAt), name, others]);
  if (turn.openEnded || !turn.endedAt)
    return t("Changed since {0}, when {1} started. Terax did not see this turn end, so later changes are in here too.", [clock(turn.startedAt), name]);
  const [start, end] = [clock(turn.startedAt), clock(turn.endedAt)];
  return start === end
    ? t("Changed at {0}, while {1} worked.{2}", [start, name, others])
    : t("Changed between {0} and {1}, while {2} worked.{3}", [start, end, name, others]);
}

export function scopeSentence(
  scope: PageScope,
  page: ReviewPage_Serialize | undefined,
  turn: Turn | undefined,
) {
  if (scope.kind === "turn") return turn ? turnSentence(turn) : "";
  if (scope.kind === "uncommitted") return t("Everything since the last commit.");
  if (scope.kind === "branch")
    return page?.base ? t("Everything since {0}.", [page.base]) : "";
  if (!page) return "";
  if (page.since)
    return t("Everything since the first turn here, {0}.", [ago(page.since)]);
  if (!page.reviewedAt) return t("Everything since the last commit.");
  return t("Since you marked everything reviewed, {0}{1}.", [ago(page.reviewedAt), page.reviewedOn ? `, on ${page.reviewedOn}` : ""]);
}

export const gaveUp: Record<GaveUp, string> = {
  tooManyFiles:
    t("More than 5,000 files changed here. That is too many to keep. Is a build folder missing from .gitignore?"),
  tooLarge:
    t("The changes here are too large to keep. Is a build folder missing from .gitignore?"),
  slow: t("This folder takes too long to read."),
};

export function problemText(problem: PageProblem): {
  title: string;
  text: string;
  retry?: boolean;
} {
  switch (problem.kind) {
    case "notGit":
      return {
        title: t("This folder is not in Git"),
        text: t("Terax compares files with Git, so there is nothing to follow or review here."),
      };
    case "wsl":
      return {
        title: t("Not for WSL folders yet"),
        text: t("Terax cannot keep turns or compare changes inside WSL. The Git panel works there."),
      };
    case "noGit":
      return { title: t("Git is needed"), text: problem.message, retry: true };
    case "gaveUp":
      return {
        title: t("Too much to show"),
        text: gaveUp[problem.reason],
        retry: true,
      };
    case "gone":
      return {
        title: t("This turn is no longer kept"),
        text: t("Terax keeps the last 30 turns of a folder, for up to two weeks."),
      };
    case "noBase":
      return {
        title: t("Nothing to compare with"),
        text: t("This is the main branch and it has no copy on a remote."),
      };
    case "failed":
      return {
        title: t("The changes could not be read"),
        text: problem.message,
        retry: true,
      };
  }
}

export function emptyText(
  scope: PageScope,
  page: ReviewPage_Serialize,
  turns: number,
): { title: string; text?: string } {
  if (scope.kind === "new" && page.reviewedAt)
    return { title: t("Nothing new to review") };
  if (scope.kind === "turn" && !turns)
    return {
      title: t("No turns yet"),
      text: t("Each turn of Claude or Codex in this folder shows up here."),
    };
  if (scope.kind === "turn")
    return {
      title: page.live ? t("No changes yet") : t("This turn changed no files"),
    };
  if (scope.kind === "branch")
    return { title: t("The same as {0}", [page.base ?? t("its base")]) };
  return {
    title: scope.kind === "new" && page.since ? t("No changes") : t("All committed"),
  };
}

const files = (paths: readonly string[]) =>
  paths.length > 3
    ? t("{0} and {1} more", [paths.slice(0, 2).join(", "), paths.length - 2])
    : list.format(paths);

export function refusalText(refusal: UndoRefusal) {
  switch (refusal.kind) {
    case "changed":
      return t("Changed since you looked: {0}. Nothing was undone.", [files(refusal.paths)]);
    case "staged":
      return t("Part of {0} is staged and would be lost. Commit or unstage it first.", [files(refusal.paths)]);
    case "conflict":
      return t("{0} has a merge conflict. Resolve it first.", [files(refusal.paths)]);
    case "agentsWorking":
      return t("{0} {1} here right now. Wait or stop {2} first.", [list.format(refusal.names), refusal.names.length > 1 ? t("work") : t("works"), refusal.names.length > 1 ? t("them") : "it"]);
    case "gone":
      return t("This is no longer kept.");
    case "wholeFileOnly":
      return t("This change can only be undone with the whole file.");
    case "unsupported":
      return t("This file cannot be undone here.");
    case "gaveUp":
      return gaveUp[refusal.reason];
  }
}

const skipped: Record<string, string> = {
  "ignored-file-in-the-way": t("an ignored file is in its place"),
  submodule: t("submodules are left alone"),
  "not-saved": t("it was too large to keep"),
};
export const skippedText = (reason: string) =>
  skipped[reason] ?? t("it could not be written");

/** Marks that could not be kept are said out loud, once, in the card. */
export const marksNote = (folder: FolderTurns_Serialize | undefined) =>
  folder?.gaveUp ? t("The last turn was not kept. {0}", [gaveUp[folder.gaveUp]]) : "";
