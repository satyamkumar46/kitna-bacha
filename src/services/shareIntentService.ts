import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { SharedContent } from '@/types/shareIntent';

interface NativeShareIntentModule {
  getInitialShare(): Promise<Partial<SharedContent> | null>;
  clearPendingShare(): void;
  cleanupTempFiles(): Promise<boolean>;
  extractTextFromImage?(uriString: string): Promise<string>;
  extractTextFromPdf?(uriString: string): Promise<string>;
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

/**
 * Extracts text locally on-device from shared receipt images or PDFs using
 * Google ML Kit Text Recognition + Android PdfRenderer. Never uploads files externally.
 */
export async function extractTextFromSharedMedia(
  uris: string[],
  mimeType: string
): Promise<string> {
  const mod = getNativeModule();
  if (!mod || uris.length === 0) {
    return '';
  }

  const chunks: string[] = [];
  const lowerMime = mimeType.toLowerCase();

  for (const uri of uris.slice(0, 3)) {
    const lowerUri = uri.toLowerCase();
    const isPdf = lowerUri.endsWith('.pdf') || lowerMime === 'application/pdf';

    try {
      let extracted = '';
      if (isPdf && typeof mod.extractTextFromPdf === 'function') {
        extracted = await mod.extractTextFromPdf(uri);
      } else if (!isPdf && typeof mod.extractTextFromImage === 'function') {
        extracted = await mod.extractTextFromImage(uri);
      }
      if (extracted && extracted.trim().length > 0) {
        chunks.push(extracted.trim());
      }
    } catch {
      // Continue trying remaining attachments if one fails
    }
  }

  return chunks.join('\n\n');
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
