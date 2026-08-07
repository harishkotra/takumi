import type { CoachingContext, CoachingPlan, EngineeringProfile } from '../core/types.ts';
import { detectDecision } from '../core/decision-engine/index.ts';
import { inferConcepts, inferLevel } from '../learning/inference.ts';
import { DefaultStrategy, type CoachingStrategy } from './strategy.ts';
import { IntentionalFrictionStrategy } from './plugins.ts';
export class CoachingEngine {
  private readonly strategies: CoachingStrategy[];
  constructor(strategies: CoachingStrategy[] = [new IntentionalFrictionStrategy(), new DefaultStrategy()]) { this.strategies = strategies; }
  plan(prompt: string, profile: EngineeringProfile): CoachingPlan { const intent = /debug|fix|error|broken/i.test(prompt) ? 'debug' : /review/i.test(prompt) ? 'review' : /explain|why|what is/i.test(prompt) ? 'explain' : /build|create|add|implement/i.test(prompt) ? 'build' : 'unknown'; const concepts = inferConcepts(prompt); const context: CoachingContext = { prompt, profile, intent, concepts, difficulty: concepts.length > 2 ? 3 : concepts.length ? 2 : 1, level: inferLevel(profile, concepts), decision: detectDecision(prompt) }; return (this.strategies.find(strategy => strategy.applies(context)) ?? new DefaultStrategy()).createPlan(context); }
  transform(prompt: string, plan: CoachingPlan): string { return `You are operating through Takumi, an engineering craftsmanship layer. Do not jump straight to a complete solution.\n\nCoaching mode: ${plan.strategy}\nDeveloper level: ${plan.level}\nMilestones:\n${plan.milestones.map((m, i) => `${i + 1}. ${m}`).join('\n')}\n\nFirst response: ${plan.preface}\n\nOriginal developer request:\n${prompt}`; }
}
