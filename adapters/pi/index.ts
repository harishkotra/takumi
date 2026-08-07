import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';
import { BaseAdapter } from '../base.ts';
import type { HarnessResponse } from '../../core/types.ts';

export type PiProcessFactory = (command: string, args: string[], options: SpawnOptions) => ChildProcess;

/**
 * Runs Pi directly in its TUI by default. Pi retains control of its normal
 * filesystem and model configuration; Takumi supplies only the coached prompt.
 */
export class PiAdapter extends BaseAdapter {
  readonly name = 'pi';
  private process?: ChildProcess;
  private output = '';
  private failure?: Error;
  private completion?: Promise<number | null>;
  private readonly command: string;
  private readonly createProcess: PiProcessFactory;
  private readonly onOutput: (text: string) => void;
  private readonly mode: 'interactive' | 'print';

  constructor(command = process.env.PI_COMMAND ?? 'pi', createProcess: PiProcessFactory = (command, args, options) => spawn(command, args, options), onOutput: (text: string) => void = text => process.stdout.write(text), mode: 'interactive' | 'print' = process.env.TAKUMI_PI_MODE === 'print' ? 'print' : 'interactive') { super(); this.command = command; this.createProcess = createProcess; this.onOutput = onOutput; this.mode = mode; }

  override async initialize(): Promise<void> { /* Pi validates its model configuration when it starts. */ }

  override async pauseGeneration(): Promise<void> { if (this.process?.pid) this.process.kill('SIGSTOP'); await super.pauseGeneration(); }
  override async resumeGeneration(): Promise<void> { if (this.process?.pid) this.process.kill('SIGCONT'); await super.resumeGeneration(); }

  override async injectPrompt(prompt: string): Promise<void> {
    await super.injectPrompt(prompt);
    this.output = ''; this.failure = undefined;
    const args = this.mode === 'print' ? ['--print', prompt] : [prompt];
    this.process = this.createProcess(this.command, args, { cwd: process.cwd(), env: process.env, stdio: this.mode === 'interactive' ? 'inherit' : 'pipe' });
    if (this.mode === 'print') {
      this.process.stdout?.on('data', chunk => { const text = String(chunk); this.output += text; this.onOutput(text); });
      this.process.stderr?.on('data', chunk => { const text = String(chunk); this.output += text; this.onOutput(text); });
    }
    this.process.once('error', error => { this.failure = error; });
    // Register completion while spawning, so a fast Pi failure/exit cannot be missed.
    this.completion = new Promise(resolve => {
      this.process?.once('close', resolve);
      this.process?.once('error', () => resolve(null));
    });
  }

  override async receiveResponse(): Promise<HarnessResponse> {
    const child = this.process;
    if (!child) throw new Error('No Pi request is running. Call injectPrompt first.');
    const completion = this.completion;
    if (!completion) throw new Error('Pi process has no completion handler.');
    const code = await completion;
    this.process = undefined;
    this.completion = undefined;
    if (this.failure) throw this.launchError(this.failure);
    if (code !== 0) throw new Error(`Pi exited with code ${code ?? 'unknown'}:\n${this.output.trim()}`);
    return { text: this.mode === 'interactive' ? 'Interactive Pi session completed.' : this.output.trim() };
  }

  override async cancel(): Promise<void> { this.process?.kill('SIGTERM'); this.process = undefined; this.completion = undefined; await super.cancel(); }

  private launchError(error: unknown): Error {
    const detail = error instanceof Error ? error.message : String(error);
    return new Error(`Could not launch Pi (${this.command}): ${detail}. Install it with \`npm install -g @mariozechner/pi-coding-agent\`, or set PI_COMMAND to its executable path.`);
  }
}
