import type { EngineeringProfile, Skill, SkillMap } from '../core/types.ts';
import type { Storage } from '../storage/types.ts';

const initialSkills: SkillMap = { architecture: 5, debugging: 5, testing: 5, concurrency: 5, system_design: 5, sql: 5, frontend: 5, backend: 5, devops: 5, security: 5, communication: 5, reliability: 5 };
const clamp = (value: number, min = 0, max = 10) => Math.max(min, Math.min(max, value));
export const defaultProfile = (): EngineeringProfile => ({ version: 2, skills: { ...initialSkills }, confidence: { ...initialSkills }, preferredLearningStyle: 'guided', preferredThinkingStyle: 'undetermined', recentConcepts: [], recurringMistakes: [], repeatedStrengths: [], avoidedTopics: [], commonTradeOffs: [], decisionHistory: [], engineeringConfidence: 5, riskAppetite: 5, testingDiscipline: 5, architectureMaturity: 5, refactoringHabits: 5, documentationHabits: 5, sessions: 0, updatedAt: new Date().toISOString() });

function migrate(input: Partial<EngineeringProfile> | undefined): EngineeringProfile {
  const fresh = defaultProfile(); if (!input) return fresh;
  const profile = { ...fresh, ...input, version: 2 as const, skills: { ...fresh.skills, ...(input.skills ?? {}) }, confidence: { ...fresh.confidence, ...(input.confidence ?? input.skills ?? {}) } };
  return profile;
}
export interface LearningSignal { skill: Skill; delta?: number; confidenceDelta?: number; concept?: string; mistake?: string; strength?: string; avoided?: string; tradeOff?: string; requiredHints?: number; habit?: 'testing' | 'architecture' | 'refactoring' | 'documentation'; }
export class ProfileService {
  private readonly storage: Storage; private readonly key: string;
  constructor(storage: Storage, key = 'engineering-profile') { this.storage = storage; this.key = key; }
  async load(): Promise<EngineeringProfile> { return migrate(await this.storage.read<EngineeringProfile>(this.key)); }
  async update(signals: LearningSignal[]): Promise<EngineeringProfile> {
    const profile = await this.load();
    for (const signal of signals) {
      const hintPenalty = signal.requiredHints ? -Math.min(signal.requiredHints * 0.15, 0.5) : 0; const delta = (signal.delta ?? 0) + hintPenalty; const confidenceDelta = signal.confidenceDelta ?? delta * 0.5;
      profile.skills[signal.skill] = clamp(profile.skills[signal.skill] + delta, 1, 10); profile.confidence[signal.skill] = clamp(profile.confidence[signal.skill] + confidenceDelta, 1, 10);
      if (signal.concept) profile.recentConcepts = [signal.concept, ...profile.recentConcepts.filter(x => x !== signal.concept)].slice(0, 20);
      if (signal.mistake) profile.recurringMistakes = [signal.mistake, ...profile.recurringMistakes.filter(x => x !== signal.mistake)].slice(0, 20);
      if (signal.strength) profile.repeatedStrengths = [signal.strength, ...profile.repeatedStrengths.filter(x => x !== signal.strength)].slice(0, 20);
      if (signal.avoided) profile.avoidedTopics = [signal.avoided, ...profile.avoidedTopics.filter(x => x !== signal.avoided)].slice(0, 20);
      if (signal.tradeOff) profile.commonTradeOffs = [signal.tradeOff, ...profile.commonTradeOffs.filter(x => x !== signal.tradeOff)].slice(0, 20);
      if (signal.habit === 'testing') profile.testingDiscipline = clamp(profile.testingDiscipline + delta);
      if (signal.habit === 'architecture') profile.architectureMaturity = clamp(profile.architectureMaturity + delta);
      if (signal.habit === 'refactoring') profile.refactoringHabits = clamp(profile.refactoringHabits + delta);
      if (signal.habit === 'documentation') profile.documentationHabits = clamp(profile.documentationHabits + delta);
    }
    profile.engineeringConfidence = clamp(Object.values(profile.confidence).reduce((a, b) => a + b, 0) / Object.values(profile.confidence).length);
    profile.sessions++; profile.updatedAt = new Date().toISOString(); await this.storage.write(this.key, profile); return profile;
  }
}
