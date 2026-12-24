import { Button } from "@/ui/button";
import { FileIcon } from "@/ui/FileIcon";
import { Icon } from "@/ui/Icon";
import { Spinner } from "@/ui/spinner";
import {
  ArrowUp02Icon,
  CheckmarkCircle02Icon,
  GitBranchIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { createSignal, For, Match, Show, Switch } from "solid-js";
import { createTimers } from "./play";
import { t } from "@/i18n";

const TITLE = t("Keep the last used address");
const FILES = [
  [t("AddressBook.tsx"), 24, 6],
  ["useAddress.ts", 11, 2],
] as const;
const OLDER = [
  [t("Round each line before the total"), "40m"],
  [t("Cover an expired session"), "2h"],
] as const;

type At = "changes" | "commit" | "checks" | "ready" | "merged";

/** The whole way of one change, a press at a time. */
export function GitScene() {
  const [at, setAt] = createSignal<At>("changes");
  const { after } = createTimers();
  const push = () => {
    setAt("checks");
    after(1900, () => setAt("ready"));
  };
  const pushed = () => ["checks", "ready", "merged"].includes(at());
  return (
    <div class="wl-git">
      <header>
        <Icon icon={GitBranchIcon} size={15} strokeWidth={1.75} />
        <b>{at() === "merged" ? t("main") : "feat/address-book"}</b>
        <Show when={at() === "merged"}>
          <button
            type="button"
            class="wl-icon"
            aria-label={t("Play again")}
            title={t("Play again")}
            onClick={() => setAt("changes")}
          >
            <Icon icon={RefreshIcon} size={14} strokeWidth={1.75} />
          </button>
        </Show>
      </header>
      <Switch>
        <Match when={at() === "changes"}>
          <div class="wl-card">
            <For each={FILES}>
              {([name, added, removed]) => (
                <div class="wl-changed">
                  <FileIcon name={name} />
                  <span>{name}</span>
                  <span class="wl-plus">+{added}</span>
                  <span class="wl-minus">−{removed}</span>
                </div>
              )}
            </For>
            <div class="wl-act">
              <span>{TITLE}</span>
              <Button size="sm" onClick={() => setAt("commit")}>
                
                {t("Commit")}
              </Button>
            </div>
          </div>
        </Match>
        <Match when={at() === "commit"}>
          <div class="wl-card wl-act">
            <span class="text-muted-foreground">{t("No changes")}</span>
            <Button size="sm" onClick={push}>
              <Icon icon={ArrowUp02Icon} size={14} strokeWidth={2} />
              
              {t("Push 1")}
            </Button>
          </div>
        </Match>
        <Match when={pushed()}>
          <div class="wl-card">
            <div class="wl-changed">
              <Icon
                icon={at() === "merged" ? GitMergeIcon : GitPullRequestIcon}
                size={16}
                strokeWidth={1.75}
                class={at() === "merged" ? "wl-merged" : "wl-plus"}
              />
              <span>{TITLE}</span>
              <span class="wl-done">#42</span>
            </div>
            <div class="wl-act" role="status">
              <Switch>
                <Match when={at() === "checks"}>
                  <span class="text-muted-foreground">{t("3 checks running")}</span>
                  <Spinner class="mr-2 size-3.5 text-muted-foreground" />
                </Match>
                <Match when={at() === "ready"}>
                  <Icon
                    icon={CheckmarkCircle02Icon}
                    size={15}
                    strokeWidth={1.75}
                    class="wl-plus"
                  />
                  <span>{t("3 checks passed")}</span>
                  <Button size="sm" onClick={() => setAt("merged")}>
                    
                    {t("Merge")}
                  </Button>
                </Match>
                <Match when={at() === "merged"}>
                  <span class="wl-merged">{t("Merged")}</span>
                </Match>
              </Switch>
            </div>
          </div>
        </Match>
      </Switch>
      <ol class="wl-commits" aria-label={t("Commits")}>
        <Show when={at() !== "changes"}>
          <li data-new={pushed() ? undefined : ""}>
            <span>{TITLE}</span>
            <small>{t("now")}</small>
          </li>
        </Show>
        <For each={OLDER}>
          {([name, age]) => (
            <li>
              <span>{name}</span>
              <small>{age}</small>
            </li>
          )}
        </For>
      </ol>
    </div>
  );
}
