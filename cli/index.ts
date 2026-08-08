#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PiAdapter } from '../adapters/pi/index.ts';
import { OpenCodeAdapter } from '../adapters/opencode/index.ts';
import { AdapterRegistry } from '../adapters/registry.ts';
import { defaultConfig } from '../config/config.ts';
import { ProfileService } from '../learning/profile.ts';
import { JsonStorage } from '../storage/json-storage.ts';
import { SqliteStorage } from '../storage/sqlite-storage.ts';
import { deleteLocalData, exportLocalData } from '../storage/data-management.ts';
import { Takumi } from '../core/takumi.ts';
import { CoachingEngine } from '../coaching/engine.ts';
import { piLaunchArgs } from './pi-launcher.ts';
import { printTakumiBanner } from './banner.ts';
const [command, ...args] = process.argv.slice(2); const defaults = defaultConfig();
printTakumiBanner();
async function loadConfig() { try { return { ...defaults, ...JSON.parse(await readFile(resolve(process.cwd(), '.takumi/config.json'), 'utf8')) }; } catch { return defaults; } }
const config = await loadConfig(); const storage = config.storageBackend === 'sqlite' ? new SqliteStorage(resolve(config.storageDir, 'takumi.db')) : new JsonStorage(config.storageDir); const registry = new AdapterRegistry().register(new PiAdapter()).register(new OpenCodeAdapter());
const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const governanceDocs = ['ARCHITECTURE.md', 'VISION_GUARDRAILS.md'];
async function provisionGovernanceDocs(): Promise<void> { for (const name of governanceDocs) { const destination = resolve(process.cwd(), name); if (!existsSync(destination)) await writeFile(destination, await readFile(resolve(sourceRoot, name))); } }
const usage = () => console.log('takumi <init|start|profile|explain|review|reflect|adapters|config|doctor> [prompt]');
if (!command || command === '--help') usage();
else if (command === 'init') { await mkdir('.takumi', { recursive: true }); const file = resolve('.takumi/config.json'); if (!existsSync(file)) await writeFile(file, JSON.stringify(config, null, 2) + '\n'); await provisionGovernanceDocs(); console.log(`Initialized Takumi in ${process.cwd()} with ${governanceDocs.join(' and ')}`); }
else if (command === 'profile') { if (args[0] === 'export') { const destination = resolve(args[1] ?? resolve(config.storageDir, 'takumi-export.json')); await mkdir(dirname(destination), { recursive: true }); await writeFile(destination, `${JSON.stringify(await exportLocalData(storage), null, 2)}\n`); console.log(`Exported local learning data to ${destination}`); } else if (args[0] === 'delete') { await deleteLocalData(storage); console.log('Deleted local Takumi profile, decisions, telemetry, and debrief data.'); } else console.log(JSON.stringify(await new ProfileService(storage).load(), null, 2)); }
else if (command === 'adapters') console.log(registry.names().join('\n'));
else if (command === 'config') console.log(JSON.stringify(config, null, 2));
else if (command === 'doctor') { const docs = governanceDocs.map(name => `${name}: ${existsSync(resolve(process.cwd(), name)) ? 'present' : 'missing'}`); console.log(`✓ storage: ${config.storageDir}\n✓ Pi: native Takumi extension\n✓ adapters: ${registry.names().join(', ')}\n✓ ${docs.join('\n✓ ')}\n✓ model: provider-agnostic (configured by harness)`); }
else if (command === 'reflect') { const prompt = args.join(' '); if (!prompt) { console.error('Usage: takumi reflect <what you worked on>'); process.exitCode = 1; } else { const profile = await new ProfileService(storage).load(); const { ReflectionEngine } = await import('../reflection/engine.ts'); const { CoachingEngine } = await import('../coaching/engine.ts'); console.log((new ReflectionEngine().questions(new CoachingEngine().plan(prompt, profile), profile)).map(question => `• ${question}`).join('\n')); } }
else if (['start', 'explain', 'review'].includes(command)) { const prompt = args.join(' '); if (!prompt) { console.error(`Usage: takumi ${command} <prompt>`); process.exitCode = 1; } else if (config.adapter === 'pi') { console.log('Takumi → opening Pi with the native coaching extension…'); const child = spawn(process.env.PI_COMMAND ?? 'pi', piLaunchArgs(`${command}: ${prompt}`), { cwd: process.cwd(), env: process.env, stdio: 'inherit' }); const exitCode = await new Promise<number | null>((resolve, reject) => { child.once('close', resolve); child.once('error', reject); }).catch(error => { throw new Error(`Could not launch Pi: ${error instanceof Error ? error.message : String(error)}. Set PI_COMMAND if Pi is outside PATH.`); }); process.exitCode = exitCode ?? 1; } else { console.log(`Takumi → opening ${config.adapter} with a coached session…`); const result = await new Takumi(registry.get(config.adapter), new ProfileService(storage), new CoachingEngine()).start(`${command}: ${prompt}`); console.log(`\nCoaching: ${result.plan.strategy}\n${result.response.text}`); } }
else { console.error(`Unknown command: ${command}`); usage(); process.exitCode = 1; }
