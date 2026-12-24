import { commands } from "@/core/commands";
import { Button } from "@/ui/button";
import { FileIcon, FolderIcon } from "@/ui/FileIcon";
import { Icon } from "@/ui/Icon";
import { Textarea } from "@/ui/textarea";
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Comment01Icon,
  File02Icon,
  Tick02Icon,
  UndoIcon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import {
  createMemo,
  createSignal,
  For,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { placeOf, type ReviewComment } from "./lib/comments";
import {
  type Closed,
  type Folder,
  type Lines,
  linesOf,
  type ReviewFile,
} from "./lib/files";
import { hunkColours, mark, type Piece } from "./lib/highlight";
import { draftText } from "./lib/kept";
import {
  changedParts,
  type Hunk,
  hunkPlace,
  indent,
  type LineRow,
  shownLength,
} from "./lib/rows";
import { t } from "@/i18n";

const letters: Partial<Record<ReviewFile["status"], [string, string]>> = {
  added: ["A", t("New file")],
  untracked: ["A", t("New file")],
  deleted: ["D", t("Deleted")],
  renamed: ["R", t("Renamed")],
  copied: ["C", t("Copied")],
  typeChanged: ["T", t("Kind changed")],
};

const why: Record<Closed, string> = {
  generated: t("Generated"),
  large: t("Large"),
  viewed: "",
};

export function Count(props: Lines) {
  return (
    <span class="rv-count">
      <Show when={props.added}>
        <span data-add="">+{props.added.toLocaleString("en")}</span>
      </Show>
      <Show when={props.removed}>
        <span data-remove="">−{props.removed.toLocaleString("en")}</span>
      </Show>
    </span>
  );
}

const Arrow = (props: { closed: boolean }) => (
  <Icon
    icon={props.closed ? ArrowRight01Icon : ArrowDown01Icon}
    size={12}
    strokeWidth={2}
    class="rv-arrow"
  />
);

export function FolderHead(props: {
  folder: Folder;
  /** What the top of the checkout is called. */
  top: string;
  closed: boolean;
  current: boolean;
  onFold(): void;
}) {
  const path = () => props.folder.path || props.top;
  const name = () => path().slice(path().lastIndexOf("/") + 1);
  return (
    <button
      type="button"
      class="rv-folder"
      data-current={props.current ? "" : undefined}
      tabindex={-1}
      title={path()}
      aria-expanded={props.closed ? "false" : "true"}
      onClick={() => props.onFold()}
    >
      <FolderIcon
        name={name()}
        expanded={!props.closed}
        class="size-3.5 shrink-0"
      />
      <span class="rv-path">
        <bdi>
          {path().slice(0, -name().length)}
          <b>{name()}</b>
        </bdi>
      </span>
      <Show when={props.closed}>
        <span class="rv-why">
          {props.folder.files.length}{" "}
          {props.folder.files.length === 1 ? "file" : t("files")}
        </span>
      </Show>
      <Show when={props.closed || props.folder.files.length > 1}>
        <Count {...linesOf(props.folder.files)} />
      </Show>
      <Arrow closed={props.closed} />
    </button>
  );
}

export function FileHead(props: {
  file: ReviewFile;
  /** The part of its folder that is not on screen already. */
  folder: string;
  closed: boolean;
  why?: Closed;
  viewed: boolean;
  current: boolean;
  canUndo: boolean;
  onFold(): void;
  onViewed(): void;
  onOpen?(): void;
  onUndo(): void;
}) {
  const name = () =>
    props.file.path.slice(props.file.path.lastIndexOf("/") + 1);
  const status = () =>
    props.file.conflict
      ? (["!", t("Merge conflict")] as const)
      : letters[props.file.status];
  return (
    <div
      class="rv-file"
      data-current={props.current ? "" : undefined}
      data-viewed={props.viewed ? "" : undefined}
    >
      <button
        type="button"
        class="rv-fold"
        tabindex={-1}
        aria-expanded={props.closed ? "false" : "true"}
        aria-label={t("{0}, {1} added, {2} removed", [props.file.path, props.file.added, props.file.removed])}
        title={
          props.file.oldPath
            ? `${props.file.oldPath} → ${props.file.path}`
            : props.file.path
        }
        onClick={() => props.onFold()}
      >
        <FileIcon name={name()} class="size-3.5 shrink-0" />
        <span class="rv-name">
          <b>{name()}</b>
          <span>{props.folder}</span>
        </span>
        <Show when={status()}>
          {(status) => (
            <span
              class="rv-status"
              data-status={props.file.conflict ? "conflict" : props.file.status}
              title={status()[1]}
            >
              {status()[0]}
            </span>
          )}
        </Show>
        <Show when={props.closed && props.why && why[props.why]}>
          {(text) => <span class="rv-why">{text()}</span>}
        </Show>
        <Show when={!props.file.binary}>
          <Count added={props.file.added} removed={props.file.removed} />
        </Show>
      </button>
      <span class="rv-tools">
        <Show when={props.canUndo}>
          <Button
            size="icon-xs"
            variant="ghost"
            tabindex={-1}
            aria-label={t("Undo all changes in {0}", [name()])}
            title={t("Undo all changes in this file (u)")}
            onClick={() => props.onUndo()}
          >
            <Icon icon={UndoIcon} strokeWidth={1.75} />
          </Button>
        </Show>
        <Show when={props.file.status !== "deleted" && props.onOpen}>
          <Button
            size="icon-xs"
            variant="ghost"
            tabindex={-1}
            aria-label={t("Open {0} in the editor", [name()])}
            title={t("Open in the editor (o)")}
            onClick={() => props.onOpen?.()}
          >
            <Icon icon={File02Icon} strokeWidth={1.75} />
          </Button>
        </Show>
      </span>
      <button
        type="button"
        class="rv-viewed"
        tabindex={-1}
        aria-pressed={props.viewed ? "true" : "false"}
        aria-label={t("Viewed {0}", [name()])}
        title={t("Viewed (v)")}
        onClick={() => props.onViewed()}
      >
        <span aria-hidden="true">
          <Show when={props.viewed}>
            <Icon icon={Tick02Icon} size={10} strokeWidth={3} />
          </Show>
        </span>
      </button>
      <button
        type="button"
        class="rv-turn"
        tabindex={-1}
        aria-label={props.closed ? t("Expand") : t("Collapse")}
        onClick={() => props.onFold()}
      >
        <Arrow closed={props.closed} />
      </button>
    </div>
  );
}

function Unfold(props: { label: string; onUnfold(): void }) {
  return (
    <button
      type="button"
      class="rv-unfold"
      tabindex={-1}
      aria-label={props.label}
      title={props.label}
      onClick={() => props.onUnfold()}
    >
      <Icon icon={UnfoldMoreIcon} size={12} strokeWidth={1.75} />
    </button>
  );
}

/** What follows the last change of a file. */
export const Below = (props: { onUnfold(): void }) => (
  <div class="rv-hunk rv-below">
    <Unfold label={t("Show more lines")} onUnfold={props.onUnfold} />
  </div>
);

export function HunkHead(props: {
  hunk: Hunk;
  above: number;
  onUnfold(): void;
  current: boolean;
  fresh: boolean;
  canUndo: boolean;
  onUndo(): void;
  onComment?(): void;
}) {
  return (
    <div
      class="rv-hunk"
      data-current={props.current ? "" : undefined}
      data-fresh={props.fresh ? "" : undefined}
    >
      <Show when={props.above} fallback={<span class="rv-unfold" />}>
        <Unfold
          label={t("Show {0} unchanged {1}", [props.above.toLocaleString("en"), props.above === 1 ? t("line") : t("lines")])}
          onUnfold={() => props.onUnfold()}
        />
      </Show>
      <span class="rv-place">{hunkPlace(props.hunk)}</span>
      <span class="rv-tools">
        <Show when={props.onComment}>
          <button
            type="button"
            tabindex={-1}
            title={t("Comment (c)")}
            onClick={() => props.onComment?.()}
          >
            <Icon icon={Comment01Icon} size={12} strokeWidth={1.75} />
            
            {t("Comment")}
          </button>
        </Show>
        <Show when={props.canUndo}>
          <button
            type="button"
            tabindex={-1}
            title={t("Undo (u)")}
            onClick={() => props.onUndo()}
          >
            <Icon icon={UndoIcon} size={12} strokeWidth={1.75} />
            
            {t("Undo")}
          </button>
        </Show>
      </span>
    </div>
  );
}

const parts = new WeakMap<Hunk, ReturnType<typeof changedParts>>();
const partsOf = (hunk: Hunk) => {
  let found = parts.get(hunk);
  if (!found) {
    found = changedParts(hunk);
    parts.set(hunk, found);
  }
  return found;
};

export function DiffLine(props: {
  row: LineRow;
  current: boolean;
  fresh: boolean;
  picked: boolean;
  onPick?(event: PointerEvent): void;
  onReach(): void;
}) {
  const line = () => props.row.hunk.lines[props.row.index];
  const number = () => line().newLine ?? line().oldLine;
  const shown = () =>
    line().text.slice(0, shownLength(line().text)).replace(/\r$/, "");
  const pieces = createMemo(() => {
    const coloured = hunkColours(props.row.hunk, props.row.file.path)()?.[
      props.row.index
    ];
    const plain: Piece[] = [{ text: shown(), cls: "" }];
    const usable = coloured && shownLength(line().text) === line().text.length;
    return mark(
      usable ? coloured : plain,
      partsOf(props.row.hunk)[props.row.index],
    );
  });
  return (
    <div
      class="rv-line"
      data-line={props.row.index}
      data-kind={line().kind}
      data-current={props.current ? "" : undefined}
      data-fresh={props.fresh ? "" : undefined}
      data-picked={props.picked ? "" : undefined}
    >
      <Show
        when={props.onPick}
        fallback={<span class="rv-no">{number()}</span>}
      >
        <button
          type="button"
          class="rv-no"
          tabindex={-1}
          aria-label={t("Comment on line {0}", [number()])}
          onPointerDown={(event) => props.onPick?.(event)}
          onPointerEnter={() => props.onReach()}
        >
          {number()}
        </button>
      </Show>
      <span class="rv-sign">
        {line().kind === "add" ? "+" : line().kind === "remove" ? "−" : ""}
      </span>
      <code class="rv-code" style={{ "--rv-in": indent(line().text) }}>
        <For each={pieces()} keyed={false}>
          {(piece) => (
            <span
              class={piece().cls}
              data-changed={piece().marked ? "" : undefined}
            >
              {piece().text}
            </span>
          )}
        </For>
        <Show when={line().text.length > shownLength(line().text)}>
          <em>
            {(line().text.length - shownLength(line().text)).toLocaleString(
              "en",
            )}{" "}
            
            {t("more characters")}
          </em>
        </Show>
        <Show when={line().noNewline}>
          <em>{t("No line break at the end of the file")}</em>
        </Show>
      </code>
    </div>
  );
}

const empty = (id: string) => !id || /^0+$/.test(id);

export function Picture(props: { root: string; file: ReviewFile }) {
  const { root, file } = untrack(() => ({ ...props }));
  const [sides, setSides] = createSignal<
    { label: string; src: string | null }[]
  >([]);
  let alive = true;
  onCleanup(() => {
    alive = false;
  });
  onSettled(() => {
    void Promise.all(
      [
        [t("Before"), file.before, file.oldPath ?? file.path] as const,
        [t("Now"), file.after, file.path] as const,
      ]
        .filter(([, id]) => !empty(id))
        .map(async ([label, id, path]) => ({
          label,
          src: await commands.reviewPicture(root, id, path).catch(() => null),
        })),
    ).then((sides) => alive && setSides(sides));
  });
  return (
    <div class="rv-picture">
      <For each={sides()} keyed={(side) => side.label}>
        {(side) => (
          <figure>
            <Show
              when={side().src}
              fallback={<span class="rv-missing">{t("Too large to show")}</span>}
            >
              {(src) => <img src={src()} alt={side().label} />}
            </Show>
            <figcaption>{side().label}</figcaption>
          </figure>
        )}
      </For>
    </div>
  );
}

export function CommentCard(props: {
  comment: ReviewComment;
  onEdit(text: string): void;
  onRemove(): void;
}) {
  const [editing, setEditing] = createSignal(false);
  return (
    <div class="rv-comment" data-stale={props.comment.stale ? "" : undefined}>
      <Show
        when={!editing()}
        fallback={
          <CommentBox
            label={t("Edit comment")}
            draftKey={t("edit {0}", [props.comment.id])}
            text={props.comment.text}
            action={t("Save")}
            onDone={(text) => {
              setEditing(false);
              props.onEdit(text);
            }}
            onCancel={() => setEditing(false)}
          />
        }
      >
        <button
          type="button"
          class="rv-said"
          title={t("Edit")}
          onClick={() => setEditing(true)}
        >
          <Show when={props.comment.stale}>
            <span>{t("These lines are no longer part of the changes.")}</span>
          </Show>
          {props.comment.text}
        </button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={t("Remove the comment on {0}", [placeOf(props.comment)])}
          title={t("Remove")}
          onClick={() => props.onRemove()}
        >
          <Icon icon={Cancel01Icon} strokeWidth={1.75} />
        </Button>
      </Show>
    </div>
  );
}

export function CommentBox(props: {
  label: string;
  draftKey: string;
  text?: string;
  action: string;
  onDone(text: string): void;
  onCancel(): void;
}) {
  const key = untrack(() => props.draftKey);
  const [text, setText] = createSignal(
    untrack(() => draftText.get(key) || props.text || ""),
  );
  let box!: HTMLFormElement;
  onSettled(() => {
    const area = box.querySelector("textarea");
    area?.focus({ preventScroll: true });
    area?.setSelectionRange(area.value.length, area.value.length);
  });
  const done = () => {
    const value = text().trim();
    if (!value) return;
    draftText.set(key, "");
    props.onDone(value);
  };
  return (
    <form
      ref={box}
      class="rv-box"
      onSubmit={(event) => {
        event.preventDefault();
        done();
      }}
    >
      <Textarea
        rows={2}
        aria-label={props.label}
        placeholder={props.label}
        class="min-h-0 rounded-lg px-2.5 py-2 text-[13px] leading-5 md:text-[13px]"
        value={text()}
        onInput={(event) => {
          setText(event.currentTarget.value);
          draftText.set(key, event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Escape") {
            event.preventDefault();
            props.onCancel();
          }
          // WebKit reports the Enter that ends a composition as key code 229.
          if (event.key !== "Enter" || event.shiftKey || event.keyCode === 229)
            return;
          event.preventDefault();
          done();
        }}
      />
      <div>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={() => props.onCancel()}
        >
          
          {t("Cancel")}
        </Button>
        <Button
          type="submit"
          size="xs"
          variant="secondary"
          disabled={!text().trim()}
        >
          {props.action}
        </Button>
      </div>
    </form>
  );
}
