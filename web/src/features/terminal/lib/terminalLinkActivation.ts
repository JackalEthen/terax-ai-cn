import type { TerminalLinkHit } from "../ghostty/core/terminalLinks";
import {
  isLocalFileHost,
  isNetworkOrDevicePath,
  type LinkConfirmReason,
  type LinkPlan,
  pathCandidates,
  planLinkActivation,
  resolveLinkPath,
} from "../ghostty/core/terminalLinkTargets";
import { t } from "@/i18n";
export type LinkActivationContext = {
  /** The pane's last reported working directory, canonical form. */
  readonly cwd: string | null;
  readonly focus: () => void;
  readonly isCurrent: () => boolean;
};

type StatKind = "file" | "dir" | "symlink";

export type LinkActivationDeps = {
  openUrl(url: string, focus: () => void): Promise<void>;
  stat(path: string, localOnly: boolean): Promise<StatKind | null>;
  canonicalize(path: string, localOnly: boolean): Promise<string | null>;
  home(): Promise<string | null>;
  hostname(): Promise<string | null>;
  openInEditor(path: string, line: number, column?: number): void;
  reveal(path: string): Promise<void>;
  inform(title: string, description?: string): void;
  confirm(prompt: {
    title: string;
    description: string;
    onConfirm: () => void;
  }): void;
};

const CONFIRM_REASONS: Record<LinkConfirmReason, string> = {
  userinfo: t("This link carries a username or password."),
  punycode: t("This link uses an international domain name."),
  mismatch: t("The text shown for this link is not its address."),
  scheme: t("This opens another app."),
};

/** Cmd/Ctrl-click on a terminal link: open it, or say why it was not opened. */
export async function activateTerminalLink(
  hit: TerminalLinkHit,
  context: LinkActivationContext,
  deps: LinkActivationDeps,
): Promise<void> {
  if (!context.isCurrent()) return;
  const plan = planLinkActivation(hit);
  try {
    await runPlan(plan, context, deps, hit.alternatives);
  } catch (error) {
    console.error("[terax] terminal link failed:", error);
    if (context.isCurrent()) {
      deps.inform(t("Could not open link"));
      context.focus();
    }
  }
}

async function runPlan(
  plan: LinkPlan,
  context: LinkActivationContext,
  deps: LinkActivationDeps,
  alternatives: TerminalLinkHit["alternatives"],
): Promise<void> {
  switch (plan.type) {
    case "open-url":
      await deps.openUrl(plan.url, context.focus);
      return;
    case "confirm-url":
      deps.confirm({
        title: t("Open {0}?", [plan.destination]),
        description: `${CONFIRM_REASONS[plan.reason]} ${truncate(plan.url)}`,
        onConfirm: () => {
          if (context.isCurrent()) void deps.openUrl(plan.url, context.focus);
        },
      });
      return;
    case "block":
      deps.inform(
        plan.scheme ? t("Blocked {0}: link", [plan.scheme]) : t("Blocked link"),
        plan.reason === "length" ? t("The address is too long.") : undefined,
      );
      return;
    case "file-uri": {
      const local = isLocalFileHost(
        plan.host,
        plan.host ? await deps.hostname() : null,
      );
      if (!context.isCurrent()) return;
      if (!local) {
        deps.inform(t("Remote file link ignored"), plan.host);
        return;
      }
      const opened = await openLocalPath(
        [plan.path],
        undefined,
        undefined,
        deps,
        context.isCurrent,
      );
      if (!opened && context.isCurrent())
        deps.inform(t("Path not found"), truncate(plan.path));
      return;
    }
    case "path": {
      const home = plan.path.startsWith("~") ? await deps.home() : null;
      const seen = new Set<string>();
      for (const target of [plan, ...(alternatives ?? [])]) {
        if (!context.isCurrent() || seen.size >= 24) break;
        const candidates = pathCandidates(target.path)
          .map((candidate) =>
            resolveLinkPath(candidate, { cwd: context.cwd, home }),
          )
          .filter((path): path is string => path !== null && !seen.has(path));
        for (const path of candidates) seen.add(path);
        if (
          await openLocalPath(
            candidates,
            target.line,
            target.column,
            deps,
            context.isCurrent,
          )
        )
          return;
      }
      if (context.isCurrent())
        deps.inform(t("Path not found"), truncate(plan.path));
      return;
    }
  }
}

async function openLocalPath(
  candidates: readonly string[],
  line: number | undefined,
  column: number | undefined,
  deps: LinkActivationDeps,
  isCurrent: () => boolean,
): Promise<boolean> {
  for (const candidate of candidates) {
    if (!isCurrent()) return false;
    const target = await existingTarget(candidate, deps, isCurrent);
    if (!isCurrent()) return false;
    if (!target) continue;
    if (target.kind === "dir") await deps.reveal(target.path);
    else if (column === undefined) deps.openInEditor(target.path, line ?? 1);
    else deps.openInEditor(target.path, line ?? 1, column);
    return true;
  }
  return false;
}

async function existingTarget(
  path: string,
  deps: LinkActivationDeps,
  isCurrent: () => boolean,
): Promise<{ path: string; kind: "file" | "dir" } | null> {
  if (isNetworkOrDevicePath(path)) return null;
  const kind = await deps.stat(path, true);
  if (!isCurrent() || kind === null) return null;
  if (
    kind !== "symlink" &&
    !path.split("/").some((segment) => segment === "." || segment === "..")
  )
    return { path, kind };
  const canonical = await deps.canonicalize(path, true);
  if (!isCurrent() || !canonical || isNetworkOrDevicePath(canonical))
    return null;
  const resolved = await deps.stat(canonical, true);
  if (resolved === null) return null;
  return { path: canonical, kind: resolved === "dir" ? "dir" : "file" };
}

function truncate(text: string, max = 200): string {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}
