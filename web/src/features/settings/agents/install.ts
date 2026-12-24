import { IS_WINDOWS } from "@/core/platform";
import { t } from "@/i18n";

/** The commands of the agents' own documentation. */
export const INSTALL = {
  claude: {
    install: IS_WINDOWS
      ? t("irm https://claude.ai/install.ps1 | iex")
      : t("curl -fsSL https://claude.ai/install.sh | bash"),
    update: t("claude update"),
    docs: "https://code.claude.com/docs/en/setup",
  },
  codex: {
    install: IS_WINDOWS
      ? t("npm install -g @openai/codex")
      : t("curl -fsSL https://chatgpt.com/codex/install.sh | sh"),
    update: IS_WINDOWS
      ? t("npm install -g @openai/codex@latest")
      : t("curl -fsSL https://chatgpt.com/codex/install.sh | sh"),
    docs: "https://learn.chatgpt.com/docs/codex/cli",
  },
} as const;
