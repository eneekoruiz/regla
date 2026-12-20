import { expect, test } from '@playwright/test';
import { enterAccount } from './helpers';

test('login derives the end-to-end key on the device and the API only receives ciphertext', async ({ page }) => {
  const bodies: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && /\/api\/(logs|settings)/.test(request.url())) bodies.push(request.postData() || '');
  });
  await enterAccount(page);
  const stored = await page.evaluate(() => new Promise<string>((resolve) => {
    const open = indexedDB.open('aura-sync-keys', 1);
    open.onsuccess = () => {
      const get = open.result.transaction('keys', 'readonly').objectStore('keys').get('qa-isolated');
      get.onsuccess = () => resolve(get.result ? `${get.result.algorithm.name}:${get.result.extractable}` : 'missing');
      get.onerror = () => resolve('error');
    };
    open.onerror = () => resolve('error');
  }));
  expect(stored).toBe('AES-GCM:false');
  await page.waitForTimeout(500);
  for (const body of bodies) {
    const parsed = JSON.parse(body);
    if (Array.isArray(parsed.logs)) for (const log of parsed.logs) expect(Object.keys(log).sort()).toEqual(['date', 'enc', 'recordedAt']);
    else expect(Object.keys(parsed)).toEqual(['enc']);
  }
});
