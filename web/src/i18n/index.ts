import zh from "./zh.json";

export type Language = "en" | "zh-CN";
type Vars = Record<string, unknown> | readonly unknown[];

const STORAGE_KEY = "terax-language";
const CHANNEL_NAME = "terax-language-changed";

function detectLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "zh-CN") return stored;
  } catch {}
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> })
    .env;
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (env?.VITEST || env?.MODE === "test" || proc?.env?.NODE_ENV === "test" || proc?.env?.VITEST) return "en";
  return "zh-CN";
}

const current = detectLanguage();
const messages = zh as Record<string, string>;

export function language(): Language {
  return current;
}

let channel: BroadcastChannel | undefined;
if (typeof BroadcastChannel !== "undefined" && typeof window !== "undefined") {
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => window.location.reload();
  } catch {
    channel = undefined;
  }
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) window.location.reload();
  });
}

export function t(template: string, vars?: Vars): string {
  let text = current === "zh-CN" ? (messages[template] ?? template) : template;
  if (vars) {
    const entries: readonly (readonly [string, unknown])[] = Array.isArray(vars)
      ? vars.map((value, index) => [String(index), value] as const)
      : Object.entries(vars);
    for (const [key, value] of entries) {
      text = text.replaceAll(`{${key}}`, () => String(value));
    }
  }
  return text;
}

export function setLanguage(next: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  channel?.postMessage(next);
  window.location.reload();
}
