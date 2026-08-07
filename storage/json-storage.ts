import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Storage } from './types.ts';
export class JsonStorage implements Storage {
  private readonly root: string;
  constructor(root: string) { this.root = root; }
  private file(key: string): string { return join(this.root, `${key}.json`); }
  async read<T>(key: string): Promise<T | undefined> { try { return JSON.parse(await readFile(this.file(key), 'utf8')) as T; } catch (error: any) { if (error.code === 'ENOENT') return undefined; throw error; } }
  async write<T>(key: string, value: T): Promise<void> { const path = this.file(key); await mkdir(dirname(path), { recursive: true }); await writeFile(path, `${JSON.stringify(value, null, 2)}\n`); }
  async remove(key: string): Promise<void> { await rm(this.file(key), { force: true }); }
}
