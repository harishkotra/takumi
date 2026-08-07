import type { DecisionStatus, EngineeringDecision } from '../types.ts';
import type { Storage } from '../../storage/types.ts';
export class DecisionService {
  private readonly storage: Storage; private readonly key: string;
  constructor(storage: Storage, key = 'decision-timeline') { this.storage = storage; this.key = key; }
  async list(project?: string): Promise<EngineeringDecision[]> { const all = (await this.storage.read<EngineeringDecision[]>(this.key)) ?? []; return project ? all.filter(decision => decision.project === project) : all; }
  async save(decision: EngineeringDecision): Promise<EngineeringDecision> { const all = await this.list(); const index = all.findIndex(existing => existing.id === decision.id); if (index >= 0) all[index] = decision; else all.push(decision); await this.storage.write(this.key, all.slice(-1000)); return decision; }
  async decide(id: string, selectedOption: string, reasoning: string, confidence = 0.5, tradeOffs: string[] = []): Promise<EngineeringDecision | undefined> { const all = await this.list(); const decision = all.find(item => item.id === id); if (!decision) return undefined; Object.assign(decision, { selectedOption, reasoning, confidence: Math.max(0, Math.min(1, confidence)), tradeOffs, status: 'decided' as DecisionStatus }); await this.storage.write(this.key, all); return decision; }
}
