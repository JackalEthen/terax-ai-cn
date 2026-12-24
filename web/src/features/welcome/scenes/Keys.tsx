import type { SettingsSnapshot, ShortcutId } from "@/core/commands";
import { useTopic } from "@/core/state";
import {
  holdShortcuts,
  installShortcuts,
  shortcutLabel,
} from "@/features/shortcuts";
import { Icon } from "@/ui/Icon";
import { Kbd, KbdGroup } from "@/ui/kbd";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { createSignal, For, onCleanup, Show } from "solid-js";
import { t } from "@/i18n";

const KEYS: [id: ShortcutId, name: string][] = [
  ["commandPalette.open", t("Find anything")],
  ["agents.focus", t("Go to agents")],
  ["agent.focusAttention", t("Go to who needs you")],
  ["review.toggle", t("Review changes")],
  ["voice.toggle", t("Speak")],
];

/** The real keys of this person. Here they only light up. */
export function KeysScene() {
  const settings = useTopic("settings") as { value?: SettingsSnapshot };
  const [pressed, setPressed] = createSignal<readonly string[]>([]);
  const user = () => settings.value?.shortcuts;
  onCleanup(holdShortcuts());
  installShortcuts({
    always: true,
    user,
    handlers: () =>
      Object.fromEntries(
        KEYS.map(([id]) => [
          id,
          () => setPressed((all) => [...new Set([...all, id])]),
        ]),
      ),
  });
  return (
    <ul class="wl-keys">
      <For each={KEYS}>
        {([id, name]) => (
          <Show when={shortcutLabel(id, user())}>
            {(label) => (
              <li data-pressed={pressed().includes(id) ? "" : undefined}>
                <span>{name}</span>
                <Show when={pressed().includes(id)}>
                  <Icon icon={Tick02Icon} size={15} strokeWidth={2} />
                </Show>
                <KbdGroup>
                  <For each={label().split(" ")}>
                    {(key) => <Kbd>{key}</Kbd>}
                  </For>
                </KbdGroup>
              </li>
            )}
          </Show>
        )}
      </For>
    </ul>
  );
}
