import {
  commands,
  type GitChangedFile_Serialize,
  type OpenTab_Deserialize,
  type ScmSummary_Serialize,
  type ScmTopics,
  type WorkspaceEnv,
} from "@/core/commands";
import { notifyRepositoryChanged, requestFileRefresh } from "@/core/gitChanges";
import { IS_MAC } from "@/core/platform";
import { useStateStreamToken, useTopic } from "@/core/state";
import { PullSection } from "@/features/github/PullSection";
import { ScmTooltip } from "@/features/source-control/ScmTooltip";
import { Button } from "@/ui/button";
import { AlertDialog } from "@/ui/dialog";
import { EmptyState } from "@/ui/EmptyState";
import { Icon } from "@/ui/Icon";
import { MenuItem, MenuSeparator } from "@/ui/menu-items";
import { DropdownMenu } from "@/ui/menu-popup";
import { Spinner } from "@/ui/spinner";
import { Textarea } from "@/ui/textarea";
import {
  AiContentGenerator02Icon,
  ArrowDown02Icon,
  ArrowUp02Icon,
  FolderCloudIcon,
  GitBranchIcon,
  GitMergeIcon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  PinIcon,
  PinOffIcon,
  Refresh01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  createEffect,
  createMemo,
  createSignal,
  Match,
  onCleanup,
  Show,
  Switch,
  untrack,
} from "solid-js";
import { BranchPicker } from "./BranchPicker";
import { ChangedFiles, conflicted } from "./ChangedFiles";
import { RecentCommits } from "./RecentCommits";
import { HunkDialog, type HunkTarget } from "./HunkDialog";
import { WORK } from "./section";
import { t } from "@/i18n";

type Props = {
  visible?: boolean;
  topics: ScmTopics | null | undefined;
  workspace: WorkspaceEnv | null;
  openError?: string;
  fixed?: boolean;
  onRetry?(): void;
  onPinRepository?(repoRoot: string): void;
  onFollowRepositoryContext?(): void;
  onNavigateToPath?(path: string): void;
  onOpenFile?(path: string): void;
  onOpenDiff(
    tab: Extract<OpenTab_Deserialize, { kind: "gitDiff" | "gitCommitFile" }>,
  ): void | Promise<void>;
  onOpenHistory?(): void | Promise<void>;
  onReview?(): void;
  generateCommitMessage?(
    repo: string,
    workspace: WorkspaceEnv | null,
  ): Promise<string>;
};

function PanelCenter(props: {
  title: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <EmptyState icon={GitBranchIcon} title={props.title} text={props.body}>
      <Show when={props.onRetry}>
        {(retry) => (
          <Button size="xs" variant="secondary" onClick={() => retry()()}>
            
            {t("Try again")}
          </Button>
        )}
      </Show>
    </EmptyState>
  );
}

const Reading = () => (
  <div
    role="status"
    aria-label={t("Reading the repository")}
    class="flex flex-1 items-center justify-center text-muted-foreground"
  >
    <Spinner class="size-4" />
  </div>
);

type Draft = {
  repoId: string;
  message: string;
  amend: boolean;
  selected?: string;
  edit: symbol;
};

const emptyDraft = (repoId: string): Draft => ({
  repoId,
  message: "",
  amend: false,
  edit: Symbol(),
});

export function SourceControlPanel(props: Props) {
  const [draft, setDraft] = createSignal<Draft>();
  const [actions, setActions] = createSignal<ReadonlyMap<string, RepoAction>>(
    new Map(),
  );
  const running = new Set<string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  let mounted = true;
  onCleanup(() => {
    mounted = false;
    for (const timer of timers.values()) clearTimeout(timer);
  });

  function updateAction(repoId: string, action?: RepoAction) {
    if (!mounted) return;
    clearTimeout(timers.get(repoId));
    timers.delete(repoId);
    setActions((current) => {
      const next = new Map(current);
      if (action) next.set(repoId, action);
      else next.delete(repoId);
      return next;
    });
    if (action?.feedback)
      timers.set(
        repoId,
        setTimeout(() => updateAction(repoId), 3900),
      );
  }

  async function run(
    repoId: string,
    label: string,
    perform: () => Promise<string> | Promise<void>,
    onComplete?: () => void,
  ) {
    if (running.has(repoId)) return;
    running.add(repoId);
    updateAction(repoId, { busy: label });
    let feedback: Feedback | undefined;
    try {
      const result = await perform();
      if (result) feedback = { kind: "success", text: result };
    } catch (error) {
      feedback = { kind: "error", text: String(error) };
    } finally {
      running.delete(repoId);
      updateAction(repoId, feedback && { feedback });
      onComplete?.();
    }
  }
  return (
    <Show when={props.visible !== false}>
      <aside
        class="flex h-full min-w-0 flex-col overflow-hidden [contain:layout_style]"
        aria-label={t("Source control")}
      >
        <Show
          when={props.topics}
          keyed
          fallback={
            <Show
              when={props.openError || props.topics === null}
              fallback={<Reading />}
            >
              <PanelCenter
                title={
                  props.openError ? t("Git did not answer") : t("No repository here")
                }
                body={props.openError}
                onRetry={props.openError ? props.onRetry : undefined}
              />
            </Show>
          }
        >
          {(topics) => (
            <RepositoryPanel
              panel={props}
              topics={topics}
              draft={draft()}
              action={actions().get(topics.repoId)}
              run={(label, perform, onComplete) =>
                run(topics.repoId, label, perform, onComplete)
              }
              reportFeedback={(feedback) => {
                if (!running.has(topics.repoId))
                  updateAction(topics.repoId, { feedback });
              }}
              updateDraft={(update) => setDraft(update)}
            />
          )}
        </Show>
      </aside>
    </Show>
  );
}

type Feedback = { kind: "success" | "error"; text: string };
type RepoAction = { busy?: string; feedback?: Feedback };

/** The other side, one click away. The busy one says so itself. */
function Remote(props: {
  label: string;
  count?: number;
  icon: typeof ArrowUp02Icon;
  main: boolean;
  disabled: boolean;
  onClick(): void;
}) {
  return (
    <Button
      type="button"
      size="xs"
      variant={props.main ? "default" : "secondary"}
      class="h-7 gap-1 px-2.5 text-xs font-medium tabular-nums"
      aria-label={
        props.count ? `${props.label} ${props.count} ${props.count === 1 ? t("commit") : t("commits")}` : props.label
      }
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <Icon icon={props.icon} size={13} strokeWidth={2} />
      {props.label}
      <Show when={props.count}>
        <span class="opacity-70">{props.count}</span>
      </Show>
    </Button>
  );
}

function RepositoryPanel(props: {
  panel: Props;
  topics: ScmTopics;
  draft?: Draft;
  action?: RepoAction;
  run(
    label: string,
    perform: () => Promise<string> | Promise<void>,
    onComplete?: () => void,
  ): Promise<void>;
  reportFeedback(feedback: Feedback): void;
  updateDraft(update: (current: Draft | undefined) => Draft | undefined): void;
}) {
  const panel = () => props.panel;
  const topics = untrack(() => props.topics);
  const summaryStore = useTopic(topics.summaryTopic) as {
    value?: ScmSummary_Serialize;
  };
  const filesStore = useTopic(topics.filesTopic) as {
    value?: Record<string, GitChangedFile_Serialize>;
  };
  const token = useStateStreamToken();
  const summary = () => summaryStore.value;
  const repo = () => topics.repoRoot;
  const workspace = () => panel().workspace;
  const files = createMemo(() => Object.values(filesStore.value ?? {}));
  const draft = () =>
    props.draft?.repoId === topics.repoId ? props.draft : undefined;
  const message = () => draft()?.message ?? "";
  const amend = () => draft()?.amend ?? false;
  const selected = () => draft()?.selected;
  const editDraft = (
    edit: Partial<Pick<Draft, "message" | "amend" | "selected">>,
  ) =>
    props.updateDraft((current) => {
      const previous =
        current?.repoId === topics.repoId ? current : emptyDraft(topics.repoId);
      return {
        ...previous,
        ...edit,
        edit:
          edit.message !== undefined || edit.amend !== undefined
            ? Symbol()
            : previous.edit,
      };
    });
  const busy = () => props.action?.busy;
  const feedback = () => props.action?.feedback;
  const [discard, setDiscard] =
    createSignal<readonly GitChangedFile_Serialize[]>();
  const [hunkTarget, setHunkTarget] = createSignal<HunkTarget>();
  let work: HTMLDivElement | undefined;
  let active = true;
  onCleanup(() => {
    active = false;
  });

  function runMutation(
    label: string,
    perform: (
      root: string,
      env: WorkspaceEnv | null,
    ) => Promise<string> | Promise<void>,
  ) {
    const root = repo();
    const env = workspace();
    return props.run(
      label,
      () => perform(root, env),
      () => notifyRepositoryChanged(root, env),
    );
  }

  function stage(paths: string[], unstage: boolean) {
    if (!paths.length) return;
    void runMutation(unstage ? t("Unstaging…") : t("Staging…"), async (root, env) => {
      const operation = unstage ? commands.gitUnstage : commands.gitStage;
      await operation(root, paths, env);
    });
  }

  function confirmDiscard(files: readonly GitChangedFile_Serialize[]) {
    setDiscard(undefined);
    void runMutation(t("Discarding…"), async (root, env) => {
      const entries = files.map(({ path, untracked }) => ({ path, untracked }));
      let completed = false;
      try {
        await commands.gitDiscard(root, entries, env);
        completed = true;
      } finally {
        // Restore may succeed before clean fails. One collapsed directory
        // can also contain both removed and locked files.
        if (completed || entries.length > 1 || entries[0]?.path.endsWith("/"))
          requestFileRefresh(
            root,
            env,
            entries.map(({ path }) => path),
          );
      }
    });
  }

  const staged = () => !!summary()?.stagedCount;
  /** Staging a file with a conflict would call it solved. */
  const conflict = () => files().some(conflicted);
  /** With nothing staged a commit takes everything, as its button says. */
  const canCommitAll = () =>
    !staged() && !!files().length && !conflict() && !summary()?.truncated;
  const canCommit = () =>
    !busy() &&
    (amend() || ((staged() || canCommitAll()) && !!message().trim()));
  const canGenerate = () =>
    !busy() && staged() && !!panel().generateCommitMessage;
  const hasForm = () => !!files().length || amend() || !!message();
  const commitHint = () => {
    if (busy()) return t("Wait for the current Git action to finish.");
    if (!amend() && !staged()) {
      if (conflict()) return t("Resolve the conflicts first.");
      if (!canCommitAll()) return t("Stage changes to enable commit.");
    }
    if (!amend() && !message().trim())
      return t("Enter a commit message to enable commit.");
    return t("Commit with {0}.", [IS_MAC ? "⌘↩" : t("Ctrl+Enter")]);
  };
  const generateHint = () => {
    const reason = !panel().generateCommitMessage
      ? t("Connect an AI provider to generate a commit message")
      : busy() === t("Generating commit message…")
        ? busy()
        : busy()
          ? t("Wait for the current Git action to finish")
          : !summary()?.stagedCount
            ? t("Stage changes to generate a commit message")
            : t("Generate commit message");
    return `${reason} (${IS_MAC ? "⌘G" : t("Ctrl+G")})`;
  };
  function generateCommitMessage() {
    const generate = panel().generateCommitMessage;
    if (!generate || !canGenerate()) return;
    const env = workspace();
    const original = draft()?.edit;
    void props.run(t("Generating commit message…"), async () => {
      const message = await generate(repo(), env);
      if (!active || workspace() !== env) return;
      props.updateDraft((current) => {
        if (current?.edit !== original) return current;
        return {
          ...(current ?? emptyDraft(topics.repoId)),
          message,
          edit: Symbol(),
        };
      });
    });
  }

  function commit() {
    if (!canCommit()) return;
    const isAmend = amend();
    const text = message().trim();
    const submitted = draft();
    const everything =
      isAmend || staged() ? [] : files().map(({ path }) => path);
    void runMutation(
      isAmend ? t("Amending…") : t("Committing…"),
      async (root, env) => {
        if (everything.length) await commands.gitStage(root, everything, env);
        const result = await commands.gitCommit(
          root,
          isAmend ? { amend: text } : text,
          env,
        );
        props.updateDraft((current) =>
          current?.repoId === topics.repoId && current.edit === submitted?.edit
            ? { ...current, message: "", amend: false, edit: Symbol() }
            : current,
        );
        return `${isAmend ? t("Amended") : t("Committed")} ${result.commitSha.slice(0, 7)} ${result.summary}`;
      },
    );
  }

  const hasUpstream = () => !!summary()?.upstream;
  const diverged = () => !!summary()?.ahead && !!summary()?.behind;
  const upToDate = () =>
    hasUpstream() && !summary()?.ahead && !summary()?.behind;
  const behind = () => !!summary()?.behind && !diverged();
  const ahead = () =>
    hasUpstream() &&
    !!summary()?.ahead &&
    !diverged() &&
    !summary()?.isDetached;
  const canPull = () => !busy() && behind();
  const canPush = () => !busy() && ahead();
  /** A branch nobody else has yet, in a repository with another side. */
  const [remote, setRemote] = createSignal(false);
  createEffect(
    () =>
      !!summary()?.branch &&
      !summary()?.isDetached &&
      !hasUpstream() &&
      !files().length,
    (alone) => {
      if (alone)
        commands.gitRemoteUrl(topics.repoRoot, null, untrack(workspace)).then(
          (url) => active && setRemote(!!url),
          () => {},
        );
    },
  );
  const unpublished = () =>
    remote() && !hasUpstream() && !!summary()?.branch && !summary()?.isDetached;
  function fetchRemote() {
    void props.run(t("Fetching…"), async () => {
      await commands.gitFetch(repo(), workspace());
      return t("Fetch completed");
    });
  }
  function pull() {
    void runMutation(t("Pulling…"), async (root, env) => {
      await commands.gitPullFfOnly(root, env);
      return t("Pull completed");
    });
  }
  function push() {
    const upstream = summary()?.upstream;
    void props.run(t("Pushing…"), async () => {
      const result = await commands.gitPush(
        repo(),
        upstream ? null : true,
        workspace(),
      );
      if (!upstream) return t("Published to {0}/{1}", [result.remote, result.branch]);
      return result.pushed ? t("Pushed to {0}", [upstream]) : t("Nothing to push");
    });
  }
  function refresh() {
    const session = token();
    if (!session) return;
    void props.run(t("Refreshing…"), async () => {
      await commands.scmRefresh(topics.repoId, "auto", session);
    });
  }

  function reportOpenError(error: unknown) {
    if (active) props.reportFeedback({ kind: "error", text: String(error) });
  }

  function openDiff(file: GitChangedFile_Serialize, staged: boolean) {
    editDraft({ selected: file.path });
    void Promise.resolve(
      panel().onOpenDiff({
        kind: "gitDiff",
        path: file.path,
        repoRoot: repo(),
        mode: staged ? "+" : "-",
        originalPath: file.originalPath,
        pin: false,
      }),
    ).catch(reportOpenError);
  }

  const status = createMemo<Feedback | undefined>(() => {
    const local = feedback();
    if (local?.kind === "error") return local;
    const remoteError = summary()?.lastRemoteError;
    return remoteError ? { kind: "error", text: remoteError } : local;
  });

  return (
    <>
      <header class="flex h-10 shrink-0 items-center gap-1 border-b border-border/40 px-2">
        <div class="flex min-w-0 flex-1 items-center gap-1.5">
          <BranchPicker
            repo={repo()}
            env={workspace()}
            branch={summary()?.branch}
            busy={!!busy()}
            mutate={runMutation}
            onOpen={panel().onNavigateToPath}
          />
          <Show when={summary()?.isDetached}>
            <span class="rounded bg-muted/55 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              
              {t("detached")}
            </span>
          </Show>
        </div>
        <DropdownMenu
          label={t("Git actions")}
          align="end"
          class="w-56"
          trigger={(trigger) => (
            <Button
              id={trigger.triggerId}
              size="icon-sm"
              variant="ghost"
              class="size-7 text-muted-foreground hover:text-foreground"
              aria-label={t("Git actions")}
              title={t("Git actions")}
              aria-haspopup="menu"
              aria-expanded={trigger.open() ? "true" : "false"}
              aria-controls={trigger.open() ? trigger.id : undefined}
              onClick={trigger.toggle}
              onKeyDown={trigger.onKeyDown}
            >
              <Icon icon={MoreHorizontalIcon} size={15} strokeWidth={1.75} />
            </Button>
          )}
        >
          {() => (
            <>
              <MenuItem
                disabled={!!busy() || !hasUpstream()}
                onSelect={fetchRemote}
              >
                <Icon icon={FolderCloudIcon} strokeWidth={1.75} />
                
                {t("Fetch")}
              </MenuItem>
              <MenuItem disabled={!canPull()} onSelect={pull}>
                <Icon icon={ArrowDown02Icon} strokeWidth={1.75} />
                
                {t("Pull")}
              </MenuItem>
              <Show
                when={hasUpstream()}
                fallback={
                  <MenuItem
                    disabled={!!busy() || !!summary()?.isDetached}
                    onSelect={push}
                  >
                    <Icon icon={ArrowUp02Icon} strokeWidth={1.75} />
                    
                    {t("Publish branch")}
                  </MenuItem>
                }
              >
                <MenuItem disabled={!canPush()} onSelect={push}>
                  <Icon icon={ArrowUp02Icon} strokeWidth={1.75} />
                  
                  {t("Push")}
                </MenuItem>
              </Show>
              <MenuSeparator />
              <MenuItem
                kind="checkbox"
                checked={amend()}
                disabled={!!busy()}
                onSelect={() => editDraft({ amend: !amend() })}
              >
                <Icon icon={PencilEdit02Icon} strokeWidth={1.75} />
                
                {t("Amend last commit")}
              </MenuItem>
              <MenuItem disabled={!!busy() || !token()} onSelect={refresh}>
                <Icon icon={Refresh01Icon} strokeWidth={1.75} />
                
                {t("Refresh")}
              </MenuItem>
              <Show when={panel().fixed && panel().onFollowRepositoryContext}>
                {(follow) => (
                  <MenuItem onSelect={() => follow()()}>
                    <Icon icon={PinOffIcon} strokeWidth={1.75} />
                    
                    {t("Follow the active tab")}
                  </MenuItem>
                )}
              </Show>
              <Show when={!panel().fixed && panel().onPinRepository}>
                {(pin) => (
                  <MenuItem onSelect={() => pin()(repo())}>
                    <Icon icon={PinIcon} strokeWidth={1.75} />
                    
                    {t("Pin repository")}
                  </MenuItem>
                )}
              </Show>
            </>
          )}
        </DropdownMenu>
      </header>

      <Switch fallback={<Reading />}>
        <Match when={summary()?.localError}>
          {(error) => (
            <PanelCenter
              title={t("Git did not answer")}
              body={error()}
              onRetry={refresh}
            />
          )}
        </Match>
        <Match when={summary() && !summary()?.isLoading}>
          <div
            ref={(element) => {
              work = element;
            }}
            class="relative flex flex-1 flex-col"
            style={{ "min-height": `${WORK}px` }}
          >
            <Show when={diverged()}>
              <p
                class="mx-2 mt-2 flex h-8 shrink-0 items-center gap-2 rounded-lg bg-amber-500/10 px-2.5 text-xs"
                title={t("Merge or rebase {0} in the terminal", [summary()?.upstream])}
              >
                <Icon
                  icon={GitMergeIcon}
                  size={14}
                  strokeWidth={1.75}
                  class="shrink-0 text-amber-600 dark:text-amber-400"
                />
                <span class="min-w-0 flex-1 truncate">{t("Merge in terminal")}</span>
                <span class="flex shrink-0 gap-1.5 text-[11px] tabular-nums text-muted-foreground">
                  <span>↑{summary()?.ahead}</span>
                  <span>↓{summary()?.behind}</span>
                </span>
              </p>
            </Show>
            <Show when={hasForm()}>
              <div class="mx-2 mt-2 shrink-0 rounded-lg border border-border/60 bg-foreground/[0.03] focus-within:border-ring">
                <Textarea
                  aria-label={t("Commit message")}
                  placeholder={
                    amend() ? t("New message, or keep the old one") : t("Commit message")
                  }
                  value={message()}
                  disabled={!!busy()}
                  class="field-sizing-content max-h-40 min-h-9 resize-none rounded-lg border-0 bg-transparent px-2.5 pt-2.5 pb-1 text-xs md:text-xs leading-snug shadow-none focus-visible:ring-0 dark:bg-transparent"
                  onInput={(event) =>
                    editDraft({ message: event.currentTarget.value })
                  }
                  onKeyDown={(event) => {
                    if (!(event.metaKey || event.ctrlKey) || event.isComposing)
                      return;
                    if (event.key === "Enter" && canCommit()) {
                      event.preventDefault();
                      commit();
                    } else if (
                      event.key.toLowerCase() === "g" &&
                      canGenerate()
                    ) {
                      event.preventDefault();
                      generateCommitMessage();
                    }
                  }}
                />
                <div class="flex items-center gap-1.5 p-1.5 pt-0">
                  <ScmTooltip
                    label={generateHint()}
                    side="left"
                    size="icon-xs"
                    variant="ghost"
                    type="button"
                    aria-label={t("Generate commit message")}
                    disabled={!canGenerate()}
                    onClick={generateCommitMessage}
                    class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                  >
                    <Show
                      when={busy() === t("Generating commit message…")}
                      fallback={
                        <Icon
                          icon={AiContentGenerator02Icon}
                          size={14}
                          strokeWidth={1.75}
                        />
                      }
                    >
                      <Spinner class="size-3" />
                    </Show>
                  </ScmTooltip>
                  <span class="flex-1" />
                  <Show when={behind()}>
                    <Remote
                      main={false}
                      label={t("Pull")}
                      count={summary()?.behind}
                      icon={ArrowDown02Icon}
                      disabled={!!busy()}
                      onClick={pull}
                    />
                  </Show>
                  <Show when={ahead()}>
                    <Remote
                      main={false}
                      label={t("Push")}
                      count={summary()?.ahead}
                      icon={ArrowUp02Icon}
                      disabled={!!busy()}
                      onClick={push}
                    />
                  </Show>
                  <ScmTooltip
                    label={commitHint()}
                    side="top"
                    variant={canCommit() ? "default" : "secondary"}
                    type="button"
                    size="xs"
                    class="h-7 px-2.5 text-xs font-medium tabular-nums"
                    disabled={!canCommit()}
                    onClick={commit}
                  >
                    {amend() ? t("Amend") : summary()?.stagedCount || !files().length ? t("Commit") : t("Commit all {0}", [files().length])}
                  </ScmTooltip>
                </div>
              </div>
            </Show>
            <Show when={summary()?.truncated}>
              <p class="shrink-0 px-3.5 pt-2 text-[11px] text-muted-foreground">
                
                {t("Showing a limited set of changed files.")}
              </p>
            </Show>
            <Show
              when={files().length}
              fallback={
                <div class="flex min-h-0 flex-1 flex-col [&>div]:py-3">
                  <EmptyState
                    icon={Tick02Icon}
                    title={t("No changes")}
                    text={upToDate() ? t("Up to date") : undefined}
                  >
                    <Show
                      when={
                        !hasForm() && (behind() || ahead() || unpublished())
                      }
                    >
                      <Remote
                        main
                        label={
                          behind() ? t("Pull") : ahead() ? t("Push") : t("Publish branch")
                        }
                        count={
                          behind()
                            ? summary()?.behind
                            : ahead()
                              ? summary()?.ahead
                              : undefined
                        }
                        icon={behind() ? ArrowDown02Icon : ArrowUp02Icon}
                        disabled={!!busy()}
                        onClick={() => (behind() ? pull() : push())}
                      />
                    </Show>
                  </EmptyState>
                </div>
              }
            >
              <ChangedFiles
                repoRoot={repo()}
                workspace={workspace()}
                files={files()}
                added={summary()?.added}
                removed={summary()?.removed}
                onReview={panel().onReview}
                selected={selected()}
                busy={!!busy()}
                truncated={!!summary()?.truncated}
                onStage={stage}
                onRefresh={refresh}
                onDiscard={(files) => setDiscard(files)}
                onOpen={openDiff}
                onHunks={setHunkTarget}
                onOpenFile={panel().onOpenFile}
                onError={reportOpenError}
              />
            </Show>
            {/* Lies over the last row, so nothing moves under the pointer. */}
            <Show when={busy() || status()}>
              <div
                class={[
                  "flex shrink-0 items-start gap-1.5 bg-background px-3.5 py-2 text-[11px]",
                  status()?.kind !== "error" &&
                    "pointer-events-none absolute inset-x-0 bottom-0",
                  // Most actions are over before anybody has to read about them.
                  busy() &&
                    "animate-in fade-in-0 fill-mode-backwards delay-200 duration-150",
                ]}
              >
                <Show
                  when={busy()}
                  fallback={
                    <Show when={status()}>
                      {(item) => (
                        <div
                          role={item().kind === "error" ? "alert" : "status"}
                          class={[
                            "min-w-0 [overflow-wrap:anywhere]",
                            item().kind === "error"
                              ? "text-destructive"
                              : "text-muted-foreground",
                            item() === feedback() &&
                              "motion-safe:animate-out motion-safe:fade-out-0 motion-safe:fill-mode-forwards motion-safe:delay-[3600ms] motion-safe:duration-300",
                          ]}
                        >
                          {item().text}
                        </div>
                      )}
                    </Show>
                  }
                >
                  {(activity) => (
                    <div
                      role="status"
                      class="flex items-center gap-1.5 text-muted-foreground"
                    >
                      <Spinner class="size-3" />
                      {activity()}
                    </div>
                  )}
                </Show>
              </div>
            </Show>
          </div>
          <PullSection
            folder={repo()}
            env={workspace()}
            shown={!!panel().visible}
          />
          <RecentCommits
            repo={repo()}
            env={workspace()}
            version={[
              summary()?.branch,
              summary()?.ahead,
              summary()?.behind,
              summary()?.changedCount,
              summary()?.stagedCount,
            ].join()}
            ahead={hasUpstream() ? (summary()?.ahead ?? 0) : 0}
            upstream={summary()?.upstream}
            spare={() => (work ? Math.max(0, work.offsetHeight - WORK) : 0)}
            onOpen={(tab) =>
              void Promise.resolve(panel().onOpenDiff(tab)).catch(
                reportOpenError,
              )
            }
            onHistory={
              panel().onOpenHistory &&
              (() =>
                void Promise.resolve(panel().onOpenHistory?.()).catch(
                  reportOpenError,
                ))
            }
          />
        </Match>
      </Switch>

      <Show when={discard()} keyed>
        {(files) => (
          <AlertDialog
            title={t("Discard changes?")}
            description={
              files.length === 1 ? t("Discard changes in “{0}”? This cannot be undone.", [files[0].path]) : t("Discard unstaged changes in {0} files? This cannot be undone.", [files.length])
            }
            onDismiss={() => setDiscard(undefined)}
          >
            <div class="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                data-dialog-initial-focus
                onClick={() => setDiscard(undefined)}
              >
                
                {t("Cancel")}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => confirmDiscard(files)}
              >
                
                {t("Discard")}
              </Button>
            </div>
          </AlertDialog>
        )}
      </Show>
      <Show when={hunkTarget()} keyed>
        {(target) => (
          <HunkDialog
            repoRoot={repo()}
            workspace={workspace()}
            target={target}
            onDismiss={() => setHunkTarget(undefined)}
          />
        )}
      </Show>
    </>
  );
}
