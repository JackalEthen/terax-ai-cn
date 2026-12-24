import { commands, type UpdaterSnapshot_Serialize } from "@/core/commands";
import { useTopic } from "@/core/state";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/Icon";
import {
  Alert02Icon,
  GithubIcon,
  Globe02Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { getName, getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { arch, platform } from "@tauri-apps/plugin-os";
import { createSignal, onSettled } from "solid-js";
import { SettingGroup, SettingRow, useSettings } from "./form";
import { showWelcome } from "./showWelcome";
import { t } from "@/i18n";

const REPO_URL = "https://github.com/crynta/terax-ai";
const WEBSITE = "https://terax.app";

const PLATFORM_LABEL: Record<string, string> = {
  macos: "macOS",
  windows: t("Windows"),
  linux: t("Linux"),
  ios: "iOS",
  android: t("Android"),
  freebsd: t("FreeBSD"),
};

export function AboutGroups() {
  const [version, setVersion] = createSignal("");
  const [name, setName] = createSignal(t("Terax"));
  const [build, setBuild] = createSignal("");
  const topic = useTopic("updater") as { value?: UpdaterSnapshot_Serialize };
  const form = useSettings();
  const status = () => topic.value?.status;
  const checkLabel = () => {
    const update = status();
    switch (update?.kind) {
      case "uptodate":
        return t("Check again");
      case "error":
        return t("Try again");
      case "checking":
        return t("Checking");
      case "downloading":
        return t("Downloading");
      case "waiting":
        return t("Restart now");
      case "ready":
        return t("Restart to install");
      case "available":
        return t("Install v{0}", [update.update.version]);
      case "manual-available":
        return t("Update to v{0}", [update.info.version]);
      default:
        return t("Check for updates");
    }
  };
  const errorMessage = () => {
    const update = status();
    return update?.kind === "error"
      ? t("Could not check for updates. {0}", [update.message])
      : undefined;
  };
  const state = () => {
    const update = status();
    const installed = version() ? t("Terax {0}", [version()]) : t("Terax");
    switch (update?.kind) {
      case "uptodate":
        return t("{0} is the newest version.", [installed]);
      case "available":
        return t("{0} is installed. Version {1} is ready.", [installed, update.update.version]);
      case "manual-available":
        return t("{0} is installed. Version {1} is out.", [installed, update.info.version]);
      case "downloading":
        return t("Downloading the new version {0}", [progress() ?? ""]).trim();
      case "waiting":
        return t("The new version is ready. Terax restarts when nothing would be lost.");
      case "ready":
        return t("Restart Terax to finish the update.");
      default:
        return t("{0} is installed.", [installed]);
    }
  };
  const progress = () => {
    const update = status();
    if (update?.kind === "downloading" && update.contentLength)
      return `${Math.min(100, Math.round(((update.downloaded ?? 0) / update.contentLength) * 100))}%`;
  };
  const onUpdateClick = () =>
    form.submit(() => {
      const update = status();
      if (update?.kind === "available")
        return commands.updaterDownloadAndInstall();
      if (update?.kind === "waiting") return commands.updaterRestartNow();
      if (update?.kind === "manual-available")
        return openUrl(update.info.releaseUrl);
      return commands.updaterCheckNow();
    });
  onSettled(() => {
    form.submit(async () => {
      const [version, name] = await Promise.all([getVersion(), getName()]);
      setVersion(version);
      setName(name);
      try {
        const os = platform();
        setBuild(`${PLATFORM_LABEL[os] ?? os} · ${arch()}`);
      } catch {
        setBuild("");
      }
    });
  });
  const link = (label: string, icon: typeof GithubIcon, url: string) => (
    <Button
      variant="ghost"
      size="sm"
      class="text-[12px]"
      onClick={() => form.submit(() => openUrl(url))}
    >
      <Icon icon={icon} size={13} strokeWidth={1.75} />
      {label}
    </Button>
  );
  return (
    <SettingGroup title={t("Updates and about")}>
      <SettingRow
        setting="updates"
        description={state()}
        error={errorMessage()}
      >
        <Button
          size="sm"
          variant={
            status()?.kind === "available" ||
            status()?.kind === "manual-available"
              ? "default"
              : "outline"
          }
          onClick={onUpdateClick}
          disabled={
            !status() ||
            ["checking", "downloading", "ready"].includes(status()?.kind ?? "")
          }
        >
          {checkLabel()}
        </Button>
      </SettingRow>
      <SettingRow
        setting="about"
        label={
          <span class="flex items-center gap-2.5">
            <img src="/logo.png" alt="" class="size-6" draggable={false} />
            {name()}
          </span>
        }
        description={
          <span class="select-text">
            {build() ? `${build()} · v${version()}` : `v${version()}`}  {t("· app.crynta.terax · Apache 2.0")}
          </span>
        }
        below={
          <div class="-ml-3 flex flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              class="text-[12px]"
              onClick={() => form.submit(() => showWelcome("updated"))}
            >
              <Icon icon={SparklesIcon} size={13} strokeWidth={1.75} />
              
              {t("What's new")}
            </Button>
            {link(t("Source code"), GithubIcon, REPO_URL)}
            {link(t("Website"), Globe02Icon, WEBSITE)}
            {link(t("Report a problem"), Alert02Icon, t("{0}/issues/new", [REPO_URL]))}
          </div>
        }
      />
    </SettingGroup>
  );
}
