# Decision Engine

Takumi treats engineering decisions—not prompts or chat turns—as its central learning object.

The detector recognizes consequential categories such as data, API, security, testing, structure, state, deployment, performance, concurrency, reliability, and dependencies. It creates an `EngineeringDecision` with context, options, related concepts, confidence, trade-offs, outcome, reflection, project, and timestamp.

The Pi extension persists decisions to `.takumi/decision-timeline.json`, asks a checkpoint question, and records the selected option and reasoning. It does not interrupt for trivial implementation details. The `DecisionService` is storage-backed and harness-neutral.
