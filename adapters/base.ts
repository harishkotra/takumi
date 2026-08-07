import { readFile, writeFile } from 'node:fs/promises';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import type { AgentAdapter } from './types.ts';
import type { HarnessResponse, Session } from '../core/types.ts';
const execute = promisify(exec);

/** Local protocol adapter used by concrete adapters until their native RPC is configured. */
export abstract class BaseAdapter implements AgentAdapter {
  abstract readonly name: string;
  protected prompt = ''; protected paused = false;
  async initialize(): Promise<void> { /* native adapter setup belongs in subclasses */ }
  async startSession(): Promise<Session> { return { id: crypto.randomUUID(), startedAt: new Date().toISOString(), adapter: this.name }; }
  async pauseGeneration(): Promise<void> { this.paused = true; }
  async resumeGeneration(): Promise<void> { this.paused = false; }
  async readFiles(paths: string[]): Promise<Record<string, string>> { return Object.fromEntries(await Promise.all(paths.map(async path => [path, await readFile(path, 'utf8')] as const))); }
  async writeFiles(files: Record<string, string>): Promise<void> { await Promise.all(Object.entries(files).map(([path, content]) => writeFile(path, content))); }
  async runCommand(command: string): Promise<{ stdout: string; stderr: string; exitCode: number }> { try { const { stdout, stderr } = await execute(command); return { stdout, stderr, exitCode: 0 }; } catch (error: any) { return { stdout: error.stdout ?? '', stderr: error.stderr ?? String(error), exitCode: error.code ?? 1 }; } }
  async injectPrompt(prompt: string): Promise<void> { if (this.paused) throw new Error('Generation is paused'); this.prompt = prompt; }
  async receiveResponse(): Promise<HarnessResponse> { return { text: `Prompt queued for ${this.name}. Configure its command transport to execute it.`, files: [] }; }
  async cancel(): Promise<void> { this.prompt = ''; this.paused = false; }
}
