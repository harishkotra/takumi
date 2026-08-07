# Pi extension

Takumi is a native Pi extension, not a prompt wrapper. The launcher runs:

```sh
pi --extension /path/to/takumi/pi-extension/index.ts "your request"
```

The extension uses Pi’s `input` hook to request a developer-owned first approach for consequential design work. It injects the selected coaching plan just before the agent begins, shows coaching status in Pi’s UI, persists small local session records, and exposes `/takumi` commands.

## Governance checkpoint

`takumi init` creates `ARCHITECTURE.md` and `VISION_GUARDRAILS.md` in the project. At `session_start`, the extension reads both documents. For implementation requests, it asks the developer to state the owning boundary and the vision alignment, injects both documents into Pi's pre-agent context, and requires the agent to begin with explicit `Architecture alignment:` and `Vision alignment:` statements. Write, edit, and bash calls are blocked until that explanation is present.

## In-session workflow

1. Start with `npm start -- start "Build a small API with tests"`.
2. Answer Takumi’s checkpoint with your smallest design or assumption.
3. Let Pi question the approach; write or revise meaningful pieces yourself.
4. Use `/takumi hint` for one next-step hint, or `/takumi review` for feedback on the decisions and tests.
5. Use `/takumi reflect` after a milestone. Only that explicit reflection adjusts a skill score.

`/takumi profile` displays the current local focus areas and `/takumi plan` starts a coaching plan before a task.

## Data and safety

Takumi stores the Engineering Profile and local-only telemetry in `.takumi/`. It persists a compact `takumi-turn` or `takumi-reflection` entry in Pi’s session file; those records are not put into the LLM conversation. The extension does not silently score model output as developer mastery.
