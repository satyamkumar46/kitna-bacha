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

export function matchesPhonePe(text: string): boolean {
  return /\bphonepe\b/i.test(text) || /@(?:ybl|ibl|axl)\b/i.test(text);
}

export function parsePhonePeText(text: string): ImportedTransaction {
  const { status } = detectStatus(text);

  let merchant = extractMerchant(text);
  if (!merchant) {
    const nextLineMatch = text.match(/(?:paid\s+to|transfer\s+to)\s*\n\s*([^\n\r]+)/i);
    if (nextLineMatch?.[1]) {
      merchant = sanitizeMerchantName(nextLineMatch[1]);
    }
  }

  const utrMatch = text.match(
    /(?:utr|transaction\s*id|upi\s*ref\.?(?:erence)?\s*no\.?)\s*[:#-]?\s*\n?\s*([A-Za-z0-9]{8,36})/i
  );

  return {
    amount: extractAmount(text),
    merchant,
    transactionDate: extractDate(text),
    transactionId: utrMatch?.[1]?.trim() || extractTransactionId(text),
    paymentMethod: detectPaymentMethod(text) === 'UNKNOWN' ? 'UPI' : detectPaymentMethod(text),
    detectedPaymentMode: detectPaymentMode(text),
    suggestedCategory: inferCategory(merchant, text),
    transactionType: detectTransactionType(text),
    status,
    sourceApp: 'PhonePe',
    originalText: text,
  };
}
