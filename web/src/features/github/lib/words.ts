import type {
  GithubChecks_Serialize,
  GithubPull_Serialize,
  GithubCheckState,
  GithubProblem,
  GithubState,
  MergeMethod,
} from "@/core/commands";
import { t } from "@/i18n";

export const stateName: Record<GithubState, string> = {
  open: t("Open"),
  draft: t("Draft"),
  merged: t("Merged"),
  closed: t("Closed"),
  notPlanned: t("Not planned"),
};

export const checksName: Record<GithubCheckState, string> = {
  failed: t("Failed"),
  running: t("Running"),
  passed: t("Passed"),
  skipped: t("Skipped"),
};

const plural = (count: number, one: string) =>
  `${count.toLocaleString("en")} ${one}${count === 1 ? "" : "s"}`;

export function checksText({ state, list, cut }: GithubChecks_Serialize) {
  const count = (state: GithubCheckState) =>
    list.filter((check) => check.state === state).length;
  const all = list.length - count("skipped");
  const of = t("of {0}{1} checks", [all, cut ? "+" : ""]);
  if (count("failed")) return t("{0} {1} failed", [count("failed"), of]);
  if (state === "failed") return t("Checks failed");
  if (count("running")) return t("{0} {1} running", [count("running"), of]);
  if (state === "running") return t("Waiting for checks");
  return count("passed")
    ? t("{0} passed", [plural(count("passed"), "check")])
    : t("Checks skipped");
}

export type Tone = "good" | "wait" | "bad";

/** Whether it can be merged, or what is in the way. */
export function mergeText(
  pull: GithubPull_Serialize,
): { text: string; tone: Tone } | undefined {
  switch (pull.mergeable) {
    case "yes":
      return {
        text:
          canMerge(pull) && (pull.checks?.state ?? "passed") === "passed" ? t("Ready to merge") : t("No conflicts"),
        tone: "good",
      };
    case "checking":
      return { text: t("Checking for conflicts"), tone: "wait" };
    case "conflicts":
      return { text: t("Conflicts with {0}", [pull.base]), tone: "bad" };
    case "behind":
      return { text: t("Behind {0}", [pull.base]), tone: "wait" };
    case "blocked":
      return { text: t("Merging is blocked"), tone: "wait" };
    case "queued":
      return { text: t("In the merge queue"), tone: "wait" };
  }
}

export const canMerge = (pull: GithubPull_Serialize) =>
  pull.mergeable === "yes" && pull.allowed && pull.methods.length > 0;

export const methodName: Record<MergeMethod, string> = {
  squash: t("Squash and merge"),
  merge: t("Create a merge commit"),
  rebase: t("Rebase and merge"),
};

export type Fix = "getGh" | "signIn" | "retry";

export function problemText(
  problem: GithubProblem,
  number: number,
): { title: string; text?: string; fix?: Fix } {
  switch (problem.kind) {
    case "noGh":
      return { title: t("GitHub's gh is not installed"), fix: "getGh" };
    case "signedOut":
      return { title: t("Not signed in to {0}", [problem.host]), fix: "signIn" };
    case "wsl":
      return { title: t("Not available in WSL folders yet") };
    case "notFound":
    case "notGithub":
      return { title: t("#{0} was not found", [number]) };
    case "offline":
      return { title: t("GitHub cannot be reached"), fix: "retry" };
    case "failed":
      return {
        title: t("This could not be read"),
        text: problem.message,
        fix: "retry",
      };
    default:
      return { title: t("This could not be read"), fix: "retry" };
  }
}

export const asProblem = (error: unknown): GithubProblem =>
  error && typeof error === "object" && "kind" in error
    ? (error as GithubProblem)
    : { kind: "failed", message: String(error) };

const units = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function ago(at: string, now = Date.now()) {
  const seconds = (now - Date.parse(at)) / 1000;
  if (Number.isNaN(seconds)) return "";
  for (const [unit, length] of units)
    if (seconds >= length)
      return relative.format(-Math.floor(seconds / length), unit);
  return t("just now");
}
