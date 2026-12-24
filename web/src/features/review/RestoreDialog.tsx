import { commands, type RestorePreview_Serialize } from "@/core/commands";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { Spinner } from "@/ui/spinner";
import { createSignal, For, onSettled, Show, untrack } from "solid-js";
import { clock, refusalText, skippedText, type Turn, who } from "./lib/words";
import { t } from "@/i18n";

type Outcome = Awaited<ReturnType<typeof commands.reviewRestore>>;

const becomes = (status: string) =>
  status === "added"
    ? t("comes back")
    : status === "deleted"
      ? t("goes away")
      : t("changes back");

export function RestoreDialog(props: {
  root: string;
  id: number;
  turn?: Turn;
  onDismiss(): void;
  onDone(outcome: Outcome): void;
}) {
  const [preview, setPreview] = createSignal<RestorePreview_Serialize>();
  const [error, setError] = createSignal<string>();
  const [busy, setBusy] = createSignal(false);
  const to = untrack(() => ({ kind: "beforeTurn", id: props.id }) as const);
  let alive = true;

  async function load() {
    try {
      const preview = await commands.reviewRestorePreview(props.root, to);
      if (alive) setPreview(preview);
    } catch (cause) {
      if (alive) setError(String(cause));
    }
  }
  onSettled(() => {
    void load();
    return () => {
      alive = false;
    };
  });

  async function restore(tree: string) {
    if (busy()) return;
    setBusy(true);
    setError(undefined);
    try {
      const outcome = await commands.reviewRestore(props.root, to, tree);
      if (!alive) return;
      if (outcome.refusal?.kind !== "changed") return props.onDone(outcome);
      setError(t("Files changed while this was open. This list is new."));
      await load();
    } catch (cause) {
      if (alive) setError(String(cause));
    } finally {
      if (alive) setBusy(false);
    }
  }

  const ready = () => {
    const now = preview();
    return now && !now.refusal && now.total > 0 ? now : undefined;
  };

  return (
    <Dialog
      title={t("Go back to before this turn?")}
      description={
        props.turn ? t("Files here become what they were at {0}, before {1} started. That takes back everything since, also your own edits.", [clock(props.turn.startedAt), who(props.turn)]) : undefined
      }
      onDismiss={props.onDismiss}
    >
      <Show
        when={preview() ?? error()}
        fallback={
          <div class="flex h-24 items-center justify-center">
            <Spinner class="size-4 text-muted-foreground" />
          </div>
        }
      >
        <div class="flex min-w-0 flex-col gap-3 text-[13px]">
          <Show when={error()}>
            {(error) => <p class="text-destructive">{error()}</p>}
          </Show>
          <Show when={preview()?.refusal}>
            {(refusal) => <p>{refusalText(refusal())}</p>}
          </Show>
          <Show when={preview()?.total === 0 && !preview()?.refusal}>
            <p>{t("Nothing has changed since. There is nothing to go back to.")}</p>
          </Show>
          <Show when={ready()}>
            {(now) => (
              <>
                <ul class="rv-restore">
                  <For each={now().changes} keyed={(change) => change.path}>
                    {(change) => (
                      <li>
                        <span title={change().path}>{change().path}</span>
                        <em data-status={change().status}>
                          {becomes(change().status)}
                        </em>
                      </li>
                    )}
                  </For>
                  <Show when={now().total > now().changes.length}>
                    <li>
                      
                      {t("and")}{" "}
                      {(now().total - now().changes.length).toLocaleString(
                        "en",
                      )}{" "}
                      
                      {t("more files")}
                    </li>
                  </Show>
                </ul>
                <Show when={now().skipped.length}>
                  <p class="text-muted-foreground">
                    
                    {t("Stays as it is:")}{" "}
                    {now()
                      .skipped.slice(0, 3)
                      .map(
                        ({ path, reason }) => `${path}, ${skippedText(reason)}`,
                      )
                      .join("; ")}
                    {now().skipped.length > 3 ? ` ${t("and {0} more", [now().skipped.length - 3])}` : ""}
                    .
                  </p>
                </Show>
                <Show when={now().headMoved}>
                  <p class="text-muted-foreground">
                    
                    {t("There were commits since. They stay, and these files will show as uncommitted changes.")}
                  </p>
                </Show>
                <p class="text-muted-foreground">
                  
                  {t("Terax keeps what is here now first, so you can bring it back.")}
                </p>
              </>
            )}
          </Show>
        </div>
      </Show>
      <div class="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => props.onDismiss()}>
          {ready() ? t("Cancel") : t("Close")}
        </Button>
        <Show when={ready()}>
          {(now) => (
            <Button
              size="sm"
              variant="destructive"
              disabled={busy()}
              onClick={() => void restore(now().tree)}
            >
              
              {t("Go back")}
            </Button>
          )}
        </Show>
      </div>
    </Dialog>
  );
}
