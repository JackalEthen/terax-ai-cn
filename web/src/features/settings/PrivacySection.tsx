import { IS_LINUX } from "@/core/platform";
import { Button } from "@/ui/button";
import { FactRow, SectionHeader, SettingGroup, SettingRow } from "./form";
import { useNavigate } from "./navigation";
import { ToggleRow } from "./preferences/controls";
import { t } from "@/i18n";

export function PrivacySection() {
  const navigate = useNavigate();
  return (
    <div class="flex flex-col gap-6">
      <SectionHeader
        title={t("Privacy")}
        description={t("No account and no telemetry.")}
      />
      <SettingGroup title={t("Sessions")}>
        <ToggleRow field="showExternalSessions" />
        <FactRow
          setting="privacy.reads"
          description={t("Title, folder, branch and time of each session, while the Agents list is open. It stays on this computer.")}
        />
      </SettingGroup>
      <SettingGroup title={t("Keys and network")}>
        <SettingRow
          setting="privacy.keys"
          description={
            IS_LINUX ? t("In a file only you can read.") : t("In the keychain of your system.")
          }
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("models", "models.providers")}
          >
            
            {t("Open keys")}
          </Button>
        </SettingRow>
        <FactRow
          setting="privacy.network"
          description={t("Terax itself only checks for updates. Ask Terax, code completion and voice send to the provider you chose. Agents talk to their own services.")}
        />
      </SettingGroup>
    </div>
  );
}
