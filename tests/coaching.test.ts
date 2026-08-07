import test from 'node:test'; import assert from 'node:assert/strict';
import { CoachingEngine } from '../coaching/engine.ts'; import { defaultProfile } from '../learning/profile.ts';
test('debug requests use guided debugging', () => { const plan = new CoachingEngine().plan('Debug a failing API test', defaultProfile()); assert.equal(plan.strategy, 'guided-debugging'); });
test('architecture requests pause for architecture review', () => { const plan = new CoachingEngine().plan('Build a scalable database API design', defaultProfile()); assert.equal(plan.strategy, 'architecture-review'); });
