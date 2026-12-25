import type {
  ImportedTransaction,
  SharedContent,
  SharedMediaKind,
  ShareParseResult,
} from '@/types/shareIntent';
import { detectStatus } from './common';
import { parseGenericUpiText } from './genericUpiParser';
import { matchesGooglePay, parseGooglePayText } from './googlePayParser';
import { matchesPaytm, parsePaytmText } from './paytmParser';
import { matchesPhonePe, parsePhonePeText } from './phonePeParser';

function detectMediaKind(content: SharedContent): SharedMediaKind {
  const uris = content.uris ?? [];
  if (uris.length === 0) {
    return 'none';
  }

  let hasImage = false;
  let hasPdf = false;
  const mime = content.mimeType.toLowerCase();

  if (mime.startsWith('image/')) hasImage = true;
  if (mime === 'application/pdf') hasPdf = true;

  for (const uri of uris) {
    const lower = uri.toLowerCase();
    if (lower.endsWith('.pdf')) {
      hasPdf = true;
    } else if (/\.(png|jpe?g|webp|heic|gif)$/.test(lower)) {
      hasImage = true;
    }
  }

  if (hasImage && hasPdf) return 'mixed';
  if (hasPdf) return 'pdf';
  if (hasImage) return 'image';
  return 'none';
}

export function parseTransactionText(rawText: string): ImportedTransaction {
  const text = rawText.trim();
  if (!text) {
    return {
      amount: null,
      merchant: null,
      transactionDate: null,
      transactionId: null,
      paymentMethod: 'UNKNOWN',
      detectedPaymentMode: 'UPI',
      suggestedCategory: 'Other',
      transactionType: 'UNKNOWN',
      status: 'UNKNOWN',
      sourceApp: null,
      originalText: '',
    };
  }

  if (matchesGooglePay(text)) {
    return parseGooglePayText(text);
  }
  if (matchesPhonePe(text)) {
    return parsePhonePeText(text);
  }
  if (matchesPaytm(text)) {
    return parsePaytmText(text);
  }
  return parseGenericUpiText(text);
}

/**
 * Parses an incoming Android SharedContent payload into a structured ShareParseResult.
 * Never invents missing transaction data and flags non-transactions, failed/pending
 * payments, income transactions, and image/PDF receipts clearly.
 */
export function parseSharedContent(content: SharedContent): ShareParseResult {
  const text = content.text?.trim() ?? '';
  const mediaKind = detectMediaKind(content);
  const attachmentCount = content.uris?.length ?? 0;
  const warnings: string[] = [];

  const transaction = parseTransactionText(text);
  const { isPending } = text ? detectStatus(text) : { isPending: false };

  // Determine whether the shared text actually looks like a payment transaction
  const hasTransactionSignal = Boolean(
    transaction.amount !== null ||
      transaction.transactionId !== null ||
      transaction.paymentMethod === 'UPI' ||
      transaction.status !== 'UNKNOWN' ||
      transaction.transactionType !== 'UNKNOWN'
  );

  const isRecognizedTransaction = Boolean(
    text.length > 0 && hasTransactionSignal
  );

  if (mediaKind !== 'none' && !text) {
    if (mediaKind === 'pdf') {
      warnings.push(
        attachmentCount > 1
          ? `${attachmentCount} PDF receipts received. Automatic PDF parsing is not enabled yet — please enter the transaction details manually below.`
          : 'PDF receipt received. Automatic PDF parsing is not enabled yet — please enter the transaction details manually below.'
      );
    } else if (mediaKind === 'image') {
      warnings.push(
        attachmentCount > 1
          ? `${attachmentCount} receipt images received. Images are kept on-device and never uploaded automatically — please enter the transaction details below.`
          : 'Receipt image received. Screenshots are kept on-device and never uploaded automatically — please enter the transaction details below.'
      );
    } else {
      warnings.push(
        `${attachmentCount} files received. Please review and enter the transaction details manually below.`
      );
    }
  } else if (text && !isRecognizedTransaction) {
    warnings.push(
      'We could not recognize a payment transaction in the shared text. You can still enter the details manually below.'
    );
  }

  if (transaction.status === 'FAILED') {
    warnings.push(
      'This payment appears to have FAILED. Double-check before saving it as an expense.'
    );
  } else if (isPending) {
    warnings.push(
      'This payment appears to be PENDING. Wait until it completes before recording it as an expense.'
    );
  }

  if (transaction.transactionType === 'INCOME') {
    warnings.push(
      'This looks like money RECEIVED (income), not an expense. Cancel if you do not want to count it toward your daily spend.'
    );
  }

  if (isRecognizedTransaction && transaction.amount === null) {
    warnings.push('Amount could not be detected automatically. Please enter it manually.');
  }

  if (isRecognizedTransaction && !transaction.merchant) {
    warnings.push('Merchant or recipient name was not found. Please enter it manually.');
  }

  return {
    transaction,
    isRecognizedTransaction,
    warnings,
    mediaKind,
    attachmentCount,
  };
}
