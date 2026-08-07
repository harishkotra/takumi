import type { CoachingPlan, EngineeringProfile } from '../core/types.ts';
export class ReflectionEngine {
  questions(plan: CoachingPlan, profile: EngineeringProfile): string[] { const weakest = Object.entries(profile.skills).sort(([, a], [, b]) => a - b)[0]?.[0] ?? 'engineering'; const core = plan.strategy === 'guided-debugging' ? ['What evidence ruled out your first hypothesis?', 'What would make this failure easier to diagnose next time?'] : ['What trade-off did you make?', 'Could this be simpler?']; return [...core, `What is one ${weakest} idea you would reuse in the next task?`]; }
}
