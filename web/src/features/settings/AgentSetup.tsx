import type { ConnectorStatus_Serialize } from "@/core/commands";
import { displayAgent } from "@/features/agents";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/Icon";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import {
  AgentRow,
  Line,
  ProgramLine,
  StartCommandLine,
  UsageLimitsLine,
} from "./agents/AgentRow";
import { Changes, CodexTrust } from "./agents/Changes";
import { CopyCommand } from "./agents/CopyCommand";
import { INSTALL } from "./agents/install";
import { Sessions } from "./agents/Sessions";
import type { AgentSetup } from "./agents/setup";
import { agentView, type SetupAgent } from "./agents/state";
import { describeError, SettingsError } from "./form";
import { askLimits, limitsAsked } from "./navigation";
import { t } from "@/i18n";

/** Claude Code or Codex: what the engine reports, and everything to change it. */
export function AgentSetupRow(props: {
  agent: SetupAgent;
  setup: AgentSetup;
  path?: string | null;
  connector?: ConnectorStatus_Serialize;
}) {
  const agent = untrack(() => props.agent);
  const setup = untrack(() => props.setup);
  const [open, setOpen] = createSignal(false);
  const view = createMemo(() =>
    agentView(setup.current(), setup.error(), agent),
  );
  const guide = () => {
    const { state } = view();
    return state === "notInstalled" ||
      state === "tooOld" ||
      state === "notSignedIn"
      ? state
      : undefined;
  };
  const version = () => {
    const { version, reason } = props.connector ?? {};
    // The connector keeps the version it saw when Terax started.
    return reason?.code === "version_unsupported" && view().state !== "tooOld"
      ? undefined
      : version;
  };
  const focusRow = () => {
    flush();
    document.getElementById(t("agent-{0}-toggle", [agent]))?.focus();
  };
  const review = () =>
    setup.review(false).then(() => {
      setOpen(true);
    });
  createEffect(
    () =>
      agent === "claude" && limitsAsked() && !!setup.current() && !setup.busy(),
    (now) => {
      if (!now) return;
      askLimits(false);
      void review();
    },
  );
  const act = () => {
    if (guide() || view().state === "needsSession") {
      setOpen(true);
      focusRow();
    } else if (view().action === "Try again") void setup.load();
    else void review();
  };
  return (
    <AgentRow
      agent={agent}
      setting={`agent.${agent}`}
      version={version()}
      state={view().text}
      problem={setup.plan() ? undefined : setup.error() || view().conflict}
      tone={view().tone}
      busy={setup.busy()}
      open={open()}
      onOpen={(next) => {
        setOpen(next);
        if (!next && setup.plan()) setup.cancel();
      }}
      action={
        <Show when={!setup.plan() && !(open() && guide())}>
          <Show
            when={
              view().state === "needsSession"
                ? !open() && t("Restart steps")
                : view().action
            }
          >
            {(action) => (
              <Button
                size="sm"
                variant={action() === "Set up" ? "default" : "outline"}
                disabled={setup.busy()}
                onClick={act}
              >
                {t(action())}
              </Button>
            )}
          </Show>
        </Show>
      }
    >
      <Show
        when={setup.plan()}
        keyed
        fallback={
          <>
            <Show when={guide()}>
              {(state) => (
                <Guide
                  agent={agent}
                  state={state()}
                  detail={
                    state() === "tooOld" &&
                    props.connector?.reason?.code === "version_unsupported"
                      ? props.connector.reason.message
                      : undefined
                  }
                  check={() => void setup.load()}
                />
              )}
            </Show>
            <Show when={view().state === "unavailable"}>
              <p class="text-[11.5px] text-muted-foreground">
                
                {t("Run")} {agent}  {t("--version in a terminal, then try again.")}
              </p>
            </Show>
            <Show when={setup.current()?.installed && !view().conflict}>
              <Show when={agent === "codex"}>
                <CodexTrust />
                <details class="text-[12px] leading-relaxed text-muted-foreground">
                  <summary class="cursor-pointer text-foreground">
                    
                    {t("Check Codex setup")}
                  </summary>
                  <p class="mt-1">
                    
                    {t("In hooks.json, Terax uses TERAX_CLI to run hook codex for SessionStart, UserPromptSubmit, PermissionRequest and Stop. Leave commands you don’t trust disabled.")}
                  </p>
                  <Show when={setup.current()?.coordination}>
                    <p class="mt-1">
                      
                      {t("Enter /mcp in Codex and look for agent_start under terax.")}
                    </p>
                  </Show>
                </details>
              </Show>
              <Show when={setup.status()?.sessions.length}>
                <Sessions
                  agent={agent}
                  sessions={setup.status()?.sessions ?? []}
                />
              </Show>
              <Line
                label={
                  setup.current()?.coordination ? t("Alerts and agent tools") : t("Alerts")
                }
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={setup.busy()}
                  onClick={() => void setup.review(true)}
                >
                  
                  {t("Remove")}
                </Button>
              </Line>
            </Show>
            <Show when={agent === "claude" && setup.current()?.installed}>
              <UsageLimitsLine review={review} />
            </Show>
            <Show when={props.path}>
              {(path) => (
                <>
                  <StartCommandLine agent={agent} />
                  <ProgramLine path={path()} />
                </>
              )}
            </Show>
          </>
        }
      >
        <Review
          agent={agent}
          setup={setup}
          done={focusRow}
          cancel={() => {
            setup.cancel();
            focusRow();
          }}
        />
      </Show>
    </AgentRow>
  );
}

/** What to type in a terminal when the agent itself is not ready. */
function Guide(props: {
  agent: SetupAgent;
  state: "notInstalled" | "tooOld" | "notSignedIn";
  detail?: string;
  check: () => void;
}) {
  const guide = () => INSTALL[props.agent];
  const [error, setError] = createSignal("");
  return (
    <div class="flex flex-col gap-2">
      <p class="text-[12.5px]">
        {props.state === "tooOld" ? t("Run this in a terminal.") : props.state === "notInstalled" ? t("Run this in a terminal, then start {0} and sign in.", [props.agent]) : t("Run this in a terminal and sign in.")}
      </p>
      <CopyCommand
        command={
          props.state === "tooOld"
            ? guide().update
            : props.state === "notInstalled"
              ? guide().install
              : props.agent
        }
      />
      <Show when={props.detail}>
        <p class="text-[11.5px] text-muted-foreground">{props.detail}</p>
      </Show>
      <div class="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={props.check}>
          
          {t("Check again")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            void openUrl(guide().docs).catch((cause) =>
              setError(describeError(cause)),
            )
          }
        >
          
          {t("Other ways")}
          <Icon icon={ArrowUpRight01Icon} size={12} strokeWidth={1.75} />
        </Button>
      </div>
      <SettingsError message={error()} />
    </div>
  );
}

/** Shows what would change before anything is written. */
function Review(props: {
  agent: SetupAgent;
  setup: AgentSetup;
  done: () => void;
  cancel: () => void;
}) {
  const setup = untrack(() => props.setup);
  const name = () => displayAgent(props.agent);
  const plan = () => setup.plan();
  let review!: HTMLElement;
  onSettled(() => review.focus());
  const codexSetup = () => props.agent === "codex" && !plan()?.removing;
  return (
    <section
      ref={review}
      tabindex={-1}
      aria-label={t("Review the changes for {0}", [name()])}
      class="flex flex-col gap-2.5 outline-none"
    >
      <h4 class="text-[13px] font-medium">
        {plan()?.removing ? t("Review removal") : t("Review changes")}
      </h4>
      <Show when={plan()}>
        {(plan) => <Changes agent={props.agent} plan={plan()} />}
      </Show>
      <Show when={!plan()?.removing && plan()?.limits !== "only"}>
        <p class="text-[12px] text-muted-foreground">
          
          {t("Restart open")} {name()}  {t("sessions after applying.")}
        </p>
      </Show>
      <SettingsError message={setup.error()} />
      <div class="flex flex-wrap gap-2">
        <Button
          aria-describedby={codexSetup() ? "codex-hook-review" : undefined}
          size="sm"
          variant={plan()?.removing ? "destructive" : "default"}
          disabled={setup.busy()}
          onClick={() =>
            void setup.apply().then((applied) => {
              if (applied) props.done();
            })
          }
        >
          {plan()?.removing ? t("Remove") : t("Apply")}
        </Button>
        <Show when={setup.error()}>
          <Button
            size="sm"
            variant="outline"
            disabled={setup.busy()}
            onClick={() => void setup.review(plan()?.removing ?? false)}
          >
            
            {t("Review again")}
          </Button>
        </Show>
        <Button
          size="sm"
          variant="ghost"
          disabled={setup.busy()}
          onClick={props.cancel}
        >
          
          {t("Cancel")}
        </Button>
      </div>
    </section>
  );
}
