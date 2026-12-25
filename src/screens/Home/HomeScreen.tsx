import { showAlert } from '@/components/AlertModal';
import OwlFloatingButton from '@/components/OwlFloatingButton';
import { useAppNavigation } from '@/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchDashboardAnalyticsThunk } from '@/store/Slice/analyticsSlice';
import {
  createExpenseThunk,
  type ExpenseCategory
} from '@/store/Slice/expenseSlice';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const navigation = useAppNavigation();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { maxContentWidth } = useResponsive();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  // Redux State
  const userName = useAppSelector((state) => state.user.fullName);
  const firstName = userName ? userName.split(' ')[0] : 'User';
  const isSaving = useAppSelector((state) => state.expenses.loading);

  const budget = useAppSelector((state) => state.budget);

  // Fetch latest dashboard analytics whenever HomeScreen is focused
  useFocusEffect(
    useCallback(() => {
      dispatch(fetchDashboardAnalyticsThunk())
        .unwrap()
        .then((result) => {
          console.log('Dashboard fetched successfully:', result);
        })
        .catch((error) => {
          console.log('Dashboard fetch failed:', error);
        });
    }, [dispatch])
  );

  const {
    monthlyAllowance: localMonthlyAllowance = 0,
    currency = '₹',
  } = budget;

  const dashboard = useAppSelector(
    (state) => state.analytics.dashboard
  );

  const analyticsLoading = useAppSelector(
    (state) => state.analytics.loading
  );

  const transactions = useAppSelector((state) => state.expenses.transactions);

  // Modal State
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'food' | 'transport' | 'meal' | 'other'>('food');

  // Dynamic Date Calculations
  const today = new Date();

  const formattedDate = today.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  // Today's date for displaying expense records
  const todayDateStr = today.toDateString();



  // Safe numeric helpers
  const toNum = (val: unknown): number => {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  };
  const toPosNum = (val: unknown): number => {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  // Today's & current month's local expense records (fallback when dashboard hasn't loaded)
  const todayExpenses = transactions.filter((item) => {
    return new Date(item.date).toDateString() === todayDateStr;
  });

  const localTodaySpent = todayExpenses.reduce((sum, item) => sum + toNum(item.amount), 0);
  const localMonthSpent = transactions
    .filter((item) => {
      const d = new Date(item.date);
      return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    })
    .reduce((sum, item) => sum + toNum(item.amount), 0);

  // Whether the backend dashboard actually returned a configured budget (> 0)
  const serverBudgetValue =
    toPosNum(dashboard?.monthlyAllowance) || toPosNum(dashboard?.totalBudget);
  const hasServerBudget = serverBudgetValue > 0;

  // Monthly allowance / budget (avoid `0 ?? localMonthlyAllowance` swallowing local budget)
  const monthlyAllowance = serverBudgetValue || toPosNum(localMonthlyAllowance);

  const savingsTarget = hasServerBudget
    ? toNum(dashboard?.savingsTarget ?? budget.savingsTarget)
    : toNum(budget.savingsTarget);

  // Effective budget after savings target
  const effectiveBudget =
    hasServerBudget && toPosNum(dashboard?.effectiveBudget) > 0
      ? toPosNum(dashboard?.effectiveBudget)
      : Math.max(0, monthlyAllowance - savingsTarget);

  // Monthly & today's spending (prefer backend when loaded, fallback to local transactions)
  const totalSpentThisMonth = dashboard
    ? toNum(dashboard.monthlySpent ?? dashboard.totalExpenses)
    : localMonthSpent;

  const todaySpent = dashboard ? toNum(dashboard.todaySpent) : localTodaySpent;

  // Monthly remaining amount ("Left this month")
  const serverLeftThisMonth = dashboard?.totalLeftThisMonth ?? dashboard?.remainingBudget;
  const totalLeftThisMonth =
    hasServerBudget && serverLeftThisMonth != null
      ? Math.max(0, toNum(serverLeftThisMonth))
      : Math.max(0, effectiveBudget - totalSpentThisMonth);

  // Days remaining in current calendar month (inclusive of today)
  const daysInMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0
  ).getDate();

  const daysRemaining =
    toPosNum(dashboard?.daysRemaining) ||
    Math.max(1, daysInMonth - today.getDate() + 1);

  // Daily spending limit (computed from start-of-day balance so todaySpent isn't subtracted twice)
  const spentBeforeToday = Math.max(0, totalSpentThisMonth - todaySpent);
  const budgetAvailableFromToday = Math.max(0, effectiveBudget - spentBeforeToday);

  const dailyLimit =
    hasServerBudget && toPosNum(dashboard?.dailyLimit) > 0
      ? Math.round(toPosNum(dashboard?.dailyLimit))
      : daysRemaining > 0
        ? Math.round(budgetAvailableFromToday / daysRemaining)
        : 0;

  // Today's remaining amount
  const todayRemaining =
    hasServerBudget &&
    toPosNum(dashboard?.dailyLimit) > 0 &&
    dashboard?.todayRemaining != null
      ? Math.max(0, Math.round(toNum(dashboard.todayRemaining)))
      : Math.max(0, dailyLimit - todaySpent);

  // Actual percentage used & dynamic daily spend status
  const isOverspent = todaySpent > dailyLimit && todaySpent > 0;
  const percentUsed =
    dailyLimit > 0
      ? Math.round((todaySpent / dailyLimit) * 100)
      : isOverspent
        ? 100
        : 0;
  const overspentAmount = isOverspent ? Math.round(todaySpent - dailyLimit) : 0;
  const isNearLimit = !isOverspent && percentUsed >= 85;
  const isGettingClose = !isOverspent && percentUsed >= 60 && percentUsed < 85;

  const orangeAccent = isDark ? '#FB923C' : '#EA580C';
  const orangeBg = isDark ? '#3B1D0E' : '#FFF7ED';

  const spendStatus = isOverspent
    ? {
        barColor: colors.danger,
        trackColor: colors.dangerBg,
        badgeBg: colors.dangerBg,
        badgeDot: colors.danger,
        badgeTextColor: colors.dangerText,
        badgeLabel: 'Overspent',
        percentColor: colors.dangerText,
        tipIcon: 'alert-circle' as const,
        tipIconColor: colors.danger,
        tipTextColor: colors.dangerText,
      }
    : isNearLimit
      ? {
          barColor: orangeAccent,
          trackColor: orangeBg,
          badgeBg: orangeBg,
          badgeDot: orangeAccent,
          badgeTextColor: orangeAccent,
          badgeLabel: 'Near limit',
          percentColor: orangeAccent,
          tipIcon: 'warning-outline' as const,
          tipIconColor: orangeAccent,
          tipTextColor: orangeAccent,
        }
      : isGettingClose
        ? {
            barColor: colors.warning,
            trackColor: colors.warningBg,
            badgeBg: colors.warningBg,
            badgeDot: colors.warning,
            badgeTextColor: colors.warningText,
            badgeLabel: 'Getting close',
            percentColor: colors.warningText,
            tipIcon: 'time-outline' as const,
            tipIconColor: colors.warning,
            tipTextColor: colors.warningText,
          }
        : {
            barColor: colors.primary,
            trackColor: colors.surfaceSecondary,
            badgeBg: colors.successBg,
            badgeDot: '#16A34A',
            badgeTextColor: colors.successText,
            badgeLabel: 'Safe to spend',
            percentColor: colors.primary,
            tipIcon: 'bulb-outline' as const,
            tipIconColor: colors.primary,
            tipTextColor: colors.textMuted,
          };

  // Monthly target spend status (effectiveBudget = monthlyAllowance - savingsTarget)
  const monthlyOverspent =
    totalSpentThisMonth > effectiveBudget && totalSpentThisMonth > 0;
  const monthlyPercentUsed =
    effectiveBudget > 0
      ? Math.round((totalSpentThisMonth / effectiveBudget) * 100)
      : monthlyOverspent
        ? 100
        : 0;
  const monthlyNearTarget = !monthlyOverspent && monthlyPercentUsed >= 75;

  const monthlySpentColor = monthlyOverspent
    ? colors.dangerText
    : monthlyNearTarget
      ? colors.warningText
      : colors.textPrimary;

  const monthlyLeftColor = monthlyOverspent
    ? colors.dangerText
    : monthlyNearTarget
      ? colors.warningText
      : undefined;

  const monthlySpentBadgeBg = monthlyOverspent
    ? colors.dangerBg
    : monthlyNearTarget
      ? colors.warningBg
      : undefined;

  const monthlySpentIconColor = monthlyOverspent
    ? colors.danger
    : monthlyNearTarget
      ? colors.warning
      : '#EA580C';

  const monthlyLeftBadgeBg = monthlyOverspent
    ? colors.dangerBg
    : monthlyNearTarget
      ? colors.warningBg
      : undefined;

  const monthlyLeftIconColor = monthlyOverspent
    ? colors.danger
    : monthlyNearTarget
      ? colors.warning
      : '#16A34A';

  const handleAddExpense = async () => {
    const numAmount = Number(newAmount);

    if (!newTitle.trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      showAlert({
        title: 'Invalid Expense',
        message: 'Please enter a valid title and amount greater than 0.',
        type: 'warning',
      });
      return;
    }

    const categoryMap: Record<string, ExpenseCategory> = {
      food: 'Food & Dining',
      meal: 'Food & Dining',
      transport: 'Transport',
      other: 'Other',
    };

    try {
      await dispatch(
        createExpenseThunk({
          title: newTitle.trim(),
          amount: numAmount,
          category: categoryMap[selectedCategory] || 'Other',
          paymentMode: 'UPI',
          date: new Date().toISOString(),
          notes: newNote.trim() || undefined,
        })
      ).unwrap();

      // Refresh dashboard after successful expense creation
      try {
        await dispatch(fetchDashboardAnalyticsThunk()).unwrap();
        console.log('Dashboard refreshed after adding expense');
      } catch (error) {
        console.log('Dashboard refresh failed:', error);
      }

      // Clear form only after successful expense creation
      setNewTitle('');
      setNewAmount('');
      setNewNote('');
      setIsModalVisible(false);

    } catch (error) {
      showAlert({
        title: 'Unable to Save Expense',
        message:
          typeof error === 'string'
            ? error
            : 'Please check your internet connection and try again.',
        type: 'error',
      });
    }
  };

  const getCategoryDetails = (category: string) => {
    switch (category.toLowerCase()) {
      case 'food & dining':
      case 'food':
        return {
          iconBg: '#FFEDD5',
          iconColor: '#EA580C',
          icon: <MaterialCommunityIcons name="silverware-fork-knife" size={ms(19)} color="#EA580C" />,
        };
      case 'meal':
        return {
          iconBg: '#E0E7FF',
          iconColor: '#4F46E5',
          icon: <Ionicons name="fast-food-outline" size={ms(19)} color="#4F46E5" />,
        };
      case 'transport':
        return {
          iconBg: '#CCFBF1',
          iconColor: '#0D9488',
          icon: <Ionicons name="train-outline" size={ms(20)} color="#0D9488" />,
        };
      case 'shopping':
        return {
          iconBg: '#FCE7F3',
          iconColor: '#DB2777',
          icon: <Feather name="shopping-bag" size={ms(18)} color="#DB2777" />,
        };
      case 'entertainment':
        return {
          iconBg: '#EDE9FE',
          iconColor: '#7C3AED',
          icon: <Feather name="film" size={ms(18)} color="#7C3AED" />,
        };
      default:
        return {
          iconBg: '#FEF3C7',
          iconColor: '#D97706',
          icon: <Feather name="coffee" size={ms(18)} color="#D97706" />,
        };
    }
  };


  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.wrapper}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { maxWidth: maxContentWidth }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.greeting} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Hey {firstName} 👋</Text>
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={() => navigation.navigate('Settings')}
                activeOpacity={0.7}
                accessibilityLabel="Open settings"
              >
                <Feather name="settings" size={ms(19)} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Today's Spend Card */}
          <View style={styles.todayCard}>
            {/* Top row */}
            <View style={styles.todayHeaderRow}>
              <Text style={styles.todayTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Today you can spend</Text>
              <View style={[styles.safeBadge, { backgroundColor: spendStatus.badgeBg }]}>
                {isOverspent ? (
                  <Ionicons name="alert-circle" size={ms(13)} color={spendStatus.badgeDot} />
                ) : (
                  <View style={[styles.safeDot, { backgroundColor: spendStatus.badgeDot }]} />
                )}
                <Text
                  style={[styles.safeBadgeText, { color: spendStatus.badgeTextColor }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                >
                  {spendStatus.badgeLabel}
                </Text>
              </View>
            </View>

            {/* Big Amount */}
            <View style={styles.amountRow}>
              <Text
                style={styles.mainAmount}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >{currency}{todayRemaining.toLocaleString('en-IN')}</Text>
              <Text style={styles.remainingLabel} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>remaining</Text>
            </View>

            {/* Spent subtitle & Percentage */}
            <View style={styles.limitInfoRow}>
              <View style={styles.spentBulletRow}>
                <View style={[styles.spentDot, { backgroundColor: spendStatus.barColor }]} />
                <Text style={styles.spentLimitText}>
                  Spent {currency}{todaySpent.toLocaleString('en-IN')} of {currency}{dailyLimit.toLocaleString('en-IN')} daily limit
                </Text>
              </View>
              <Text
                style={[styles.percentText, { color: spendStatus.percentColor }]}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {dailyLimit > 0 ? `${percentUsed}% used` : isOverspent ? 'Over limit' : '0% used'}
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={[styles.progressBarTrack, { backgroundColor: spendStatus.trackColor }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(100, percentUsed)}%`,
                    backgroundColor: spendStatus.barColor,
                  },
                ]}
              />
            </View>

            {/* Tip Banner */}
            <View style={styles.tipRow}>
              <Ionicons name={spendStatus.tipIcon} size={ms(15)} color={spendStatus.tipIconColor} />
              <Text style={[styles.tipText, { color: spendStatus.tipTextColor }]}>
                {isOverspent
                  ? `Daily limit exceeded by ${currency}${overspentAmount.toLocaleString('en-IN')}! Consider saving on upcoming days.`
                  : isNearLimit
                    ? `Almost at your daily limit! Only ${currency}${todayRemaining.toLocaleString('en-IN')} left today.`
                    : isGettingClose
                      ? `Getting close to your daily target (${percentUsed}% used).`
                      : `You're on track! ${currency}${todayRemaining.toLocaleString('en-IN')} safe to spend today.`}
              </Text>
            </View>
          </View>

          {/* Two Monthly Cards */}
          <View style={styles.statsRow}>
            {/* Spent this month */}
            <View style={styles.statCard}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Spent this month</Text>
                <View style={[styles.spentBadgeIcon, monthlySpentBadgeBg ? { backgroundColor: monthlySpentBadgeBg } : null]}>
                  <Feather name="trending-up" size={ms(13)} color={monthlySpentIconColor} />
                </View>
              </View>
              <Text
                style={[styles.statAmount, { color: monthlySpentColor }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{totalSpentThisMonth.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.statSubtitle}>
                Budget: {currency}{monthlyAllowance.toLocaleString('en-IN')}
              </Text>
            </View>

            {/* Left this month */}
            <View style={styles.statCard}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Left this month</Text>
                <View style={[styles.leftBadgeIcon, monthlyLeftBadgeBg ? { backgroundColor: monthlyLeftBadgeBg } : null]}>
                  <Ionicons name="calendar-outline" size={ms(13)} color={monthlyLeftIconColor} />
                </View>
              </View>
              <Text
                style={[styles.statAmount, styles.leftAmount, monthlyLeftColor ? { color: monthlyLeftColor } : null]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{totalLeftThisMonth.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.statSubtitle}>{daysRemaining} days remaining</Text>
            </View>
          </View>

          {/* Today's Expenses Section */}
          <View style={styles.expensesSection}>
            <View style={styles.expensesHeader}>
              <View style={styles.expensesTitleRow}>
                <Text style={styles.expensesHeading} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Today's Expenses</Text>
                <View style={styles.itemsBadge}>
                  <Text style={styles.itemsBadgeText}>
                    {dashboard?.todayTransactions ?? todayExpenses.length}{' '}
                    {(dashboard?.todayTransactions ?? todayExpenses.length) === 1
                      ? 'item'
                      : 'items'}
                  </Text>
                </View>
              </View>
              <Text style={styles.totalSpentNegative} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>-{currency}{todaySpent.toLocaleString('en-IN')}</Text>
            </View>

            {/* List */}
            <View style={styles.expensesList}>
              {todayExpenses.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="receipt-outline" size={ms(26)} color="#94A3B8" />
                  <Text style={styles.emptyTitle}>No expenses today</Text>
                  <Text style={styles.emptySubtitle}>Tap below to log your spends</Text>
                </View>
              ) : (
                todayExpenses.map((item) => {
                  const details = getCategoryDetails(item.category);
                  const timeStr = new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <View key={item.id} style={styles.expenseItem}>
                      <View
                        style={[
                          styles.itemIconWrapper,
                          { backgroundColor: isDark ? colors.surfaceSecondary : details.iconBg },
                        ]}
                      >
                        {details.icon}
                      </View>

                      <View style={styles.itemInfo}>
                        <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.itemSubtitle} numberOfLines={1}>
                          {item.notes ? `${item.notes} • ` : ''}{timeStr}
                        </Text>
                      </View>

                      <Text style={styles.itemAmount} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>-{currency}{item.amount}</Text>
                    </View>
                  );
                })
              )}
            </View>
          </View>

          {/* Bottom spacing for floating button */}
          <View style={{ height: ms(90) }} />
        </ScrollView>

        {/* Floating Owl Assistant Button */}
        <OwlFloatingButton />

        {/* Floating Add Expense Button */}
        <View style={styles.floatingButtonContainer}>
          <TouchableOpacity
            style={styles.addExpenseBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('AddExpense')}
          >
            <Feather name="plus" size={ms(18)} color={colors.onPrimary} />
            <Text style={styles.addExpenseText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>Add expense</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Add Expense Modal */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.modalContent,
              {
                maxWidth: maxContentWidth,
                paddingBottom: ms(24) + insets.bottom,
                paddingLeft: ms(24) + insets.left,
                paddingRight: ms(24) + insets.right,
              },
            ]}
          >
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle} numberOfLines={1}>Add New Expense</Text>
                <TouchableOpacity
                  onPress={() => setIsModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Feather name="x" size={ms(20)} color={colors.iconMuted} />
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <Text style={styles.inputLabel}>AMOUNT (₹)</Text>
              <TextInput
                style={styles.amountInput}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                placeholder="0"
                placeholderTextColor={colors.placeholder}
                keyboardType="numeric"
                value={newAmount}
                onChangeText={setNewAmount}
              />

              {/* Title Input */}
              <Text style={styles.inputLabel}>TITLE</Text>
              <TextInput
                style={styles.textInput}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                placeholder="e.g. Samosa, Auto, Printouts"
                placeholderTextColor={colors.placeholder}
                value={newTitle}
                onChangeText={setNewTitle}
              />

              {/* Note / Subtitle */}
              <Text style={styles.inputLabel}>NOTE (OPTIONAL)</Text>
              <TextInput
                style={styles.textInput}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                placeholder="e.g. With friends, Campus travel"
                placeholderTextColor={colors.placeholder}
                value={newNote}
                onChangeText={setNewNote}
              />

              {/* Category Selector */}
              <Text style={styles.inputLabel}>CATEGORY</Text>
              <View style={styles.categoryRow}>
                {[
                  { key: 'food', label: 'Snack' },
                  { key: 'meal', label: 'Meal' },
                  { key: 'transport', label: 'Travel' },
                  { key: 'other', label: 'Other' },
                ].map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[
                      styles.categoryChip,
                      selectedCategory === cat.key && styles.categoryChipSelected,
                    ]}
                    onPress={() => setSelectedCategory(cat.key as any)}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                      style={[
                        styles.categoryChipText,
                        selectedCategory === cat.key && styles.categoryChipTextSelected,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                activeOpacity={0.85}
                onPress={handleAddExpense}
                disabled={isSaving}
              >
                <Text style={styles.modalSubmitText}>
                  {isSaving ? 'Saving...' : 'Save Expense'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  wrapper: {
    flex: 1,
    position: 'relative',
  },
  scrollContent: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: ms(20),
    paddingTop: ms(12),
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(18),
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: ms(12),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  logoutBtn: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: fs(24),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  dateText: {
    fontSize: fs(13.5),
    color: colors.textMuted,
    marginTop: ms(2),
    fontWeight: '500',
  },
  // Main Card
  todayCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    padding: ms(18),
    marginBottom: ms(14),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  todayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayTitle: {
    flexShrink: 1,
    marginRight: ms(8),
    fontSize: fs(15),
    fontWeight: '600',
    color: colors.textSecondary,
  },
  safeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: colors.successBg,
    paddingHorizontal: ms(10),
    paddingVertical: ms(4),
    borderRadius: ms(14),
  },
  safeDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#16A34A',
  },
  safeBadgeText: {
    fontSize: fs(12),
    fontWeight: '700',
    color: colors.successText,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: ms(8),
    marginTop: ms(12),
    marginBottom: ms(14),
  },
  mainAmount: {
    flexShrink: 1,
    fontSize: fs(40),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  remainingLabel: {
    fontSize: fs(15),
    color: colors.textMuted,
    fontWeight: '500',
  },
  limitInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(8),
  },
  spentBulletRow: {
    flex: 1,
    marginRight: ms(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  spentDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#0D9488',
  },
  spentLimitText: {
    flexShrink: 1,
    fontSize: fs(13),
    color: colors.textSecondary,
    fontWeight: '500',
  },
  percentText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: colors.primary,
  },
  progressBarTrack: {
    height: ms(7),
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(4),
    overflow: 'hidden',
    marginBottom: ms(14),
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: ms(4),
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(7),
  },
  tipText: {
    fontSize: fs(12.5),
    color: colors.textMuted,
    fontWeight: '500',
    flex: 1,
  },
  // Two Stats Cards
  statsRow: {
    flexDirection: 'row',
    gap: ms(12),
    marginBottom: ms(20),
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: ms(18),
    padding: ms(16),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statCardTitle: {
    flexShrink: 1,
    marginRight: ms(4),
    fontSize: fs(13),
    fontWeight: '600',
    color: colors.textMuted,
  },
  spentBadgeIcon: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftBadgeIcon: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statAmount: {
    fontSize: fs(22),
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: ms(6),
    marginBottom: ms(2),
    letterSpacing: -0.3,
  },
  leftAmount: {
    color: colors.primary,
  },
  statSubtitle: {
    fontSize: fs(12),
    color: colors.textMuted,
    fontWeight: '500',
  },
  // Expenses Section
  expensesSection: {
    marginBottom: ms(10),
  },
  expensesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(12),
  },
  expensesTitleRow: {
    flexShrink: 1,
    marginRight: ms(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  expensesHeading: {
    flexShrink: 1,
    fontSize: fs(18),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  itemsBadge: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: ms(8),
    paddingVertical: ms(3),
    borderRadius: ms(12),
  },
  itemsBadgeText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: '#4F46E5',
  },
  totalSpentNegative: {
    fontSize: fs(16),
    fontWeight: '800',
    color: colors.dangerText,
  },
  expensesList: {
    gap: ms(10),
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: ms(14),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  itemIconWrapper: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(12),
  },
  itemInfo: {
    flex: 1,
    marginRight: ms(8),
  },
  itemTitle: {
    fontSize: fs(14.5),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  itemSubtitle: {
    fontSize: fs(12),
    color: colors.textMuted,
  },
  itemAmount: {
    fontSize: fs(17),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  // Floating Add Button
  floatingButtonContainer: {
    position: 'absolute',
    bottom: ms(16),
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  addExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    backgroundColor: colors.primary,
    paddingVertical: ms(14),
    paddingHorizontal: ms(24),
    borderRadius: ms(30),
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  addExpenseText: {
    fontSize: fs(15),
    fontWeight: '700',
    color: colors.onPrimary,
    letterSpacing: 0.2,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    padding: ms(24),
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(18),
  },
  modalTitle: {
    flexShrink: 1,
    marginRight: ms(8),
    fontSize: fs(19),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  inputLabel: {
    fontSize: fs(11),
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: ms(6),
    marginTop: ms(10),
  },
  amountInput: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    fontSize: fs(22),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  textInput: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    fontSize: fs(15),
    color: colors.textPrimary,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: ms(8),
    marginTop: ms(4),
    marginBottom: ms(18),
  },
  categoryChip: {
    flex: 1,
    paddingHorizontal: ms(4),
    paddingVertical: ms(8),
    borderRadius: ms(10),
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
  },
  categoryChipSelected: {
    backgroundColor: colors.primary,
  },
  categoryChipText: {
    fontSize: fs(13),
    fontWeight: '600',
    color: colors.textMuted,
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
  },
  modalSubmitBtn: {
    backgroundColor: colors.primary,
    borderRadius: ms(14),
    paddingVertical: ms(15),
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: fs(16),
    fontWeight: '700',
  },
  emptyContainer: {
    paddingVertical: ms(28),
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(6),
  },
  emptyTitle: {
    fontSize: fs(14),
    fontWeight: '600',
    color: colors.textMuted,
  },
  emptySubtitle: {
    fontSize: fs(12),
    color: colors.textSubtle,
  },
});