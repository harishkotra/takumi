# Coaching engine

The engine classifies intent and relevant skills, infers a level from the Engineering Profile, and chooses a strategy. Current defaults are guided debugging for failures, architecture review for consequential design decisions, design-first for beginners, code review for advanced users, and progressive reveal otherwise.

Register custom `CoachingStrategy` instances ahead of the default to override selection. See `examples/custom-strategy.ts`.
