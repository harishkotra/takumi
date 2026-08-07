# Architecture

For Pi, the request path is `Takumi launcher → Pi TUI → Takumi Pi extension → Coaching/Learning core → Pi agent runtime`. The extension injects pedagogy at Pi's native input, pre-agent, tool, session, and settled-event seams. The Coaching Engine only accepts domain types; it never imports Pi.

The harness-neutral core now includes a Decision Engine for consequential decisions and a Learning Patterns Engine for longitudinal observations. Reflection owns project debrief generation; it does not update adapters or invoke models.

Extension points are `AgentAdapter`, `CoachingStrategy`, and `Storage`. Pi is now a native host through `pi-extension/index.ts`; OpenCode remains a local protocol shell until its transport is wired in its subclass.
