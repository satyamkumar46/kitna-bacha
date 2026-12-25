import type { ExpenseCategory } from '@/store/Slice/expenseSlice';

export interface SharedContent {
  action: 'SEND' | 'SEND_MULTIPLE';
  mimeType: string;
  text?: string;
  uris?: string[];
  receivedAt: number;
}

export interface ImportedTransaction {
  amount: number | null;
  merchant: string | null;
  transactionDate: string | null; // ISO date string (YYYY-MM-DD or full ISO)
  transactionId: string | null;
  paymentMethod: 'UPI' | 'OTHER' | 'UNKNOWN';
  detectedPaymentMode: 'UPI' | 'Cash' | 'Card' | 'NetBanking';
  suggestedCategory: ExpenseCategory;
  transactionType: 'EXPENSE' | 'INCOME' | 'UNKNOWN';
  status: 'SUCCESS' | 'FAILED' | 'UNKNOWN';
  sourceApp: string | null;
  originalText: string;
}

export type SharedMediaKind = 'none' | 'image' | 'pdf' | 'mixed';

export interface ShareParseResult {
  transaction: ImportedTransaction;
  isRecognizedTransaction: boolean;
  warnings: string[];
  mediaKind: SharedMediaKind;
  attachmentCount: number;
}

export interface DuplicateMatch {
  reason: 'TRANSACTION_ID' | 'DETAILS_MATCH';
  matchedTitle: string;
  matchedAmount: number;
  matchedDate: string;
  matchedTransactionId?: string;
}
