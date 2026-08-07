import type { AgentAdapter } from '../adapters/types.ts';
import { CoachingEngine } from '../coaching/engine.ts';
import { ProfileService } from '../learning/profile.ts';
import { inferConcepts, inferSignals } from '../learning/inference.ts';
import { ReflectionEngine } from '../reflection/engine.ts';
import { LocalTelemetry } from '../telemetry/local.ts';
import { loadGovernance, governancePrompt } from './governance.ts';
export class Takumi {
  private readonly adapter: AgentAdapter; private readonly profiles: ProfileService; private readonly coaching: CoachingEngine; private readonly reflections: ReflectionEngine; private readonly telemetry?: LocalTelemetry;
  constructor(adapter: AgentAdapter, profiles: ProfileService, coaching = new CoachingEngine(), reflections = new ReflectionEngine(), telemetry?: LocalTelemetry) { this.adapter = adapter; this.profiles = profiles; this.coaching = coaching; this.reflections = reflections; this.telemetry = telemetry; }
  async start(prompt: string) { const profile = await this.profiles.load(); const plan = this.coaching.plan(prompt, profile); const governance = await loadGovernance(); await this.adapter.initialize(); const session = await this.adapter.startSession(); await this.adapter.injectPrompt(`${this.coaching.transform(prompt, plan)}\n\n${governancePrompt(governance)}`); const response = await this.adapter.receiveResponse(); const updatedProfile = await this.profiles.update(inferSignals(prompt, response.text, inferConcepts(prompt))); await this.telemetry?.strategy(plan.strategy); return { session, plan, response, profile: updatedProfile }; }
  async reflect(prompt: string): Promise<string[]> { const profile = await this.profiles.load(); return this.reflections.questions(this.coaching.plan(prompt, profile), profile); }
}
