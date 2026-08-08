# LinkedIn post

I built Takumi, an open-source engineering craftsmanship layer for AI coding agents.

The premise is simple: coding agents optimize for working software, but engineers need to optimize for understanding, judgment, and independence.

Takumi sits around the harness and changes the loop:

Engineering decision → developer contribution → guided implementation → reflection → growth.

It currently integrates natively with Pi and provides an adapter boundary for OpenCode. It can:

• Detect consequential decisions such as authentication, persistence, API boundaries, testing strategy, deployment, and concurrency.
• Ask the developer to state an approach, trade-off, or hypothesis before implementation.
• Adapt coaching across individual skills and confidence levels.
• Use intentional friction when generating trivial code would remove useful practice.
• Maintain a local Engineering Profile with decision history, strengths, recurring mistakes, habits, and confidence.
• Detect longitudinal patterns and produce project debriefs with the next useful practice.
• Enforce ARCHITECTURE.md and VISION_GUARDRAILS.md alignment before implementation tools run.

The project is local-first, TypeScript-based, tested with Node’s test runner, and uses JSON or SQLite storage. No cloud service is required.

The goal is not more generated code. It is a developer who can explain the system, defend the trade-offs, and build something similar independently.

Open source: https://github.com/harishkotra/takumi

Built by [Harish Kotra](https://harishkotra.me). More builds: [dailybuild.xyz](https://dailybuild.xyz).
