// src/storage/keyStore.ts
import type { SecretStorage } from 'vscode';

const STORAGE_KEY = 'muleSecure.keys';

/** A named encryption key (e.g. DEV, UAT, PROD) and its key value. */
export interface KeyEntry {
  name: string;
  key: string;
}

/**
 * Stores named encryption keys in VS Code SecretStorage as a single JSON blob.
 * Keys are kept locally (OS secret store) and never transmitted anywhere.
 */
export class KeyStore {
  constructor(private readonly secrets: SecretStorage) {}

  /** All stored entries (name + key), in insertion order. */
  async getAll(): Promise<KeyEntry[]> {
    const raw = await this.secrets.get(STORAGE_KEY);
    if (!raw) { return []; }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) { return []; }
      return parsed
        .filter((e): e is KeyEntry => typeof e?.name === 'string')
        .map((e) => ({ name: e.name, key: typeof e.key === 'string' ? e.key : '' }));
    } catch {
      return [];
    }
  }

  /** Replace the whole set. Entries are trimmed; nameless entries are dropped. */
  async replaceAll(entries: KeyEntry[]): Promise<void> {
    const cleaned = entries
      .map((e) => ({ name: e.name.trim(), key: e.key ?? '' }))
      .filter((e) => e.name.length > 0);
    await this.secrets.store(STORAGE_KEY, JSON.stringify(cleaned));
  }

  async list(): Promise<string[]> {
    return (await this.getAll()).map((e) => e.name);
  }

  async get(name: string): Promise<string | undefined> {
    return (await this.getAll()).find((e) => e.name === name)?.key;
  }

  async set(name: string, key: string): Promise<void> {
    const all = await this.getAll();
    const idx = all.findIndex((e) => e.name === name);
    if (idx >= 0) { all[idx] = { name, key }; } else { all.push({ name, key }); }
    await this.secrets.store(STORAGE_KEY, JSON.stringify(all));
  }

  async delete(name: string): Promise<void> {
    const all = (await this.getAll()).filter((e) => e.name !== name);
    await this.secrets.store(STORAGE_KEY, JSON.stringify(all));
  }
}
