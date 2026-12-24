import { commands, type ShellInfo } from "@/core/commands";
import { IS_MAC } from "@/core/platform";
import { createSignal, onSettled, Show } from "solid-js";
import { SectionHeader, SettingGroup, SettingRow, useSettings } from "./form";
import { PreferenceInput, SelectRow, ToggleRow } from "./preferences/controls";
import { t } from "@/i18n";

const FONT_SIZES = [10, 12, 13, 14, 15, 16, 18, 20, 22, 24];
const SCROLLBACK = [500, 1000, 2000, 5000, 10000, 25000];
const LETTER_SPACINGS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const SCROLL_SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];

export function TerminalSection() {
  const settings = useSettings();
  const prefs = () => settings.prefs;
  const [shells, setShells] = createSignal<ShellInfo[]>([]);
  onSettled(() => {
    let active = true;
    void commands
      .ptyListShells()
      .then((value) => {
        if (active) setShells(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  });
  const bareShell = () =>
    shells().find((shell) => shell.path === prefs().terminalShell)
      ?.integrated === false;

  return (
    <div class="flex flex-col gap-6">
      <SectionHeader title={t("Terminal")} />
      <SettingGroup title={t("Text")}>
        <SettingRow setting="terminalFontFamily">
          <PreferenceInput
            label={t("Font")}
            value={prefs().terminalFontFamily}
            placeholder={t("Automatic")}
            normalize={(value) => value.trim()}
            onCommit={(terminalFontFamily) =>
              settings.update({ terminalFontFamily })
            }
          />
        </SettingRow>
        <SelectRow
          field="terminalFontSize"
          fallback={14}
          choices={FONT_SIZES.map((size) => [size, `${size} px`] as const)}
        />
        <SelectRow
          field="terminalFontWeight"
          choices={[
            ["normal", t("Normal")],
            ["500", t("Medium")],
            ["600", "Semi-bold"],
            ["bold", t("Bold")],
          ]}
        />
        <SelectRow
          field="terminalLetterSpacing"
          fallback={0}
          choices={LETTER_SPACINGS.map(
            (value) => [value, `${value > 0 ? "+" : ""}${value} px`] as const,
          )}
        />
      </SettingGroup>

      <SettingGroup title={t("Cursor and scrolling")}>
        <SelectRow
          field="terminalCursorStyle"
          choices={[
            ["bar", t("Bar")],
            ["block", t("Block")],
            ["underline", t("Underline")],
          ]}
        />
        <ToggleRow field="terminalCursorBlink" />
        <SelectRow
          field="terminalScrollSpeed"
          fallback={1}
          choices={[
            ...new Set([...SCROLL_SPEEDS, prefs().terminalScrollSpeed ?? 1]),
          ]
            .sort((a, b) => a - b)
            .map((value) => [value, `${value}x`] as const)}
        />
        <SelectRow
          field="terminalScrollback"
          choices={SCROLLBACK.map(
            (lines) => [lines, t("{0} lines", [lines.toLocaleString()])] as const,
          )}
        />
      </SettingGroup>

      <SettingGroup title={t("Shell")}>
        <SelectRow
          field="terminalShell"
          description={
            bareShell() ? t("Terax cannot follow folders or show command blocks in this shell.") : undefined
          }
          choices={[
            ["", t("Automatic")],
            ...shells().map((shell) => [shell.path, shell.name] as const),
          ]}
        />
        <Show when={IS_MAC}>
          <SelectRow
            field="terminalMacOptionAsAlt"
            choices={[
              ["off", t("Off")],
              ["left", t("Left Option")],
              ["right", t("Right Option")],
              ["both", t("Both")],
            ]}
          />
        </Show>
      </SettingGroup>

      <SettingGroup title={t("Rendering and accessibility")}>
        <SelectRow
          field="terminalRenderer"
          choices={[
            ["auto", t("Automatic")],
            ["webgpu", t("WebGPU")],
            ["webgl", t("WebGL")],
          ]}
        />
        <ToggleRow field="terminalScreenReader" />
      </SettingGroup>
    </div>
  );
}
