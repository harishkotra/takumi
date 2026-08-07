import type { StrategyName } from '../core/types.ts';
import type { Storage } from '../storage/types.ts';
export interface TelemetryEvent { at: string; type: 'session' | 'strategy' | 'concept' | 'decision' | 'reflection' | 'pattern' | 'debrief'; value: string; }
export class LocalTelemetry { private readonly storage: Storage; constructor(storage: Storage) { this.storage = storage; } async record(type: TelemetryEvent['type'], value: string): Promise<void> { const events = (await this.storage.read<TelemetryEvent[]>('telemetry')) ?? []; events.push({ at: new Date().toISOString(), type, value }); await this.storage.write('telemetry', events.slice(-500)); } async strategy(strategy: StrategyName): Promise<void> { await this.record('strategy', strategy); } }
