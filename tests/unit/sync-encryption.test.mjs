import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { getAllLogsFromDB, getSettingsFromDB, saveAllLogsToDB, saveSettingsToDB, getSyncStatus } from '../../src/services/storageEngine.ts';
import { getDefaultSettings } from '../../src/utils/storage.ts';
import { deriveSyncKey, forgetSyncKey, loadSyncKey, open, seal, unlockSync } from '../../src/services/syncCrypto.ts';

const PASSWORD = 'correct horse battery staple';
const originalFetch = globalThis.fetch;
class Store {
  getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; }
  setItem(key, value) { Object.defineProperty(this, key, { value: String(value), writable: true, configurable: true, enumerable: true }); }
  removeItem(key) { delete this[key]; }
}
before(async () => { await unlockSync('e2e', PASSWORD, 'e2e@example.test'); });
beforeEach(() => {
  globalThis.localStorage = new Store();
  localStorage.setItem('token', 'remote-token');
  localStorage.setItem('cached_user', JSON.stringify({ id: 'e2e', email: 'e2e@example.test' }));
});
after(() => { globalThis.fetch = originalFetch; });

const log = { date: '2026-06-03', isPeriod: true, flow: 'heavy', symptoms: [{ id: 'cramps', name: 'Calambres', category: 'pain' }], notes: 'Private note', recordedAt: '2026-06-03T09:00:00Z' };

test('the server receives only ciphertext for logs and settings', async () => {
  const bodies = [];
  globalThis.fetch = async (_url, options) => { bodies.push(options.body); return Response.json({ ok: true }); };
  await saveAllLogsToDB({ [log.date]: log });
  await saveSettingsToDB({ ...getDefaultSettings(), userName: 'Private name' });
  const wire = bodies.join('\n');
  for (const secret of ['Private note', 'Calambres', 'heavy', 'Private name', '"isPeriod"']) assert.equal(wire.includes(secret), false, secret);
  const sent = JSON.parse(bodies[0]).logs[0];
  assert.deepEqual(Object.keys(sent).sort(), ['date', 'enc', 'recordedAt']);
});

test('the same password and email derive the same key on another device', async () => {
  const other = await deriveSyncKey(PASSWORD, 'E2E@example.test ');
  const sealed = await seal(await loadSyncKey('e2e'), log);
  assert.equal((await open(other, sealed)).notes, 'Private note');
});

test('a wrong key cannot read or forge a record', async () => {
  const sealed = await seal(await loadSyncKey('e2e'), log);
  await assert.rejects(open(await deriveSyncKey('another password!', 'e2e@example.test'), sealed));
  const tampered = JSON.parse(sealed); tampered.ct = tampered.ct.replace(/^./, c => (c === 'A' ? 'B' : 'A'));
  await assert.rejects(open(await loadSyncKey('e2e'), JSON.stringify(tampered)));
});

test('sealed rows are decrypted and legacy plaintext rows are re-uploaded sealed', async () => {
  const key = await loadSyncKey('e2e');
  const uploads = [];
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === 'POST') { uploads.push(JSON.parse(options.body)); return Response.json({ ok: true }); }
    return Response.json([
      { date: log.date, is_period: false, flow: null, symptoms: [], recorded_at: log.recordedAt, data: { enc: await seal(key, log) } },
      { date: '2026-06-04', is_period: true, flow: 'light', symptoms: [], recorded_at: '2026-06-04T09:00:00Z', data: { notes: 'Legacy' } },
    ]);
  };
  const logs = await getAllLogsFromDB();
  assert.equal(logs[log.date].notes, 'Private note');
  assert.equal(logs['2026-06-04'].notes, 'Legacy');
  await new Promise(r => setTimeout(r, 50));
  assert.equal(uploads.length, 1);
  assert.equal(JSON.stringify(uploads[0]).includes('Legacy'), false);
});

test('without the device key nothing is synced', async () => {
  await forgetSyncKey('e2e');
  globalThis.fetch = async () => assert.fail('No request without the end-to-end key');
  await saveAllLogsToDB({ [log.date]: log });
  assert.equal(getSyncStatus(), 'local');
  const settings = await getSettingsFromDB();
  assert.equal(settings.userName, getDefaultSettings().userName);
  await unlockSync('e2e', PASSWORD, 'e2e@example.test');
});
