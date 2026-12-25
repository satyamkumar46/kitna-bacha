import type { ExpenseCategory } from '@/store/Slice/expenseSlice';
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

function parseValidAmount(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 10_000_000) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

/**
 * Parses Indian & standard currency amounts from both clean text and OCR screenshot text.
 * Handles:
 * - ₹250, ₹ 1,250.50, ₹1,25,000, Rs. 450, INR 99.50
 * - OCR misreads of ₹ on GPay/PhonePe/Paytm screenshots (e.g., "R250", "F250", "?250", "¥250")
 * - Standalone amount lines (e.g., "\n250\n" or "\n1,250.00\n") near receipt keywords
 */
export function extractAmount(text: string): number | null {
  const labeledPatterns: RegExp[] = [
    // Explicit currency symbol or code (₹, Rs., Rs, INR)
    /(?:₹|rs\.?|inr)\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
    // Labeled amount without currency symbol (e.g. "Amount: 250", "Amount\n250", "Paid: 250.00")
    /(?:amount|paid|sent|received|total|debited|credited)\s*(?:of|:|-|\n)?\s*(?:₹|rs\.?|inr)?\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i,
    // Common ML Kit Latin OCR misreads of the Rupee symbol ₹ at start of a line
    /^[R¥?€£F]\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]{1,6}(?:\.[0-9]{1,2})?)\s*$/m,
  ];

  for (const regex of labeledPatterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      const amount = parseValidAmount(match[1]);
      if (amount !== null) return amount;
    }
  }

  // Fallback for OCR screenshots where ₹ was dropped completely and the amount sits alone on its own line
  const hasReceiptContext =
    /\b(?:upi|gpay|google\s*pay|phonepe|paytm|completed|successful|paid\s+to|debited|utr|transaction\s*id|ref\.?\s*no)\b/i.test(
      text
    );

  if (hasReceiptContext) {
    const lines = text.split(/\r?\n/).map((l) => l.trim());
    for (const line of lines) {
      // Match a standalone number like "250", "1,250", "450.50" (max 7 digits, not a year or ID)
      const standalone = line.match(
        /^([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]{1,6}(?:\.[0-9]{1,2})?)$/
      );
      if (!standalone?.[1]) continue;
      const digitsOnly = standalone[1].replace(/[,.]/g, '');
      // Skip 4-digit years like 2024..2030 if there is no decimal/comma
      if (
        !standalone[1].includes(',') &&
        !standalone[1].includes('.') &&
        digitsOnly.length === 4 &&
        Number(digitsOnly) >= 2020 &&
        Number(digitsOnly) <= 2035
      ) {
        continue;
      }
      const amount = parseValidAmount(standalone[1]);
      if (amount !== null) return amount;
    }
  }

  return null;
}

/**
 * Extracts transaction date from common Indian, OCR, and ISO formats.
 * Returns an ISO string or null if not found. Never invents a date.
 */
export function extractDate(text: string): string | null {
  // 1. YYYY-MM-DD (ISO)
  const isoMatch = text.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return buildSafeIsoDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  // 2. DD Mon YYYY or DD Mon 'YY (e.g. "25 Dec 2026", "5 January 2026", "25 Dec '26")
  const dmyWordMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])[\s,-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,']+(20\d{2}|\d{2})\b/i
  );
  if (dmyWordMatch) {
    const month = MONTHS[dmyWordMatch[2].toLowerCase()];
    const rawYear = Number(dmyWordMatch[3]);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    if (month !== undefined) {
      return buildSafeIsoDate(year, month, Number(dmyWordMatch[1]));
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

  // 5. DD Mon (without year, common on Paytm/PhonePe screenshots e.g. "25 Dec, 2:30 PM")
  const dmyNoYearMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  if (dmyNoYearMatch) {
    const month = MONTHS[dmyNoYearMatch[2].toLowerCase()];
    if (month !== undefined) {
      return buildSafeIsoDate(new Date().getFullYear(), month, Number(dmyNoYearMatch[1]));
    }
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
 * Handles both same-line ("UPI Transaction ID: 123456789012") and
 * multi-line OCR layouts ("UPI transaction ID\n123456789012" or "UPI Ref. No.\n1234 5678 9012").
 */
export function extractTransactionId(text: string): string | null {
  const patterns: RegExp[] = [
    /(?:upi\s*(?:transaction|txn)\s*(?:id|no\.?|number)|google\s*transaction\s*id)\s*[:#-]?\s*\n?\s*([A-Za-z0-9][A-Za-z0-9 ]{7,38})/i,
    /(?:upi\s*ref\.?(?:erence)?\s*(?:id|no\.?|number)?|utr\s*(?:no\.?|number|id)?)\s*[:#-]?\s*\n?\s*([A-Za-z0-9][A-Za-z0-9 ]{7,38})/i,
    /(?:transaction\s*id|txn\s*id|ref\.?(?:erence)?\s*(?:id|no\.?|number)|order\s*id)\s*[:#-]?\s*\n?\s*([A-Za-z0-9][A-Za-z0-9 ]{7,38})/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      // Collapse internal spaces (e.g. "4321 9876 5432" -> "432198765432")
      const candidate = match[1].trim().split(/\s+/).filter(Boolean);
      const joined = candidate.every((part) => /^\d+$/.test(part))
        ? candidate.join('')
        : candidate[0];
      if (joined && joined.length >= 8 && joined.length <= 36 && /\d/.test(joined)) {
        return joined;
      }
    }
  }

  // Fallback: standalone 12-digit NPCI UPI RRN / UTR line on UPI receipts
  if (/\b(?:upi|gpay|google\s*pay|phonepe|paytm|utr|ref)\b/i.test(text)) {
    const rrnMatch = text.match(/(?:^|\s)(\d{12})(?:\s|$)/m);
    if (rrnMatch?.[1]) {
      return rrnMatch[1];
    }
  }

  return null;
}

/**
 * Extracts merchant or recipient name using same-line and multi-line OCR patterns.
 */
export function extractMerchant(text: string): string | null {
  const patterns: RegExp[] = [
    // Explicit same-line labeled patterns ("Paid to: Rahul Store", "Banking name: RAHUL STORE")
    /(?:paid\s+to|sent\s+to|transferred\s+to|payment\s+to|banking\s+name|merchant|recipient|payee|receiver)\s*[:\-]\s*([^\n\r]+)/i,
    /(?:received\s+from|paid\s+by|from)\s*[:\-]\s*([^\n\r]+)/i,
    // Multi-line OCR layout ("Paid to\nRahul Store", "To\nRahul Store")
    /^(?:paid\s+to|sent\s+to|transfer(?:red)?\s+to|received\s+from|to)\s*:?\s*\n\s*([^\n\r]+)/im,
    // Sentence patterns ("Paid ₹250 to Rahul Store")
    /(?:paid|sent|transferred)\s+(?:₹|rs\.?|inr)\s*[0-9,]+(?:\.[0-9]{1,2})?\s+to\s+([^\n\r.,]+)/i,
    // Start-of-line "To Rahul Store" (Google Pay / Paytm header)
    /^\s*(?:to|paying|paid\s+to|sent\s+to|received\s+from)\s+([A-Za-z][A-Za-z0-9 &'.\-/]{1,50})/im,
    // Inline fallback
    /(?:paid\s+to|sent\s+to|received\s+from|paid\s+by)\s+([A-Za-z][A-Za-z0-9 &'.\-/]{1,50})(?:\s+on|\s+via|\s+using|\s+for|\n|$)/i,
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

const NON_MERCHANT_LABELS = new Set([
  'upi',
  'upi id',
  'bank',
  'bank account',
  'completed',
  'payment successful',
  'transaction successful',
  'paid successfully',
  'transfer details',
  'debited from',
  'credited to',
  'details',
  'share',
  'view details',
  'split expense',
  'pay again',
]);

export function sanitizeMerchantName(raw: string): string | null {
  let cleaned = raw
    .replace(/\b(?:via|using|through|on|at)\s+(?:upi|gpay|google pay|phonepe|paytm).*$/i, '')
    .replace(/\s*\([^)]*@[^)]*\)\s*$/, '') // strip trailing "(name@upi)"
    .replace(/\s+[a-z0-9._-]+@[a-z0-9._-]+$/i, '') // strip trailing VPA
    .replace(/^[:\-\s]+|[:\-\s.,]+$/g, '')
    .trim();

  if (cleaned.length < 2 || cleaned.length > 80) {
    return null;
  }

  // Reject purely numeric values, phone numbers, currency-only lines, or generic UI headers
  if (/^[₹$€£R]?\s*[\d,.\s+-]+$/.test(cleaned)) {
    return null;
  }
  if (NON_MERCHANT_LABELS.has(cleaned.toLowerCase())) {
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
    /\b(?:payment\s+successful|transaction\s+successful|successful|succeeded|completed|paid\s+successfully|sent\s+successfully|paid\s+to)\b/i.test(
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
    /\b(?:paid\s+to|sent\s+to|payment\s+to|transferred\s+to|debited\s+from|debited|you\s+paid|you\s+sent|spent\s+at|bill\s+paid|recharge\s+successful|paid\s+successfully|paying)\b/i.test(
      text
    ) ||
    /\b(?:paid|sent|transferred)\s+(?:₹|rs\.?|inr)\s*[0-9]/i.test(text) ||
    /^\s*to\s+[A-Za-z]/im.test(text);

  if (hasExpenseSignal && !hasIncomeSignal) return 'EXPENSE';
  if (hasIncomeSignal && !hasExpenseSignal) return 'INCOME';
  return 'UNKNOWN';
}

export function detectPaymentMethod(
  text: string
): ImportedTransaction['paymentMethod'] {
  if (
    /\b(?:upi|gpay|google\s*pay|phonepe|paytm|bhim|vpa|utr)\b/i.test(text) ||
    /[a-z0-9._-]+@(?:ok[a-z]+|ybl|ibl|axl|paytm|upi|sbi|hdfcbank|icici|apl|fbl|pthdfc|ptsbi|ptaxis)\b/i.test(
      text
    )
  ) {
    return 'UPI';
  }

  if (/\b(?:credit\s*card|debit\s*card|card|net\s*banking|imps|neft|rtgs|wallet|cash)\b/i.test(text)) {
    return 'OTHER';
  }

  return 'UNKNOWN';
}

/**
 * Maps detected payment signals to Kitna Bacha's PaymentMode enum.
 */
export function detectPaymentMode(
  text: string
): ImportedTransaction['detectedPaymentMode'] {
  if (detectPaymentMethod(text) === 'UPI') {
    return 'UPI';
  }
  if (/\b(?:credit\s*card|debit\s*card|visa|mastercard|rupay|card)\b/i.test(text)) {
    return 'Card';
  }
  if (/\b(?:net\s*banking|netbanking|imps|neft|rtgs|bank\s*transfer)\b/i.test(text)) {
    return 'NetBanking';
  }
  if (/\bcash\b/i.test(text)) {
    return 'Cash';
  }
  return 'UPI';
}

/**
 * Infers the best matching ExpenseCategory from merchant name and receipt text.
 */
export function inferCategory(
  merchant: string | null,
  text: string
): ExpenseCategory {
  const combined = `${merchant ?? ''} ${text}`.toLowerCase();

  if (
    /\b(?:swiggy|zomato|canteen|cafe|coffee|chai|tea|bakery|restaurant|mess|dhaba|pizza|domino|kfc|mcdonald|burger|biryani|samosa|snacks?|food|dining|kitchen|sweet|dairy|milk|juice|ice\s*cream|eats?|bistro|tiffin|hotel)\b/i.test(
      combined
    )
  ) {
    return 'Food & Dining';
  }

  if (
    /\b(?:uber|ola|rapido|metro|dmrc|bmrc|irctc|railway|train|redbus|bus|auto|cab|taxi|petrol|diesel|fuel|indianoil|hpcl|bpcl|bharat\s*petroleum|fastag|toll|parking|flight|indigo|air\s*india|travel|transit)\b/i.test(
      combined
    )
  ) {
    return 'Transport';
  }

  if (
    /\b(?:amazon|flipkart|myntra|ajio|meesho|nykaa|blinkit|zepto|instamart|bigbasket|dmart|reliance\s*(?:fresh|smart|digital|trends)|croma|decathlon|zudio|westside|mall|supermarket|mart|bazaar|kirana|general\s*store|store|shop|electronics|clothing|shoes)\b/i.test(
      combined
    )
  ) {
    return 'Shopping';
  }

  if (
    /\b(?:bookmyshow|pvr|inox|cinema|movie|netflix|spotify|prime\s*video|hotstar|jio\s*cinema|youtube\s*premium|steam|playstation|xbox|gaming|concert|bowling|club|pub)\b/i.test(
      combined
    )
  ) {
    return 'Entertainment';
  }

  if (
    /\b(?:airtel|jio|vodafone|\bvi\b|bsnl|recharge|prepaid|postpaid|dth|tata\s*play|electricity|bescom|mseb|tata\s*power|adani\s*electricity|gas|indane|bharatgas|hp\s*gas|water\s*bill|broadband|wifi|fiber|bill\s*pay|rent|hostel|pg\s*rent|tuition|college\s*fee|exam\s*fee)\b/i.test(
      combined
    )
  ) {
    return 'Bills & Utilities';
  }

  if (
    /\b(?:pharmacy|medical|chemist|medplus|apollo|1mg|pharmeasy|netmeds|hospital|clinic|doctor|dental|lab|diagnostics|pathology|health|medicine|gym|fitness|cult\.?fit)\b/i.test(
      combined
    )
  ) {
    return 'Health';
  }

  return 'Other';
}
