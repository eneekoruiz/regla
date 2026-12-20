/**
 * End-to-end encryption for account sync.
 *
 * The sync key is derived on the device from the account password
 * (PBKDF2-SHA-256, 600,000 iterations, salted with the account email) and is
 * never sent anywhere. Each record is sealed with AES-256-GCM and a fresh IV,
 * so the server only stores ciphertext plus the date and timestamp it needs to
 * order and merge records.
 *
 * The key is kept as a non-extractable CryptoKey: in memory, and in IndexedDB
 * so a signed-in device can keep syncing after a reload without ever holding
 * the password or raw key bytes.
 */

const ITERATIONS = 600_000;
const DB_NAME = 'aura-sync-keys';
const STORE = 'keys';
export const SEALED_VERSION = 1;

export interface SealedRecord { v: number; iv: string; ct: string }

const memory = new Map<string, CryptoKey>();

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function idb(): IDBFactory | null {
  return typeof indexedDB === 'undefined' ? null : indexedDB;
}

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const factory = idb();
  if (!factory) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const open = factory.open(DB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => resolve(undefined);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const request = run(db.transaction(STORE, mode).objectStore(STORE));
        request.onsuccess = () => { resolve(request.result); db.close(); };
        request.onerror = () => { resolve(undefined); db.close(); };
      } catch {
        resolve(undefined);
        db.close();
      }
    };
  });
}

/** Derives the account's sync key. Same password + email gives the same key on every device. */
export async function deriveSyncKey(password: string, email: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: ITERATIONS, salt: enc.encode(`ayudandonos-sync-v1:${email.trim().toLowerCase()}`) },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Derives and stores the key for this account. Call with the password at login or signup. */
export async function unlockSync(userId: string, password: string, email: string): Promise<void> {
  const key = await deriveSyncKey(password, email);
  memory.set(userId, key);
  await withStore('readwrite', (store) => store.put(key, userId));
}

/** The stored key for this account, or null when this device has not unlocked sync yet. */
export async function loadSyncKey(userId: string): Promise<CryptoKey | null> {
  const cached = memory.get(userId);
  if (cached) return cached;
  const stored = await withStore<CryptoKey>('readonly', (store) => store.get(userId) as IDBRequest<CryptoKey>);
  if (stored) memory.set(userId, stored);
  return stored ?? null;
}

export function hasCachedSyncKey(userId: string): boolean {
  return memory.has(userId);
}

export async function forgetSyncKey(userId?: string): Promise<void> {
  if (userId) {
    memory.delete(userId);
    await withStore('readwrite', (store) => store.delete(userId));
  } else {
    memory.clear();
    await withStore('readwrite', (store) => store.clear());
  }
}

export async function seal(key: CryptoKey, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value))));
  const sealed: SealedRecord = { v: SEALED_VERSION, iv: toBase64(iv), ct: toBase64(ct) };
  return JSON.stringify(sealed);
}

/** Opens a sealed record. Throws when the key is wrong or the ciphertext was altered. */
export async function open<T = unknown>(key: CryptoKey, sealed: string): Promise<T> {
  const parsed = JSON.parse(sealed) as Partial<SealedRecord>;
  if (parsed.v !== SEALED_VERSION || typeof parsed.iv !== 'string' || typeof parsed.ct !== 'string') throw new Error('Formato cifrado no válido.');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(parsed.iv) }, key, fromBase64(parsed.ct));
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
