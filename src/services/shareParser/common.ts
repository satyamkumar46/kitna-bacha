import type { ImportedTransaction } from '@/types/shareIntent';

const MONTHS: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Parses Indian & standard currency amounts like:
 * ₹250, ₹ 1,250.50, ₹1,25,000, Rs. 450, INR 99.50, Amount: 250
 */
export function extractAmount(text: string): number | null {
  const patterns: RegExp[] = [
    // Explicit currency symbol or code (₹, Rs., Rs, INR)
    /(?:₹|rs\.?|inr)\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
    // Labeled amount without currency symbol (e.g. "Amount: 250" or "Paid: 250.00")
    /(?:amount|paid|sent|received|total|debited|credited)\s*(?:of|:|-)?\s*(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      const cleaned = match[1].replace(/,/g, '');
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 10_000_000) {
        return Math.round(parsed * 100) / 100;
      }
    }
  }

  return null;
}

/**
 * Extracts transaction date from common Indian & ISO formats.
 * Returns an ISO string (YYYY-MM-DDTHH:mm:ss.sssZ) or null if not found.
 * Never invents a date.
 */
export function extractDate(text: string): string | null {
  // 1. YYYY-MM-DD (ISO)
  const isoMatch = text.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return buildSafeIsoDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  // 2. DD Mon YYYY (e.g. "25 Dec 2026", "5 January 2026")
  const dmyWordMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\s,-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,-]+(20\d{2})\b/i
  );
  if (dmyWordMatch) {
    const month = MONTHS[dmyWordMatch[2].toLowerCase()];
    if (month !== undefined) {
      return buildSafeIsoDate(Number(dmyWordMatch[3]), month, Number(dmyWordMatch[1]));
    }
  }

  // 3. Mon DD, YYYY (e.g. "Dec 25, 2026")
  const mdyWordMatch = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(0?[1-9]|[12]\d|3[01]),?\s+(20\d{2})\b/i
  );
  if (mdyWordMatch) {
    const month = MONTHS[mdyWordMatch[1].toLowerCase()];
    if (month !== undefined) {
      return buildSafeIsoDate(Number(mdyWordMatch[3]), month, Number(mdyWordMatch[2]));
    }
  }

  // 4. DD/MM/YYYY or DD-MM-YYYY (Indian convention)
  const dmyNumMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/
  );
  if (dmyNumMatch) {
    return buildSafeIsoDate(Number(dmyNumMatch[3]), Number(dmyNumMatch[2]) - 1, Number(dmyNumMatch[1]));
  }

  return null;
}

function buildSafeIsoDate(year: number, monthIndex: number, day: number): string | null {
  const d = new Date(year, monthIndex, day, 12, 0, 0, 0);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== monthIndex ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.toISOString();
}

/**
 * Extracts UPI Transaction ID, UTR, Reference Number, or Order ID.
 */
export function extractTransactionId(text: string): string | null {
  const patterns: RegExp[] = [
    /(?:upi\s*(?:transaction|txn)\s*(?:id|no\.?|number)|google\s*transaction\s*id)\s*[:#-]?\s*([A-Za-z0-9]{8,36})/i,
    /(?:upi\s*ref(?:erence)?\s*(?:id|no\.?|number)?|utr\s*(?:no\.?|number|id)?)\s*[:#-]?\s*([A-Za-z0-9]{8,36})/i,
    /(?:transaction\s*id|txn\s*id|ref(?:erence)?\s*(?:id|no\.?|number)|order\s*id)\s*[:#-]?\s*([A-Za-z0-9]{8,36})/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return null;
}

/**
 * Extracts merchant or recipient name using labeled lines or directional phrases.
 */
export function extractMerchant(text: string): string | null {
  const patterns: RegExp[] = [
    /(?:paid\s+to|sent\s+to|transferred\s+to|payment\s+to|merchant|recipient|payee|receiver)\s*[:\-]\s*([^\n\r]+)/i,
    /(?:received\s+from|paid\s+by|from)\s*[:\-]\s*([^\n\r]+)/i,
    /(?:paid|sent|transferred)\s+(?:₹|rs\.?|inr)\s*[0-9,]+(?:\.[0-9]{1,2})?\s+to\s+([^\n\r.,]+)/i,
    /(?:paid\s+to|sent\s+to|received\s+from|paid\s+by|to)\s+([A-Za-z][A-Za-z0-9 &'.\-/]{1,50})(?:\s+on|\s+via|\s+using|\s+for|\n|$)/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      const cleaned = sanitizeMerchantName(match[1]);
      if (cleaned) return cleaned;
    }
  }

  return null;
}

export function sanitizeMerchantName(raw: string): string | null {
  let cleaned = raw
    .replace(/\b(?:via|using|through|on|at)\s+(?:upi|gpay|google pay|phonepe|paytm).*$/i, '')
    .replace(/\s*\([^)]*@[^)]*\)\s*$/, '') // strip trailing "(name@upi)"
    .replace(/^[:\-\s]+|[:\-\s.,]+$/g, '')
    .trim();

  if (cleaned.length < 2 || cleaned.length > 80) {
    return null;
  }

  // Reject if it's purely numeric (likely an amount or ID)
  if (/^\d+(?:[.,]\d+)?$/.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export function detectStatus(text: string): {
  status: ImportedTransaction['status'];
  isPending: boolean;
} {
  // Check failure keywords first so failed payments are never treated as success
  if (
    /\b(?:failed|failure|declined|unsuccessful|cancelled|canceled|rejected|reversed|not\s+completed)\b/i.test(
      text
    )
  ) {
    return { status: 'FAILED', isPending: false };
  }

  if (/\b(?:pending|processing|in\s+progress|awaiting|initiated)\b/i.test(text)) {
    return { status: 'UNKNOWN', isPending: true };
  }

  if (
    /\b(?:payment\s+successful|transaction\s+successful|successful|succeeded|completed|paid\s+successfully|sent\s+successfully)\b/i.test(
      text
    )
  ) {
    return { status: 'SUCCESS', isPending: false };
  }

  return { status: 'UNKNOWN', isPending: false };
}

export function detectTransactionType(
  text: string
): ImportedTransaction['transactionType'] {
  const hasIncomeSignal =
    /\b(?:received\s+from|money\s+received|payment\s+received|credited\s+to|credited|refund\s+from|refund\s+received|cashback\s+received|you\s+received)\b/i.test(
      text
    );
  const hasExpenseSignal =
    /\b(?:paid\s+to|sent\s+to|payment\s+to|transferred\s+to|debited\s+from|debited|you\s+paid|you\s+sent|spent\s+at|bill\s+paid|recharge\s+successful)\b/i.test(
      text
    ) ||
    /\b(?:paid|sent|transferred)\s+(?:₹|rs\.?|inr)\s*[0-9]/i.test(text);

  if (hasExpenseSignal && !hasIncomeSignal) return 'EXPENSE';
  if (hasIncomeSignal && !hasExpenseSignal) return 'INCOME';
  return 'UNKNOWN';
}

export function detectPaymentMethod(
  text: string
): ImportedTransaction['paymentMethod'] {
  if (
    /\b(?:upi|gpay|google\s*pay|phonepe|paytm|bhim|vpa|utr)\b/i.test(text) ||
    /[a-z0-9._-]+@(?:ok[a-z]+|ybl|ibl|axl|paytm|upi|sbi|hdfcbank|icici|apl|fbl)\b/i.test(text)
  ) {
    return 'UPI';
  }

  if (/\b(?:credit\s*card|debit\s*card|card|net\s*banking|imps|neft|rtgs|wallet|cash)\b/i.test(text)) {
    return 'OTHER';
  }

  return 'UNKNOWN';
}
