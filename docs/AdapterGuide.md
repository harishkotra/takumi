# Adapter guide

Implement `AgentAdapter` from `adapters/types.ts`, then register it in `AdapterRegistry`. Keep it transport-only: session lifecycle, files, commands, prompts, responses, and cancellation. It must not select learning strategies or update profiles. `Takumi.start()` adds the harness-neutral governance context and coaching plan before calling `injectPrompt()`, so every adapter gets the same architectural guardrails.

Adapters are intentionally async so an SDK, subprocess, HTTP API, or MCP transport can be used without changing callers.
