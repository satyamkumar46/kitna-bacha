import { showAlert } from '@/components/AlertModal';
import { useAppNavigation } from '@/navigation';
import { calculateExpenseProjection, calculateMonthStats } from '@/services/calculations/calculation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  createExpenseThunk,
  type ExpenseCategory,
} from '@/store/Slice/expenseSlice';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CategoryKey = 'food' | 'travel' | 'recharge' | 'shopping' | 'entertainment' | 'other';
type PaymentMode = 'UPI' | 'Cash' | 'Card' | 'NetBanking';

interface CategoryOption {
  key: CategoryKey;
  label: string;
  subtitle: string;
  category: ExpenseCategory;
  iconName: string;
  iconFamily: 'MaterialCommunityIcons' | 'Ionicons' | 'Feather';
  bgLight: string;
  iconColor: string;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    key: 'food',
    label: 'Food',
    subtitle: 'Tapri, Mess, Cafe',
    category: 'Food & Dining',
    iconName: 'hamburger',
    iconFamily: 'MaterialCommunityIcons',
    bgLight: '#CCFBF1',
    iconColor: '#0D9488',
  },
  {
    key: 'travel',
    label: 'Travel',
    subtitle: 'Auto, Metro, Bus',
    category: 'Transport',
    iconName: 'bus',
    iconFamily: 'Ionicons',
    bgLight: '#E0F2FE',
    iconColor: '#0284C7',
  },
  {
    key: 'recharge',
    label: 'Recharge',
    subtitle: 'Data & Metro card',
    category: 'Bills & Utilities',
    iconName: 'zap',
    iconFamily: 'Feather',
    bgLight: '#EEF2FF',
    iconColor: '#4F46E5',
  },
  {
    key: 'shopping',
    label: 'Shopping',
    subtitle: 'Books, Clothes & Tech',
    category: 'Shopping',
    iconName: 'cart-outline',
    iconFamily: 'Ionicons',
    bgLight: '#FEF3C7',
    iconColor: '#D97706',
  },
  {
    key: 'entertainment',
    label: 'Fun',
    subtitle: 'Movies, Games & Outing',
    category: 'Entertainment',
    iconName: 'game-controller-outline',
    iconFamily: 'Ionicons',
    bgLight: '#F3E8FF',
    iconColor: '#9333EA',
  },
  {
    key: 'other',
    label: 'Other',
    subtitle: 'Printouts, Hostel misc',
    category: 'Other',
    iconName: 'shape-outline',
    iconFamily: 'MaterialCommunityIcons',
    bgLight: '#F1F5F9',
    iconColor: '#475569',
  },
];

interface MoreCategoryOption {
  id: string;
  label: string;
  subtitle: string;
  category: ExpenseCategory;
  iconName: string;
  iconFamily: 'MaterialCommunityIcons' | 'Ionicons' | 'Feather';
  bgLight: string;
  iconColor: string;
}

const MORE_CATEGORY_OPTIONS: MoreCategoryOption[] = [
  {
    id: 'health',
    label: 'Health & Meds',
    subtitle: 'Pharmacy, Doctor, Gym',
    category: 'Health',
    iconName: 'medkit-outline',
    iconFamily: 'Ionicons',
    bgLight: '#FEE2E2',
    iconColor: '#DC2626',
  },
  {
    id: 'printouts',
    label: 'Printouts',
    subtitle: 'Xerox, Notes, Labs',
    category: 'Other',
    iconName: 'printer',
    iconFamily: 'Feather',
    bgLight: '#E0F2FE',
    iconColor: '#0284C7',
  },
  {
    id: 'hostel',
    label: 'Hostel & Laundry',
    subtitle: 'Dhobi, Room, Dues',
    category: 'Bills & Utilities',
    iconName: 'bed-outline',
    iconFamily: 'Ionicons',
    bgLight: '#EEF2FF',
    iconColor: '#4F46E5',
  },
  {
    id: 'stationery',
    label: 'Stationery',
    subtitle: 'Pens, Notebooks, Files',
    category: 'Shopping',
    iconName: 'book-outline',
    iconFamily: 'Ionicons',
    bgLight: '#FEF3C7',
    iconColor: '#D97706',
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    subtitle: 'Spotify, OTT, AI tools',
    category: 'Entertainment',
    iconName: 'repeat',
    iconFamily: 'Feather',
    bgLight: '#F3E8FF',
    iconColor: '#9333EA',
  },
  {
    id: 'gifts',
    label: 'Gifts & Treats',
    subtitle: 'Birthdays, Celebrations',
    category: 'Other',
    iconName: 'gift',
    iconFamily: 'Feather',
    bgLight: '#FCE7F3',
    iconColor: '#DB2777',
  },
  {
    id: 'grooming',
    label: 'Grooming',
    subtitle: 'Haircut, Skincare',
    category: 'Health',
    iconName: 'content-cut',
    iconFamily: 'MaterialCommunityIcons',
    bgLight: '#CCFBF1',
    iconColor: '#0D9488',
  },
  {
    id: 'misc',
    label: 'General Misc',
    subtitle: 'Anything else',
    category: 'Other',
    iconName: 'shape-outline',
    iconFamily: 'MaterialCommunityIcons',
    bgLight: '#F1F5F9',
    iconColor: '#475569',
  },
];

const PAYMENT_MODES: { key: PaymentMode; label: string; icon: string }[] = [
  { key: 'UPI', label: 'UPI', icon: 'flash' },
  { key: 'Cash', label: 'Cash', icon: 'cash' },
  { key: 'Card', label: 'Card', icon: 'card' },
  { key: 'NetBanking', label: 'NetBanking', icon: 'business' },
];

export default function AddExpenseScreen() {
  const navigation = useAppNavigation();
  const dispatch = useAppDispatch();
  const { isLandscape, maxContentWidth } = useResponsive();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  // Redux Store Data
  const budget = useAppSelector((state) => state.budget);
  const transactions = useAppSelector((state) => state.expenses.transactions);
  const isSaving = useAppSelector((state) => state.expenses.loading);

  const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;

  // Form State
  const [amount, setAmount] = useState<string>('0');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<CategoryKey>('food');
  const [selectedOtherOption, setSelectedOtherOption] = useState<MoreCategoryOption | null>(null);
  const [isOtherModalVisible, setIsOtherModalVisible] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [note, setNote] = useState<string>('');

  // Bill Split Modal State
  const [isSplitModalVisible, setIsSplitModalVisible] = useState(false);
  const [splitCount, setSplitCount] = useState<number>(2);

  // Budget calculations
  const monthStats = useMemo(() => {
    return calculateMonthStats(monthlyAllowance, savingsTarget, transactions);
  }, [monthlyAllowance, savingsTarget, transactions]);

  const dailyBudget = monthStats.dailyLimit;
  const parsedAmount = Math.max(0, parseFloat(amount) || 0);

  // Projection calculation for Safe Pocket Buffer
  const projection = useMemo(() => {
    return calculateExpenseProjection(dailyBudget, monthStats.todaySpent, parsedAmount);
  }, [dailyBudget, monthStats.todaySpent, parsedAmount]);

  const selectedCategoryObj = useMemo(() => {
    const base = CATEGORY_OPTIONS.find((c) => c.key === selectedCategoryKey) || CATEGORY_OPTIONS[0];
    if (base.key === 'other' && selectedOtherOption) {
      return {
        ...base,
        label: selectedOtherOption.label,
        subtitle: selectedOtherOption.subtitle,
        category: selectedOtherOption.category,
        iconName: selectedOtherOption.iconName,
        iconFamily: selectedOtherOption.iconFamily,
        bgLight: selectedOtherOption.bgLight,
        iconColor: selectedOtherOption.iconColor,
      };
    }
    return base;
  }, [selectedCategoryKey, selectedOtherOption]);

  // Handle Quick Add (+₹20, +₹50, +₹100)
  const handleQuickAdd = (value: number) => {
    const current = parseFloat(amount) || 0;
    setAmount((current + value).toString());
  };

  // Split calculation
  const calculatedShare = useMemo(() => {
    if (parsedAmount <= 0) return 0;
    return Math.round(parsedAmount / splitCount);
  }, [parsedAmount, splitCount]);

  const handleApplySplit = () => {
    if (calculatedShare > 0) {
      setAmount(calculatedShare.toString());
      const splitNote = note ? `${note} (Split between ${splitCount})` : `Split with ${splitCount} roomies`;
      setNote(splitNote);
    }
    setIsSplitModalVisible(false);
  };

  // Save Expense to Redux
  // Save Expense to MongoDB through backend API
  const handleSaveExpense = async () => {
    if (parsedAmount <= 0 || !Number.isFinite(parsedAmount)) {
      showAlert({
        title: 'Invalid Amount',
        message: 'Please enter an expense amount greater than 0.',
        type: 'warning',
      });
      return;
    }

    const title =
      note.trim() ||
      selectedCategoryObj.subtitle.split(',')[0] ||
      selectedCategoryObj.label;

    try {
      await dispatch(
        createExpenseThunk({
          title,
          amount: parsedAmount,
          category: selectedCategoryObj.category,
          paymentMode,
          date: new Date().toISOString(),
          notes: note.trim() || undefined,
        })
      ).unwrap();

      // Show success only after the backend confirms creation
      showAlert({
        title: 'Expense Saved!',
        message: `Added ${currency}${parsedAmount} for ${selectedCategoryObj.label}.\nDaily balance updated.`,
        type: 'success',
        cancelable: false,
        buttons: [
          {
            text: 'Done',
            onPress: () => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('MainTabs');
              }
            },
          },
        ],
      });
    } catch (error) {
      showAlert({
        title: 'Unable to Save Expense',
        message:
          typeof error === 'string'
            ? error
            : 'Something went wrong. Please check your internet connection and try again.',
        type: 'error',
      });
    }
  };

  const renderCategoryIcon = (
    option: Pick<CategoryOption, 'iconName' | 'iconFamily' | 'iconColor'>,
    isSelected: boolean
  ) => {
    const iconColor = isSelected ? '#FFFFFF' : option.iconColor;
    if (option.iconFamily === 'Ionicons') {
      return <Ionicons name={option.iconName as any} size={ms(22)} color={iconColor} />;
    }
    if (option.iconFamily === 'Feather') {
      return <Feather name={option.iconName as any} size={ms(20)} color={iconColor} />;
    }
    return <MaterialCommunityIcons name={option.iconName as any} size={ms(22)} color={iconColor} />;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { maxWidth: maxContentWidth }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Bar Header */}
          <View style={styles.topBar}>
            <View style={styles.budgetBadgeContainer}>
              {navigation.canGoBack() && (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  style={styles.backBtn}
                  activeOpacity={0.7}
                >
                  <Feather name="arrow-left" size={ms(18)} color={colors.textPrimary} />
                </TouchableOpacity>
              )}
              <View style={styles.walletIconBox}>
                <Ionicons name="wallet-outline" size={ms(16)} color={colors.primary} />
              </View>
              <View style={styles.budgetTextWrap}>
                <Text style={styles.budgetSublabel} numberOfLines={1}>TODAY'S TARGET</Text>
                <Text
                  style={styles.budgetTitle}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                >
                  Daily Limit: {currency}{dailyBudget}
                </Text>
              </View>
            </View>

            <View style={styles.todaySpentBadge}>
              <Text style={styles.todaySpentBadgeLabel} numberOfLines={1}>Spent Today</Text>
              <Text
                style={styles.todaySpentBadgeValue}
                numberOfLines={1}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{monthStats.todaySpent}
              </Text>
            </View>
          </View>

          {/* Amount Question Card */}
          <View style={styles.amountCard}>
            <View style={styles.decorativeCornerShape} />

            <Text style={styles.amountPrompt}>How much did you spend?</Text>

            {/* Interactive Amount Row */}
            <View style={styles.amountDisplayRow}>
              <Text style={styles.rupeeSymbol} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
                {currency}
              </Text>
              <TextInput
                style={styles.amountTextInput}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor="#CBD5E1"
                maxLength={7}
                selectTextOnFocus
              />
            </View>

            {/* Quick-add Pills */}
            <View style={styles.quickAddRow}>
              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(20)}
              >
                <Text style={styles.quickAddAmount}>+{currency}20 </Text>
                <Text style={styles.quickAddLabel}>Chai</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(50)}
              >
                <Text style={styles.quickAddAmount}>+{currency}50 </Text>
                <Text style={styles.quickAddLabel}>Snack</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(100)}
              >
                <Text style={styles.quickAddAmount}>+{currency}100 </Text>
                <Text style={styles.quickAddLabel}>Meal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(200)}
              >
                <Text style={styles.quickAddAmount}>+{currency}200 </Text>
                <Text style={styles.quickAddLabel}>Party</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Select Category Section */}
          <View style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryMainTitle}>Select Category</Text>
              <Text style={styles.categorySubtitle} numberOfLines={1}>
                {selectedCategoryObj.subtitle}
              </Text>
            </View>

            {/* Grid Container */}
            <View style={styles.gridContainer}>
              {CATEGORY_OPTIONS.map((item) => {
                const isSelected = selectedCategoryKey === item.key;
                const displayItem =
                  item.key === 'other' && selectedOtherOption
                    ? {
                      ...item,
                      label: selectedOtherOption.label,
                      subtitle: selectedOtherOption.subtitle,
                      iconName: selectedOtherOption.iconName,
                      iconFamily: selectedOtherOption.iconFamily,
                      bgLight: selectedOtherOption.bgLight,
                      iconColor: selectedOtherOption.iconColor,
                    }
                    : item;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.categoryCard,
                      isLandscape && styles.categoryCardLandscape,
                      isSelected && styles.categoryCardSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (item.key === 'other') {
                        setIsOtherModalVisible(true);
                      } else {
                        setSelectedCategoryKey(item.key);
                      }
                    }}
                  >
                    <View
                      style={[
                        styles.categoryIconBox,
                        { backgroundColor: isDark ? colors.surfaceSecondary : displayItem.bgLight },
                        isSelected && styles.categoryIconBoxSelected,
                      ]}
                    >
                      {renderCategoryIcon(displayItem, isSelected)}
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[styles.categoryTitle, isSelected && styles.categoryTitleSelected]}
                    >
                      {displayItem.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.categoryMeta, isSelected && styles.categoryMetaSelected]}
                    >
                      {displayItem.subtitle}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Payment Mode Selector */}
          <View style={styles.paymentModeSection}>
            <Text style={styles.sectionTitle}>Paid via</Text>
            <View style={styles.paymentModeRow}>
              {PAYMENT_MODES.map((mode) => {
                const isSelected = paymentMode === mode.key;
                return (
                  <TouchableOpacity
                    key={mode.key}
                    style={[styles.paymentModePill, isSelected && styles.paymentModePillSelected]}
                    onPress={() => setPaymentMode(mode.key)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={mode.icon as any}
                      size={ms(15)}
                      color={isSelected ? colors.primary : colors.iconMuted}
                    />
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={[
                        styles.paymentModeText,
                        isSelected && styles.paymentModeTextSelected,
                      ]}
                    >
                      {mode.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Note Section */}
          <View style={styles.noteSection}>
            <Text style={styles.noteTitle}>Note (optional)</Text>
            <View style={styles.noteInputCard}>
              <MaterialCommunityIcons name="playlist-edit" size={ms(20)} color={colors.textSubtle} />
              <TextInput
                style={styles.noteTextInput}
                placeholder="e.g., Maggi at tapri, Metro card, Printouts..."
                placeholderTextColor={colors.placeholder}
                value={note}
                onChangeText={setNote}
              />
            </View>
          </View>

          {/* Safe Pocket Buffer Card */}
          <View
            style={[
              styles.bufferCard,
              projection.isOverLimit && styles.bufferCardDanger,
            ]}
          >
            <View style={styles.bufferHeaderRow}>
              <View style={styles.bufferLeftHeader}>
                <View
                  style={[
                    styles.bufferIconCircle,
                    projection.isOverLimit && styles.bufferIconCircleDanger,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={projection.isOverLimit ? 'alert-circle-outline' : 'shield-check-outline'}
                    size={ms(18)}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={styles.bufferTitle} numberOfLines={1}>
                  Safe Pocket Buffer
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  projection.isOverLimit && styles.statusBadgeDanger,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    projection.isOverLimit && styles.statusBadgeTextDanger,
                  ]}
                >
                  {projection.isOverLimit ? 'OVER LIMIT' : 'ON TRACK'}
                </Text>
              </View>
            </View>

            <Text style={styles.bufferDescription}>
              {projection.isOverLimit ? (
                <>
                  This expense exceeds today's safe limit by{' '}
                  <Text style={styles.bufferRemainingDanger}>
                    {currency}{projection.overAmount}
                  </Text>
                  . Try balancing out tomorrow!
                </>
              ) : (
                <>
                  After this expense, you'll have{' '}
                  <Text style={styles.bufferRemainingHighlight}>
                    {currency}{Math.max(0, projection.projectedRemaining)}
                  </Text>{' '}
                  left for today.
                </>
              )}
            </Text>

            {/* Split Progress Track */}
            <View style={styles.splitTrack}>
              <View
                style={[
                  styles.spentTrackSegment,
                  { width: `${Math.min(100, projection.spentPercent)}%` },
                  projection.isOverLimit && styles.spentTrackSegmentDanger,
                ]}
              />
              <View style={styles.remainingTrackSegment} />
            </View>

            <View style={styles.bufferFooterRow}>
              <Text style={styles.bufferSpentFooter}>
                Spent today: {currency}{projection.projectedSpent} of {currency}{dailyBudget}
              </Text>
              <Text
                style={[
                  styles.bufferRemainingFooter,
                  projection.isOverLimit && styles.bufferRemainingDanger,
                ]}
              >
                {projection.isOverLimit
                  ? `-${currency}${projection.overAmount}`
                  : `${currency}${Math.max(0, projection.projectedRemaining)} remaining`}
              </Text>
            </View>
          </View>

          {/* Sharing with Friends Card */}
          <View style={styles.sharingCard}>
            <Image
              source={require('../../../assets/images/tapri_food.jpg')}
              style={styles.sharingThumbnail}
            />

            <View style={styles.sharingTextWrapper}>
              <Text style={styles.sharingTitle}>Sharing with friends?</Text>
              <Text style={styles.sharingDesc}>
                Split mess or tapri bills directly with your roomies.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.splitBtn}
              activeOpacity={0.8}
              onPress={() => setIsSplitModalVisible(true)}
            >
              <Text style={styles.splitBtnText}>Split</Text>
            </TouchableOpacity>
          </View>

          {/* Save Expense Button */}
          <TouchableOpacity
            style={styles.saveExpenseBtn}
            activeOpacity={0.85}
            onPress={handleSaveExpense}
            disabled={isSaving}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={ms(20)}
              color="#FFFFFF"
            />
            <Text style={styles.saveExpenseBtnText}>
              {isSaving ? 'Saving...' : 'Save Expense'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* More Categories Modal (opened when pressing Other) */}
      <Modal
        visible={isOtherModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOtherModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsOtherModalVisible(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                  <View style={styles.moreModalHeaderRow}>
                    <View style={styles.modalHeader}>
                      <View style={styles.modalIconWrap}>
                        <MaterialCommunityIcons
                          name="shape-outline"
                          size={ms(20)}
                          color={colors.primary}
                        />
                      </View>
                      <Text style={styles.modalTitle} numberOfLines={1}>
                        More Categories
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setIsOtherModalVisible(false)}
                      style={styles.moreModalCloseBtn}
                      activeOpacity={0.7}
                    >
                      <Feather name="x" size={ms(18)} color={colors.iconMuted} />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.modalSubtitle}>
                    Pick a specific category for this expense.
                  </Text>

                  <View style={styles.moreGrid}>
                    {MORE_CATEGORY_OPTIONS.map((opt) => {
                      const isPicked =
                        selectedCategoryKey === 'other' && selectedOtherOption?.id === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.moreOptionCard,
                            isPicked && styles.moreOptionCardSelected,
                          ]}
                          activeOpacity={0.8}
                          onPress={() => {
                            setSelectedOtherOption(opt);
                            setSelectedCategoryKey('other');
                            setIsOtherModalVisible(false);
                          }}
                        >
                          <View
                            style={[
                              styles.moreOptionIconBox,
                              { backgroundColor: isDark ? colors.surface : opt.bgLight },
                              isPicked && styles.categoryIconBoxSelected,
                            ]}
                          >
                            {renderCategoryIcon(opt, isPicked)}
                          </View>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.moreOptionTitle,
                              isPicked && styles.categoryTitleSelected,
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.moreOptionMeta,
                              isPicked && styles.categoryMetaSelected,
                            ]}
                          >
                            {opt.subtitle}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Bill Split with Friends Modal */}
      <Modal
        visible={isSplitModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSplitModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsSplitModalVisible(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                  <View style={styles.modalHeader}>
                    <View style={styles.modalIconWrap}>
                      <Ionicons name="people" size={ms(20)} color={colors.primary} />
                    </View>
                    <Text style={styles.modalTitle} numberOfLines={1}>
                      Split with Roomies
                    </Text>
                  </View>

                  <Text style={styles.modalSubtitle}>
                    Split total bill of {currency}{parsedAmount} equally with your friends.
                  </Text>

                  {/* People Stepper */}
                  <View style={styles.splitStepperRow}>
                    <Text style={styles.stepperLabel}>Number of People:</Text>
                    <View style={styles.stepperControls}>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setSplitCount(Math.max(2, splitCount - 1))}
                      >
                        <Feather name="minus" size={ms(18)} color={colors.textPrimary} />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{splitCount}</Text>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setSplitCount(Math.min(10, splitCount + 1))}
                      >
                        <Feather name="plus" size={ms(18)} color={colors.textPrimary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Share Result Box */}
                  <View style={styles.splitResultBox}>
                    <Text style={styles.splitResultLabel}>Your Share</Text>
                    <Text
                      style={styles.splitResultValue}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      {currency}{calculatedShare}
                    </Text>
                    <Text style={styles.splitResultDetail}>
                      ({currency}{parsedAmount} ÷ {splitCount} people)
                    </Text>
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.modalBtnRow}>
                    <TouchableOpacity
                      style={styles.modalCancelBtn}
                      onPress={() => setIsSplitModalVisible(false)}
                    >
                      <Text style={styles.modalCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalApplyBtn}
                      onPress={handleApplySplit}
                    >
                      <Text style={styles.modalApplyText}>Apply My Share</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: ms(18),
    paddingTop: ms(8),
    paddingBottom: ms(32),
  },
  // Top Bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(16),
  },
  budgetBadgeContainer: {
    flexDirection: 'row',
    flexShrink: 1,
    alignItems: 'center',
    gap: ms(8),
  },
  backBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(4),
  },
  walletIconBox: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(10),
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetTextWrap: {
    flexShrink: 1,
  },
  budgetSublabel: {
    fontSize: fs(10),
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  budgetTitle: {
    fontSize: fs(14),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  todaySpentBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: ms(12),
    paddingVertical: ms(6),
    borderRadius: ms(14),
    alignItems: 'flex-end',
    marginLeft: ms(8),
    flexShrink: 0,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  todaySpentBadgeLabel: {
    fontSize: fs(10),
    fontWeight: '600',
    color: colors.textMuted,
  },
  todaySpentBadgeValue: {
    fontSize: fs(13),
    fontWeight: '800',
    color: colors.textPrimary,
  },

  // Amount Card
  amountCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(22),
    paddingVertical: ms(20),
    paddingHorizontal: ms(18),
    alignItems: 'center',
    marginBottom: ms(16),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  decorativeCornerShape: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: ms(90),
    height: ms(90),
    borderBottomLeftRadius: ms(90),
    backgroundColor: 'rgba(209, 250, 229, 0.45)',
  },
  amountPrompt: {
    fontSize: fs(14.5),
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: ms(10),
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(16),
  },
  rupeeSymbol: {
    fontSize: fs(34),
    fontWeight: '800',
    color: colors.primary,
    marginRight: ms(6),
  },
  amountTextInput: {
    fontSize: fs(46),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -1,
    minWidth: ms(120),
    textAlign: 'center',
    padding: ms(0),
  },
  quickAddRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: ms(8),
  },
  quickAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: ms(12),
    paddingVertical: ms(7),
    borderRadius: ms(16),
  },
  quickAddAmount: {
    fontSize: fs(12.5),
    fontWeight: '700',
    color: colors.textPrimary,
  },
  quickAddLabel: {
    fontSize: fs(12),
    color: colors.textMuted,
    fontWeight: '500',
  },

  // Category Grid
  categorySection: {
    marginBottom: ms(16),
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(10),
  },
  categoryMainTitle: {
    fontSize: fs(17),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  categorySubtitle: {
    flexShrink: 1,
    marginLeft: ms(8),
    fontSize: fs(12.5),
    fontWeight: '600',
    color: colors.textMuted,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(10),
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderRadius: ms(18),
    padding: ms(13),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  categoryCardLandscape: {
    width: '31.5%',
  },
  categoryCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryBorder,
  },
  categoryIconBox: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(13),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(8),
  },
  categoryIconBoxSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  categoryTitle: {
    fontSize: fs(14.5),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  categoryTitleSelected: {
    color: '#FFFFFF',
  },
  categoryMeta: {
    fontSize: fs(11.5),
    color: colors.textMuted,
    fontWeight: '500',
  },
  categoryMetaSelected: {
    color: '#A7F3D0',
  },

  // Payment Mode
  paymentModeSection: {
    marginBottom: ms(16),
  },
  sectionTitle: {
    fontSize: fs(15),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(8),
  },
  paymentModeRow: {
    flexDirection: 'row',
    gap: ms(6),
  },
  paymentModePill: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(5),
    backgroundColor: colors.surface,
    paddingVertical: ms(10),
    paddingHorizontal: ms(10),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: colors.border,
  },
  paymentModePillSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  paymentModeText: {
    fontSize: fs(12.5),
    fontWeight: '600',
    color: colors.textMuted,
  },
  paymentModeTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Note Section
  noteSection: {
    marginBottom: ms(16),
  },
  noteTitle: {
    fontSize: fs(15),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(8),
  },
  noteInputCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: ms(14),
    paddingVertical: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  noteTextInput: {
    flex: 1,
    fontSize: fs(14),
    color: colors.textPrimary,
  },

  // Buffer Card
  bufferCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(18),
    padding: ms(14),
    marginBottom: ms(14),
    borderWidth: 1,
    borderColor: colors.border,
  },
  bufferCardDanger: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBg,
  },
  bufferHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(8),
  },
  bufferLeftHeader: {
    flexDirection: 'row',
    flexShrink: 1,
    marginRight: ms(6),
    alignItems: 'center',
  },
  bufferIconCircle: {
    width: ms(30),
    height: ms(30),
    borderRadius: ms(15),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(8),
  },
  bufferIconCircleDanger: {
    backgroundColor: '#DC2626',
  },
  bufferTitle: {
    flexShrink: 1,
    fontSize: fs(14.5),
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: ms(9),
    paddingVertical: ms(3.5),
    borderRadius: ms(10),
  },
  statusBadgeDanger: {
    backgroundColor: colors.dangerBg,
  },
  statusBadgeText: {
    fontSize: fs(10.5),
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  statusBadgeTextDanger: {
    color: colors.dangerText,
  },
  bufferDescription: {
    fontSize: fs(13),
    color: colors.textMuted,
    lineHeight: ms(18),
    marginBottom: ms(10),
  },
  bufferRemainingHighlight: {
    fontSize: fs(15),
    fontWeight: '800',
    color: colors.primary,
  },
  bufferRemainingDanger: {
    fontSize: fs(15),
    fontWeight: '800',
    color: colors.dangerText,
  },
  splitTrack: {
    height: ms(6),
    backgroundColor: colors.trackBg,
    borderRadius: ms(3),
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: ms(8),
  },
  spentTrackSegment: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  spentTrackSegmentDanger: {
    backgroundColor: '#DC2626',
  },
  remainingTrackSegment: {
    flex: 1,
    height: '100%',
    backgroundColor: 'transparent',
  },
  bufferFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: ms(8),
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bufferSpentFooter: {
    fontSize: fs(11.5),
    color: colors.textMuted,
    fontWeight: '600',
  },
  bufferRemainingFooter: {
    fontSize: fs(11.5),
    color: colors.primary,
    fontWeight: '700',
  },

  // Sharing with Friends
  sharingCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(18),
    padding: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: ms(16),
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  sharingThumbnail: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(10),
    marginRight: ms(10),
  },
  sharingTextWrapper: {
    flex: 1,
    paddingRight: ms(6),
  },
  sharingTitle: {
    flexShrink: 1,
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  sharingDesc: {
    fontSize: fs(11.5),
    color: colors.textMuted,
    lineHeight: ms(15),
  },
  splitBtn: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: ms(14),
    paddingVertical: ms(7),
    borderRadius: ms(10),
  },
  splitBtnText: {
    fontSize: fs(12.5),
    fontWeight: '700',
    color: '#3B82F6',
  },

  // Save Expense Button
  saveExpenseBtn: {
    backgroundColor: colors.primary,
    borderRadius: ms(16),
    paddingVertical: ms(15),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  saveExpenseBtnText: {
    fontSize: fs(16),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  // Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  modalContent: {
    width: '100%',
    maxWidth: ms(420),
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: ms(22),
    padding: ms(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    marginBottom: ms(6),
  },
  moreModalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moreModalCloseBtn: {
    padding: ms(4),
    marginBottom: ms(6),
  },
  moreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: ms(10),
  },
  moreOptionCard: {
    width: '48.5%',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(14),
    padding: ms(12),
    borderWidth: 1,
    borderColor: colors.border,
  },
  moreOptionCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryBorder,
  },
  moreOptionIconBox: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(8),
  },
  moreOptionTitle: {
    fontSize: fs(13.5),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  moreOptionMeta: {
    fontSize: fs(11),
    color: colors.textMuted,
  },
  modalIconWrap: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    flexShrink: 1,
    fontSize: fs(18),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: fs(13),
    color: colors.textMuted,
    marginBottom: ms(18),
    lineHeight: ms(18),
  },
  splitStepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    padding: ms(12),
    borderRadius: ms(14),
    marginBottom: ms(16),
  },
  stepperLabel: {
    flexShrink: 1,
    marginRight: ms(8),
    fontSize: fs(14),
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  stepperBtn: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperValue: {
    fontSize: fs(16),
    fontWeight: '800',
    color: colors.textPrimary,
    minWidth: ms(20),
    textAlign: 'center',
  },
  splitResultBox: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.successBg,
    borderRadius: ms(16),
    padding: ms(14),
    alignItems: 'center',
    marginBottom: ms(20),
  },
  splitResultLabel: {
    fontSize: fs(12),
    fontWeight: '600',
    color: colors.successText,
    marginBottom: ms(4),
  },
  splitResultValue: {
    fontSize: fs(32),
    fontWeight: '800',
    color: colors.successText,
    marginBottom: ms(2),
  },
  splitResultDetail: {
    fontSize: fs(11.5),
    color: colors.successText,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: ms(13),
    borderRadius: ms(14),
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
  },
  modalCancelText: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textMuted,
  },
  modalApplyBtn: {
    flex: 1.6,
    paddingVertical: ms(13),
    borderRadius: ms(14),
    alignItems: 'center',
    backgroundColor: colors.primary,
  },
  modalApplyText: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.onPrimary,
  },
});