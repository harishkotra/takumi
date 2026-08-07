import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';
import { BaseAdapter } from '../base.ts';
import type { HarnessResponse } from '../../core/types.ts';
export type OpenCodeProcessFactory = (command: string, args: string[], options: SpawnOptions) => ChildProcess;

/** OpenCode's native CLI boundary. Coaching policy remains in the core. */
export class OpenCodeAdapter extends BaseAdapter {
  readonly name = 'opencode';
  private readonly command: string; private readonly mode: 'interactive' | 'run'; private readonly createProcess: OpenCodeProcessFactory;
  private process?: ChildProcess; private completion?: Promise<number | null>; private output = ''; private failure?: Error;
  constructor(command = process.env.OPENCODE_COMMAND ?? 'opencode', createProcess: OpenCodeProcessFactory = (cmd, args, options) => spawn(cmd, args, options), mode: 'interactive' | 'run' = process.env.TAKUMI_OPENCODE_MODE === 'run' ? 'run' : 'interactive') { super(); this.command = command; this.createProcess = createProcess; this.mode = mode; }
  override async injectPrompt(prompt: string): Promise<void> { await super.injectPrompt(prompt); this.output = ''; this.failure = undefined; const args = this.mode === 'run' ? ['run', prompt] : ['--prompt', prompt]; this.process = this.createProcess(this.command, args, { cwd: process.cwd(), env: process.env, stdio: this.mode === 'interactive' ? 'inherit' : 'pipe' }); if (this.mode === 'run') { this.process.stdout?.on('data', chunk => { this.output += String(chunk); }); this.process.stderr?.on('data', chunk => { this.output += String(chunk); }); } this.process.once('error', error => { this.failure = error; }); this.completion = new Promise(resolve => { this.process?.once('close', resolve); this.process?.once('error', () => resolve(null)); }); }
  override async receiveResponse(): Promise<HarnessResponse> { if (!this.process || !this.completion) throw new Error('No OpenCode request is running. Call injectPrompt first.'); const code = await this.completion; this.process = undefined; this.completion = undefined; if (this.failure) throw new Error(`Could not launch OpenCode (${this.command}): ${this.failure.message}`); if (code !== 0) throw new Error(`OpenCode exited with code ${code ?? 'unknown'}:\n${this.output.trim()}`); return { text: this.mode === 'interactive' ? 'Interactive OpenCode session completed.' : this.output.trim() }; }
  override async pauseGeneration(): Promise<void> { if (this.process?.pid) this.process.kill('SIGSTOP'); await super.pauseGeneration(); }
  override async resumeGeneration(): Promise<void> { if (this.process?.pid) this.process.kill('SIGCONT'); await super.resumeGeneration(); }
  override async cancel(): Promise<void> { this.process?.kill('SIGTERM'); this.process = undefined; this.completion = undefined; await super.cancel(); }
}
