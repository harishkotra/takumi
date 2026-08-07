import type { CoachingContext, CoachingPlan, StrategyName } from '../core/types.ts';
import type { CoachingStrategy } from './strategy.ts';

/** Deliberate-practice intervention for work too small to outsource. */
export class IntentionalFrictionStrategy implements CoachingStrategy {
  readonly name: StrategyName = 'intentional-gaps';
  applies(context: CoachingContext): boolean { return context.level === 'advanced' && /rename|format|boilerplate|simple typo|trivial/i.test(context.prompt); }
  createPlan(context: CoachingContext): CoachingPlan { return { strategy: this.name, level: context.level, intervention: 'friction', rationale: 'This is a useful independent practice opportunity; generated implementation would remove the practice.', milestones: ['Attempt the small change yourself', 'Run the relevant check', 'Explain what made it easy or difficult'], preface: 'I think you are ready to make this change yourself. Try it, then ask me to review your reasoning.' }; }
}

export class StrategyRegistry {
  private readonly strategies: CoachingStrategy[] = [];
  register(strategy: CoachingStrategy): this { this.strategies.push(strategy); return this; }
  all(): CoachingStrategy[] { return [...this.strategies]; }
}
