import type { Storage } from './types.ts';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

/** SQLite backend using Node 22+'s built-in node:sqlite; no native dependency required. */
export class SqliteStorage implements Storage {
  private readonly database: any;
  constructor(path: string) { // @ts-ignore node:sqlite is available in the supported Node runtime
    const { DatabaseSync } = require('node:sqlite'); this.database = new DatabaseSync(path); this.database.exec('CREATE TABLE IF NOT EXISTS takumi_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)'); }
  async read<T>(key: string): Promise<T | undefined> { const row = this.database.prepare('SELECT value FROM takumi_state WHERE key = ?').get(key) as { value: string } | undefined; return row ? JSON.parse(row.value) as T : undefined; }
  async write<T>(key: string, value: T): Promise<void> { this.database.prepare('INSERT INTO takumi_state(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, JSON.stringify(value)); }
  async remove(key: string): Promise<void> { this.database.prepare('DELETE FROM takumi_state WHERE key = ?').run(key); }
  close(): void { this.database.close(); }
}
