import { join } from 'node:path';
export interface TakumiConfig { adapter: 'pi' | 'opencode'; storageDir: string; storageBackend: 'json' | 'sqlite'; model?: { provider: 'openai' | 'anthropic' | 'openrouter' | 'ollama' | 'lm-studio' | 'openai-compatible'; baseUrl?: string; model?: string; }; }
/** Per-project state is the safe default; TAKUMI_HOME enables a deliberate shared profile. */
export const defaultConfig = (): TakumiConfig => ({ adapter: 'pi', storageDir: process.env.TAKUMI_HOME ?? join(process.cwd(), '.takumi'), storageBackend: 'json' });
