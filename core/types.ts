export type Skill = 'architecture' | 'debugging' | 'testing' | 'concurrency' | 'system_design' | 'sql' | 'frontend' | 'backend' | 'devops' | 'security' | 'communication' | 'reliability';
export type SkillMap = Record<Skill, number>;
export type CoachingLevel = 'beginner' | 'intermediate' | 'advanced';
export type StrategyName = 'design-first' | 'multiple-solutions' | 'intentional-gaps' | 'prediction' | 'trade-offs' | 'guided-debugging' | 'reflection' | 'code-review' | 'progressive-reveal' | 'architecture-review';
export type DecisionCategory = 'data' | 'api' | 'security' | 'testing' | 'structure' | 'state' | 'deployment' | 'performance' | 'concurrency' | 'dependencies' | 'reliability' | 'other';
export type DecisionStatus = 'proposed' | 'decided' | 'validated' | 'revisited';

export interface EngineeringDecision { id: string; project: string; category: DecisionCategory; context: string; optionsConsidered: string[]; selectedOption?: string; reasoning?: string; tradeOffs?: string[]; confidence?: number; outcome?: string; reflection?: string; relatedConcepts: Skill[]; status: DecisionStatus; timestamp: string; }
export interface DecisionCheckpoint { category: DecisionCategory; question: string; options: string[]; context: string; decision: EngineeringDecision; }
export interface EngineeringProfile { version: 2; skills: SkillMap; confidence: SkillMap; preferredLearningStyle: 'guided' | 'exploratory' | 'concise'; preferredThinkingStyle: 'analytical' | 'iterative' | 'systematic' | 'undetermined'; recentConcepts: string[]; recurringMistakes: string[]; repeatedStrengths: string[]; avoidedTopics: string[]; commonTradeOffs: string[]; decisionHistory: string[]; engineeringConfidence: number; riskAppetite: number; testingDiscipline: number; architectureMaturity: number; refactoringHabits: number; documentationHabits: number; sessions: number; updatedAt: string; }
export interface CoachingContext { prompt: string; profile: EngineeringProfile; intent: 'build' | 'debug' | 'review' | 'explain' | 'unknown'; concepts: Skill[]; difficulty: 1 | 2 | 3; level: CoachingLevel; decision?: DecisionCheckpoint; }
export interface CoachingPlan { strategy: StrategyName; level: CoachingLevel; rationale: string; milestones: string[]; preface: string; decision?: DecisionCheckpoint; intervention?: 'coach' | 'friction' | 'minimal'; }
export interface HarnessResponse { text: string; files?: string[]; commandOutput?: string; }
export interface Session { id: string; startedAt: string; adapter: string; }
