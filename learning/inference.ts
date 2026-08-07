import type { CoachingLevel, EngineeringProfile, Skill } from '../core/types.ts';
import type { LearningSignal } from './profile.ts';
const words: Array<[RegExp, Skill]> = [[/test|spec|assert/i, 'testing'], [/debug|error|bug|trace/i, 'debugging'], [/api|server|database|service/i, 'backend'], [/ui|component|css|frontend/i, 'frontend'], [/auth|security|permission/i, 'security'], [/deploy|docker|ci/i, 'devops'], [/race|async|parallel/i, 'concurrency'], [/schema|sql|query/i, 'sql'], [/architect|design|scal/i, 'architecture']];
export function inferConcepts(prompt: string): Skill[] { return [...new Set(words.filter(([regex]) => regex.test(prompt)).map(([, skill]) => skill))]; }
export function inferLevel(profile: EngineeringProfile, concepts: Skill[]): CoachingLevel { const scores = (concepts.length ? concepts : Object.keys(profile.skills) as Skill[]).map(skill => profile.skills[skill]); const average = scores.reduce((a, b) => a + b, 0) / scores.length; return average < 4 ? 'beginner' : average < 7 ? 'intermediate' : 'advanced'; }
export function inferSignals(prompt: string, response: string, concepts: Skill[]): LearningSignal[] {
  const hints = (prompt.match(/help|stuck|don't know|show me/gi) ?? []).length;
  return concepts.map(skill => ({
    skill, concept: skill,
    delta: /why|trade-?off|test|explain|hypothesis/i.test(response) ? 0.2 : 0,
    confidenceDelta: /why|trade-?off|test|explain|hypothesis/i.test(response) ? 0.12 : 0,
    requiredHints: hints,
    habit: skill === 'testing' && /test|spec|assert/i.test(response) ? 'testing' : skill === 'architecture' && /boundary|trade-?off|design/i.test(response) ? 'architecture' : undefined,
    strength: /I chose|I decided|trade-?off/i.test(response) ? `${skill} decision practice` : undefined,
    avoided: /don't know|not sure|skip|later/i.test(response) ? skill : undefined,
  }));
}
