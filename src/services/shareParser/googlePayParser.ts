import type { ImportedTransaction } from '@/types/shareIntent';
import {
  detectPaymentMethod,
  detectPaymentMode,
  detectStatus,
  detectTransactionType,
  extractAmount,
  extractDate,
  extractMerchant,
  extractTransactionId,
  inferCategory,
  sanitizeMerchantName,
} from './common';

export function matchesGooglePay(text: string): boolean {
  return /\b(?:google\s*pay|gpay|tez|google\s+transaction\s+id)\b/i.test(text) ||
    /@ok(?:axis|hdfcbank|icici|sbi)\b/i.test(text);
}

export function parseGooglePayText(text: string): ImportedTransaction {
  const { status } = detectStatus(text);

  // Google Pay often formats as "Paid to <Merchant>" or "To: <Merchant>"
  let merchant = extractMerchant(text);
  if (!merchant) {
    const gpayToMatch = text.match(/^\s*to\s*:\s*([^\n\r]+)/im);
    if (gpayToMatch?.[1]) {
      merchant = sanitizeMerchantName(gpayToMatch[1]);
    }
  }

  const gpayTxnMatch = text.match(
    /(?:upi\s*transaction\s*id|google\s*transaction\s*id)\s*[:#-]?\s*\n?\s*([A-Za-z0-9]{8,36})/i
  );

  return {
    amount: extractAmount(text),
    merchant,
    transactionDate: extractDate(text),
    transactionId: gpayTxnMatch?.[1]?.trim() || extractTransactionId(text),
    paymentMethod: detectPaymentMethod(text) === 'UNKNOWN' ? 'UPI' : detectPaymentMethod(text),
    detectedPaymentMode: detectPaymentMode(text),
    suggestedCategory: inferCategory(merchant, text),
    transactionType: detectTransactionType(text),
    status,
    sourceApp: 'Google Pay',
    originalText: text,
  };
}
