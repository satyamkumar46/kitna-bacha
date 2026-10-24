import {
  calculateCategoryBreakdown,
  calculateRecentDaysSummary,
  CATEGORY_CONFIG,
  CategorySummaryItem,
  RecentDaySummary,
} from '@/services/calculations/calculation';
import { useAppSelector } from '@/store/hooks';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

interface MonthOption {
  id: string; // e.g. "2026-9"
  label: string; // e.g. "Oct '26"
  monthName: string; // e.g. "October 2026"
  year: number;
  monthIndex: number; // 0-11
}

export default function MonthSummaryScreen() {
  const budget = useAppSelector((state) => state.budget);
  const transactions = useAppSelector((state) => state.expenses.transactions);

  const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;

  // Generate available months (current month + 5 previous months)
  const availableMonths: MonthOption[] = useMemo(() => {
    const list: MonthOption[] = [];
    const now = new Date();

    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const monthIndex = d.getMonth();
      const monthName = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const label = d.toLocaleDateString('en-US', { month: 'short' }) + " '" + year.toString().slice(-2);
      list.push({
        id: `${year}-${monthIndex}`,
        label,
        monthName,
        year,
        monthIndex,
      });
    }

    return list;
  }, []);

  const [selectedMonthId, setSelectedMonthId] = useState<string>(
    availableMonths[0]?.id || `${new Date().getFullYear()}-${new Date().getMonth()}`
  );
  const [isMonthPickerVisible, setIsMonthPickerVisible] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);

  // Selected month metadata
  const selectedMonth = useMemo(() => {
    return availableMonths.find((m) => m.id === selectedMonthId) || availableMonths[0];
  }, [availableMonths, selectedMonthId]);

  // Current date context
  const today = useMemo(() => new Date(), []);
  const isCurrentMonth =
    selectedMonth.year === today.getFullYear() && selectedMonth.monthIndex === today.getMonth();

  // Days in selected month
  const daysInMonth = useMemo(() => {
    return new Date(selectedMonth.year, selectedMonth.monthIndex + 1, 0).getDate();
  }, [selectedMonth]);

  const daysRemaining = useMemo(() => {
    if (isCurrentMonth) {
      return Math.max(1, daysInMonth - today.getDate() + 1);
    }
    const isPast =
      selectedMonth.year < today.getFullYear() ||
      (selectedMonth.year === today.getFullYear() && selectedMonth.monthIndex < today.getMonth());
    return isPast ? 0 : daysInMonth;
  }, [isCurrentMonth, daysInMonth, today, selectedMonth]);

  // Filter transactions for selected month
  const monthTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const d = new Date(item.date);
      return d.getFullYear() === selectedMonth.year && d.getMonth() === selectedMonth.monthIndex;
    });
  }, [transactions, selectedMonth]);

  // Budget and spend metrics
  const startingBudget = Math.max(0, (monthlyAllowance || 0) - (savingsTarget || 0));
  const totalSpent = useMemo(() => {
    return monthTransactions.reduce((sum, item) => sum + (item.amount || 0), 0);
  }, [monthTransactions]);

  const kitnaBacha = Math.max(0, startingBudget - totalSpent);

  const usedPercentageNum = startingBudget > 0 ? (totalSpent / startingBudget) * 100 : 0;
  const usedPercentage = usedPercentageNum.toFixed(1);

  // Count unique days logged
  const daysLogged = useMemo(() => {
    const dates = new Set(monthTransactions.map((item) => new Date(item.date).toDateString()));
    return dates.size;
  }, [monthTransactions]);

  // Safe daily target
  const dailySafeTarget = useMemo(() => {
    if (isCurrentMonth) {
      return daysRemaining > 0 && kitnaBacha > 0 ? Math.round(kitnaBacha / daysRemaining) : 0;
    }
    return 0;
  }, [isCurrentMonth, daysRemaining, kitnaBacha]);

  // Dynamic pacing insights
  const pacingInfo = useMemo(() => {
    if (startingBudget <= 0) {
      return {
        title: 'Budget not set yet',
        subtitle: 'Configure your monthly allowance to track pacing accurately.',
      };
    }

    if (!isCurrentMonth) {
      if (totalSpent <= startingBudget) {
        return {
          title: 'Month Completed with Savings! 🎉',
          subtitle: `You saved ${currency}${(startingBudget - totalSpent).toLocaleString()} from your monthly budget`,
        };
      }
      return {
        title: 'Month Finished Over Budget ⚠️',
        subtitle: `Exceeded monthly budget by ${currency}${(totalSpent - startingBudget).toLocaleString()}`,
      };
    }

    if (totalSpent > startingBudget) {
      return {
        title: 'Over monthly limit! ⚠️',
        subtitle: `You have exceeded your monthly allowance by ${currency}${(totalSpent - startingBudget).toLocaleString()}`,
      };
    }

    const expectedBurnRate = (today.getDate() / daysInMonth) * startingBudget;
    if (totalSpent <= expectedBurnRate) {
      return {
        title: "You're pacing comfortably! 🎉",
        subtitle: `Spend under ${currency}${dailySafeTarget} today to earn weekend chai bonus`,
      };
    }

    return {
      title: 'Burning faster than planned ⚡️',
      subtitle: `Try keeping daily spending under ${currency}${dailySafeTarget} to stay on track`,
    };
  }, [startingBudget, isCurrentMonth, totalSpent, currency, today, daysInMonth, dailySafeTarget]);

  // Category Breakdown
  const categories: CategorySummaryItem[] = useMemo(() => {
    return calculateCategoryBreakdown(monthTransactions);
  }, [monthTransactions]);

  // Last 7 Days Summary (anchored to today if current month, or end of selected month)
  const referenceDateForDays = useMemo(() => {
    if (isCurrentMonth) return today;
    return new Date(selectedMonth.year, selectedMonth.monthIndex, daysInMonth);
  }, [isCurrentMonth, today, selectedMonth, daysInMonth]);

  const recentDays: RecentDaySummary[] = useMemo(() => {
    const rawDays = calculateRecentDaysSummary(
      transactions,
      dailySafeTarget || 300,
      referenceDateForDays,
      7
    );

    // Apply category filter if active
    if (!activeCategoryFilter) return rawDays;

    return rawDays.map((day) => {
      const dayTransactions = transactions.filter((item) => {
        const itemCatConfig = CATEGORY_CONFIG[item.category];
        return (
          new Date(item.date).toDateString() === day.dateStr &&
          itemCatConfig &&
          itemCatConfig.id === activeCategoryFilter
        );
      });
      const filteredAmount = dayTransactions.reduce((sum, item) => sum + (item.amount || 0), 0);
      const isOver = dailySafeTarget > 0 && filteredAmount > dailySafeTarget;
      return {
        ...day,
        amount: filteredAmount,
        isOver,
        items: dayTransactions.map((t) => `${t.title} (${currency}${t.amount})`),
      };
    });
  }, [transactions, dailySafeTarget, referenceDateForDays, activeCategoryFilter, currency]);

  // Average per day calculation for 7 days
  const avg7Days = useMemo(() => {
    if (recentDays.length === 0) return 0;
    const sum = recentDays.reduce((acc, curr) => acc + curr.amount, 0);
    return Math.round(sum / recentDays.length);
  }, [recentDays]);

  // Export Month Sheet (CSV Share)
  const handleShareCSV = async () => {
    try {
      const categoryRows = categories
        .filter((c) => c.amount > 0)
        .map((cat) => `${cat.title},${currency}${cat.amount},${cat.percentage}%`)
        .join('\n');

      const transactionsRows = monthTransactions
        .map((t) => {
          const dateStr = new Date(t.date).toLocaleDateString();
          return `${dateStr},"${t.title.replace(/"/g, '""')}",${t.category},${t.paymentMode},${currency}${t.amount}`;
        })
        .join('\n');

      const csvContent =
        `Month,${selectedMonth.monthName}\n` +
        `Starting Budget,${currency}${startingBudget}\n` +
        `Total Spent,${currency}${totalSpent}\n` +
        `Kitna Bacha,${currency}${kitnaBacha}\n` +
        `Safe Daily Target,${currency}${dailySafeTarget}/day\n\n` +
        `--- Category Breakdown ---\n` +
        `Category,Amount,Percentage\n` +
        (categoryRows || 'No expenses logged') +
        `\n\n--- Itemized Expenses ---\n` +
        `Date,Item,Category,PaymentMode,Amount\n` +
        (transactionsRows || 'No expenses logged');

      await Share.share({
        title: `${selectedMonth.monthName} Expense Summary`,
        message:
          `KitnaBacha Summary for ${selectedMonth.monthName}:\n` +
          `• Total Spent: ${currency}${totalSpent.toLocaleString()}\n` +
          `• Kitna Bacha: ${currency}${kitnaBacha.toLocaleString()}\n` +
          `• Safe daily budget: ${currency}${dailySafeTarget}/day\n\n` +
          csvContent,
      });
    } catch {
      Alert.alert('Export Sheet', 'CSV export ready for download.');
    }
  };

  const handleDayPress = (day: RecentDaySummary) => {
    if (day.items && day.items.length > 0) {
      Alert.alert(
        `${day.dayLabel} (${day.subLabel}) • ${currency}${day.amount}`,
        day.items.join('\n'),
        [{ text: 'Close', style: 'cancel' }]
      );
    } else {
      Alert.alert(
        `${day.dayLabel} (${day.subLabel})`,
        `Total spent on this day: ${currency}${day.amount} (${day.badgeText})`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Row */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Month Summary</Text>
            <View style={styles.headerSubtitleRow}>
              <Text style={styles.headerSubtitleMonth}>{selectedMonth.monthName} </Text>
              <Text style={styles.headerSubtitleBullet}>• </Text>
              <Text style={styles.headerSubtitleDays}>
                {isCurrentMonth ? `${daysRemaining} days remaining` : 'Completed month'}
              </Text>
            </View>
          </View>

          {/* Month Selector Pill */}
          <TouchableOpacity
            style={styles.monthPill}
            activeOpacity={0.75}
            onPress={() => setIsMonthPickerVisible(true)}
          >
            <Ionicons name="calendar-outline" size={14} color="#0284C7" />
            <Text style={styles.monthPillText}>{selectedMonth.label}</Text>
          </TouchableOpacity>
        </View>

        {/* Main Month Progress Card */}
        <View style={styles.monthProgressCard}>
          {/* Top Badges */}
          <View style={styles.badgeRow}>
            <View style={styles.budgetPill}>
              <Ionicons name="card-outline" size={14} color="#075246" />
              <Text style={styles.budgetText}>
                Starting budget: {currency}{startingBudget.toLocaleString()}
              </Text>
            </View>

            <View style={styles.usedBadge}>
              <Text style={styles.usedBadgeText}>{usedPercentage}% USED</Text>
            </View>
          </View>

          {/* Metric Tiles Row */}
          <View style={styles.metricTilesRow}>
            {/* Total Spent */}
            <View style={styles.metricTile}>
              <Text style={styles.metricTileLabel}>Total Spent</Text>
              <Text style={styles.metricTileAmount}>
                {currency}{totalSpent.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Feather name="trending-up" size={13} color="#EA580C" />
                <Text style={styles.metricMetaText}>{daysLogged} days logged</Text>
              </View>
            </View>

            {/* Kitna Bacha? */}
            <View style={styles.metricTileTeal}>
              <Text style={styles.metricTileLabelTeal}>Kitna Bacha?</Text>
              <Text style={styles.metricTileAmountTeal}>
                {currency}{kitnaBacha.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Ionicons name="time-outline" size={13} color="#075246" />
                <Text style={styles.metricMetaTextTeal}>
                  {currency}{dailySafeTarget} / day safe
                </Text>
              </View>
            </View>
          </View>

          {/* Linear Progress Bar */}
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(100, parseFloat(usedPercentage))}%` },
                usedPercentageNum > 100 && styles.progressBarFillOver,
              ]}
            />
          </View>

          {/* Progress Bar Footer Labels */}
          <View style={styles.progressFooterRow}>
            <Text style={styles.progressFooterLabel}>{currency}0</Text>
            <Text style={styles.progressFooterMid}>
              {usedPercentageNum >= 50 ? 'Halfway mark crossed' : 'Under control'}
            </Text>
            <Text style={styles.progressFooterLabel}>
              {currency}{startingBudget.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Pacing Comfortable Banner */}
        <View style={styles.pacingBanner}>
          <View style={styles.piggyCircle}>
            <MaterialCommunityIcons name="piggy-bank-outline" size={22} color="#EA580C" />
          </View>
          <View style={styles.pacingTextWrapper}>
            <Text style={styles.pacingTitle}>{pacingInfo.title}</Text>
            <Text style={styles.pacingSubtitle} numberOfLines={1} ellipsizeMode="tail">
              {pacingInfo.subtitle}
            </Text>
          </View>
        </View>

        {/* Category Breakdown Section */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionHeaderLeft}>
            <Text style={styles.sectionTitle}>Category Breakdown</Text>
            {activeCategoryFilter && (
              <TouchableOpacity
                onPress={() => setActiveCategoryFilter(null)}
                style={styles.clearFilterPill}
              >
                <Text style={styles.clearFilterText}>Reset Filter</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.sectionCount}>
            {categories.filter((c) => c.amount > 0).length || categories.length} categories
          </Text>
        </View>

        <View style={styles.categoriesCard}>
          {categories.map((cat, index) => {
            const isSelected = activeCategoryFilter === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.8}
                style={[
                  styles.categoryRowItem,
                  index > 0 && styles.categoryItemSeparator,
                  isSelected && styles.categoryRowSelected,
                ]}
                onPress={() => setActiveCategoryFilter(isSelected ? null : cat.id)}
              >
                <View style={styles.categoryTopRow}>
                  <View style={styles.categoryInfoLeft}>
                    <View style={[styles.categoryIconWrap, { backgroundColor: cat.iconBg }]}>
                      {cat.iconFamily === 'Ionicons' ? (
                        <Ionicons name={cat.icon as any} size={18} color={cat.iconColor} />
                      ) : cat.iconFamily === 'Feather' ? (
                        <Feather name={cat.icon as any} size={18} color={cat.iconColor} />
                      ) : (
                        <MaterialCommunityIcons
                          name={cat.icon as any}
                          size={18}
                          color={cat.iconColor}
                        />
                      )}
                    </View>
                    <View>
                      <Text style={styles.categoryItemTitle}>{cat.title}</Text>
                      <Text style={styles.categoryItemCount}>
                        {cat.itemCount > 0
                          ? `${cat.itemCount} ${cat.itemCount === 1 ? 'item' : 'items'}`
                          : 'No expenses'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryInfoRight}>
                    <Text style={styles.categoryPercent}>{cat.percentage}%</Text>
                    <Text style={styles.categoryAmount}>
                      {currency}{cat.amount.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {/* Individual Category Progress Bar */}
                <View style={styles.categoryBarTrack}>
                  <View
                    style={[
                      styles.categoryBarFill,
                      {
                        width: `${Math.min(100, cat.percentage)}%`,
                        backgroundColor: cat.barColor,
                      },
                    ]}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Last 7 Days Section */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>
              {isCurrentMonth ? 'Last 7 Days' : `End of ${selectedMonth.label}`}
            </Text>
            {activeCategoryFilter && (
              <Text style={styles.filteredNotice}>
                Filtered by {categories.find((c) => c.id === activeCategoryFilter)?.title}
              </Text>
            )}
          </View>
          <Text style={styles.sectionAvgBadge}>
            AVG {currency}{avg7Days}/DAY
          </Text>
        </View>

        <View style={styles.daysCard}>
          {recentDays.map((day, idx) => (
            <TouchableOpacity
              key={day.id}
              activeOpacity={0.7}
              style={[
                styles.dayRow,
                idx !== recentDays.length - 1 && styles.dayRowBorder,
              ]}
              onPress={() => handleDayPress(day)}
            >
              <View style={styles.dayLeftCol}>
                <View style={styles.dayTitleRow}>
                  <Text style={styles.dayPrimaryText}>{day.dayLabel}</Text>
                  {day.subLabel && (
                    <Text style={styles.daySecondaryText}> • {day.subLabel}</Text>
                  )}
                  {day.tagLabel && (
                    <Text style={styles.dayTagText}> {day.tagLabel}</Text>
                  )}
                </View>

                {/* Day status badge */}
                <View
                  style={[
                    styles.dayBadge,
                    day.status === 'within_limit' && styles.dayBadgeGreen,
                    day.status === 'over_limit' && styles.dayBadgeRed,
                    day.status === 'super_saver' && styles.dayBadgeTeal,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayBadgeText,
                      day.status === 'within_limit' && styles.dayBadgeTextGreen,
                      day.status === 'over_limit' && styles.dayBadgeTextRed,
                      day.status === 'super_saver' && styles.dayBadgeTextTeal,
                    ]}
                  >
                    {day.badgeText}
                  </Text>
                </View>
              </View>

              <Text style={[styles.dayAmount, day.isOver && styles.dayAmountOver]}>
                {currency}{day.amount}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Export Month Sheet Bottom Card */}
        <View style={styles.exportCard}>
          <View style={styles.exportIconCircle}>
            <Feather name="download" size={18} color="#075246" />
          </View>

          <View style={styles.exportTextWrap}>
            <Text style={styles.exportTitle}>Export Month Sheet</Text>
            <Text style={styles.exportSubtitle}>CSV ready for hostel mess split</Text>
          </View>

          <TouchableOpacity
            style={styles.shareBtn}
            activeOpacity={0.8}
            onPress={handleShareCSV}
          >
            <Text style={styles.shareBtnText}>Share</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Month Picker Modal */}
      <Modal
        visible={isMonthPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMonthPickerVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsMonthPickerVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Select Month</Text>
                {availableMonths.map((m) => {
                  const isSelected = selectedMonthId === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[
                        styles.modalOption,
                        isSelected && styles.modalOptionSelected,
                      ]}
                      onPress={() => {
                        setSelectedMonthId(m.id);
                        setIsMonthPickerVisible(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.modalOptionText,
                          isSelected && styles.modalOptionTextSelected,
                        ]}
                      >
                        {m.monthName} ({m.label})
                      </Text>
                      {isSelected && (
                        <Ionicons name="checkmark" size={18} color="#075246" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9FE',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 14 : 10,
    paddingBottom: 40,
  },
  // Header
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 3,
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerSubtitleMonth: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  headerSubtitleBullet: {
    fontSize: 13,
    color: '#94A3B8',
  },
  headerSubtitleDays: {
    fontSize: 13,
    color: '#D97706',
    fontWeight: '700',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  monthPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0284C7',
  },
  // Main Progress Card
  monthProgressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  budgetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  budgetText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#075246',
  },
  usedBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  usedBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#B45309',
    letterSpacing: 0.5,
  },
  metricTilesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  metricTile: {
    flex: 1,
    backgroundColor: '#FFF7ED',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  metricTileLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A3412',
    marginBottom: 4,
  },
  metricTileAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  metricMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricMetaText: {
    fontSize: 11,
    color: '#EA580C',
    fontWeight: '600',
  },
  metricTileTeal: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  metricTileLabelTeal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 4,
  },
  metricTileAmountTeal: {
    fontSize: 22,
    fontWeight: '800',
    color: '#075246',
    marginBottom: 4,
  },
  metricMetaTextTeal: {
    fontSize: 11,
    color: '#075246',
    fontWeight: '600',
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#075246',
    borderRadius: 4,
  },
  progressBarFillOver: {
    backgroundColor: '#DC2626',
  },
  progressFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressFooterLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  progressFooterMid: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
  },

  // Pacing Banner
  pacingBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  piggyCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  pacingTextWrapper: {
    flex: 1,
  },
  pacingTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  pacingSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
  },

  // Sections
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  clearFilterPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  clearFilterText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#075246',
  },
  filteredNotice: {
    fontSize: 11,
    color: '#075246',
    fontWeight: '600',
    marginTop: 1,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  sectionAvgBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#075246',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },

  // Category Cards
  categoriesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  categoryRowItem: {
    paddingVertical: 10,
    borderRadius: 12,
    paddingHorizontal: 6,
  },
  categoryItemSeparator: {
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  categoryRowSelected: {
    backgroundColor: '#F0FDF4',
  },
  categoryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  categoryItemCount: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
  categoryInfoRight: {
    alignItems: 'flex-end',
  },
  categoryPercent: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  categoryBarTrack: {
    height: 5,
    backgroundColor: '#F1F5F9',
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    borderRadius: 2.5,
  },

  // Days Card
  daysCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  dayRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  dayLeftCol: {
    gap: 4,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  daySecondaryText: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  dayTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  dayBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dayBadgeGreen: {
    backgroundColor: '#D1FAE5',
  },
  dayBadgeRed: {
    backgroundColor: '#FEE2E2',
  },
  dayBadgeTeal: {
    backgroundColor: '#CCFBF1',
  },
  dayBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dayBadgeTextGreen: {
    color: '#059669',
  },
  dayBadgeTextRed: {
    color: '#DC2626',
  },
  dayBadgeTextTeal: {
    color: '#0D9488',
  },
  dayAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  dayAmountOver: {
    color: '#DC2626',
  },

  // Export Card
  exportCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exportIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportTextWrap: {
    flex: 1,
  },
  exportTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  exportSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
  },
  shareBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#075246',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 14,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalOptionSelected: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  modalOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
  },
  modalOptionTextSelected: {
    color: '#075246',
    fontWeight: '800',
  },
});