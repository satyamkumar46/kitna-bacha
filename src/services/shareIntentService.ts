import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { SharedContent } from '@/types/shareIntent';

interface NativeShareIntentModule {
  getInitialShare(): Promise<Partial<SharedContent> | null>;
  clearPendingShare(): void;
  cleanupTempFiles(): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const EVENT_NAME = 'onShareIntentReceived';

const SUPPORTED_MIME_PREFIXES = ['text/plain', 'image/', 'application/pdf', '*/*'];

function getNativeModule(): NativeShareIntentModule | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  const mod = NativeModules.ShareIntentModule as NativeShareIntentModule | undefined;
  return mod ?? null;
}

export function isSupportedMimeType(mimeType: string): boolean {
  const normalized = mimeType.trim().toLowerCase();
  return SUPPORTED_MIME_PREFIXES.some((prefix) =>
    prefix.endsWith('/') ? normalized.startsWith(prefix) : normalized === prefix
  );
}

/**
 * Validates and normalizes raw native share payloads.
 * Returns null if the payload is empty or malformed.
 */
export function normalizeSharedContent(raw: unknown): SharedContent | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Partial<SharedContent>;
  const action =
    candidate.action === 'SEND_MULTIPLE' ? 'SEND_MULTIPLE' : 'SEND';
  const mimeType =
    typeof candidate.mimeType === 'string' && candidate.mimeType.trim()
      ? candidate.mimeType.trim()
      : '*/*';

  const text =
    typeof candidate.text === 'string' && candidate.text.trim().length > 0
      ? candidate.text.trim()
      : undefined;

  const uris = Array.isArray(candidate.uris)
    ? candidate.uris.filter(
        (u): u is string =>
          typeof u === 'string' &&
          (u.startsWith('file://') || u.startsWith('content://'))
      )
    : undefined;

  const cleanedUris = uris && uris.length > 0 ? uris : undefined;

  if (!text && !cleanedUris) {
    return null;
  }

  const receivedAt =
    typeof candidate.receivedAt === 'number' && Number.isFinite(candidate.receivedAt)
      ? candidate.receivedAt
      : Date.now();

  return {
    action,
    mimeType,
    ...(text ? { text } : {}),
    ...(cleanedUris ? { uris: cleanedUris } : {}),
    receivedAt,
  };
}

/**
 * Consumes any cold-start share payload buffered natively before JS initialized.
 */
export async function getInitialSharedContent(): Promise<SharedContent | null> {
  const mod = getNativeModule();
  if (!mod) {
    return null;
  }
  try {
    const raw = await mod.getInitialShare();
    return normalizeSharedContent(raw);
  } catch {
    return null;
  }
}

/**
 * Subscribes to warm-start Android share intents.
 */
export function subscribeToShareIntents(
  onReceive: (content: SharedContent) => void
): () => void {
  const mod = getNativeModule();
  if (!mod) {
    return () => {};
  }

  const emitter = new NativeEventEmitter(mod);
  const sub = emitter.addListener(EVENT_NAME, (raw: unknown) => {
    const normalized = normalizeSharedContent(raw);
    if (normalized) {
      onReceive(normalized);
    }
  });

  return () => {
    sub.remove();
  };
}

/**
 * Deletes temporary files copied from content:// URIs into app cache.
 */
export async function cleanupSharedTempFiles(): Promise<void> {
  const mod = getNativeModule();
  if (!mod) {
    return;
  }
  try {
    await mod.cleanupTempFiles();
  } catch {
    // Non-fatal cleanup error
  }
}

// ---------------------------------------------------------------------------
// In-memory deferred share queue (used when user is logged out or during splash)
// ---------------------------------------------------------------------------

let deferredShare: SharedContent | null = null;

export function setDeferredShare(content: SharedContent | null): void {
  deferredShare = content;
}

export function peekDeferredShare(): SharedContent | null {
  return deferredShare;
}

export function consumeDeferredShare(): SharedContent | null {
  const current = deferredShare;
  deferredShare = null;
  return current;
}
