import type {
  AttentionClause,
  AttentionLine_Serialize,
  Attention_Serialize,
} from "@/core/commands";
import {
  activePane,
  type AgentAsk,
  type AgentItem,
  describe,
  type Prompts,
  sessionKey,
  sessionOf,
  type Sources,
  terminalKey,
} from "./agentList";
import { shortAgent } from "./format";
import type { FoundSession } from "./foundSessions";
import { title } from "./projects";
import { t } from "@/i18n";

export type Line = AttentionLine_Serialize;

/** Words of a session, or a fact of Terax when there is no label. */
type Saying = { label?: string; text: string };

export type Entry = {
  subject: string;
  line: Line;
  /** The row of its session, when Terax knows it right now. */
  key?: string;
  item?: AgentItem;
  lead?: string;
  agent: string;
  name: string;
  project: string;
  /** The session has not answered since a restart or a sleep. */
  unchecked: boolean;
  say: Saying[];
  facts: string[];
  ask?: AgentAsk;
  /** It ends only by an answer, so it cannot be dismissed. */
  blocked: boolean;
  /** The agent raised its hand, or may no longer do so. */
  mutable: boolean;
};

export type Busy = {
  key: string;
  row?: string;
  agent: string;
  name: string;
  since?: number;
};

export type Digest = {
  needs: Entry[];
  fresh: Entry[];
  unchecked: Entry[];
  working: Busy[];
  /** Waits in another app. The engine has no line for it, so it is not counted. */
  outside: { key: string; agent: string; name: string; place: string }[];
  /** Worked when Terax last saw them. */
  lost: Busy[];
};

/** The engine names sessions by id, the list by engine id or pty. */
function rowOf(subject: string, { agents, terminals, found, panes }: Sources) {
  if (agents[subject]) return subject;
  for (const key in terminals) {
    const { ptyId, session } = terminals[key];
    if (
      session &&
      (sessionOf(
        terminals[key],
        session.sessionId ? undefined : panes?.find((p) => p.ptyId === ptyId),
      ) === subject ||
        `pty:${ptyId}:${session.startedAt}` === subject)
    )
      return key;
  }
  for (const key in agents) if (sessionKey(agents[key]) === subject) return key;
  return found?.[subject] ? subject : undefined;
}

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const now: Partial<Record<AttentionClause["kind"], string>> = {
  failed: t("Failed"),
  lost: t("This session was lost"),
  undelivered: t("A message did not arrive"),
  orphan: t("Finished, but its lead is gone"),
  finished: t("Finished"),
};
const then: Partial<Record<AttentionClause["kind"], string>> = {
  approval: t("Was waiting for your approval"),
  question: t("Was waiting for your answer"),
  failed: t("Had failed"),
  lost: t("Was lost"),
  undelivered: t("A message had not arrived"),
  orphan: t("Had finished, but its lead was gone"),
  finished: t("Had finished"),
};

function saying(
  { kind, text }: Pick<AttentionClause, "kind" | "text">,
  past: boolean,
  news?: string | null,
): Saying {
  if (kind === "needsYou" || kind === "ready")
    return { label: past ? t("Said:") : t("Says:"), text: `“${text}”` };
  if (kind === "finished" && text)
    return { label: past ? t("Ended:") : t("Ends:"), text: `“${text}”` };
  if (past) return { text: then[kind] ?? "" };
  if (kind === "approval")
    return {
      text:
        text === "Approval requested" ? t("Waits for your approval") : t("Waits for your approval: {0}", [text]),
    };
  if (kind === "question")
    return {
      text: text === "Input requested" ? t("Waits for your answer") : text,
    };
  return {
    text: kind === "failed" && news ? t("Failed: {0}", [news]) : now[kind] ?? "",
  };
}

function askOf(
  { target, at, kind }: Line,
  key: string | undefined,
  { terminals }: Sources,
  prompts: Prompts,
): AgentAsk | undefined {
  if (target.kind === "prompt") {
    const prompt = prompts[target.prompt];
    return (
      prompt && {
        id: prompt.id,
        agent: key ?? target.agent,
        at: prompt.at,
        prompt,
      }
    );
  }
  if (target.kind !== "pane" || kind !== "approval") return;
  const permission = terminals[target.ptyId]?.session?.pendingPermissions[0];
  return (
    permission && {
      id: `${target.ptyId}:${permission.requestId ?? at}`,
      agent: key ?? `${target.ptyId}`,
      at: permission.at,
      permission,
    }
  );
}

const spots: Record<FoundSession["place"], string> = {
  claudeApp: t("Claude app"),
  codexApp: t("Codex app"),
  terminal: t("Another terminal"),
  background: t("Background"),
  unknown: t("Outside Terax"),
};

function waitsOutside(from: Sources, needs: readonly Entry[]) {
  const listed = new Set(
    needs.flatMap(({ subject, key = "" }) => [
      subject,
      key,
      terminalKey(from.terminals[key]),
      sessionKey(from.agents[key]),
      from.panes?.find(({ ptyId }) => `${ptyId}` === key)?.key,
    ]),
  );
  return Object.values(from.found ?? {}).flatMap((own) => {
    const { key, name, provider, place, presence, possibleDuplicate } = own;
    if (
      presence !== "waiting" ||
      listed.has(key) ||
      (possibleDuplicate && needs.some(({ agent }) => agent === provider))
    )
      return [];
    const who = name ? describe(key, from)?.name : undefined;
    return {
      key,
      agent: provider,
      name: who ?? t("{0} session", [shortAgent(provider)]),
      place: spots[place],
    };
  });
}

/** What the engine knows about the person's attention, in words. It adds no facts. */
export function digest(
  attention: Attention_Serialize | undefined,
  from: Sources,
  prompts: Prompts,
): Digest {
  const { lines = [], working = [], unchecked = [] } = attention ?? {};
  const waits = new Set(unchecked);
  const who = (subject: string) => {
    const key = rowOf(subject, from);
    const item = key ? describe(key, from) : undefined;
    const agent = item?.agent ?? /^(claude|codex):/.exec(subject)?.[1] ?? "";
    return {
      key,
      item,
      agent,
      name: item?.name ?? t("{0} session", [agent ? shortAgent(agent) : t("Agent")]),
    };
  };
  const entries = lines.map((line): Entry => {
    const { subject, kind, clauses, sinceSeen } = line;
    const past = waits.has(subject);
    const { key, item, agent, name } = who(subject);
    const parent = item?.parent && rowOf(item.parent, from);
    const waiting = kind === "approval" || kind === "question";
    const more = clauses.filter(
      (clause) =>
        clause.kind !== "workersBack" &&
        // Its answers are counted below, and only its last words add to that.
        (clause.kind !== "finished" || clause.text),
    );
    const workers = clauses.find((clause) => clause.kind === "workersBack");
    const requests =
      line.target.kind === "pane" && kind === "approval"
        ? (from.terminals[line.target.ptyId]?.session?.pendingPermissions
            .length ?? 0) - 1
        : 0;
    return {
      subject,
      line,
      key,
      item,
      lead: parent ? describe(parent, from)?.name : undefined,
      agent: line.target.kind === "backgroundConsent" ? "claude" : agent,
      name: line.target.kind === "backgroundConsent" ? line.target.name : name,
      project: title(line.projectRoot),
      unchecked: past,
      say:
        line.target.kind === "backgroundConsent"
          ? [{ text: line.text }]
          : [line, ...more].map((part) => saying(part, past, item?.news)),
      facts: [
        requests > 0 && count(requests, t("more request"), t("more requests")),
        sinceSeen > (kind === "finished" ? 1 : 0) &&
          count(sinceSeen, t("new answer"), t("new answers")),
        workers && count(+workers.text, t("worker back"), t("workers back")),
        line.muted && "muted",
      ].filter((fact): fact is string => !!fact),
      ask: past ? undefined : askOf(line, key, from, prompts),
      blocked: waiting && !past,
      mutable:
        line.muted || [line, ...clauses].some(({ says }) => says === "agent"),
    };
  });
  const front = activePane(from);
  const open = new Set(lines.map(({ subject }) => subject));
  const needs = entries.filter(
    ({ line, unchecked }) => line.group === "needs" && !unchecked,
  );
  return {
    needs,
    outside: waitsOutside(from, needs),
    // The answer in the terminal on screen needs no line that leads to it.
    fresh: entries.filter(
      ({ line, unchecked, key }) =>
        line.group === "new" && !unchecked && !(key && front(key)),
    ),
    unchecked: entries.filter((entry) => entry.unchecked),
    working: working.map(({ key, since }) => {
      const { key: row, agent, name } = who(key);
      return { key, row, agent, name, since };
    }),
    lost: unchecked
      .filter((subject) => !open.has(subject))
      .map((subject) => {
        const { key: row, agent, name } = who(subject);
        return { key: subject, row, agent, name };
      }),
  };
}

/** Keeps every line where it is and leaves new ones out, so a click lands where it was meant. */
export function hold(previous: Digest, next: Digest): Digest {
  const outside = new Map(next.outside.map((row) => [row.key, row]));
  const part = (name: "needs" | "fresh" | "unchecked") => {
    const entries = new Map(next[name].map((entry) => [entry.subject, entry]));
    return previous[name].flatMap(({ subject }) => entries.get(subject) ?? []);
  };
  return {
    ...next,
    needs: part("needs"),
    outside: previous.outside.flatMap(({ key }) => outside.get(key) ?? []),
    fresh: part("fresh"),
    unchecked: part("unchecked"),
  };
}

/** Rows of the list with an open line, by what it is. */
export function marked(lines: readonly Line[], from: Sources) {
  const fresh = new Map<string, Line>();
  const open = new Set<string>();
  for (const line of lines) {
    const key = rowOf(line.subject, from);
    if (!key) continue;
    open.add(key);
    // An unchecked line says what was, and the list says what is.
    if (line.group === "new" && line.target.kind !== "session")
      fresh.set(key, line);
  }
  return { fresh, open };
}
