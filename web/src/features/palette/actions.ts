import type {
  ShortcutId,
  SpaceMeta_Serialize,
  Tab_Serialize,
} from "@/core/commands";
import type { PaletteAction } from "@/features/palette/ShellPalette";
import { paneLeafIds } from "@/features/panes";
import { SHORTCUTS, type ShortcutHandlers } from "@/features/shortcuts";
import { nameText, type TabAgents, tabNames } from "@/features/tabs";
import {
  AiBrowserIcon,
  Cancel01Icon,
  DashboardSquare01Icon,
  FileEditIcon,
  FileSearchIcon,
  GitCompareIcon,
  Globe02Icon,
  IncognitoIcon,
  KeyboardIcon,
  LayoutTwoColumnIcon,
  LayoutTwoRowIcon,
  Mic01Icon,
  PaintBoardIcon,
  Search01Icon,
  Settings01Icon,
  SidebarLeftIcon,
  SourceCodeIcon,
  SparklesIcon,
  TerminalIcon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { t } from "@/i18n";

type Entry = Pick<
  PaletteAction,
  "id" | "title" | "group" | "keywords" | "icon" | "trailing"
> & { shortcutId?: ShortcutId };

const catalogue: Entry[] = [
  {
    id: "settings.open",
    title: t("Open settings"),
    group: "General",
    keywords: ["preferences", "config"],
    icon: Settings01Icon,
    shortcutId: "settings.open",
  },
  {
    id: "theme.pick",
    title: t("Change theme…"),
    group: "General",
    keywords: ["theme", "appearance", "color", "dark", "light"],
    icon: PaintBoardIcon,
  },
  {
    id: "shortcuts.open",
    title: t("Keyboard shortcuts"),
    group: "General",
    keywords: ["keys", "keybindings", "settings"],
    icon: KeyboardIcon,
  },
  {
    id: "spaces.overview",
    title: t("Open spaces"),
    group: "Spaces",
    keywords: ["spaces", "sessions", "overview", "organize", "manage", "move"],
    icon: DashboardSquare01Icon,
    shortcutId: "space.overview",
  },
  {
    id: "spaces.new",
    title: t("New space"),
    group: "Spaces",
    keywords: ["space", "session", "workspace", "group", "create"],
    icon: DashboardSquare01Icon,
  },
  {
    id: "tab.new",
    title: t("New terminal"),
    group: "Tabs",
    keywords: ["shell", "terminal", "new tab"],
    icon: TerminalIcon,
    shortcutId: "tab.new",
  },
  {
    id: "tab.newBlock",
    title: t("New block terminal"),
    group: "Tabs",
    keywords: ["blocks", "warp", "command blocks", "terminal"],
    icon: DashboardSquare01Icon,
    shortcutId: "tab.newBlock",
  },
  {
    id: "tab.newPrivate",
    title: t("New private terminal"),
    group: "Tabs",
    keywords: ["privacy", "private", "incognito", "hidden from ai"],
    icon: IncognitoIcon,
    shortcutId: "tab.newPrivate",
  },
  {
    id: "tab.newEditor",
    title: t("New file"),
    group: "Tabs",
    keywords: ["file", "editor", "tab", "create"],
    icon: FileEditIcon,
    shortcutId: "tab.newEditor",
  },
  {
    id: "tab.newPreview",
    title: t("New web preview"),
    group: "Tabs",
    keywords: ["browser", "web", "localhost", "preview"],
    icon: Globe02Icon,
    shortcutId: "tab.newPreview",
  },
  {
    id: "tab.close",
    title: t("Close tab or pane"),
    group: "Tabs",
    keywords: ["close", "remove", "pane"],
    icon: Cancel01Icon,
    shortcutId: "tab.close",
  },
  {
    id: "pane.splitRight",
    title: t("Split pane right"),
    group: "Panes",
    keywords: ["terminal", "pane", "split", "right", "column"],
    icon: LayoutTwoColumnIcon,
    shortcutId: "pane.splitRight",
  },
  {
    id: "pane.splitDown",
    title: t("Split pane down"),
    group: "Panes",
    keywords: ["terminal", "pane", "split", "down", "row"],
    icon: LayoutTwoRowIcon,
    shortcutId: "pane.splitDown",
  },
  {
    id: "git.graph",
    title: t("Git history"),
    group: "Git",
    keywords: ["graph", "log", "commits", "open"],
    icon: SourceCodeIcon,
  },
  {
    id: "git.source",
    title: t("Go to Git"),
    group: "Git",
    keywords: ["git", "source control", "changes", "staging", "diff"],
    icon: SourceCodeIcon,
    shortcutId: "pane.source",
  },
  {
    id: "voice.toggle",
    title: t("Dictate"),
    group: "General",
    keywords: ["voice", "speech", "microphone", "talk"],
    icon: Mic01Icon,
    shortcutId: "voice.toggle",
  },
  {
    id: "agents.focus",
    title: t("Go to agents"),
    group: "View",
    keywords: ["sessions", "sidebar"],
    icon: AiBrowserIcon,
    shortcutId: "agents.focus",
  },
  {
    id: "git.review",
    title: t("Review changes"),
    group: "Git",
    keywords: ["review", "follow", "diff", "agent", "turn", "comment", "undo"],
    icon: GitCompareIcon,
    shortcutId: "review.toggle",
  },
  {
    id: "search.content",
    title: t("Find in files"),
    group: "Search",
    keywords: ["grep", "ripgrep", "text", "content", "search in files"],
    icon: FileSearchIcon,
    trailing: "#",
  },
  {
    id: "history.open",
    title: t("Search command history"),
    group: "Search",
    keywords: ["history", "shell", "rerun", "previous commands"],
    icon: TerminalIcon,
    trailing: ">",
  },
  {
    id: "search.focus",
    title: t("Find in tab"),
    group: "Search",
    keywords: ["find", "terminal", "editor", "current"],
    icon: Search01Icon,
    shortcutId: "search.focus",
  },
  {
    id: "explorer.search",
    title: t("Search files by name"),
    group: "Search",
    keywords: ["explorer", "workspace", "file", "open"],
    icon: Search01Icon,
    shortcutId: "explorer.search",
  },
  {
    id: "sidebar.toggle",
    title: t("Toggle sidebar"),
    group: "View",
    keywords: ["sidebar", "files", "explorer"],
    icon: SidebarLeftIcon,
    shortcutId: "sidebar.toggle",
  },
  {
    id: "explorer.toggleHidden",
    title: t("Toggle hidden files"),
    group: "View",
    keywords: ["dotfiles", "hidden", "explorer", "gitignore", "env"],
    icon: ViewIcon,
    shortcutId: "explorer.toggleHidden",
  },
  {
    id: "ai.toggle",
    title: t("Ask Terax"),
    group: "AI",
    keywords: ["assistant", "chat", "agent"],
    icon: SparklesIcon,
    shortcutId: "ai.toggle",
  },
  {
    id: "ai.askSelection",
    title: t("Ask Terax about selection"),
    group: "AI",
    keywords: ["selection", "explain", "assistant", "chat"],
    icon: SparklesIcon,
    shortcutId: "ai.askSelection",
  },
];

type Context = {
  handlers: ShortcutHandlers;
  shortcut(id: ShortcutId): string;
  openShortcuts(): void;
  newSpace(): void;
  openGit(): void;
  saveAs?(): void;
  launchAgents?(): void;
  setUpAgents?(): void;
  switchSpace(id: string): void;
  agents?: TabAgents;
  switchTab(id: number): void;
  spaces: readonly SpaceMeta_Serialize[];
  activeSpaceId?: string;
  tabs: readonly Tab_Serialize[];
  activeTab?: Tab_Serialize;
  root: string | null;
  searchable: boolean;
  canSplit: boolean;
};

export function paletteActions(ctx: Context): PaletteAction[] {
  const terminal =
    ctx.activeTab?.kind === "terminal" ? ctx.activeTab : undefined;
  const count = terminal ? paneLeafIds(terminal.tree).length : 0;
  const splitReason = ctx.canSplit ? undefined : t("Four panes at most");
  const reasons: Record<string, string | undefined> = {
    "tab.close": ctx.tabs.length < 2 && count < 2 ? t("Last tab") : undefined,
    "tab.newEditor": ctx.root ? undefined : t("No folder open"),
    "explorer.search": ctx.root ? undefined : t("No folder open"),
    "search.focus": ctx.searchable ? undefined : t("Nothing to search here"),
    "pane.splitRight": splitReason,
    "pane.splitDown": splitReason,
  };
  const runShortcut = (id: ShortcutId) => () =>
    ctx.handlers[id]?.(new KeyboardEvent("keydown"));
  // These three commands change the palette's own page or input.
  const changePage = () => {};
  const commands: Record<string, () => void> = {
    "theme.pick": changePage,
    "search.content": changePage,
    "history.open": changePage,
    "shortcuts.open": ctx.openShortcuts,
    "spaces.new": ctx.newSpace,
    "git.graph": ctx.openGit,
  };
  const actions: PaletteAction[] = catalogue.map((entry) => ({
    ...entry,
    shortcutLabel: entry.shortcutId && ctx.shortcut(entry.shortcutId),
    disabledReason: reasons[entry.id],
    run: entry.shortcutId ? runShortcut(entry.shortcutId) : commands[entry.id],
  }));
  if (ctx.saveAs)
    actions.push({
      id: "editor.saveAs",
      title: t("Save file as…"),
      group: "Editor",
      icon: FileEditIcon,
      run: ctx.saveAs,
    });
  if (ctx.launchAgents)
    actions.push({
      id: "agent.launch",
      title: t("Launch agents"),
      group: "AI",
      icon: TerminalIcon,
      run: ctx.launchAgents,
    });
  if (ctx.setUpAgents)
    actions.push({
      id: "agent.setup",
      title: t("Set up agents"),
      group: "AI",
      keywords: ["claude", "codex", "install", "hooks", "welcome", "start"],
      icon: Settings01Icon,
      run: ctx.setUpAgents,
    });
  for (const space of ctx.spaces) {
    actions.push({
      id: `spaces.switch.${space.id}`,
      title: t("Switch to {0}", [space.name]),
      group: "Spaces",
      icon: DashboardSquare01Icon,
      keywords: ["space", "switch", "session", space.name],
      disabledReason:
        space.id === ctx.activeSpaceId ? t("Current space") : undefined,
      run: () => ctx.switchSpace(space.id),
    });
  }
  const names = tabNames(ctx.tabs, ctx.agents);
  for (const tab of ctx.tabs) {
    actions.push({
      id: `tabs.switch.${tab.id}`,
      title: nameText(names.get(tab.id)),
      group: "Tabs",
      keywords: ["tab", "switch", tab.kind],
      disabledReason: tab.id === ctx.activeTab?.id ? t("Current tab") : undefined,
      run: () => ctx.switchTab(tab.id),
    });
  }
  const listed = new Set<string>(["tab.selectByIndex", "tab.next", "tab.prev"]);
  for (const entry of catalogue) {
    listed.add(entry.id);
    if (entry.shortcutId) listed.add(entry.shortcutId);
  }
  for (const item of SHORTCUTS) {
    if (
      listed.has(item.id) ||
      item.id.startsWith("commandPalette.") ||
      !ctx.handlers[item.id]
    )
      continue;
    actions.push({
      id: item.id,
      title: item.label,
      group: item.group,
      shortcutLabel: ctx.shortcut(item.id),
      run: runShortcut(item.id),
    });
  }
  return actions;
}
