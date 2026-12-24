import { isTauri } from "@tauri-apps/api/core";
import { error } from "@tauri-apps/plugin-log";
import { t } from "@/i18n";

function logWindowError(source: string, reason: unknown) {
  const message =
    reason instanceof Error ? (reason.stack ?? reason.message) : String(reason);
  void error(`[webview] ${source}: ${message}`).catch(console.error);
}

export function installWindowErrorLogging() {
  if (!import.meta.env.PROD || !isTauri()) return;
  const onError = (event: ErrorEvent) =>
    logWindowError("error", event.error ?? event.message);
  const onRejection = (event: PromiseRejectionEvent) =>
    logWindowError(t("unhandled rejection"), event.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}
