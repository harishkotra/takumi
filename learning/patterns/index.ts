import type { EngineeringDecision, EngineeringProfile } from '../../core/types.ts';
export interface EngineeringPattern { id: string; observation: string; evidence: string[]; coachingOpportunity: string; confidence: number; }
export class PatternEngine {
  analyze(profile: EngineeringProfile, decisions: EngineeringDecision[]): EngineeringPattern[] {
    const patterns: EngineeringPattern[] = [];
    if (profile.testingDiscipline < 4) patterns.push({ id: 'testing-discipline', observation: 'Testing is not yet a consistent part of the workflow.', evidence: [`testing score ${profile.testingDiscipline.toFixed(1)}`], coachingOpportunity: 'Invite a test-first slice before implementation.', confidence: 0.8 });
    if (profile.architectureMaturity >= 7 && profile.testingDiscipline < 5) patterns.push({ id: 'architecture-without-proof', observation: 'Architecture thinking is stronger than verification habits.', evidence: ['architecture score exceeds testing discipline'], coachingOpportunity: 'Connect each design decision to an executable proof.', confidence: 0.7 });
    const categoryCounts = new Map<string, number>(); for (const decision of decisions) categoryCounts.set(decision.category, (categoryCounts.get(decision.category) ?? 0) + 1);
    const repeated = [...categoryCounts.entries()].find(([, count]) => count >= 3); if (repeated) patterns.push({ id: `repeated-${repeated[0]}`, observation: `You repeatedly make ${repeated[0]} decisions.`, evidence: [`${repeated[1]} decisions in this history`], coachingOpportunity: 'Compare the trade-offs across those decisions before choosing another default.', confidence: 0.75 });
    if (profile.recurringMistakes.length >= 2) patterns.push({ id: 'recurring-mistakes', observation: 'Some mistakes are recurring across sessions.', evidence: profile.recurringMistakes.slice(0, 3), coachingOpportunity: `Practice one small deliberate exercise around ${profile.recurringMistakes[0]}.`, confidence: 0.85 });
    return patterns.slice(0, 3);
  }
}
