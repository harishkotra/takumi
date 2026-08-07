# Should Takumi Fork Pi?

**Recommendation: do not fork Pi now.** Build Takumi as a first-party Pi extension, with an optional custom client built on Pi's SDK/RPC surface. This gives Takumi control of the moment that matters—prompt, tool use, reflection, and profile updates—without taking ownership of an entire coding harness. Reconsider a maintained fork only if Takumi needs a fundamentally different default interaction model or an upstream API limitation makes the learning loop impossible.

Research date: 2026-08-08. Sources below are Pi's own repository and documentation.

## What Pi already provides

Pi is not merely a CLI binary. The upstream monorepo separates an interactive coding-agent CLI, an agent runtime with tool calling/state management, a multi-provider AI layer, telemetry contracts, and a terminal UI. It is MIT licensed. [Repository README](https://github.com/earendil-works/pi/blob/main/README.md)

Most importantly for Takumi, Pi's documented extension API can:

- subscribe to lifecycle events;
- register tools, slash commands, shortcuts, and flags;
- intercept or modify agent/tool activity;
- ask the developer questions via the terminal UI (including custom TUI components); and
- persist extension state into the Pi session.

The extension can live project-locally in `.pi/extensions/` or globally in `~/.pi/agent/extensions/`, and is hot-reloadable. [Extensions: overview and locations](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#extensions)

The hook timing is unusually well aligned to Takumi's purpose. The `input` hook can transform or handle raw user input before skill/template expansion; `before_agent_start` can then inject a persistent message or modify the system prompt. Pi exposes message, turn, tool, agent, session, compaction, and session-switch events; `agent_settled` denotes that no automatic retry or queued continuation remains. `tool_call` runs before execution and can block or mutate a tool call, enabling an intentional “plan before edit” checkpoint. [Extensions: lifecycle and agent events](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#lifecycle-overview) [input](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#input) [before_agent_start](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#before_agent_start) [tool_call](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#tool_call) [agent lifecycle](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#agent_start--agent_end--agent_settled)

## Fit against Takumi's learning loop

| Takumi need | Pi capability | Implication |
| --- | --- | --- |
| Coach before implementation | `before_agent_start` can add a learning-oriented system prompt/message. | Start with questions, constraints, and a plan—not a one-shot answer. |
| Progressive reveal and reflection | Extension commands plus `ctx.ui.select/input/confirm`, status widgets, and custom TUI components. | Make `/takumi`, `/hint`, `/reflect`, and explicit decision checkpoints native to Pi. |
| Observe practice, not only the initial prompt | Message/turn/tool events and `agent_settled`. | Infer skills from choices, tests, debugging and review behavior; prompt reflection only when a task settles. |
| Require a learning checkpoint before destructive action | `tool_call` can block or mutate the call before it executes. | Gate write/edit/bash actions behind a short learner plan when the coaching mode warrants it. |
| Persist an Engineering Profile | Pi extension session persistence plus Takumi's local profile store. | Keep profile ownership local to Takumi while attaching session evidence/durable cursors. |
| Preserve session learning history | Pi sessions are persistent and can be switched, forked, and compacted; extension events cover those transitions. | Associate profile evidence with a session/branch rather than treating each CLI launch as isolated. |
| Build a richer future surface | SDK exposes `AgentSession`: prompt, steer, follow-up, event subscription, state, and session runtime APIs. | A Takumi-owned TUI/app can embed Pi later without forking the agent engine. |

Sources: [extensions API](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md), [SDK session API](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md), [session events](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#session-events).

## Better integration choices, in order

1. **Pi extension (recommended first release).** Ship `@takumi/pi-extension` and have `takumi start` invoke Pi with it (or install it into `.pi/extensions`). Let Pi remain the interactive harness, while Takumi takes responsibility for pedagogy. The extension should own coaching modes, interaction checkpoints, reflection, and calls to the local profile service.
2. **Takumi client on Pi's SDK (when the learning UI outgrows a few panels).** The SDK supports an in-process `AgentSession`, streaming subscriptions, steering/follow-up messages, custom resource loading, and inline extensions. This permits a purpose-built Takumi interface while reusing Pi's model/provider/tool/session runtime. [SDK: AgentSession](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md#agentsession) [SDK: extensions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md#extensions)
3. **RPC bridge (when Takumi is a separate process or UI).** Pi's JSONL RPC mode streams events, accepts prompts/steering/follow-ups/abort, exposes session state and stats, and carries extension UI requests/responses. It is specifically documented for embedding in custom applications and IDEs. [RPC documentation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/rpc.md#rpc-mode)
4. **Fork only as an evidence-based last resort.** A fork is viable under MIT, but it adds ongoing merge, release, security, provider, tool, TUI and session-format compatibility responsibility. Those are all upstream concerns outside Takumi's differentiation. Pi also warns that extensions execute with full process permissions; a fork does not remove the need for a deliberate security model. [License and packages](https://github.com/earendil-works/pi/blob/main/README.md#all-packages) [extension security note](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#extension-locations)

## Concrete product direction

Replace Takumi's current “compose a coached prompt, then launch Pi” adapter with a **Takumi Pi extension**:

1. On `before_agent_start`, classify intent and inject the next smallest learning intervention, rather than embedding a static long prompt.
2. Add `/takumi plan`, `/takumi hint`, `/takumi explain`, `/takumi review`, and `/takumi reflect`; render the current coaching mode/profile signal in a footer/widget.
3. Collect a minimal local event summary from turn/tool/agent-settled events and `pi.appendEntry()` custom session entries, which are durable but excluded from the LLM context. Never silently grade hidden reasoning; explain what signal was observed and let the developer correct the profile. [Custom session entries](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md#piappendentrycustomtype-data)
4. On `agent_settled`, invite a short reflection and update the Engineering Profile only from explicit reflection plus observable artifacts (for example tests added or a chosen trade-off).
5. Use Pi session identifiers/branch events to keep evidence scoped, and make all profile data exportable/deletable.

This realizes the original ethos: Pi remains excellent at being an agent; Takumi becomes a deliberate practice environment around the developer's decisions. A fork would be more valuable only if testing demonstrates that Pi's extension/SDK/RPC interfaces cannot sustain that continuous, interruptible coaching experience.
