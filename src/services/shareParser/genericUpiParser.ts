import type { ImportedTransaction } from '@/types/shareIntent';
import {
  detectPaymentMethod,
  detectStatus,
  detectTransactionType,
  extractAmount,
  extractDate,
  extractMerchant,
  extractTransactionId,
} from './common';

export function parseGenericUpiText(text: string): ImportedTransaction {
  const { status } = detectStatus(text);

  return {
    amount: extractAmount(text),
    merchant: extractMerchant(text),
    transactionDate: extractDate(text),
    transactionId: extractTransactionId(text),
    paymentMethod: detectPaymentMethod(text),
    transactionType: detectTransactionType(text),
    status,
    sourceApp: null,
    originalText: text,
  };
}
