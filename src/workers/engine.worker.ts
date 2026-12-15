/// <reference types="vite/client" />
import { NoteItem, getNoteCategory } from '../types';

export interface IndexedDoc {
  id: string;
  title: string;
  text: string;
  category: 'todo' | 'safe' | 'diary' | 'notes';
  isEncrypted: boolean;
}

export interface SearchMatch {
  id: string;
  score: number;
}

interface WasmCoreExports {
  default: () => Promise<unknown>;
  encrypt_vault: (plaintext: string, passphrase: string) => string;
  decrypt_vault: (payload: string, passphrase: string) => string;
  fuzzy_search_notes: (docsJson: string, query: string, category: string) => string;
  compress_backup: (jsonStr: string) => Uint8Array;
  decompress_backup: (bytes: Uint8Array) => string;
}

type WorkerRequest =
  | { id: number; type: 'INDEX_NOTES'; notes: NoteItem[] }
  | { id: number; type: 'SEARCH_NOTES'; query: string; category: string }
  | { id: number; type: 'ENCRYPT_VAULT'; plaintext: string; passphrase: string }
  | { id: number; type: 'DECRYPT_VAULT'; payload: string; passphrase: string }
  | { id: number; type: 'COMPRESS_BACKUP'; json: string }
  | { id: number; type: 'DECOMPRESS_BACKUP'; bytes: Uint8Array };

type WorkerResponse =
  | { id: number; ok: true; data: unknown; backend: 'wasm' | 'worker-native' }
  | { id: number; ok: false; error: string };

let wasmCore: WasmCoreExports | null = null;
let wasmInitPromise: Promise<WasmCoreExports | null> | null = null;
let indexedDocs: IndexedDoc[] = [];
let indexedDocsJson = '[]';

const wasmModules = import.meta.glob('../wasm/pkg/memento_core.js') as Record<
  string,
  () => Promise<unknown>
>;

async function getWasmCore(): Promise<WasmCoreExports | null> {
  if (wasmCore) return wasmCore;
  if (!wasmInitPromise) {
    wasmInitPromise = (async () => {
      const loader = Object.values(wasmModules)[0];
      if (!loader) return null;
      try {
        const mod = (await loader()) as WasmCoreExports;
        if (typeof mod.default === 'function') {
          await mod.default();
        }
        wasmCore = mod;
        return wasmCore;
      } catch {
        return null;
      }
    })();
  }
  return wasmInitPromise;
}

function stripHtml(raw: string): string {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDocs(notes: NoteItem[]): IndexedDoc[] {
  return notes.map((n) => {
    const isEncrypted = !!n.isVaultEncrypted;
    const parts: string[] = [];
    if (!isEncrypted) {
      if (n.content) parts.push(stripHtml(n.content));
      if (n.service) parts.push(n.service);
      if (n.email) parts.push(n.email);
      if (Array.isArray(n.tags)) parts.push(n.tags.join(' '));
      if (Array.isArray(n.todoItems)) {
        parts.push(n.todoItems.map((t) => t.text).join(' '));
      }
      if (Array.isArray(n.personalInfo)) {
        parts.push(n.personalInfo.map((f) => `${f.label} ${f.value}`).join(' '));
      }
    } else {
      parts.push('encrypted safe vault locked');
    }

    return {
      id: n.id,
      title: n.title || '',
      text: parts.join(' ').toLowerCase(),
      category: getNoteCategory(n),
      isEncrypted,
    };
  });
}

function fuzzyScore(haystack: string, needle: string): number {
  if (!needle) return 1;
  if (haystack === needle) return 200;
  if (haystack.startsWith(needle)) return 140;
  if (haystack.includes(needle)) return 100;

  let nIdx = 0;
  let consecutive = 0;
  let maxConsecutive = 0;

  for (let hIdx = 0; hIdx < haystack.length && nIdx < needle.length; hIdx++) {
    if (haystack.charCodeAt(hIdx) === needle.charCodeAt(nIdx)) {
      nIdx++;
      consecutive++;
      if (consecutive > maxConsecutive) maxConsecutive = consecutive;
    } else {
      consecutive = 0;
    }
  }

  if (nIdx === needle.length) {
    return 25 + needle.length * 2 + maxConsecutive * 6;
  }
  return 0;
}

function searchDocsJS(docs: IndexedDoc[], query: string, category: string): SearchMatch[] {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const matches: SearchMatch[] = [];

  for (let i = 0; i < docs.length; i++) {
    const doc = docs[i];
    if (category !== 'all' && doc.category !== category) continue;

    if (tokens.length === 0) {
      matches.push({ id: doc.id, score: 1 });
      continue;
    }

    const titleLower = doc.title.toLowerCase();
    let totalScore = 0;
    let allMatched = true;

    for (let t = 0; t < tokens.length; t++) {
      const token = tokens[t];
      const titleScore = fuzzyScore(titleLower, token) * 2;
      const bodyScore = fuzzyScore(doc.text, token);
      const best = titleScore > bodyScore ? titleScore : bodyScore;
      if (best === 0) {
        allMatched = false;
        break;
      }
      totalScore += best;
    }

    if (allMatched) {
      matches.push({ id: doc.id, score: totalScore });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveWebCryptoKey(
  passphrase: string,
  salt: Uint8Array,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 210_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

async function encryptWebCrypto(plaintext: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveWebCryptoKey(passphrase, salt, ['encrypt']);
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoded
  );
  return `memento-webcrypto:v1:${bytesToBase64(salt)}:${bytesToBase64(iv)}:${bytesToBase64(
    new Uint8Array(cipherBuf)
  )}`;
}

async function decryptWebCrypto(payload: string, passphrase: string): Promise<string> {
  const parts = payload.split(':');
  if (parts.length !== 5 || parts[0] !== 'memento-webcrypto' || parts[1] !== 'v1') {
    throw new Error('Unsupported encrypted payload format');
  }
  const salt = base64ToBytes(parts[2]);
  const iv = base64ToBytes(parts[3]);
  const ct = base64ToBytes(parts[4]);
  const key = await deriveWebCryptoKey(passphrase, salt, ['decrypt']);
  try {
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ct as BufferSource
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('Incorrect vault passphrase');
  }
}

async function compressGzipNative(jsonStr: string): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    return new TextEncoder().encode(jsonStr);
  }
  const stream = new Blob([jsonStr]).stream().pipeThrough(new CompressionStream('gzip'));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function decompressGzipNative(bytes: Uint8Array): Promise<string> {
  // Check gzip magic bytes (0x1f, 0x8b)
  if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
    return new TextDecoder().decode(bytes);
  }
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Gzip decompression is not supported in this browser');
  }
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    const wasm = await getWasmCore();
    const backend: 'wasm' | 'worker-native' = wasm ? 'wasm' : 'worker-native';

    switch (req.type) {
      case 'INDEX_NOTES': {
        indexedDocs = buildDocs(req.notes);
        if (wasm) {
          indexedDocsJson = JSON.stringify(indexedDocs);
        }
        const res: WorkerResponse = {
          id: req.id,
          ok: true,
          data: { count: indexedDocs.length },
          backend,
        };
        self.postMessage(res);
        break;
      }

      case 'SEARCH_NOTES': {
        let results: SearchMatch[];
        if (wasm) {
          const jsonOut = wasm.fuzzy_search_notes(indexedDocsJson, req.query, req.category);
          results = JSON.parse(jsonOut) as SearchMatch[];
        } else {
          results = searchDocsJS(indexedDocs, req.query, req.category);
        }
        const res: WorkerResponse = { id: req.id, ok: true, data: results, backend };
        self.postMessage(res);
        break;
      }

      case 'ENCRYPT_VAULT': {
        const encrypted = wasm
          ? wasm.encrypt_vault(req.plaintext, req.passphrase)
          : await encryptWebCrypto(req.plaintext, req.passphrase);
        const res: WorkerResponse = { id: req.id, ok: true, data: encrypted, backend };
        self.postMessage(res);
        break;
      }

      case 'DECRYPT_VAULT': {
        let decrypted: string;
        if (req.payload.startsWith('memento-wasm:')) {
          if (!wasm) {
            throw new Error('WASM module required to decrypt WASM-encrypted payload');
          }
          decrypted = wasm.decrypt_vault(req.payload, req.passphrase);
        } else {
          decrypted = await decryptWebCrypto(req.payload, req.passphrase);
        }
        const res: WorkerResponse = { id: req.id, ok: true, data: decrypted, backend };
        self.postMessage(res);
        break;
      }

      case 'COMPRESS_BACKUP': {
        const compressed = wasm
          ? wasm.compress_backup(req.json)
          : await compressGzipNative(req.json);
        const res: WorkerResponse = { id: req.id, ok: true, data: compressed, backend };
        self.postMessage(res, { transfer: [compressed.buffer] });
        break;
      }

      case 'DECOMPRESS_BACKUP': {
        const json = wasm
          ? wasm.decompress_backup(req.bytes)
          : await decompressGzipNative(req.bytes);
        const res: WorkerResponse = { id: req.id, ok: true, data: json, backend };
        self.postMessage(res);
        break;
      }
    }
  } catch (err) {
    const res: WorkerResponse = {
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
  }
};
