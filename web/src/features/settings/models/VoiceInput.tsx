import type { SttProvider } from "@/core/commands";
import { IS_MAC } from "@/core/platform";
import {
  STT_PROVIDER_LABELS,
  WHISPERCPP_DEFAULT_BASE_URL,
} from "@/features/chat";
import { Show } from "solid-js";
import { SettingGroup, SettingRow, useSettings } from "../form";
import { SelectRow } from "../preferences/controls";
import { ModelInput } from "./controls";
import { t } from "@/i18n";

const STT_DESCRIPTION: Record<SttProvider, string> = {
  openai: t("Goes to OpenAI, with your key."),
  groq: t("Goes to Groq, with your key."),
  whispercpp: t("Stays on this computer. Needs a running Whisper.cpp server."),
  apple: t("Stays on this Mac."),
};

export function VoiceInput(props: { configured: ReadonlySet<string> }) {
  const settings = useSettings();
  const provider = () => settings.prefs.sttProvider;
  const description = () =>
    (provider() === "openai" || provider() === "groq") &&
    !props.configured.has(provider())
      ? t("No {0} key yet.{1}", [provider() === "groq" ? t("Groq") : t("OpenAI"), IS_MAC ? ` ${t("Until then this Mac listens.")}` : ""])
      : STT_DESCRIPTION[provider()];
  return (
    <SettingGroup title={t("Voice")}>
      <SelectRow
        field="sttProvider"
        class="w-56"
        description={description()}
        choices={(Object.keys(STT_PROVIDER_LABELS) as SttProvider[])
          .filter((id) => id !== "apple" || IS_MAC || id === provider())
          .map((id) => [id, STT_PROVIDER_LABELS[id]] as const)}
      />
      <Show when={settings.prefs.sttProvider === "groq"}>
        <SettingRow setting="groqSttModel">
          <ModelInput
            label={t("Speech model")}
            value={settings.prefs.groqSttModel}
            placeholder="whisper-large-v3-turbo"
            save={(groqSttModel) => settings.update({ groqSttModel })}
            class="h-8 w-56 font-mono text-[12px] md:text-[12px]"
          />
        </SettingRow>
      </Show>
      <Show when={settings.prefs.sttProvider === "whispercpp"}>
        <SettingRow setting="whispercppBaseURL">
          <ModelInput
            label={t("Whisper.cpp address")}
            value={settings.prefs.whispercppBaseURL}
            placeholder={WHISPERCPP_DEFAULT_BASE_URL}
            save={(whispercppBaseURL) => settings.update({ whispercppBaseURL })}
            class="h-8 w-56 font-mono text-[12px] md:text-[12px]"
          />
        </SettingRow>
      </Show>
    </SettingGroup>
  );
}
