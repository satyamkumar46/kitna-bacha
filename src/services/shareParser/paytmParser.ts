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

export function matchesPaytm(text: string): boolean {
  return /\bpaytm\b/i.test(text) || /@(?:paytm|pthdfc|ptsbi|ptaxis|ptyes)\b/i.test(text);
}

export function parsePaytmText(text: string): ImportedTransaction {
  const { status } = detectStatus(text);

  let merchant = extractMerchant(text);
  if (!merchant) {
    const paytmToMatch = text.match(/(?:paid\s+successfully\s+to|to)\s*[:\-]?\s*\n?\s*([^\n\r]+)/i);
    if (paytmToMatch?.[1]) {
      merchant = sanitizeMerchantName(paytmToMatch[1]);
    }
  }

  const paytmIdMatch = text.match(
    /(?:upi\s*ref\.?\s*no\.?|order\s*id|transaction\s*id)\s*[:#-]?\s*\n?\s*([A-Za-z0-9]{8,36})/i
  );

  return {
    amount: extractAmount(text),
    merchant,
    transactionDate: extractDate(text),
    transactionId: paytmIdMatch?.[1]?.trim() || extractTransactionId(text),
    paymentMethod: detectPaymentMethod(text) === 'UNKNOWN' ? 'UPI' : detectPaymentMethod(text),
    detectedPaymentMode: detectPaymentMode(text),
    suggestedCategory: inferCategory(merchant, text),
    transactionType: detectTransactionType(text),
    status,
    sourceApp: 'Paytm',
    originalText: text,
  };
}
