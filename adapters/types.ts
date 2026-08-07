import type { HarnessResponse, Session } from '../core/types.ts';

/** Harness boundary only: adapters translate Takumi calls into a harness's protocol. */
export interface AgentAdapter {
  readonly name: string;
  initialize(): Promise<void>;
  startSession(): Promise<Session>;
  pauseGeneration(): Promise<void>;
  resumeGeneration(): Promise<void>;
  readFiles(paths: string[]): Promise<Record<string, string>>;
  writeFiles(files: Record<string, string>): Promise<void>;
  runCommand(command: string): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  injectPrompt(prompt: string): Promise<void>;
  receiveResponse(): Promise<HarnessResponse>;
  cancel(): Promise<void>;
}
