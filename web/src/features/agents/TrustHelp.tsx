import { t } from "@/i18n";
export function TrustHelp(props: { cwd: string; open(cwd: string): void }) {
  return (
    <>
      
      {t("Run")} <code>{t("claude")}</code>  {t("here to review folder trust. If you accept, exit Claude and retry the task.")}
      <button
        type="button"
        class="agent-more"
        title={props.cwd}
        onClick={() => props.open(props.cwd)}
      >
        
        {t("Open terminal here")}
      </button>
    </>
  );
}
