import {
  commands,
  type ManualUpdateInfo,
  type UpdaterSnapshot_Serialize,
} from "@/core/commands";
import { errorText } from "@/core/errorText";
import { formatBytes } from "@/core/formatBytes";
import { lossLines } from "@/core/losses";
import { useTopic } from "@/core/state";
import { writeClipboardText } from "@/core/textClipboard";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { toast } from "@/ui/toast";
import { Progress } from "@/ui/progress";
import { openUrl } from "@tauri-apps/plugin-opener";
import { arch } from "@tauri-apps/plugin-os";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { t } from "@/i18n";

const distros = [
  { key: "arch", label: t("Arch") },
  { key: "debian", label: t("Debian / Ubuntu") },
  { key: "fedora", label: t("Fedora / RHEL") },
] as const;
type Distro = (typeof distros)[number]["key"];

const NATIVE_ARCH = (() => {
  try {
    return arch();
  } catch {
    return "";
  }
})();

export function distroCommand(
  distro: Distro,
  version: string,
  nativeArch: string,
): string {
  const arm = nativeArch === "aarch64";
  const debArch = arm ? "arm64" : "amd64";
  const rpmArch = arm ? "aarch64" : "x86_64";
  switch (distro) {
    case "arch":
      return t("yay -S terax-bin");
    case "debian":
      return t("sudo apt install ./Terax_{0}_{1}.deb", [version, debArch]);
    case "fedora":
      return t("sudo dnf install ./Terax-{0}-1.{1}.rpm", [version, rpmArch]);
  }
}

/** Release notes are markdown. As plain text they keep their lines and lose their marks. */
export function plainNotes(body: string): string {
  return body
    .replace(/\r\n?/g, "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6} +/gm, "")
    .replace(/^( *)[-*] +/gm, "$1• ")
    .replace(/\*\*|`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const failed = (title: string) => (error: unknown) =>
  toast.error(title, { description: errorText(error) });

const WAITING = "update-waiting";

/** The update waits for work in progress, so it must not cover the window. */
function sayWaiting(topic: { value?: UpdaterSnapshot_Serialize }) {
  const losses = createMemo(() => {
    const status = topic.value?.status;
    return status?.kind === "waiting" ? status.losses : undefined;
  });
  let shown = false;
  const hide = () => {
    if (!shown) return;
    shown = false;
    toast.dismiss(WAITING);
  };
  const later = () => {
    if (!shown) return;
    shown = false;
    void commands.updaterDismiss().catch(console.error);
  };
  createEffect(losses, (losses) => {
    if (!losses) return hide();
    shown = true;
    toast.message(t("The update is ready"), {
      id: WAITING,
      duration: Number.POSITIVE_INFINITY,
      description: losses.length ? t("Terax restarts when this is done: {0}.", [lossLines(losses).join(". ")]) : t("Everything is done. Terax restarts in a few seconds."),
      cancel: { label: t("Later"), onClick: later },
      action: {
        label: t("Restart now"),
        onClick: () => {
          shown = false;
          void commands
            .updaterRestartNow()
            .catch(failed(t("Could not install the update")));
        },
      },
      onDismiss: later,
    });
  });
  onCleanup(hide);
}

export function UpdaterNotice() {
  const topic = useTopic("updater") as { value?: UpdaterSnapshot_Serialize };
  sayWaiting(topic);
  const status = createMemo(() => {
    const status = topic.value?.status;
    switch (status?.kind) {
      case "available":
      case "manual-available":
      case "downloading":
      case "ready":
        return status;
    }
  });
  let installing = false;
  createEffect(
    () => topic.value?.status,
    (status) => {
      if (installing && status?.kind === "error")
        failed(t("Could not install the update"))(status.message);
      installing = /^(downloading|waiting|ready)$/.test(status?.kind ?? "");
    },
  );
  const [submitting, setSubmitting] = createSignal(false);
  const canDismiss = () => {
    const kind = status()?.kind;
    return (
      !submitting() && (kind === "available" || kind === "manual-available")
    );
  };
  const dismiss = () => {
    if (canDismiss()) void commands.updaterDismiss().catch(console.error);
  };
  const install = () => {
    if (submitting() || status()?.kind !== "available") return;
    setSubmitting(true);
    void commands
      .updaterDownloadAndInstall()
      .catch(failed(t("Could not install the update")))
      .finally(() => setSubmitting(false));
  };
  const title = () => {
    const update = status();
    switch (update?.kind) {
      case "available":
        return t("Terax v{0} is available", [update.update.version]);
      case "manual-available":
        return t("Terax v{0} is available", [update.info.version]);
      case "downloading":
        return t("Downloading update…");
      case "ready":
        return t("Installing update…");
      default:
        return "";
    }
  };
  const available = () => {
    const update = status();
    return update?.kind === "available" ? update.update : undefined;
  };
  const manual = () => {
    const update = status();
    return update?.kind === "manual-available" ? update.info : undefined;
  };
  const download = () => {
    const update = status();
    return update?.kind === "downloading" ? update : undefined;
  };

  return (
    <Show when={status()}>
      <Dialog
        wide
        title={title()}
        onDismiss={dismiss}
        showCloseButton={canDismiss()}
      >
        <Switch>
          <Match when={available()}>
            {(update) => (
              <>
                <p class="max-h-60 overflow-y-auto whitespace-pre-line text-sm text-muted-foreground">
                  {plainNotes(update().body ?? "") || t("A new version is ready to install.")}
                </p>
                <div class="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={dismiss}
                    disabled={submitting()}
                  >
                    
                    {t("Later")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={install}
                    disabled={submitting()}
                  >
                    
                    {t("Install and restart")}
                  </Button>
                </div>
              </>
            )}
          </Match>
          <Match when={manual()}>
            {(info) => <ManualUpdate info={info()} onDismiss={dismiss} />}
          </Match>
          <Match when={download()}>
            {(progress) => (
              <DownloadProgress
                downloaded={progress().downloaded ?? 0}
                total={progress().contentLength}
              />
            )}
          </Match>
          <Match when={status()?.kind === "ready"}>
            <p aria-live="polite" class="text-sm text-muted-foreground">
              
              {t("Terax restarts by itself when this is done.")}
            </p>
          </Match>
        </Switch>
      </Dialog>
    </Show>
  );
}

function DownloadProgress(props: { downloaded: number; total: number | null }) {
  const percent = () =>
    props.total ? Math.min(100, (props.downloaded / props.total) * 100) : null;
  return (
    <>
      <p class="text-sm text-muted-foreground">
        {percent() == null
          ? formatBytes(props.downloaded)
          : `${formatBytes(props.downloaded)} of ${formatBytes(props.total ?? 0)}`}
      </p>
      <Progress
        aria-label={t("Download progress")}
        value={percent()}
        class={percent() == null ? "mt-2 animate-pulse" : "mt-2"}
      />
    </>
  );
}

function ManualUpdate(props: {
  info: ManualUpdateInfo;
  onDismiss: () => void;
}) {
  const [distro, setDistro] = createSignal<Distro>("arch");
  const [copied, setCopied] = createSignal(false);
  const command = () =>
    distroCommand(distro(), props.info.version, NATIVE_ARCH);
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let active = true;
  onCleanup(() => {
    clearTimeout(timeout);
    active = false;
  });
  const copy = async () => {
    try {
      const text = command();
      await writeClipboardText(text);
      if (!active || command() !== text) return;
      clearTimeout(timeout);
      setCopied(true);
      timeout = setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      failed(t("Could not copy the command"))(error);
    }
  };

  return (
    <>
      <p class="text-sm text-muted-foreground">
        
        {t("You're on v")}{props.info.currentVersion}{t(". Run the command for your system, or download the package.")}
      </p>
      <div class="mt-2 flex flex-col gap-2">
        <fieldset class="flex gap-1 rounded-md bg-muted/40 p-1">
          <legend class="sr-only">{t("Linux distribution")}</legend>
          <For each={distros}>
            {(option) => (
              <button
                type="button"
                aria-pressed={distro() === option.key ? "true" : "false"}
                onClick={() => {
                  setDistro(option.key);
                  setCopied(false);
                }}
                class={`flex-1 rounded px-2 py-1 text-[11px] transition-colors ${distro() === option.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {option.label}
              </button>
            )}
          </For>
        </fieldset>
        <div class="flex items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-2 font-mono text-[12px]">
          <span class="flex-1 select-all">$ {command()}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="h-7 px-2 text-[11px]"
            onClick={() => void copy()}
          >
            {copied() ? t("Copied") : t("Copy")}
          </Button>
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => props.onDismiss()}
        >
          
          {t("Later")}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() =>
            void openUrl(props.info.releaseUrl).catch(
              failed(t("Could not open the browser")),
            )
          }
        >
          
          {t("Download package")}
        </Button>
      </div>
    </>
  );
}
