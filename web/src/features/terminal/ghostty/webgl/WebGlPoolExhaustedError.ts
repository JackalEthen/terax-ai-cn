import { t } from "@/i18n";
/** More visible panes than WebGL contexts; the pane shows its error and retry state. */
export class WebGlPoolExhaustedError extends Error {
  constructor(readonly limit: number) {
    super(
      t("Too many visible WebGL terminals ({0}). Close a pane and retry, or choose WebGPU in Settings for new terminals.", [limit]),
    );
    this.name = "WebGlPoolExhaustedError";
  }
}
