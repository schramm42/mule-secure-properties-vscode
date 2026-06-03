import { describe, it, expect, beforeEach } from 'vitest';
import { KeyStore } from '../../src/storage/keyStore';

class FakeSecrets {
  private m = new Map<string, string>();
  async get(k: string) { return this.m.get(k); }
  async store(k: string, v: string) { this.m.set(k, v); }
  async delete(k: string) { this.m.delete(k); }
}

describe('KeyStore', () => {
  let store: KeyStore;
  beforeEach(() => { store = new KeyStore(new FakeSecrets() as any); });

  it('starts empty', async () => {
    expect(await store.list()).toEqual([]);
  });
  it('saves and retrieves a named key', async () => {
    await store.set('DEV', 'devkey0123456789');
    expect(await store.get('DEV')).toBe('devkey0123456789');
    expect(await store.list()).toEqual(['DEV']);
  });
  it('deletes a key', async () => {
    await store.set('PROD', 'prodkey012345678');
    await store.delete('PROD');
    expect(await store.get('PROD')).toBeUndefined();
    expect(await store.list()).toEqual([]);
  });
  it('updates an existing key in place', async () => {
    await store.set('DEV', 'first0123456789a');
    await store.set('DEV', 'second123456789a');
    expect(await store.get('DEV')).toBe('second123456789a');
    expect(await store.list()).toEqual(['DEV']);
  });
  it('getAll returns name/key entries', async () => {
    await store.set('DEV', 'devkey0123456789');
    await store.set('PROD', 'prodkey012345678');
    expect(await store.getAll()).toEqual([
      { name: 'DEV', key: 'devkey0123456789' },
      { name: 'PROD', key: 'prodkey012345678' },
    ]);
  });
  it('replaceAll trims names and drops nameless entries', async () => {
    await store.replaceAll([
      { name: '  DEV ', key: 'devkey0123456789' },
      { name: '', key: 'orphan-key-ignored' },
      { name: 'UAT', key: '' },
    ]);
    expect(await store.getAll()).toEqual([
      { name: 'DEV', key: 'devkey0123456789' },
      { name: 'UAT', key: '' },
    ]);
  });
});
