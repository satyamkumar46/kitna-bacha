import { useAppNavigation } from '@/navigation';
import { signOutUser } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addExpense, ExpenseCategory, ExpenseItem } from '@/store/Slice/expenseSlice';
import { clearUser } from '@/store/Slice/userSlice';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
  Alert,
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
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';

export default function HomeScreen() {
  const navigation = useAppNavigation();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { maxContentWidth } = useResponsive();

  // Redux State
  const userName = useAppSelector((state) => state.user.fullName);
  const firstName = userName ? userName.split(' ')[0] : 'User';

  const budget = useAppSelector((state) => state.budget);
  const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;

  const transactions = useAppSelector((state) => state.expenses.transactions);

  // Modal State
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'food' | 'transport' | 'meal' | 'other'>('food');

  // Dynamic Date Calculations
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const currentDay = today.getDate();
  const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);
  const formattedDate = today.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  // Slice-based Expense Calculations
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const todayDateStr = today.toDateString();

  // Today's Transactions
  const todayExpenses = transactions.filter((item) => {
    return new Date(item.date).toDateString() === todayDateStr;
  });
  const todaySpent = todayExpenses.reduce((sum, item) => sum + item.amount, 0);

  // Month's Transactions
  const thisMonthTransactions = transactions.filter((item) => {
    const d = new Date(item.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });
  const totalSpentThisMonth = thisMonthTransactions.reduce((sum, item) => sum + item.amount, 0);

  // Remaining Budget ("Kitna Bacha")
  const effectiveBudget = Math.max(0, monthlyAllowance - (savingsTarget || 0));
  const totalLeftThisMonth = Math.max(0, effectiveBudget - totalSpentThisMonth);

  // Safe daily spend target calculated from remaining balance and remaining days
  const dailyLimit =
    daysRemaining > 0 && totalLeftThisMonth > 0
      ? Math.round(totalLeftThisMonth / daysRemaining)
      : monthlyAllowance > 0
      ? Math.round(effectiveBudget / daysInMonth)
      : 500;

  const todayRemaining = Math.max(0, dailyLimit - todaySpent);
  const percentUsed = dailyLimit > 0 ? Math.min(100, Math.round((todaySpent / dailyLimit) * 100)) : 0;

  const handleAddExpense = () => {
    const numAmount = parseFloat(newAmount);
    if (!newTitle.trim() || isNaN(numAmount) || numAmount <= 0) {
      return;
    }

    const categoryMap: Record<string, ExpenseCategory> = {
      food: 'Food & Dining',
      meal: 'Food & Dining',
      transport: 'Transport',
      other: 'Other',
    };

    dispatch(
      addExpense({
        id: Date.now().toString(),
        title: newTitle.trim(),
        amount: numAmount,
        category: categoryMap[selectedCategory] || 'Other',
        paymentMode: 'UPI',
        date: new Date().toISOString(),
        notes: newNote.trim() || undefined,
      })
    );

    setNewTitle('');
    setNewAmount('');
    setNewNote('');
    setIsModalVisible(false);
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


  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
          } catch (error) {
            console.warn('Sign out error:', error);
          } finally {
            dispatch(clearUser());
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          }
        },
      },
    ]);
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
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleSignOut}
              activeOpacity={0.7}
              accessibilityLabel="Sign out"
            >
              <Feather name="log-out" size={ms(18)} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Today's Spend Card */}
          <View style={styles.todayCard}>
            {/* Top row */}
            <View style={styles.todayHeaderRow}>
              <Text style={styles.todayTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Today you can spend</Text>
              <View style={styles.safeBadge}>
                <View style={styles.safeDot} />
                <Text style={styles.safeBadgeText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>Safe to spend</Text>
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
                <View style={styles.spentDot} />
                <Text style={styles.spentLimitText}>
                  Spent {currency}{todaySpent.toLocaleString('en-IN')} of {currency}{dailyLimit.toLocaleString('en-IN')} daily limit
                </Text>
              </View>
              <Text style={styles.percentText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>{percentUsed}% used</Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${Math.min(100, percentUsed)}%` },
                ]}
              />
            </View>

            {/* Tip Banner */}
            <View style={styles.tipRow}>
              <Ionicons name="bulb-outline" size={ms(15)} color="#0D5C4E" />
              <Text style={styles.tipText}>
                {percentUsed > 100
                  ? 'Daily limit exceeded! Consider saving on upcoming days.'
                  : percentUsed > 75
                  ? "Careful! You're approaching your daily limit."
                  : `You're on track! ${currency}${todayRemaining} safe to spend today.`}
              </Text>
            </View>
          </View>

          {/* Two Monthly Cards */}
          <View style={styles.statsRow}>
            {/* Spent this month */}
            <View style={styles.statCard}>
              <View style={styles.statCardHeader}>
                <Text style={styles.statCardTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Spent this month</Text>
                <View style={styles.spentBadgeIcon}>
                  <Feather name="trending-up" size={ms(13)} color="#EA580C" />
                </View>
              </View>
              <Text
                style={styles.statAmount}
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
                <View style={styles.leftBadgeIcon}>
                  <Ionicons name="calendar-outline" size={ms(13)} color="#16A34A" />
                </View>
              </View>
              <Text
                style={[styles.statAmount, styles.leftAmount]}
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
                    {todayExpenses.length} {todayExpenses.length === 1 ? 'item' : 'items'}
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
                          { backgroundColor: details.iconBg },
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

        {/* Floating Add Expense Button */}
        <View style={styles.floatingButtonContainer}>
          <TouchableOpacity
            style={styles.addExpenseBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('AddExpense')}
          >
            <Feather name="plus" size={ms(18)} color="#FFFFFF" />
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
                <Feather name="x" size={ms(20)} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Amount Input */}
            <Text style={styles.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={styles.amountInput}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              placeholder="0"
              placeholderTextColor="#94A3B8"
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
              placeholderTextColor="#94A3B8"
              value={newTitle}
              onChangeText={setNewTitle}
            />

            {/* Note / Subtitle */}
            <Text style={styles.inputLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={styles.textInput}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              placeholder="e.g. With friends, Campus travel"
              placeholderTextColor="#94A3B8"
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
            >
              <Text style={styles.modalSubmitText}>Save Expense</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9FE',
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
  logoutBtn: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: fs(24),
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  dateText: {
    fontSize: fs(13.5),
    color: '#64748B',
    marginTop: ms(2),
    fontWeight: '500',
  },
  // Main Card
  todayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(20),
    padding: ms(18),
    marginBottom: ms(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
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
    color: '#334155',
  },
  safeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#DCFCE7',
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
    color: '#15803D',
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
    color: '#0F172A',
    letterSpacing: -1,
  },
  remainingLabel: {
    fontSize: fs(15),
    color: '#64748B',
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
    color: '#334155',
    fontWeight: '500',
  },
  percentText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: '#0D5C4E',
  },
  progressBarTrack: {
    height: ms(7),
    backgroundColor: '#EEF2F6',
    borderRadius: ms(4),
    overflow: 'hidden',
    marginBottom: ms(14),
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0D5C4E',
    borderRadius: ms(4),
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(7),
  },
  tipText: {
    fontSize: fs(12.5),
    color: '#475569',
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
    backgroundColor: '#FFFFFF',
    borderRadius: ms(18),
    padding: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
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
    color: '#475569',
  },
  spentBadgeIcon: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftBadgeIcon: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statAmount: {
    fontSize: fs(22),
    fontWeight: '800',
    color: '#0F172A',
    marginTop: ms(6),
    marginBottom: ms(2),
    letterSpacing: -0.3,
  },
  leftAmount: {
    color: '#0D5C4E',
  },
  statSubtitle: {
    fontSize: fs(12),
    color: '#64748B',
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
    color: '#0F172A',
  },
  itemsBadge: {
    backgroundColor: '#EEF2FF',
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
    color: '#DC2626',
  },
  expensesList: {
    gap: ms(10),
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: ms(14),
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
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
    color: '#0F172A',
    marginBottom: ms(2),
  },
  itemSubtitle: {
    fontSize: fs(12),
    color: '#64748B',
  },
  itemAmount: {
    fontSize: fs(17),
    fontWeight: '800',
    color: '#0F172A',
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
    backgroundColor: '#075246',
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
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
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
    color: '#0F172A',
  },
  inputLabel: {
    fontSize: fs(11),
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: ms(6),
    marginTop: ms(10),
  },
  amountInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    fontSize: fs(22),
    fontWeight: '800',
    color: '#0F172A',
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    fontSize: fs(15),
    color: '#0F172A',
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
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  categoryChipSelected: {
    backgroundColor: '#075246',
  },
  categoryChipText: {
    fontSize: fs(13),
    fontWeight: '600',
    color: '#475569',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
  },
  modalSubmitBtn: {
    backgroundColor: '#075246',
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
    color: '#64748B',
  },
  emptySubtitle: {
    fontSize: fs(12),
    color: '#94A3B8',
  },
});
