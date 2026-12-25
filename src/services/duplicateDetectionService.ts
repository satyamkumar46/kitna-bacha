import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ExpenseItem } from '@/store/Slice/expenseSlice';
import type { DuplicateMatch } from '@/types/shareIntent';

const STORAGE_PREFIX = 'kitnabacha_imported_txns_';
const MAX_STORED_RECORDS = 500;

interface StoredImportRecord {
  transactionId?: string;
  amount: number;
  merchant: string;
  dateKey: string; // YYYY-MM-DD
  savedAt: number;
}

function getStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}${uid}`;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTxnId(value?: string | null): string {
  return (value ?? '').trim().toLowerCase();
}

function toDateKey(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function loadImportedRecords(uid: string): Promise<StoredImportRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredImportRecord[]) : [];
  } catch {
    return [];
  }
}

export async function recordImportedTransaction(
  uid: string,
  entry: {
    transactionId?: string | null;
    amount: number;
    merchant: string;
    dateIso: string;
  }
): Promise<void> {
  if (!uid) return;
  try {
    const existing = await loadImportedRecords(uid);
    const next: StoredImportRecord = {
      ...(entry.transactionId?.trim()
        ? { transactionId: entry.transactionId.trim() }
        : {}),
      amount: entry.amount,
      merchant: entry.merchant.trim(),
      dateKey: toDateKey(entry.dateIso),
      savedAt: Date.now(),
    };
    const updated = [next, ...existing].slice(0, MAX_STORED_RECORDS);
    await AsyncStorage.setItem(getStorageKey(uid), JSON.stringify(updated));
  } catch {
    // Non-fatal: do not block saving expense if local index write fails
  }
}

export async function clearImportedTransactionIndex(uid: string): Promise<void> {
  if (!uid) return;
  try {
    await AsyncStorage.removeItem(getStorageKey(uid));
  } catch {
    // Non-fatal
  }
}

/**
 * Checks for duplicate transactions before saving.
 * Priority 1: Exact UPI Transaction ID / Reference ID match.
 * Priority 2: Amount + normalized merchant + same calendar date.
 */
export async function findDuplicateTransaction(params: {
  uid: string | null;
  amount: number;
  merchant: string;
  dateIso: string;
  transactionId?: string | null;
  existingTransactions: ExpenseItem[];
}): Promise<DuplicateMatch | null> {
  const { uid, amount, merchant, dateIso, transactionId, existingTransactions } = params;
  const targetTxnId = normalizeTxnId(transactionId);
  const targetMerchant = normalizeText(merchant);
  const targetDateKey = toDateKey(dateIso);

  const storedRecords = uid ? await loadImportedRecords(uid) : [];

  // Priority 1: Exact UPI Transaction ID / Reference ID
  if (targetTxnId.length >= 6) {
    for (const rec of storedRecords) {
      if (normalizeTxnId(rec.transactionId) === targetTxnId) {
        return {
          reason: 'TRANSACTION_ID',
          matchedTitle: rec.merchant,
          matchedAmount: rec.amount,
          matchedDate: rec.dateKey,
          matchedTransactionId: rec.transactionId,
        };
      }
    }

    for (const item of existingTransactions) {
      const itemTxnId = normalizeTxnId(item.transactionId);
      const notesLower = (item.notes ?? '').toLowerCase();
      if (
        (itemTxnId && itemTxnId === targetTxnId) ||
        notesLower.includes(targetTxnId)
      ) {
        return {
          reason: 'TRANSACTION_ID',
          matchedTitle: item.title,
          matchedAmount: item.amount,
          matchedDate: toDateKey(item.date),
          matchedTransactionId: transactionId?.trim() || undefined,
        };
      }
    }
  }

  // Priority 2: Cautious combination of amount + merchant + same date
  if (amount > 0 && targetMerchant.length >= 2 && targetDateKey) {
    for (const item of existingTransactions) {
      const sameAmount = Math.abs(item.amount - amount) < 0.01;
      const sameDay = toDateKey(item.date) === targetDateKey;
      if (!sameAmount || !sameDay) continue;

      const itemMerchant = normalizeText(item.title);
      if (
        itemMerchant === targetMerchant ||
        (itemMerchant.length >= 3 &&
          (itemMerchant.includes(targetMerchant) ||
            targetMerchant.includes(itemMerchant)))
      ) {
        return {
          reason: 'DETAILS_MATCH',
          matchedTitle: item.title,
          matchedAmount: item.amount,
          matchedDate: targetDateKey,
        };
      }
    }

    for (const rec of storedRecords) {
      const sameAmount = Math.abs(rec.amount - amount) < 0.01;
      const sameDay = rec.dateKey === targetDateKey;
      if (!sameAmount || !sameDay) continue;

      const recMerchant = normalizeText(rec.merchant);
      if (
        recMerchant === targetMerchant ||
        (recMerchant.length >= 3 &&
          (recMerchant.includes(targetMerchant) ||
            targetMerchant.includes(recMerchant)))
      ) {
        return {
          reason: 'DETAILS_MATCH',
          matchedTitle: rec.merchant,
          matchedAmount: rec.amount,
          matchedDate: rec.dateKey,
          matchedTransactionId: rec.transactionId,
        };
      }
    }
  }

  return null;
}
