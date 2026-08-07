import test from 'node:test'; import assert from 'node:assert/strict';
import { ProfileService } from '../learning/profile.ts'; import type { Storage } from '../storage/types.ts';
class MemoryStorage implements Storage { data = new Map<string, unknown>(); async read<T>(key: string): Promise<T | undefined> { return this.data.get(key) as T | undefined; } async write<T>(key: string, value: T): Promise<void> { this.data.set(key, value); } }
test('profile retains learning signals', async () => { const profiles = new ProfileService(new MemoryStorage()); const result = await profiles.update([{ skill: 'testing', delta: 1, concept: 'unit tests' }]); assert.equal(result.skills.testing, 6); assert.deepEqual(result.recentConcepts, ['unit tests']); assert.equal(result.sessions, 1); });
