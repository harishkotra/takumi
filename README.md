# Takumi

> An engineering craftsmanship layer for AI coding agents.

[![CI](https://github.com/harishkotra/takumi/actions/workflows/ci.yml/badge.svg)](https://github.com/harishkotra/takumi/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22.19-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Takumi sits between a developer and an AI coding harness. It is designed to improve engineering judgment, not maximize generated code.

Instead of optimizing for:

```text
Prompt → AI → Working software
```

Takumi optimizes for:

```text
Engineering decision → Developer contribution → Reflection → Growth → Working software
```

The developer remains the primary output. Working software is a consequence.

## What Takumi does

- Detects consequential engineering decisions instead of interrupting for trivial details.
- Asks the developer to state an approach, trade-off, or hypothesis before implementation.
- Adapts coaching independently across architecture, debugging, testing, security, backend, frontend, and other skills.
- Uses intentional friction when generating code would remove useful practice.
- Maintains a local Engineering Profile with competence, confidence, habits, strengths, recurring mistakes, and decision history.
- Produces project debriefs and longitudinal patterns that suggest the next useful practice.
- Keeps harness-specific behavior behind adapters; Pi is currently the native host and OpenCode has a compatible adapter.
- Runs locally by default. No analytics service or cloud account is required.

## Quick start

Requirements: Node.js `>=22.19.0`, npm, and a configured coding harness.

```sh
git clone https://github.com/harishkotra/takumi.git
cd takumi
npm install
npm test
npm start -- init
npm start -- start "Build an authenticated API"
```

`takumi init` creates project-local `.takumi/` state and provisions the governance documents `ARCHITECTURE.md` and `VISION_GUARDRAILS.md`. Takumi reads them at the start of every Pi session and requires architecture/vision alignment before implementation tools run.

Install Pi if needed:

```sh
npm install -g @mariozechner/pi-coding-agent
pi
```

Pi can also install Takumi as a package from a local checkout:

```sh
pi install /absolute/path/to/takumi
```

## In-session workflow

Start a task through Takumi:

```sh
npm start -- start "Choose a persistence strategy for a notes service"
```

Takumi opens Pi and guides the work through a decision checkpoint. Inside Pi:

| Command | Purpose |
| --- | --- |
| `/takumi plan` | Start or inspect a decision-centered plan |
| `/takumi hint` | Ask for one next-step hint, not a full solution |
| `/takumi review` | Review decisions, trade-offs, tests, and next improvement |
| `/takumi decisions` | View the project decision timeline |
| `/takumi reflect` | Record a short explicit reflection |
| `/takumi debrief` | Surface the latest project debrief and next practice |
| `/takumi profile` | Show current strengths and focus areas |

When the agent settles, Takumi updates local evidence, detects patterns, and prepares a debrief. It does not silently treat model output as proof of developer mastery.

## CLI

```text
takumi init                         Provision local state and governance docs
takumi start <request>              Launch Pi with native Takumi coaching
takumi profile                      Print the Engineering Profile
takumi profile export [path]        Export local learning data
takumi profile delete               Delete local profile, decisions, telemetry, debriefs
takumi reflect <milestone>          Generate reflection questions
takumi adapters                     List available harness adapters
takumi config                       Show effective configuration
takumi doctor                       Check storage, harness, and governance setup
```

Set `PI_COMMAND` or `OPENCODE_COMMAND` when a harness is outside `PATH`. Set `storageBackend` to `sqlite` in `.takumi/config.json` to use Node's built-in SQLite backend instead of JSON files. Set `TAKUMI_HOME` to intentionally share learning state across projects.

## Architecture

```text
Developer
   ↓
Pi / OpenCode adapter
   ↓
Takumi coaching + decision engine
   ↓
Developer checkpoint
   ↓
Harness agent
   ↓
Observable decisions + reflection
   ↓
Engineering Profile, patterns, and debrief
```

The core remains harness-agnostic:

- `core/decision-engine` — decisions, checkpoints, and timeline service
- `coaching` — adaptive strategy selection and strategy plugins
- `learning` — profile inference and longitudinal patterns
- `reflection` — reflection prompts and project debriefs
- `adapters` — replaceable harness boundaries
- `storage` — JSON and SQLite implementations
- `pi-extension` — native Pi host integration
- `cli` — launcher and local data operations

Read the detailed design in [docs/V2.md](docs/V2.md), [docs/DecisionEngine.md](docs/DecisionEngine.md), [docs/PiExtension.md](docs/PiExtension.md), and [ARCHITECTURE.md](ARCHITECTURE.md).

### Runtime architecture

```mermaid
flowchart TD
  Developer[Developer] --> Launcher[Takumi CLI]
  Launcher --> Pi[Pi TUI]
  Launcher --> OpenCode[OpenCode adapter]
  Pi --> Extension[Takumi Pi extension]
  Extension --> Input[Input interception]
  Input --> Decisions[Decision Engine]
  Decisions --> Checkpoint[Developer checkpoint]
  Checkpoint --> Agent[Harness agent]
  Agent --> Evidence[Observable decisions and tool activity]
  Evidence --> Profile[Engineering Profile]
  Evidence --> Patterns[Pattern Recognition]
  Patterns --> Debrief[Project Debrief]
  Debrief --> Reflection[Explicit reflection]
  Reflection --> Profile
```

### Request lifecycle

```ts
// Harness-neutral orchestration (core/takumi.ts)
const profile = await profileService.load();
const plan = coaching.plan(request, profile);
const governance = await loadGovernance();
const concepts = inferConcepts(request);

await adapter.injectPrompt(
  `${coaching.transform(request, plan)}\\n\\n${governancePrompt(governance)}`,
);

const response = await adapter.receiveResponse();
await profileService.update(inferSignals(request, response.text, concepts));
```

Pi uses the same domain services through native lifecycle hooks. Its extension can ask questions in the TUI, inject context before an agent turn, block implementation tools until alignment is explained, and persist compact session evidence.

## Technology stack

| Area | Technology | Why |
| --- | --- | --- |
| Runtime | Node.js 22.19+ | Native TypeScript stripping and built-in SQLite support |
| Language | TypeScript, strict mode | Explicit interfaces at every extension boundary |
| Harness | Pi native extension, OpenCode CLI adapter | Reuse existing agent capabilities |
| Persistence | JSON by default, SQLite optional | Local-first now; replaceable later |
| CLI | Node.js process/child-process APIs | No framework or daemon required |
| Testing | Node test runner and TypeScript checks | Fast, dependency-light verification |
| CI | GitHub Actions | Reproducible typecheck and test verification |

## Data model example

Engineering decisions are deliberately richer than a prompt log:

```ts
const decision: EngineeringDecision = {
  id: crypto.randomUUID(),
  project: process.cwd(),
  category: "security",
  context: "Add authentication to the API",
  optionsConsidered: ["Session-based auth", "JWT tokens", "OAuth/OIDC"],
  selectedOption: "Session-based auth",
  reasoning: "The browser client is first-party and needs revocation.",
  tradeOffs: ["Requires server-side session storage"],
  confidence: 0.7,
  relatedConcepts: ["security", "architecture"],
  status: "decided",
  timestamp: new Date().toISOString(),
};
```

The timeline, profile, telemetry, and latest debrief stay in `.takumi/`, which is intentionally ignored by Git.

## Extending Takumi

Add a harness by implementing `AgentAdapter` in [adapters/types.ts](adapters/types.ts). Add a coaching intervention by implementing `CoachingStrategy`. Add a persistence backend by implementing `Storage`. None of these extension points should contain the learning policy itself.

See [docs/AdapterGuide.md](docs/AdapterGuide.md), [docs/CoachingEngine.md](docs/CoachingEngine.md), and [examples/custom-strategy.ts](examples/custom-strategy.ts).

### Forking and contributing

```sh
git clone https://github.com/harishkotra/takumi.git
cd takumi
npm install
npm run typecheck
npm test
git switch -c feat/testing-coach
```

Before changing code, read [ARCHITECTURE.md](ARCHITECTURE.md) and [VISION_GUARDRAILS.md](VISION_GUARDRAILS.md). A useful contribution should name the engineering capability it develops, identify the owning module, and include a focused test.

Good next contributions include:

- A testing coach that asks for a failing example before implementation.
- A security coach that turns threat-model choices into decision checkpoints.
- Better outcome tracking that validates decisions against test and production evidence.
- A custom Pi TUI panel for the decision timeline and profile trends.
- A richer OpenCode integration with native tool-call governance.
- Export/import migrations between JSON and SQLite.
- Additional adapters for other coding harnesses without moving policy into adapter code.

## Development

```sh
npm install
npm run typecheck
npm test
npm pack --dry-run
```

The test suite covers adapters, decisions, coaching selection, profile updates, governance, debriefs, storage, and launcher behavior. Keep changes aligned with [VISION_GUARDRAILS.md](VISION_GUARDRAILS.md): Takumi should make developers more capable and independent, not merely more automated.

## Privacy and local data

Learning data is local by default in `.takumi/` and is ignored by Git. Export it explicitly when needed, and delete it with `takumi profile delete`. Pi session files remain governed by Pi's own configuration.

## Contributing

Please read [docs/Contributing.md](docs/Contributing.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [VISION_GUARDRAILS.md](VISION_GUARDRAILS.md) before making implementation changes. Every change should explain which engineering capability it improves and include focused tests.

## License

MIT. See [LICENSE](LICENSE).

---

Built by [Harish Kotra](https://harishkotra.me) · Explore more builds at [dailybuild.xyz](https://dailybuild.xyz).
