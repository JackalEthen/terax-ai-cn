import type { EditorTheme } from "@/core/commands";
import { t } from "@/i18n";

type EditorThemeId = Exclude<EditorTheme, "auto">;

export const EDITOR_THEME_MODE: Record<EditorThemeId, "light" | "dark"> = {
  kanagawa: "dark",
  "kanagawa-lotus": "light",
  "kanagawa-dragon": "dark",
  "tokyo-night": "dark",
  "catppuccin-mocha": "dark",
  "catppuccin-latte": "light",
  "rose-pine": "dark",
  "rose-pine-dawn": "light",
  everforest: "dark",
  "everforest-light": "light",
  dracula: "dark",
  "solarized-dark": "dark",
  "solarized-light": "light",
  nord: "dark",
  "gruvbox-dark": "dark",
  atomone: "dark",
  aura: "dark",
  copilot: "dark",
  "github-dark": "dark",
  "github-light": "light",
  "xcode-dark": "dark",
  "xcode-light": "light",
};

export const EDITOR_THEME_LABELS: Record<EditorThemeId, string> = {
  kanagawa: t("Kanagawa Wave"),
  "kanagawa-lotus": t("Kanagawa Lotus"),
  "kanagawa-dragon": t("Kanagawa Dragon"),
  "tokyo-night": t("Tokyo Night"),
  "catppuccin-mocha": t("Catppuccin Mocha"),
  "catppuccin-latte": t("Catppuccin Latte"),
  "rose-pine": t("Rosé Pine"),
  "rose-pine-dawn": t("Rosé Pine Dawn"),
  everforest: t("Everforest Dark"),
  "everforest-light": t("Everforest Light"),
  dracula: t("Dracula"),
  "solarized-dark": t("Solarized Dark"),
  "solarized-light": t("Solarized Light"),
  nord: t("Nord"),
  "gruvbox-dark": t("Gruvbox Dark"),
  atomone: t("Atom One"),
  aura: t("Aura"),
  copilot: t("Copilot"),
  "github-dark": t("GitHub Dark"),
  "github-light": t("GitHub Light"),
  "xcode-dark": t("Xcode Dark"),
  "xcode-light": t("Xcode Light"),
};

export const editorThemes = Object.keys(EDITOR_THEME_LABELS) as EditorThemeId[];
