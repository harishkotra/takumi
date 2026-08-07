import type { Storage } from './types.ts';
const keys = ['engineering-profile', 'decision-timeline', 'telemetry', 'latest-debrief'];
export async function exportLocalData(storage: Storage): Promise<Record<string, unknown>> { const result: Record<string, unknown> = {}; for (const key of keys) result[key] = await storage.read(key); return result; }
export async function deleteLocalData(storage: Storage): Promise<void> { for (const key of keys) await storage.remove?.(key); }
