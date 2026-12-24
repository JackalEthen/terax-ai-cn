import { commands, type WorkspaceCommand_Deserialize } from "@/core/commands";
import { toast } from "@/ui/toast";
import { t } from "@/i18n";

export function workspaceAction(command: WorkspaceCommand_Deserialize) {
  return commands.workspaceCommand(command).catch((error: unknown) => {
    toast.error(t("Workspace action failed"), { description: String(error) });
  });
}
