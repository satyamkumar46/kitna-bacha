import { showAlert } from '@/components/AlertModal';
import type { RootStackScreenProps } from '@/navigation/types';
import {
  findDuplicateTransaction,
  recordImportedTransaction,
} from '@/services/duplicateDetectionService';
import { auth } from '@/services/firebase';
import {
  cleanupSharedTempFiles,
  extractTextFromSharedMedia,
  setDeferredShare,
} from '@/services/shareIntentService';
import { parseSharedContent } from '@/services/shareParser';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchDashboardAnalyticsThunk } from '@/store/Slice/analyticsSlice';
import {
  createExpenseThunk,
  type ExpenseCategory,
} from '@/store/Slice/expenseSlice';
import type { AppColors } from '@/theme/colors';
import {
  fs,
  MAX_CONTENT_WIDTH,
  MAX_FONT_MULTIPLIER,
  ms,
  useResponsive,
} from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = RootStackScreenProps<'ImportTransaction'>;

const CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transport',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Health',
  'Other',
];

const PAYMENT_MODES: Array<'UPI' | 'Cash' | 'Card' | 'NetBanking'> = [
  'UPI',
  'Cash',
  'Card',
  'NetBanking',
];

function formatDateInput(iso: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function parseDateInput(dateStr: string): Date | null {
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 12, 0, 0, 0);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

export default function ImportTransactionScreen({ route, navigation }: Props) {
  const { sharedContent } = route.params;
  const dispatch = useAppDispatch();
  const { colors, isDark } = useTheme();
  const { maxContentWidth } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const currency = useAppSelector((state) => state.budget.currency) || '₹';
  const existingTransactions = useAppSelector(
    (state) => state.expenses.transactions
  );

  const [ocrText, setOcrText] = useState<string | null>(null);
  const [isExtractingMedia, setIsExtractingMedia] = useState(false);

  const effectiveSharedContent = useMemo(
    () =>
      ocrText && !sharedContent.text?.trim()
        ? { ...sharedContent, text: ocrText }
        : sharedContent,
    [sharedContent, ocrText]
  );

  const parseResult = useMemo(
    () => parseSharedContent(effectiveSharedContent),
    [effectiveSharedContent]
  );
  const { transaction, warnings, mediaKind, attachmentCount } = parseResult;

  // Editable form state initialized from parsed result (never invents hidden fields)
  const [amountText, setAmountText] = useState(
    transaction.amount !== null ? String(transaction.amount) : ''
  );
  const [merchant, setMerchant] = useState(transaction.merchant ?? '');
  const [dateInput, setDateInput] = useState(
    formatDateInput(transaction.transactionDate)
  );
  const [transactionId, setTransactionId] = useState(
    transaction.transactionId ?? ''
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    transaction.suggestedCategory
  );
  const [paymentMode, setPaymentMode] = useState<
    'UPI' | 'Cash' | 'Card' | 'NetBanking'
  >(transaction.detectedPaymentMode);
  const [notes, setNotes] = useState(
    transaction.sourceApp ? `Imported from ${transaction.sourceApp}` : ''
  );
  const [isSaving, setIsSaving] = useState(false);

  // On-device OCR / PDF text extraction when a receipt image or PDF is shared without text
  useEffect(() => {
    const uris = sharedContent.uris ?? [];
    if (uris.length === 0 || sharedContent.text?.trim()) {
      return;
    }

    let cancelled = false;
    setIsExtractingMedia(true);

    void extractTextFromSharedMedia(uris, sharedContent.mimeType)
      .then((extracted) => {
        if (cancelled || !extracted.trim()) return;
        setOcrText(extracted);
        const parsed = parseSharedContent({ ...sharedContent, text: extracted });
        const txn = parsed.transaction;
        if (txn.amount !== null) {
          setAmountText((prev) => (prev.trim() ? prev : String(txn.amount)));
        }
        if (txn.merchant) {
          setMerchant((prev) => (prev.trim() ? prev : txn.merchant ?? ''));
        }
        if (txn.transactionDate) {
          setDateInput(formatDateInput(txn.transactionDate));
        }
        if (txn.transactionId) {
          setTransactionId((prev) => (prev.trim() ? prev : txn.transactionId ?? ''));
        }
        if (txn.suggestedCategory !== 'Other') {
          setCategory(txn.suggestedCategory);
        }
        setPaymentMode(txn.detectedPaymentMode);
        if (txn.sourceApp) {
          setNotes((prev) =>
            prev.trim() ? prev : `Imported from ${txn.sourceApp}`
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsExtractingMedia(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sharedContent]);

  // Clean up temporary copied files when leaving the screen
  useEffect(() => {
    return () => {
      void cleanupSharedTempFiles();
    };
  }, []);

  const exitScreen = () => {
    void cleanupSharedTempFiles();
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('MainTabs');
    }
  };

  const commitSave = async (
    parsedAmount: number,
    cleanMerchant: string,
    parsedDate: Date
  ) => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setDeferredShare(sharedContent);
      showAlert({
        title: 'Sign In Required',
        message: 'Please sign in to save this imported transaction.',
        type: 'warning',
      });
      navigation.replace('Login');
      return;
    }

    const trimmedTxnId = transactionId.trim();
    const noteParts: string[] = [];
    if (notes.trim()) noteParts.push(notes.trim());
    if (trimmedTxnId && !notes.includes(trimmedTxnId)) {
      noteParts.push(`Ref: ${trimmedTxnId}`);
    }
    const combinedNotes = noteParts.join(' • ');

    setIsSaving(true);
    try {
      await dispatch(
        createExpenseThunk({
          title: cleanMerchant,
          amount: parsedAmount,
          category,
          paymentMode,
          date: parsedDate.toISOString(),
          notes: combinedNotes || undefined,
          source: 'SHARE_INTENT',
          ...(trimmedTxnId ? { transactionId: trimmedTxnId } : {}),
        })
      ).unwrap();

      await recordImportedTransaction(uid, {
        transactionId: trimmedTxnId || null,
        amount: parsedAmount,
        merchant: cleanMerchant,
        dateIso: parsedDate.toISOString(),
      });

      try {
        await dispatch(fetchDashboardAnalyticsThunk()).unwrap();
      } catch {
        // Non-fatal analytics refresh error
      }

      await cleanupSharedTempFiles();

      showAlert({
        title: 'Transaction Saved',
        message: `${currency}${parsedAmount.toLocaleString('en-IN')} for ${cleanMerchant} has been added to your expenses.`,
        type: 'success',
        buttons: [
          {
            text: 'Done',
            onPress: () => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.replace('MainTabs');
              }
            },
          },
        ],
      });
    } catch (error) {
      showAlert({
        title: 'Unable to Save Transaction',
        message:
          typeof error === 'string'
            ? error
            : 'Please check your internet connection and try again.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmSave = async () => {
    if (isSaving) return;

    const uid = auth.currentUser?.uid ?? null;
    if (!uid) {
      setDeferredShare(sharedContent);
      showAlert({
        title: 'Sign In Required',
        message: 'Please sign in to save this imported transaction.',
        type: 'warning',
      });
      navigation.replace('Login');
      return;
    }

    const parsedAmount = Number(amountText.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showAlert({
        title: 'Invalid Amount',
        message: 'Please enter a valid transaction amount greater than 0.',
        type: 'warning',
      });
      return;
    }

    const cleanMerchant = merchant.trim();
    if (!cleanMerchant) {
      showAlert({
        title: 'Missing Merchant',
        message: 'Please enter the merchant or recipient name.',
        type: 'warning',
      });
      return;
    }

    const parsedDate = parseDateInput(dateInput);
    if (!parsedDate) {
      showAlert({
        title: 'Invalid Date',
        message: 'Please enter a valid date in YYYY-MM-DD format.',
        type: 'warning',
      });
      return;
    }

    const runDuplicateCheckAndSave = async () => {
      const duplicate = await findDuplicateTransaction({
        uid,
        amount: parsedAmount,
        merchant: cleanMerchant,
        dateIso: parsedDate.toISOString(),
        transactionId: transactionId.trim() || null,
        existingTransactions,
      });

      if (duplicate) {
        const reasonText =
          duplicate.reason === 'TRANSACTION_ID'
            ? `A transaction with reference ID "${duplicate.matchedTransactionId}" was already recorded (${currency}${duplicate.matchedAmount.toLocaleString('en-IN')} • ${duplicate.matchedTitle}).`
            : `A matching expense (${currency}${duplicate.matchedAmount.toLocaleString('en-IN')} for ${duplicate.matchedTitle} on ${duplicate.matchedDate}) already exists.`;

        showAlert({
          title: 'Possible Duplicate Transaction',
          message: `${reasonText}\n\nDo you still want to save this transaction?`,
          type: 'warning',
          buttons: [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Save Anyway',
              style: 'destructive',
              onPress: () => {
                void commitSave(parsedAmount, cleanMerchant, parsedDate);
              },
            },
          ],
        });
        return;
      }

      await commitSave(parsedAmount, cleanMerchant, parsedDate);
    };

    if (transaction.status === 'FAILED') {
      showAlert({
        title: 'Failed Payment Detected',
        message:
          'This shared receipt appears to be a failed payment. Are you sure you want to save it as an expense?',
        type: 'warning',
        buttons: [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            style: 'destructive',
            onPress: () => {
              void runDuplicateCheckAndSave();
            },
          },
        ],
      });
      return;
    }

    await runDuplicateCheckAndSave();
  };

  const statusMeta =
    transaction.status === 'SUCCESS'
      ? {
          label: 'Success',
          bg: colors.successBg,
          color: colors.successText,
          icon: 'checkmark-circle' as const,
        }
      : transaction.status === 'FAILED'
        ? {
            label: 'Failed',
            bg: colors.dangerBg,
            color: colors.dangerText,
            icon: 'close-circle' as const,
          }
        : {
            label: 'Unverified',
            bg: colors.warningBg,
            color: colors.warningText,
            icon: 'help-circle' as const,
          };

  const imageUris = (sharedContent.uris ?? []).filter((u) =>
    /\.(png|jpe?g|webp|heic|gif)$/i.test(u)
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { maxWidth: maxContentWidth }]}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={exitScreen}
            activeOpacity={0.7}
            accessibilityLabel="Cancel import"
          >
            <Feather name="x" size={ms(20)} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text
              style={styles.headerTitle}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            >
              Import Transaction
            </Text>
            <Text style={styles.headerSubtitle}>
              Review & confirm before saving
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: maxContentWidth },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Source App, Type & Status Badges */}
          <View style={styles.metaRow}>
            <View style={styles.metaLeftGroup}>
              <View style={styles.sourceBadge}>
                <Feather name="share-2" size={ms(13)} color={colors.primary} />
                <Text
                  style={styles.sourceBadgeText}
                  maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                >
                  {transaction.sourceApp ?? 'Shared Content'}
                </Text>
              </View>

              {transaction.transactionType !== 'UNKNOWN' && (
                <View
                  style={[
                    styles.typeBadge,
                    transaction.transactionType === 'INCOME' && styles.incomeTypeBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBadgeText,
                      transaction.transactionType === 'INCOME' && styles.incomeTypeText,
                    ]}
                    maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                  >
                    {transaction.transactionType === 'INCOME' ? 'Income' : 'Expense'}
                  </Text>
                </View>
              )}
            </View>

            <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
              <Ionicons
                name={statusMeta.icon}
                size={ms(14)}
                color={statusMeta.color}
              />
              <Text
                style={[styles.statusBadgeText, { color: statusMeta.color }]}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {statusMeta.label}
              </Text>
            </View>
          </View>

          {/* On-device OCR extraction indicator */}
          {isExtractingMedia && (
            <View style={styles.ocrLoadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.ocrLoadingText}>
                Reading receipt on-device (offline OCR)...
              </Text>
            </View>
          )}

          {!isExtractingMedia && Boolean(ocrText) && parseResult.isRecognizedTransaction && (
            <View style={styles.ocrSuccessBox}>
              <Ionicons name="sparkles" size={ms(15)} color={colors.successText} />
              <Text style={styles.ocrSuccessText}>
                Auto-detected details from receipt image. Please verify before saving.
              </Text>
            </View>
          )}

          {/* Warnings / Notices */}
          {warnings.length > 0 && (
            <View
              style={[
                styles.warningBox,
                transaction.status === 'FAILED' && styles.dangerBox,
              ]}
            >
              <Ionicons
                name={
                  transaction.status === 'FAILED'
                    ? 'alert-circle'
                    : 'information-circle'
                }
                size={ms(18)}
                color={
                  transaction.status === 'FAILED'
                    ? colors.danger
                    : colors.warningText
                }
              />
              <View style={styles.warningTextWrap}>
                {warnings.map((msg, idx) => (
                  <Text
                    key={idx}
                    style={[
                      styles.warningText,
                      transaction.status === 'FAILED' && styles.dangerText,
                    ]}
                  >
                    {msg}
                  </Text>
                ))}
              </View>
            </View>
          )}

          {/* Local Media Attachments Preview (Never uploaded) */}
          {attachmentCount > 0 && (
            <View style={styles.attachmentCard}>
              <View style={styles.attachmentHeader}>
                <Feather
                  name={mediaKind === 'pdf' ? 'file-text' : 'image'}
                  size={ms(15)}
                  color={colors.primary}
                />
                <Text style={styles.attachmentTitle}>
                  {attachmentCount}{' '}
                  {attachmentCount === 1 ? 'Shared File' : 'Shared Files'} (On-device only)
                </Text>
              </View>

              {imageUris.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbRow}
                >
                  {imageUris.slice(0, 4).map((uri) => (
                    <Image
                      key={uri}
                      source={{ uri }}
                      style={styles.thumbImage}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              )}
            </View>
          )}

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* Amount */}
            <Text style={styles.label}>AMOUNT ({currency}) *</Text>
            <View style={styles.amountInputWrap}>
              <Text style={styles.currencyPrefix}>{currency}</Text>
              <TextInput
                style={styles.amountInput}
                value={amountText}
                onChangeText={setAmountText}
                placeholder="0.00"
                placeholderTextColor={colors.placeholder}
                keyboardType="decimal-pad"
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              />
            </View>

            {/* Merchant / Recipient */}
            <Text style={styles.label}>MERCHANT / RECIPIENT *</Text>
            <TextInput
              style={styles.textInput}
              value={merchant}
              onChangeText={setMerchant}
              placeholder="e.g. Rahul Store, Swiggy, Metro"
              placeholderTextColor={colors.placeholder}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            />

            {/* Transaction Date */}
            <View style={styles.labelRow}>
              <Text style={styles.label}>TRANSACTION DATE (YYYY-MM-DD) *</Text>
              {!transaction.transactionDate && (
                <Text style={styles.hintText}>Not detected — defaulted to today</Text>
              )}
            </View>
            <TextInput
              style={styles.textInput}
              value={dateInput}
              onChangeText={setDateInput}
              placeholder="2026-12-25"
              placeholderTextColor={colors.placeholder}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            />

            {/* Transaction ID */}
            <Text style={styles.label}>UPI TRANSACTION / REF ID</Text>
            <TextInput
              style={styles.textInput}
              value={transactionId}
              onChangeText={setTransactionId}
              placeholder="Optional — used to prevent duplicates"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="characters"
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            />

            {/* Category */}
            <Text style={styles.label}>CATEGORY</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const selected = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Payment Method */}
            <Text style={styles.label}>PAYMENT METHOD</Text>
            <View style={styles.chipWrap}>
              {PAYMENT_MODES.map((mode) => {
                const selected = paymentMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setPaymentMode(mode)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      {mode}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Notes */}
            <Text style={styles.label}>NOTES (OPTIONAL)</Text>
            <TextInput
              style={styles.textInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Add an optional note"
              placeholderTextColor={colors.placeholder}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={exitScreen}
              activeOpacity={0.75}
              disabled={isSaving}
            >
              <Text
                style={styles.cancelBtnText}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
              onPress={() => {
                void handleConfirmSave();
              }}
              activeOpacity={0.85}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <Feather name="check" size={ms(17)} color={colors.onPrimary} />
                  <Text
                    style={styles.saveBtnText}
                    maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                  >
                    Confirm & Save
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    header: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(20),
      paddingVertical: ms(12),
    },
    closeBtn: {
      width: ms(40),
      height: ms(40),
      borderRadius: ms(20),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerCenter: {
      alignItems: 'center',
      flex: 1,
    },
    headerTitle: {
      fontSize: fs(18),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    headerSubtitle: {
      fontSize: fs(12),
      color: colors.textMuted,
      marginTop: ms(2),
    },
    headerSpacer: {
      width: ms(40),
    },
    scrollContent: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingHorizontal: ms(20),
      paddingBottom: ms(32),
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: ms(14),
      gap: ms(10),
    },
    metaLeftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: ms(8),
      flexShrink: 1,
    },
    typeBadge: {
      paddingHorizontal: ms(10),
      paddingVertical: ms(5),
      borderRadius: ms(14),
      backgroundColor: colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: colors.border,
    },
    incomeTypeBadge: {
      backgroundColor: colors.warningBg,
      borderColor: 'transparent',
    },
    typeBadgeText: {
      fontSize: fs(11.5),
      fontWeight: '700',
      color: colors.textSecondary,
    },
    incomeTypeText: {
      color: colors.warningText,
    },
    ocrLoadingBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(10),
      backgroundColor: colors.infoBg,
      borderRadius: ms(12),
      padding: ms(12),
      marginBottom: ms(14),
    },
    ocrLoadingText: {
      fontSize: fs(12.5),
      fontWeight: '600',
      color: colors.infoText,
      flex: 1,
    },
    ocrSuccessBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
      backgroundColor: colors.successBg,
      borderRadius: ms(12),
      padding: ms(12),
      marginBottom: ms(14),
    },
    ocrSuccessText: {
      fontSize: fs(12.5),
      fontWeight: '600',
      color: colors.successText,
      flex: 1,
    },
    sourceBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
      backgroundColor: colors.primarySoft,
      paddingHorizontal: ms(12),
      paddingVertical: ms(6),
      borderRadius: ms(16),
    },
    sourceBadgeText: {
      fontSize: fs(12.5),
      fontWeight: '700',
      color: colors.primary,
    },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(5),
      paddingHorizontal: ms(12),
      paddingVertical: ms(6),
      borderRadius: ms(16),
    },
    statusBadgeText: {
      fontSize: fs(12.5),
      fontWeight: '700',
    },
    warningBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: ms(10),
      backgroundColor: colors.warningBg,
      borderRadius: ms(14),
      padding: ms(13),
      marginBottom: ms(14),
      borderWidth: 1,
      borderColor: isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(245, 158, 11, 0.3)',
    },
    dangerBox: {
      backgroundColor: colors.dangerBg,
      borderColor: isDark ? 'rgba(248, 113, 113, 0.3)' : 'rgba(239, 68, 68, 0.3)',
    },
    warningTextWrap: {
      flex: 1,
      gap: ms(4),
    },
    warningText: {
      fontSize: fs(12.5),
      lineHeight: fs(18),
      color: colors.warningText,
      fontWeight: '500',
    },
    dangerText: {
      color: colors.dangerText,
    },
    attachmentCard: {
      backgroundColor: colors.surface,
      borderRadius: ms(16),
      padding: ms(14),
      marginBottom: ms(14),
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    attachmentHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
    },
    attachmentTitle: {
      fontSize: fs(13),
      fontWeight: '600',
      color: colors.textSecondary,
    },
    thumbRow: {
      gap: ms(10),
      marginTop: ms(10),
    },
    thumbImage: {
      width: ms(72),
      height: ms(96),
      borderRadius: ms(10),
      backgroundColor: colors.surfaceSecondary,
    },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: ms(20),
      padding: ms(18),
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: ms(18),
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    label: {
      fontSize: fs(11),
      fontWeight: '700',
      color: colors.textMuted,
      letterSpacing: 0.6,
      marginTop: ms(14),
      marginBottom: ms(6),
    },
    hintText: {
      fontSize: fs(11),
      color: colors.warningText,
      fontWeight: '500',
      marginTop: ms(8),
    },
    amountInputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBg,
      borderWidth: 1.5,
      borderColor: colors.primaryBorder,
      borderRadius: ms(14),
      paddingHorizontal: ms(14),
    },
    currencyPrefix: {
      fontSize: fs(24),
      fontWeight: '800',
      color: colors.primary,
      marginRight: ms(6),
    },
    amountInput: {
      flex: 1,
      fontSize: fs(26),
      fontWeight: '800',
      color: colors.textPrimary,
      paddingVertical: ms(10),
    },
    textInput: {
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: ms(12),
      paddingHorizontal: ms(14),
      paddingVertical: ms(11),
      fontSize: fs(14.5),
      color: colors.textPrimary,
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: ms(8),
    },
    chip: {
      paddingHorizontal: ms(12),
      paddingVertical: ms(8),
      borderRadius: ms(20),
      backgroundColor: colors.pillBg,
      borderWidth: 1,
      borderColor: colors.pillBorder,
    },
    chipSelected: {
      backgroundColor: colors.pillSelectedBg,
      borderColor: colors.pillSelectedBorder,
    },
    chipText: {
      fontSize: fs(12.5),
      fontWeight: '600',
      color: colors.textSecondary,
    },
    chipTextSelected: {
      color: colors.pillSelectedText,
      fontWeight: '700',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: ms(12),
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: ms(15),
      borderRadius: ms(16),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: fs(15),
      fontWeight: '700',
      color: colors.textSecondary,
    },
    saveBtn: {
      flex: 2,
      flexDirection: 'row',
      gap: ms(8),
      paddingVertical: ms(15),
      borderRadius: ms(16),
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnDisabled: {
      opacity: 0.65,
    },
    saveBtnText: {
      fontSize: fs(15),
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
