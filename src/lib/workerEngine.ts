import { NoteItem } from '../types';

export interface SearchMatch {
  id: string;
  score: number;
}

export type EngineBackend = 'wasm' | 'worker-native';

interface VaultSensitivePayload {
  content: string;
  email?: string;
  service?: string;
  password?: string;
  personalInfo?: NoteItem['personalInfo'];
  documents?: NoteItem['documents'];
  images?: NoteItem['images'];
  imageUrl?: string;
  voiceNotes?: NoteItem['voiceNotes'];
  voiceAudioUrl?: string;
  voiceDuration?: string;
  hasVoiceNote?: boolean;
  tags?: string[];
}

interface PendingTask {
  resolve: (value: { data: unknown; backend: EngineBackend }) => void;
  reject: (err: Error) => void;
}

let workerInstance: Worker | null = null;
let nextRequestId = 1;
let currentBackend: EngineBackend = 'worker-native';
const pending = new Map<number, PendingTask>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL('../workers/engine.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerInstance.onmessage = (
      event: MessageEvent<
        | { id: number; ok: true; data: unknown; backend: EngineBackend }
        | { id: number; ok: false; error: string }
      >
    ) => {
      const msg = event.data;
      const task = pending.get(msg.id);
      if (!task) return;
      pending.delete(msg.id);
      if ('error' in msg) {
        task.reject(new Error(msg.error || 'Worker task failed'));
      } else {
        currentBackend = msg.backend;
        task.resolve({ data: msg.data, backend: msg.backend });
      }
    };
    workerInstance.onerror = (err) => {
      for (const [, task] of pending.entries()) {
        task.reject(new Error(err.message || 'Worker runtime error'));
      }
      pending.clear();
      workerInstance = null;
    };
  }
  return workerInstance;
}

function callWorker<T>(
  payload: Record<string, unknown>,
  transfer?: Transferable[]
): Promise<{ data: T; backend: EngineBackend }> {
  const worker = getWorker();
  if (!worker) {
    return Promise.reject(new Error('Web Worker is unavailable in this environment'));
  }
  const id = nextRequestId++;
  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve: (val) => resolve(val as { data: T; backend: EngineBackend }),
      reject,
    });
    if (transfer && transfer.length > 0) {
      worker.postMessage({ id, ...payload }, transfer);
    } else {
      worker.postMessage({ id, ...payload });
    }
  });
}

export function getEngineBackend(): EngineBackend {
  return currentBackend;
}

export async function indexNotesInWorker(notes: NoteItem[]): Promise<void> {
  try {
    await callWorker({ type: 'INDEX_NOTES', notes });
  } catch {
    // Worker unavailable fallback handled at search time
  }
}

export async function searchNotesInWorker(
  query: string,
  category: string,
  fallbackNotes: NoteItem[]
): Promise<SearchMatch[]> {
  try {
    const { data } = await callWorker<SearchMatch[]>({
      type: 'SEARCH_NOTES',
      query,
      category,
    });
    return data;
  } catch {
    const q = query.trim().toLowerCase();
    return fallbackNotes
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      .map((n) => ({ id: n.id, score: 1 }));
  }
}

export async function encryptVaultPayload(
  plaintext: string,
  passphrase: string
): Promise<string> {
  const { data } = await callWorker<string>({
    type: 'ENCRYPT_VAULT',
    plaintext,
    passphrase,
  });
  return data;
}

export async function decryptVaultPayload(
  payload: string,
  passphrase: string
): Promise<string> {
  const { data } = await callWorker<string>({
    type: 'DECRYPT_VAULT',
    payload,
    passphrase,
  });
  return data;
}

export async function compressBackupInWorker(json: string): Promise<Uint8Array> {
  const { data } = await callWorker<Uint8Array>({
    type: 'COMPRESS_BACKUP',
    json,
  });
  return data;
}

export async function decompressBackupInWorker(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes);
  const { data } = await callWorker<string>(
    {
      type: 'DECOMPRESS_BACKUP',
      bytes: copy,
    },
    [copy.buffer]
  );
  return data;
}

export function isSafeNoteRecord(note: NoteItem): boolean {
  const isSafe = note.entryType === 'passwords' || !!note.isSafe || !!note.isVault;
  const hasPassword = typeof note.password === 'string' && note.password.trim() !== '';
  const hasService = typeof note.service === 'string' && note.service.trim() !== '';
  const hasPersonal = Array.isArray(note.personalInfo) && note.personalInfo.length > 0;
  const hasDocs = Array.isArray(note.documents) && note.documents.length > 0;
  return isSafe || hasPassword || hasService || hasPersonal || hasDocs || !!note.isVaultEncrypted;
}

export async function encryptSafeNote(
  note: NoteItem,
  passphrase: string
): Promise<NoteItem> {
  if (note.isVaultEncrypted && note.encryptedPayload) {
    return note;
  }
  const secret: VaultSensitivePayload = {
    content: note.content || '',
    email: note.email,
    service: note.service,
    password: note.password,
    personalInfo: note.personalInfo,
    documents: note.documents,
    images: note.images,
    imageUrl: note.imageUrl,
    voiceNotes: note.voiceNotes,
    voiceAudioUrl: note.voiceAudioUrl,
    voiceDuration: note.voiceDuration,
    hasVoiceNote: note.hasVoiceNote,
    tags: note.tags,
  };
  const encryptedPayload = await encryptVaultPayload(JSON.stringify(secret), passphrase);
  return {
    ...note,
    content: '',
    email: undefined,
    service: undefined,
    password: undefined,
    personalInfo: undefined,
    documents: undefined,
    images: undefined,
    imageUrl: undefined,
    voiceNotes: undefined,
    voiceAudioUrl: undefined,
    voiceDuration: undefined,
    hasVoiceNote: false,
    tags: undefined,
    isVaultEncrypted: true,
    encryptedPayload,
  };
}

export async function decryptSafeNote(
  note: NoteItem,
  passphrase: string
): Promise<NoteItem> {
  if (!note.isVaultEncrypted || !note.encryptedPayload) {
    return note;
  }
  const plainJson = await decryptVaultPayload(note.encryptedPayload, passphrase);
  const secret = JSON.parse(plainJson) as VaultSensitivePayload;
  return {
    ...note,
    ...secret,
    isVaultEncrypted: false,
    encryptedPayload: undefined,
  };
}
