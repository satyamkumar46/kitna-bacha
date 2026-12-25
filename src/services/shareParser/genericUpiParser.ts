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
} from './common';

export function parseGenericUpiText(text: string): ImportedTransaction {
  const { status } = detectStatus(text);
  const merchant = extractMerchant(text);

  return {
    amount: extractAmount(text),
    merchant,
    transactionDate: extractDate(text),
    transactionId: extractTransactionId(text),
    paymentMethod: detectPaymentMethod(text),
    detectedPaymentMode: detectPaymentMode(text),
    suggestedCategory: inferCategory(merchant, text),
    transactionType: detectTransactionType(text),
    status,
    sourceApp: null,
    originalText: text,
  };
}
