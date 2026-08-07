import type { DecisionCategory, DecisionCheckpoint, EngineeringDecision, EngineeringProfile, Skill } from '../types.ts';

const catalog: Array<{ category: DecisionCategory; pattern: RegExp; question: string; options: string[]; concepts: Skill[] }> = [
  { category: 'data', pattern: /database|postgres|mysql|sqlite|schema|data model/i, question: 'Which data model and persistence boundary best fit this project?', options: ['Relational database', 'Document store', 'Embedded/local storage', 'Defer persistence'], concepts: ['sql', 'system_design'] },
  { category: 'security', pattern: /auth|authentication|authorization|permission|secret|security/i, question: 'Which security model fits the threat model and user experience?', options: ['Session-based auth', 'JWT tokens', 'OAuth/OIDC', 'Defer auth behind a boundary'], concepts: ['security', 'architecture'] },
  { category: 'api', pattern: /api|endpoint|rest|graphql|rpc|contract/i, question: 'What API contract and boundary should other components depend on?', options: ['REST resource API', 'GraphQL schema', 'RPC interface', 'Internal module first'], concepts: ['backend', 'architecture'] },
  { category: 'testing', pattern: /test|testing|coverage|spec/i, question: 'What should be proved first, and at which test boundary?', options: ['Unit test', 'Integration test', 'End-to-end test', 'Property/contract test'], concepts: ['testing', 'communication'] },
  { category: 'structure', pattern: /folder|structure|module|architecture|refactor|boundary/i, question: 'Which module boundary keeps the design understandable as it grows?', options: ['Feature boundary', 'Layer boundary', 'Ports-and-adapters boundary', 'Keep it local until pressure appears'], concepts: ['architecture', 'communication'] },
  { category: 'state', pattern: /state management|redux|zustand|store|cache/i, question: 'Where should state live, and what is its source of truth?', options: ['Local component state', 'Server/cache state', 'Dedicated client store', 'URL or persisted state'], concepts: ['frontend', 'architecture'] },
  { category: 'deployment', pattern: /deploy|docker|ci|production|hosting|release/i, question: 'What deployment path is proportionate to the current risk?', options: ['Single process', 'Containerized service', 'Managed platform', 'Defer deployment automation'], concepts: ['devops', 'system_design'] },
  { category: 'performance', pattern: /performance|scale|latency|optimi[sz]|cache/i, question: 'What evidence justifies this performance intervention?', options: ['Measure first', 'Change the algorithm', 'Add caching', 'Add capacity'], concepts: ['system_design', 'debugging'] },
  { category: 'concurrency', pattern: /async|parallel|race|queue|worker|concurr/i, question: 'What concurrency model makes ordering and failure visible?', options: ['Synchronous flow', 'Bounded queue', 'Worker pool', 'Event-driven execution'], concepts: ['concurrency', 'reliability'] },
];

export function detectDecision(prompt: string, project = process.cwd()): DecisionCheckpoint | undefined {
  const found = catalog.find(entry => entry.pattern.test(prompt));
  if (!found) return undefined;
  const decision: EngineeringDecision = { id: crypto.randomUUID(), project, category: found.category, context: prompt, optionsConsidered: found.options, relatedConcepts: found.concepts, status: 'proposed', timestamp: new Date().toISOString() };
  return { category: found.category, question: found.question, options: found.options, context: prompt, decision };
}

export function decisionDifficulty(profile: EngineeringProfile, checkpoint: DecisionCheckpoint): 'friction' | 'coach' | 'minimal' { const relevant = checkpoint.decision.relatedConcepts.map(skill => profile.skills[skill]); const average = relevant.reduce((a, b) => a + b, 0) / relevant.length; return average < 4 ? 'coach' : average < 7 ? 'friction' : 'minimal'; }
