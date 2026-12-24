import { commands } from "@/core/commands";
import type { LspPreset } from "@/core/lspPresets";
import { serverForLanguage } from "@/core/lspPresets";
import { writeClipboardText } from "@/core/textClipboard";
import { Icon } from "@/ui/Icon";
import { Popover } from "@/ui/Popover";
import { toast } from "@/ui/toast";
import {
  Cancel01Icon,
  Copy01Icon,
  Loading03Icon,
  RefreshIcon,
  SourceCodeIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  createEffect,
  createMemo,
  createSignal,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { useLspRuntime } from "./editorLsp";
import catalogue from "virtual:terax-editor-language-catalog";
import { t } from "@/i18n";

const PILL_CLASS =
  "terax-pill-in ml-1.5 flex h-6 shrink-0 cursor-pointer [&_button]:cursor-pointer items-center gap-1 rounded-full border border-border/50 bg-accent/50 px-2 text-[10.5px] font-medium text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground";
const ACTION_CLASS =
  "flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground";

function languageId(path: string | null) {
  if (!path) return null;
  const basename = path.toLowerCase().split(/[\\/]/).at(-1) ?? "";
  const extension = basename.slice(basename.lastIndexOf(".") + 1);
  const firstDot = basename.indexOf(".", basename.startsWith(".") ? 1 : 0);
  const prefix = firstDot < 0 ? undefined : basename.slice(0, firstDot);
  const language =
    catalogue.find((item) => item.filenames?.includes(basename)) ??
    catalogue.find((item) => item.extensions.includes(extension)) ??
    catalogue.find((item) => prefix && item.filenames?.includes(prefix));
  return (
    language?.extensions[0] || path.toLowerCase().split(".").at(-1) || null
  );
}

function report(label: string, error: unknown) {
  toast.error(label, { description: String(error) });
}

function activate(preset: LspPreset, value: "enabled" | "dismissed") {
  void commands
    .settingsSetLspActivation(preset.id, value)
    .catch((error) =>
      report(t("Could not update language server settings"), error),
    );
}

function DismissButton(props: { preset: LspPreset }) {
  return (
    <button
      type="button"
      class="rounded-full p-0.5 hover:bg-foreground/10"
      onClick={() => activate(props.preset, "dismissed")}
      title={t("Dismiss (you can re-enable from Settings)")}
      aria-label={t("Dismiss language server hint")}
    >
      <Icon icon={Cancel01Icon} size={9} strokeWidth={2.2} />
    </button>
  );
}

function InstallPill(props: {
  preset: LspPreset;
  recheck: () => Promise<string | null>;
}) {
  const [copied, setCopied] = createSignal(false);
  const [checking, setChecking] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  onCleanup(() => {
    disposed = true;
    clearTimeout(timer);
  });

  async function copy(command: string) {
    try {
      await writeClipboardText(command);
      if (disposed) return;
      setCopied(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      if (!disposed) report(t("Could not copy command"), error);
    }
  }

  function recheck() {
    setChecking(true);
    void props
      .recheck()
      .catch((error: unknown) =>
        report(t("Could not check language server"), error),
      )
      .finally(() => setChecking(false));
  }

  return (
    <Popover
      label={t("{0} language server", [props.preset.name])}
      side="top"
      class="w-80 p-3 text-xs [&_button]:cursor-pointer"
      trigger={({ id, open, toggle }) => (
        <span class={PILL_CLASS}>
          <button
            type="button"
            class="flex items-center gap-1"
            aria-expanded={open() ? "true" : "false"}
            aria-controls={open() ? id : undefined}
            onClick={toggle}
          >
            <Icon icon={SourceCodeIcon} size={11} strokeWidth={2} />
            <span>{t("Install")} {props.preset.name}  {t("LSP")}</span>
          </button>
          <DismissButton preset={props.preset} />
        </span>
      )}
    >
      {() => (
        <>
          <div class="mb-2 font-medium text-foreground">
            {props.preset.name}  {t("language server")}
          </div>
          <p class="mb-2 text-muted-foreground">
            
            {t("Terax found no")}{" "}
            <code class="text-foreground">{props.preset.command}</code>  {t("on your PATH. Install it, then check again:")}
          </p>
          <Show when={props.preset.install}>
            {(install) => (
              <div class="mb-2 flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-1.5 font-mono text-[11px]">
                <span class="min-w-0 flex-1 truncate select-text">
                  {install().command}
                </span>
                <button
                  type="button"
                  class="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  onClick={() => copy(install().command)}
                  title={t("Copy command")}
                  aria-label={t("Copy command")}
                >
                  <Icon
                    icon={copied() ? Tick02Icon : Copy01Icon}
                    size={12}
                    strokeWidth={2}
                  />
                </button>
              </div>
            )}
          </Show>
          <div class="flex items-center justify-between">
            <Show when={props.preset.install} fallback={<span />}>
              {(install) => (
                <button
                  type="button"
                  class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  onClick={() =>
                    void openUrl(install().docsUrl).catch((error) =>
                      report(t("Could not open documentation"), error),
                    )
                  }
                >
                  
                  {t("Documentation")}
                </button>
              )}
            </Show>
            <button
              type="button"
              class="rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              onClick={recheck}
              disabled={checking()}
            >
              {checking() ? t("Checking...") : t("Check again")}
            </button>
          </div>
        </>
      )}
    </Popover>
  );
}

function ServerPill(props: {
  preset: LspPreset;
  starting?: boolean;
  failure?: string;
  restart: () => void;
}) {
  const title = () =>
    props.failure
      ? t("Language server stopped")
      : props.starting
        ? t("Language server starting")
        : t("Language server active");
  return (
    <Popover
      label={t("{0} language server", [props.preset.name])}
      side="top"
      class={`${props.failure ? "w-72" : "w-64"} p-3 text-xs [&_button]:cursor-pointer`}
      trigger={({ id, open, toggle }) => (
        <button
          type="button"
          class={PILL_CLASS}
          title={title()}
          aria-expanded={open() ? "true" : "false"}
          aria-controls={open() ? id : undefined}
          onClick={toggle}
        >
          <Show
            when={props.starting}
            fallback={
              <span
                class={[
                  "size-1.5 rounded-full",
                  props.failure ? "bg-destructive" : "bg-emerald-500",
                ]}
              />
            }
          >
            <Icon
              icon={Loading03Icon}
              size={11}
              strokeWidth={2}
              class="animate-spin"
            />
          </Show>
          <span>{props.preset.name}  {t("LSP")}</span>
        </button>
      )}
    >
      {(close) => (
        <>
          <div class="mb-1 font-medium text-foreground">
            {props.preset.name}  {t("language server")}{props.failure ? ` ${t("stopped")}` : ""}
          </div>
          <p class="mb-2 text-muted-foreground">
            <Show
              when={props.failure}
              fallback={
                <>
                  <code class="text-foreground">{props.preset.command}</code>{" "}
                  {props.starting ? t("is starting") : t("is running")}  {t("for this workspace.")}
                </>
              }
            >
              {props.failure}
            </Show>
          </p>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class={ACTION_CLASS}
              onClick={() => {
                close();
                props.restart();
              }}
            >
              <Icon icon={RefreshIcon} size={11} strokeWidth={1.9} />
              
              {t("Restart")}
            </button>
            <button
              type="button"
              class={ACTION_CLASS}
              onClick={() => activate(props.preset, "dismissed")}
            >
              
              {t("Disable")}
            </button>
          </div>
        </>
      )}
    </Popover>
  );
}

export function LspStatusPill(props: { filePath: string | null }) {
  const runtime = useLspRuntime();
  const preset = createMemo(() => {
    if (!runtime?.isLocal()) return null;
    const prefs = runtime.preferences();
    return serverForLanguage(
      languageId(props.filePath),
      prefs.lspCustomServers,
      prefs.lspActivation,
    );
  });
  const activation = () => {
    const selected = preset();
    return selected && runtime?.preferences().lspActivation[selected.id];
  };

  createEffect(
    () => (activation() === undefined ? preset()?.command : undefined),
    (command) => {
      if (command) void runtime?.detect(command);
    },
  );

  const restart = (id: string) => {
    void runtime
      ?.load()
      .then((service) => service.restartPresetSessions(id))
      .catch((error) => report(t("Could not restart language server"), error));
  };

  return (
    <Show when={runtime && preset()} keyed>
      {(selected) => {
        const detected = () => runtime?.status.detected[selected.command];
        const session = () =>
          Object.values(runtime?.status.sessions ?? {}).find(
            (session) => session.presetId === selected.id,
          );
        const failure = () => runtime?.status.failures[selected.id];
        return (
          <Switch>
            <Match when={activation() === undefined && detected()}>
              <span class={PILL_CLASS}>
                <button
                  type="button"
                  class="flex items-center gap-1"
                  onClick={() => activate(selected, "enabled")}
                  title={t("Start {0} for this workspace", [selected.command])}
                >
                  <Icon icon={SourceCodeIcon} size={11} strokeWidth={2} />
                  <span>{t("Enable")} {selected.name}  {t("LSP")}</span>
                </button>
                <DismissButton preset={selected} />
              </span>
            </Match>
            <Match when={activation() === undefined && detected() === null}>
              <InstallPill
                preset={selected}
                recheck={() =>
                  runtime?.detect(selected.command, true) ??
                  Promise.resolve(null)
                }
              />
            </Match>
            <Match
              when={activation() === "enabled" && (session() || failure())}
            >
              <ServerPill
                preset={selected}
                starting={session()?.status === "starting"}
                failure={session() ? undefined : failure()}
                restart={() => restart(selected.id)}
              />
            </Match>
          </Switch>
        );
      }}
    </Show>
  );
}
