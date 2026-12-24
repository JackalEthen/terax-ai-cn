import type { Settings_Serialize } from "@/core/commands";
import { t } from "@/i18n";

export const PAGE_GROUPS = [
  {
    label: t("Terax"),
    pages: [
      "general",
      "terminal",
      "appearance",
      "editor",
      "projects",
      "shortcuts",
      "privacy",
    ],
  },
  { label: t("Coding agents"), pages: ["agents", "notifications"] },
  { label: t("Ask Terax"), pages: ["assistant", "models"] },
] as const;

export type PageId = (typeof PAGE_GROUPS)[number]["pages"][number];

export const PAGES: Record<PageId, { label: string; words: string }> = {
  agents: { label: t("Agents"), words: "claude codex gemini pi opencode grok" },
  notifications: { label: t("Notifications"), words: "alerts" },
  projects: { label: t("Projects"), words: "worktrees folders repositories git" },
  privacy: { label: t("Privacy"), words: "data security reads" },
  terminal: { label: t("Terminal"), words: "console command line" },
  editor: { label: t("Files and editor"), words: "code explorer" },
  appearance: { label: t("Appearance"), words: "look design colors style" },
  shortcuts: { label: t("Shortcuts"), words: "keyboard keys" },
  general: { label: t("General"), words: "app system" },
  assistant: { label: t("Assistant"), words: "chat ai built-in" },
  models: { label: t("Models and keys"), words: "ai providers api" },
};

/** Links from older versions and from the main window. */
export const PAGE_ALIASES: Record<string, PageId> = {
  themes: "appearance",
  about: "general",
  ai: "models",
  connections: "models",
};

type SettingKey = keyof Settings_Serialize;

export type SettingEntry = {
  page: PageId;
  label: string;
  text?: string;
  /** What people type when they look for it. */
  words?: string;
  /** Stored settings this row edits, when the row is not named after one. */
  keys?: readonly SettingKey[];
  /** The row to show while this one is hidden. */
  under?: string;
};

/**
 * Every row of the settings window. Rows take their texts from here, so search
 * cannot miss one or show an old name.
 */
export const SETTINGS = {
  "agent.claude": {
    page: "agents",
    label: t("Claude Code"),
    text: t("Set up, version, alerts and start command"),
    words:
      "anthropic claude install update setup connect hooks restart mcp tools model effort flags command signed in login usage limits quota status line",
    keys: ["agentLaunchCommands", "claudeUsageLimits"],
  },
  "agent.codex": {
    page: "agents",
    label: t("Codex"),
    text: t("Set up, version, alerts and start command"),
    words:
      "openai chatgpt install update setup connect hooks trust restart mcp tools model effort flags command signed in login",
    keys: ["agentLaunchCommands"],
  },
  "agent.others": {
    page: "agents",
    label: t("Other agents"),
    text: t("Gemini, Pi, OpenCode and Grok"),
    words: "google gemini pi opencode grok xai install hooks alerts command",
    keys: ["agentLaunchCommands"],
  },
  "workers.access": {
    page: "agents",
    label: t("Starting access"),
    text: t("Workers can edit their project unless started read-only."),
    words:
      "network permissions access sandbox yolo bypass approve approvals allow workers subagents delegate orchestration",
  },
  "workers.prompts": {
    page: "agents",
    label: t("Permission requests"),
    text: t("Only you can approve a worker’s requests."),
    words: "permissions approve approvals ask allow prompts workers subagents",
  },
  "workers.limits": {
    page: "agents",
    label: t("Worker limits"),
    words:
      "limit maximum parallel concurrent workers subagents loop cost budget hourly",
  },
  agentNotifications: {
    page: "notifications",
    label: t("Agent alerts"),
    text: t("When an agent needs an answer or is done."),
    words: "notify notifications banner popup mute silence do not disturb",
  },
  agentNotificationSound: {
    page: "notifications",
    label: t("Sound"),
    words: "beep audio ring noise mute volume silent notifications",
  },
  "notifications.test": {
    page: "notifications",
    label: t("Try it"),
    words: "test notification check blocked system permission",
  },
  "notifications.agents": {
    page: "notifications",
    label: t("Who can alert you"),
    words: "hooks claude codex gemini pi alerts source",
  },
  "projects.worktrees": {
    page: "projects",
    label: t("Where new worktrees go"),
    words: "worktree location folder directory branch copy isolate",
  },
  "projects.files": {
    page: "projects",
    label: t("Set it for a project"),
    words:
      "project.toml worktreeinclude env copy files branch prefix setup configuration",
  },
  "projects.open": {
    page: "projects",
    label: t("Open projects"),
    words: "repository worktree branch prefix env files",
  },
  defaultWorkspaceEnv: {
    page: "projects",
    label: t("New spaces run in"),
    text: t("Terminals and agents of a new space. Change an open space in the status bar."),
    words: "wsl windows linux ubuntu distro environment workspace",
  },
  showExternalSessions: {
    page: "privacy",
    label: t("Show sessions from outside Terax"),
    text: t("Claude and Codex sessions from other apps and terminals."),
    words: "external sessions read history claude app codex app found hide",
  },
  "privacy.reads": {
    page: "privacy",
    label: t("What Terax reads for this"),
    words: "transcript data files access private telemetry",
  },
  "privacy.keys": {
    page: "privacy",
    label: t("Where keys are stored"),
    words: "keychain credentials secrets password tokens storage",
  },
  "privacy.network": {
    page: "privacy",
    label: t("What leaves this computer"),
    words: "telemetry analytics tracking account network internet upload cloud",
  },
  terminalFontFamily: {
    page: "terminal",
    label: t("Font"),
    text: t("Automatic prefers an installed Nerd Font."),
    words: "font family typeface nerd font ligatures icons jetbrains",
  },
  terminalFontSize: {
    page: "terminal",
    label: t("Text size"),
    words: "font size bigger smaller letters zoom terminal",
  },
  terminalFontWeight: {
    page: "terminal",
    label: t("Text weight"),
    words: "font bold thin thick medium",
  },
  terminalLetterSpacing: {
    page: "terminal",
    label: t("Letter spacing"),
    words: "tracking kerning narrow wide font",
  },
  terminalCursorStyle: {
    page: "terminal",
    label: t("Cursor shape"),
    words: "cursor style block bar beam underline caret",
  },
  terminalCursorBlink: {
    page: "terminal",
    label: t("Blinking cursor"),
    text: t("Off saves a little power."),
    words: "cursor blink flashing caret cpu battery",
  },
  terminalScrollSpeed: {
    page: "terminal",
    label: t("Scroll speed"),
    words: "mouse wheel trackpad fast slow scrolling",
  },
  terminalScrollback: {
    page: "terminal",
    label: t("History"),
    text: t("Lines in each terminal, about 3 KB each."),
    words: "scrollback buffer lines memory ram output",
  },
  terminalShell: {
    page: "terminal",
    label: t("Shell"),
    text: t("For new terminals."),
    words: "zsh bash fish powershell pwsh cmd default shell integrated",
  },
  terminalMacOptionAsAlt: {
    page: "terminal",
    label: t("Option key as Alt"),
    text: t("Off types special characters."),
    words: "meta alt option key mac readline emacs umlaut",
  },
  terminalRenderer: {
    page: "terminal",
    label: t("Drawing"),
    text: t("For new terminals. Use WebGL only if text looks broken. It draws at most 12 panes."),
    words: "renderer webgpu webgl gpu graphics glitch broken slow rendering",
  },
  terminalScreenReader: {
    page: "terminal",
    label: t("Screen reader support"),
    text: t("Offers the output as readable text."),
    words: "accessibility voiceover nvda a11y blind",
  },
  editorFontSize: {
    page: "editor",
    label: t("Editor text size"),
    words: "font size code bigger smaller",
  },
  vimMode: {
    page: "editor",
    label: t("Vim keys"),
    words: "vim mode keybindings vi modal",
  },
  editorWordWrap: {
    page: "editor",
    label: t("Wrap long lines"),
    words: "word wrap soft wrap scrolling",
  },
  editorWordWrapColumn: {
    page: "editor",
    label: t("Wrap at column"),
    text: t("Earlier when the editor is narrower."),
    words: "word wrap column width 80",
    under: "editorWordWrap",
  },
  editorAutoSave: {
    page: "editor",
    label: t("Save automatically"),
    words: "auto save autosave",
  },
  editorAutoSaveDelay: {
    page: "editor",
    label: t("Save after"),
    words: "auto save delay milliseconds autosave",
    under: "editorAutoSave",
  },
  editorFormatOnSave: {
    page: "editor",
    label: t("Format when saving"),
    words: "format on save prettier formatter biome lint",
  },
  editorFormatter: {
    page: "editor",
    label: t("Formatter"),
    words: "prettier biome ruff rustfmt gofmt clang shfmt zig format",
    under: "editorFormatOnSave",
  },
  editorCustomFormatCommand: {
    page: "editor",
    label: t("Formatter command"),
    text: t("{file} stands for the saved file."),
    words: "custom command formatter format",
    under: "editorFormatOnSave",
  },
  editorFormatterByLang: {
    page: "editor",
    label: t("Different formatter for a language"),
    words: "override python ruff language formatter",
    under: "editorFormatOnSave",
  },
  "editor.lsp": {
    page: "editor",
    label: t("Language servers"),
    text: t("Completion, errors and go to definition"),
    words:
      "lsp rust-analyzer typescript python go pyright gopls clangd intellisense completion diagnostics custom server",
    keys: ["lspActivation", "lspCustomServers"],
  },
  showHidden: {
    page: "editor",
    label: t("Show hidden files"),
    text: t("Also in search."),
    words: "dotfiles .env gitignore invisible explorer tree",
  },
  explorerGitDecorations: {
    page: "editor",
    label: t("Show Git changes in the file list"),
    words: "git decorations colors modified ignored explorer tree",
  },
  theme: {
    page: "appearance",
    label: t("Light or dark"),
    words: "dark mode light mode night system appearance",
  },
  zoomLevel: {
    page: "appearance",
    label: t("Interface size"),
    words: "zoom scale bigger smaller ui large text",
  },
  themeId: {
    page: "appearance",
    label: t("Theme"),
    words: "colors catppuccin palette import create custom theme file",
  },
  editorTheme: {
    page: "appearance",
    label: t("Code colors"),
    text: t("Automatic follows the theme."),
    words: "editor theme syntax highlighting colors",
  },
  windowVibrancy: {
    page: "appearance",
    label: t("See-through window frame"),
    text: t("Panes stay solid."),
    words: "vibrancy mica transparent blur glass translucent",
  },
  background: {
    page: "appearance",
    label: t("Background picture"),
    words: "wallpaper image photo opacity blur",
    keys: [
      "backgroundKind",
      "backgroundImageId",
      "backgroundOpacity",
      "backgroundBlur",
    ],
  },
  shortcuts: {
    page: "shortcuts",
    label: t("Keyboard shortcuts"),
    words: "keybindings hotkeys keys rebind change reset",
  },
  autostart: {
    page: "general",
    label: t("Open at login"),
    words: "autostart launch startup boot start automatically",
  },
  restoreWindowState: {
    page: "general",
    label: t("Remember window size and position"),
    text: t("From the next start."),
    words: "restore window position reopen",
  },
  confirmCloseRunningTerminal: {
    page: "general",
    label: t("Ask before closing a running command"),
    text: t("Unsaved files always ask."),
    words: "confirm quit kill process close tab pane window terminal warning",
  },
  updates: {
    page: "general",
    label: t("Updates"),
    words: "update version upgrade new release check about",
  },
  about: {
    page: "general",
    label: t("About Terax"),
    words: "version build license source github website report issue bug help",
  },
  customInstructions: {
    page: "assistant",
    label: t("Custom instructions"),
    text: t("Added to every Ask Terax chat."),
    words: "system prompt rules tone",
  },
  "assistant.personas": {
    page: "assistant",
    label: t("Personas"),
    text: t("Who the assistant acts as"),
    words: "agent coder architect reviewer profile role",
  },
  "assistant.snippets": {
    page: "assistant",
    label: t("Snippets"),
    text: t("Text you insert with #handle"),
    words: "prompt template reuse",
  },
  defaultModelId: {
    page: "models",
    label: t("Chat model"),
    words: "default model gpt claude gemini ai",
  },
  autocompleteEnabled: {
    page: "models",
    label: t("Code completion"),
    text: t("Suggests code in the editor."),
    words: "autocomplete ai completion copilot ghost text tab suggestions",
  },
  autocompleteModel: {
    page: "models",
    label: t("Completion model"),
    words: "autocomplete model provider",
    keys: ["autocompleteProvider", "autocompleteModelId"],
    under: "autocompleteEnabled",
  },
  autocompleteTrigger: {
    page: "models",
    label: t("Suggest"),
    words: "autocomplete trigger manual automatic",
    under: "autocompleteEnabled",
  },
  sttProvider: {
    page: "models",
    label: t("Voice input"),
    words: "speech dictation microphone whisper transcription stt talk",
  },
  groqSttModel: {
    page: "models",
    label: t("Speech model"),
    words: "groq whisper voice",
    under: "sttProvider",
  },
  whispercppBaseURL: {
    page: "models",
    label: t("Whisper.cpp address"),
    words: "voice server url local speech",
    under: "sttProvider",
  },
  "models.providers": {
    page: "models",
    label: t("Providers and API keys"),
    words:
      "api key openai anthropic google groq cerebras deepseek mistral xai openrouter ollama lm studio mlx local endpoint compatible url connect",
    keys: [
      "lmstudioBaseURL",
      "lmstudioModelId",
      "mlxBaseURL",
      "mlxModelId",
      "ollamaBaseURL",
      "ollamaModelId",
      "openrouterModelId",
      "customEndpoints",
    ],
  },
} as const satisfies Record<string, SettingEntry>;

export type SettingId = keyof typeof SETTINGS;

export const settingEntry = (id: SettingId): SettingEntry => SETTINGS[id];

export const isPage = (id: string): id is PageId => Object.hasOwn(PAGES, id);
