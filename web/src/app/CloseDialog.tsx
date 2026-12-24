import { canOptOutOfClosePrompt, canWaitToQuit } from "@/app/close";
import type { ClosePlan } from "@/core/commands";
import { lossLines } from "@/core/losses";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { AlertDialog } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { createSignal, createUniqueId, For, Show } from "solid-js";
import { t } from "@/i18n";

type TabTitle = { id: number; title: string };
type Props = {
  plan: ClosePlan | null;
  tabs: readonly TabTitle[];
  onConfirm: (optOut: boolean) => Promise<void>;
  onCancel: () => void;
  onQuitWhenDone?: () => void;
};

function describe(plan: ClosePlan, tabs: readonly TabTitle[]) {
  const dirty = plan.dirtyTabIds.length;
  const busy = plan.busyLeafIds.length;
  const target = plan.target.kind;
  const name = tabs.find((tab) => tab.id === plan.dirtyTabIds[0])?.title;
  const file = name ? `"${name}"` : t("This file");
  const unsaved =
    dirty === 1
      ? t("1 file has unsaved changes")
      : t("{0} files have unsaved changes", [dirty]);
  const close = { action: t("Close anyway") };

  if (target === "window") {
    return {
      title: t("Quit Terax?"),
      action: t("Quit anyway"),
      message: plan.losses.length ? t("Quitting now ends this:") : t("This will close the Terax window."),
    };
  }
  if (target === "space") {
    return {
      title: t("Delete space?"),
      action: t("Delete space"),
      message: [
        t("This will remove this space and its tabs."),
        dirty ? t("{0}. Deleting will discard the changes.", [unsaved]) : "",
        busy ? t("Deleting will stop running processes.") : "",
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  if (target === "deletedPaths") {
    return {
      ...close,
      title: t("Unsaved changes"),
      message:
        dirty === 1 ? t("{0} has unsaved changes. The file has been deleted. Close anyway?", [file]) : t("{0}. They have been deleted. Close all anyway?", [unsaved]),
    };
  }
  if (target === "tabsToRight" || target === "otherTabs") {
    const right = target === "tabsToRight";
    const title = right ? t("Close tabs to the right") : t("Close other tabs");
    const busyText =
      busy === 1 ? t("a process is running") : t("{0} processes are running", [busy]);
    const dirtyText =
      dirty === 1
        ? t("1 tab has unsaved changes")
        : t("{0} tabs have unsaved changes", [dirty]);
    const processes = busy === 1 ? "process" : "processes";
    const place = right
      ? busy === 1
        ? t("a tab to the right")
        : t("tabs to the right")
      : busy === 1
        ? t("another tab")
        : t("other tabs");
    const message =
      !dirty && !busy
        ? right
          ? t("Close all tabs to the right?")
          : t("Close all other tabs?")
        : dirty && busy
          ? t("{0} and {1}. Closing will discard the changes and stop the {2}. Close anyway?", [dirtyText, busyText, processes])
          : dirty === 1
            ? t("{0}. Close it anyway?", [name ? t("{0} has unsaved changes", [file]) : dirtyText])
            : dirty
              ? t("{0}. Closing will discard them. Close anyway?", [dirtyText])
              : t("{0} in {1}. Closing will stop {2}. Close anyway?", [busy === 1 ? t("A process is running") : busyText, place, busy === 1 ? "it" : t("them")]);
    return { ...close, title, message };
  }
  if (dirty) {
    return {
      ...close,
      title: t("Unsaved changes"),
      message: t("{0} has unsaved changes. Close anyway?", [file]),
    };
  }
  if (!busy) {
    return {
      ...close,
      title: target === "leaf" ? t("Close pane?") : t("Close tab?"),
      message:
        target === "leaf" ? t("This will close the pane.") : t("This will close the tab."),
    };
  }
  return {
    ...close,
    title: t("Close terminal?"),
    message:
      target === "leaf" ? t("A process is running. Closing this pane will stop it.") : t("A process is running. Closing this tab will stop it."),
  };
}

function Prompt(props: Omit<Props, "plan"> & { plan: ClosePlan }) {
  const [optOut, setOptOut] = createSignal(false);
  const id = createUniqueId();
  const description = () => describe(props.plan, props.tabs);
  const eligible = () => canOptOutOfClosePrompt(props.plan);
  return (
    <AlertDialog
      title={description().title}
      description={description().message}
      onDismiss={props.onCancel}
    >
      <Show when={props.plan.losses.length}>
        <ul class="-mt-3 list-disc pl-5 text-sm break-words">
          <For each={lossLines(props.plan.losses)}>
            {(line) => <li>{line}</li>}
          </For>
        </ul>
      </Show>
      <Show when={eligible()}>
        <div class="-mt-3 flex items-center justify-center gap-2 sm:justify-start">
          <Checkbox id={id} checked={optOut()} onCheckedChange={setOptOut} />
          <Label for={id} class="font-normal text-[12px] text-muted-foreground">
            
            {t("Don't ask again about running processes")}
          </Label>
        </div>
      </Show>
      <div class="flex flex-wrap justify-end gap-2">
        <Button
          data-dialog-initial-focus
          variant="ghost"
          onClick={() => props.onCancel()}
        >
          
          {t("Cancel")}
        </Button>
        <Show when={canWaitToQuit(props.plan) && props.onQuitWhenDone}>
          {(wait) => (
            <Button variant="outline" onClick={() => wait()()}>
              
              {t("Quit when done")}
            </Button>
          )}
        </Show>
        <Button
          variant="destructive"
          onClick={() => void props.onConfirm(eligible() && optOut())}
        >
          {description().action}
        </Button>
      </div>
    </AlertDialog>
  );
}

export function CloseDialog(props: Props) {
  return (
    <Show when={props.plan} keyed>
      {(plan) => (
        <Prompt
          plan={plan}
          tabs={props.tabs}
          onConfirm={props.onConfirm}
          onCancel={props.onCancel}
          onQuitWhenDone={props.onQuitWhenDone}
        />
      )}
    </Show>
  );
}
