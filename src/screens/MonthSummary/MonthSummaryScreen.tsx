import { showAlert } from '@/components/AlertModal';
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
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';

interface MonthOption {
  id: string; // e.g. "2026-9"
  label: string; // e.g. "Oct '26"
  monthName: string; // e.g. "October 2026"
  year: number;
  monthIndex: number; // 0-11
}

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MIN_CALENDAR_YEAR = 1990;

export default function MonthSummaryScreen() {
  const { maxContentWidth } = useResponsive();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const budget = useAppSelector((state) => state.budget);
  const transactions = useAppSelector((state) => state.expenses.transactions);

  const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;

  // Current date context
  const today = useMemo(() => new Date(), []);
  const currentYear = today.getFullYear();
  const currentMonthIndex = today.getMonth();

  // Calendar selection state (supports any year & month)
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(currentMonthIndex);
  const [pickerYear, setPickerYear] = useState<number>(currentYear);
  const [calendarView, setCalendarView] = useState<'months' | 'years'>('months');
  const [isMonthPickerVisible, setIsMonthPickerVisible] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);

  // All selectable years (currentYear + 10 down to MIN_CALENDAR_YEAR, plus any transaction year outside range)
  const allYears = useMemo(() => {
    let minY = MIN_CALENDAR_YEAR;
    let maxY = currentYear + 10;
    for (const t of transactions) {
      const y = new Date(t.date).getFullYear();
      if (!isNaN(y)) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const years: number[] = [];
    for (let y = maxY; y >= minY; y--) {
      years.push(y);
    }
    return years;
  }, [currentYear, transactions]);

  // Fast lookup of years & year-months that have recorded transactions (for calendar dots)
  const { yearsWithData, monthsWithData } = useMemo(() => {
    const ySet = new Set<number>();
    const mSet = new Set<string>();
    for (const t of transactions) {
      const d = new Date(t.date);
      if (!isNaN(d.getTime())) {
        ySet.add(d.getFullYear());
        mSet.add(`${d.getFullYear()}-${d.getMonth()}`);
      }
    }
    return { yearsWithData: ySet, monthsWithData: mSet };
  }, [transactions]);

  // Selected month metadata
  const selectedMonth: MonthOption = useMemo(() => {
    const d = new Date(selectedYear, selectedMonthIndex, 1);
    const monthName = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const label = `${MONTH_SHORT_NAMES[selectedMonthIndex]} '${selectedYear.toString().slice(-2)}`;
    return {
      id: `${selectedYear}-${selectedMonthIndex}`,
      label,
      monthName,
      year: selectedYear,
      monthIndex: selectedMonthIndex,
    };
  }, [selectedYear, selectedMonthIndex]);

  const isCurrentMonth =
    selectedMonth.year === currentYear && selectedMonth.monthIndex === currentMonthIndex;
  const isFutureMonth =
    selectedMonth.year > currentYear ||
    (selectedMonth.year === currentYear && selectedMonth.monthIndex > currentMonthIndex);

  const openCalendar = () => {
    setPickerYear(selectedYear);
    setCalendarView('months');
    setIsMonthPickerVisible(true);
  };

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
      showAlert({
        title: 'Export Sheet',
        message: 'CSV export ready for download.',
        type: 'info',
      });
    }
  };

  const handleDayPress = (day: RecentDaySummary) => {
    if (day.items && day.items.length > 0) {
      showAlert({
        title: `${day.dayLabel} (${day.subLabel}) • ${currency}${day.amount}`,
        message: day.items.join('\n'),
        type: 'info',
        buttons: [{ text: 'Close', style: 'default' }],
      });
    } else {
      showAlert({
        title: `${day.dayLabel} (${day.subLabel})`,
        message: `Total spent on this day: ${currency}${day.amount} (${day.badgeText})`,
        type: 'info',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { maxWidth: maxContentWidth }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Row */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              Month Summary
            </Text>
            <View style={styles.headerSubtitleRow}>
              <Text style={styles.headerSubtitleMonth}>{selectedMonth.monthName} </Text>
              <Text style={styles.headerSubtitleBullet}>• </Text>
              <Text style={styles.headerSubtitleDays}>
                {isCurrentMonth
                  ? `${daysRemaining} days remaining`
                  : isFutureMonth
                    ? 'Upcoming month'
                    : 'Completed month'}
              </Text>
            </View>
          </View>

          {/* Month Selector Pill */}
          <TouchableOpacity
            style={styles.monthPill}
            activeOpacity={0.75}
            onPress={openCalendar}
          >
            <Ionicons name="calendar-outline" size={ms(14)} color="#0284C7" />
            <Text style={styles.monthPillText} numberOfLines={1}>
              {selectedMonth.label}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Month Progress Card */}
        <View style={styles.monthProgressCard}>
          {/* Top Badges */}
          <View style={styles.badgeRow}>
            <View style={styles.budgetPill}>
              <Ionicons name="card-outline" size={ms(14)} color={colors.primary} />
              <Text
                style={styles.budgetText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                Starting budget: {currency}{startingBudget.toLocaleString()}
              </Text>
            </View>

            <View style={styles.usedBadge}>
              <Text style={styles.usedBadgeText} numberOfLines={1}>{usedPercentage}% USED</Text>
            </View>
          </View>

          {/* Metric Tiles Row */}
          <View style={styles.metricTilesRow}>
            {/* Total Spent */}
            <View style={styles.metricTile}>
              <Text style={styles.metricTileLabel}>Total Spent</Text>
              <Text
                style={styles.metricTileAmount}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{totalSpent.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Feather name="trending-up" size={ms(13)} color="#EA580C" />
                <Text style={styles.metricMetaText} numberOfLines={1}>{daysLogged} days logged</Text>
              </View>
            </View>

            {/* Kitna Bacha? */}
            <View style={styles.metricTileTeal}>
              <Text style={styles.metricTileLabelTeal}>Kitna Bacha?</Text>
              <Text
                style={styles.metricTileAmountTeal}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{kitnaBacha.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Ionicons name="time-outline" size={ms(13)} color={colors.primary} />
                <Text style={styles.metricMetaTextTeal} numberOfLines={1}>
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
            <Text style={styles.progressFooterMid} numberOfLines={1}>
              {usedPercentageNum >= 50 ? 'Halfway mark crossed' : 'Under control'}
            </Text>
            <Text style={styles.progressFooterLabel} numberOfLines={1}>
              {currency}{startingBudget.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Pacing Comfortable Banner */}
        <View style={styles.pacingBanner}>
          <View style={styles.piggyCircle}>
            <MaterialCommunityIcons name="piggy-bank-outline" size={ms(22)} color="#EA580C" />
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
            <Text style={styles.sectionTitle} numberOfLines={1}>
              Category Breakdown
            </Text>
            {activeCategoryFilter && (
              <TouchableOpacity
                onPress={() => setActiveCategoryFilter(null)}
                style={styles.clearFilterPill}
              >
                <Text style={styles.clearFilterText}>Reset Filter</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.sectionCount} numberOfLines={1}>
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
                        <Ionicons name={cat.icon as any} size={ms(18)} color={cat.iconColor} />
                      ) : cat.iconFamily === 'Feather' ? (
                        <Feather name={cat.icon as any} size={ms(18)} color={cat.iconColor} />
                      ) : (
                        <MaterialCommunityIcons
                          name={cat.icon as any}
                          size={ms(18)}
                          color={cat.iconColor}
                        />
                      )}
                    </View>
                    <View style={styles.categoryTextWrap}>
                      <Text style={styles.categoryItemTitle} numberOfLines={1}>
                        {cat.title}
                      </Text>
                      <Text style={styles.categoryItemCount} numberOfLines={1}>
                        {cat.itemCount > 0
                          ? `${cat.itemCount} ${cat.itemCount === 1 ? 'item' : 'items'}`
                          : 'No expenses'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryInfoRight}>
                    <Text style={styles.categoryPercent}>{cat.percentage}%</Text>
                    <Text
                      style={styles.categoryAmount}
                      numberOfLines={1}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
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
          <View style={styles.sectionHeaderLeftCol}>
            <Text style={styles.sectionTitle} numberOfLines={1}>
              {isCurrentMonth ? 'Last 7 Days' : `End of ${selectedMonth.label}`}
            </Text>
            {activeCategoryFilter && (
              <Text style={styles.filteredNotice} numberOfLines={1}>
                Filtered by {categories.find((c) => c.id === activeCategoryFilter)?.title}
              </Text>
            )}
          </View>
          <Text style={styles.sectionAvgBadge} numberOfLines={1}>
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

              <Text
                style={[styles.dayAmount, day.isOver && styles.dayAmountOver]}
                numberOfLines={1}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}{day.amount}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Export Month Sheet Bottom Card */}
        <View style={styles.exportCard}>
          <View style={styles.exportIconCircle}>
            <Feather name="download" size={ms(18)} color={colors.primary} />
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
            <Text style={styles.shareBtnText} numberOfLines={1}>
              Share
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Full Year & Month Calendar Modal */}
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
                {/* Modal Top Header */}
                <View style={styles.calendarTopHeader}>
                  <Text style={styles.modalTitle}>
                    {calendarView === 'years' ? 'Select Year' : 'Select Month & Year'}
                  </Text>
                  <TouchableOpacity
                    style={styles.todayChip}
                    activeOpacity={0.75}
                    onPress={() => {
                      setSelectedYear(currentYear);
                      setSelectedMonthIndex(currentMonthIndex);
                      setPickerYear(currentYear);
                      setCalendarView('months');
                      setIsMonthPickerVisible(false);
                    }}
                  >
                    <Text style={styles.todayChipText}>Today</Text>
                  </TouchableOpacity>
                </View>

                {/* Year Navigation Bar */}
                <View style={styles.yearNavBar}>
                  <TouchableOpacity
                    style={styles.yearNavBtn}
                    activeOpacity={0.7}
                    onPress={() => setPickerYear((y) => Math.max(MIN_CALENDAR_YEAR, y - 1))}
                    disabled={calendarView === 'years'}
                  >
                    <Feather
                      name="chevron-left"
                      size={ms(18)}
                      color={calendarView === 'years' ? colors.textSubtle : colors.textPrimary}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.yearSelectorPill,
                      calendarView === 'years' && styles.yearSelectorPillActive,
                    ]}
                    activeOpacity={0.75}
                    onPress={() =>
                      setCalendarView((prev) => (prev === 'months' ? 'years' : 'months'))
                    }
                  >
                    <Text
                      style={[
                        styles.yearSelectorText,
                        calendarView === 'years' && styles.yearSelectorTextActive,
                      ]}
                    >
                      {pickerYear}
                    </Text>
                    <Feather
                      name={calendarView === 'years' ? 'chevron-up' : 'chevron-down'}
                      size={ms(16)}
                      color={calendarView === 'years' ? colors.onPrimary : colors.primary}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.yearNavBtn}
                    activeOpacity={0.7}
                    onPress={() => setPickerYear((y) => Math.min(currentYear + 10, y + 1))}
                    disabled={calendarView === 'years'}
                  >
                    <Feather
                      name="chevron-right"
                      size={ms(18)}
                      color={calendarView === 'years' ? colors.textSubtle : colors.textPrimary}
                    />
                  </TouchableOpacity>
                </View>

                {calendarView === 'years' ? (
                  /* All Years Scrollable Grid */
                  <ScrollView
                    style={styles.yearsScroll}
                    contentContainerStyle={styles.calendarGrid}
                    showsVerticalScrollIndicator={false}
                  >
                    {allYears.map((yr) => {
                      const isYearSelected = yr === pickerYear;
                      const isThisYear = yr === currentYear;
                      const hasData = yearsWithData.has(yr);
                      return (
                        <TouchableOpacity
                          key={yr}
                          style={[
                            styles.calendarCell,
                            isThisYear && !isYearSelected && styles.calendarCellCurrent,
                            isYearSelected && styles.calendarCellSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setPickerYear(yr);
                            setCalendarView('months');
                          }}
                        >
                          <Text
                            style={[
                              styles.calendarCellText,
                              isYearSelected && styles.calendarCellTextSelected,
                            ]}
                          >
                            {yr}
                          </Text>
                          {hasData && (
                            <View
                              style={[
                                styles.calendarDataDot,
                                isYearSelected && styles.calendarDataDotSelected,
                              ]}
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : (
                  /* 12-Month Grid for Selected Year */
                  <View style={styles.calendarGrid}>
                    {MONTH_SHORT_NAMES.map((mName, idx) => {
                      const isSelected =
                        pickerYear === selectedYear && idx === selectedMonthIndex;
                      const isTodayMonth =
                        pickerYear === currentYear && idx === currentMonthIndex;
                      const hasData = monthsWithData.has(`${pickerYear}-${idx}`);
                      return (
                        <TouchableOpacity
                          key={mName}
                          style={[
                            styles.calendarCell,
                            isTodayMonth && !isSelected && styles.calendarCellCurrent,
                            isSelected && styles.calendarCellSelected,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            setSelectedYear(pickerYear);
                            setSelectedMonthIndex(idx);
                            setIsMonthPickerVisible(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.calendarCellText,
                              isSelected && styles.calendarCellTextSelected,
                            ]}
                          >
                            {mName}
                          </Text>
                          {hasData && (
                            <View
                              style={[
                                styles.calendarDataDot,
                                isSelected && styles.calendarDataDotSelected,
                              ]}
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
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
  scrollContent: {
    paddingHorizontal: ms(18),
    paddingTop: ms(Platform.OS === 'android' ? 14 : 10),
    paddingBottom: ms(40),
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  // Header
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: ms(16),
    gap: ms(10),
  },
  headerLeft: {
    flex: 1,
    flexShrink: 1,
  },
  headerTitle: {
    fontSize: fs(24),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: ms(3),
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  headerSubtitleMonth: {
    fontSize: fs(13),
    color: colors.textMuted,
    fontWeight: '500',
  },
  headerSubtitleBullet: {
    fontSize: fs(13),
    color: colors.textSubtle,
  },
  headerSubtitleDays: {
    fontSize: fs(13),
    color: colors.warningText,
    fontWeight: '700',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: ms(12),
    paddingVertical: ms(6),
    borderRadius: ms(12),
    flexShrink: 0,
  },
  monthPillText: {
    fontSize: fs(12.5),
    fontWeight: '700',
    color: '#0284C7',
  },
  // Main Progress Card
  monthProgressCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(22),
    padding: ms(16),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: ms(14),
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
    marginBottom: ms(14),
    gap: ms(8),
  },
  budgetPill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: colors.infoBg,
    paddingHorizontal: ms(10),
    paddingVertical: ms(5),
    borderRadius: ms(8),
  },
  budgetText: {
    flexShrink: 1,
    fontSize: fs(12),
    fontWeight: '700',
    color: colors.primary,
  },
  usedBadge: {
    flexShrink: 0,
    backgroundColor: colors.warningBg,
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
    borderRadius: ms(6),
  },
  usedBadgeText: {
    fontSize: fs(10.5),
    fontWeight: '800',
    color: colors.warningText,
    letterSpacing: 0.5,
  },
  metricTilesRow: {
    flexDirection: 'row',
    gap: ms(12),
    marginBottom: ms(16),
  },
  metricTile: {
    flex: 1,
    backgroundColor: colors.warningBg,
    padding: ms(12),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.warningBg,
  },
  metricTileLabel: {
    fontSize: fs(12),
    fontWeight: '600',
    color: colors.warningText,
    marginBottom: ms(4),
  },
  metricTileAmount: {
    fontSize: fs(22),
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: ms(4),
  },
  metricMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  metricMetaText: {
    flexShrink: 1,
    fontSize: fs(11),
    color: '#EA580C',
    fontWeight: '600',
  },
  metricTileTeal: {
    flex: 1,
    backgroundColor: colors.infoBg,
    padding: ms(12),
    borderRadius: ms(14),
    borderWidth: 1,
    borderColor: colors.successBg,
  },
  metricTileLabelTeal: {
    fontSize: fs(12),
    fontWeight: '600',
    color: colors.successText,
    marginBottom: ms(4),
  },
  metricTileAmountTeal: {
    fontSize: fs(22),
    fontWeight: '800',
    color: colors.primary,
    marginBottom: ms(4),
  },
  metricMetaTextTeal: {
    flexShrink: 1,
    fontSize: fs(11),
    color: colors.primary,
    fontWeight: '600',
  },
  progressBarTrack: {
    height: ms(8),
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(4),
    overflow: 'hidden',
    marginBottom: ms(8),
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: ms(4),
  },
  progressBarFillOver: {
    backgroundColor: '#DC2626',
  },
  progressFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: ms(6),
  },
  progressFooterLabel: {
    fontSize: fs(11.5),
    fontWeight: '600',
    color: colors.textSubtle,
  },
  progressFooterMid: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: fs(11.5),
    fontWeight: '500',
    color: colors.textMuted,
  },

  // Pacing Banner
  pacingBanner: {
    backgroundColor: colors.surface,
    borderRadius: ms(16),
    padding: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: ms(16),
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  piggyCircle: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(12),
    backgroundColor: colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(10),
  },
  pacingTextWrapper: {
    flex: 1,
  },
  pacingTitle: {
    fontSize: fs(13.5),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  pacingSubtitle: {
    fontSize: fs(11.5),
    color: colors.textMuted,
  },

  // Sections
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(10),
    gap: ms(8),
  },
  sectionHeaderLeftCol: {
    flexShrink: 1,
  },
  sectionHeaderLeft: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: fs(17),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  clearFilterPill: {
    flexShrink: 0,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: ms(8),
    paddingVertical: ms(3),
    borderRadius: ms(6),
  },
  clearFilterText: {
    fontSize: fs(10.5),
    fontWeight: '700',
    color: colors.primary,
  },
  filteredNotice: {
    fontSize: fs(11),
    color: colors.primary,
    fontWeight: '600',
    marginTop: ms(1),
  },
  sectionCount: {
    fontSize: fs(12),
    fontWeight: '600',
    color: colors.textMuted,
  },
  sectionAvgBadge: {
    flexShrink: 0,
    fontSize: fs(11),
    fontWeight: '800',
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: ms(8),
    paddingVertical: ms(3),
    borderRadius: ms(6),
  },

  // Category Cards
  categoriesCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    padding: ms(14),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: ms(18),
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  categoryRowItem: {
    paddingVertical: ms(10),
    borderRadius: ms(12),
    paddingHorizontal: ms(6),
  },
  categoryItemSeparator: {
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  categoryRowSelected: {
    backgroundColor: colors.infoBg,
  },
  categoryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(8),
  },
  categoryInfoLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  categoryIconWrap: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTextWrap: {
    flex: 1,
  },
  categoryItemTitle: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textPrimary,
  },
  categoryItemCount: {
    fontSize: fs(11),
    color: colors.textSubtle,
    fontWeight: '500',
  },
  categoryInfoRight: {
    marginLeft: ms(8),
    alignItems: 'flex-end',
  },
  categoryPercent: {
    fontSize: fs(11.5),
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: ms(2),
  },
  categoryAmount: {
    fontSize: fs(14),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  categoryBarTrack: {
    height: ms(5),
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(2.5),
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    borderRadius: ms(2.5),
  },

  // Days Card
  daysCard: {
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    padding: ms(14),
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: ms(16),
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
    paddingVertical: ms(11),
  },
  dayRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  dayLeftCol: {
    flex: 1,
    gap: ms(4),
  },
  dayTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  dayPrimaryText: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textPrimary,
  },
  daySecondaryText: {
    fontSize: fs(12.5),
    color: colors.textMuted,
    fontWeight: '500',
  },
  dayTagText: {
    fontSize: fs(11),
    fontWeight: '700',
    color: colors.warningText,
  },
  dayBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: ms(8),
    paddingVertical: ms(3),
    borderRadius: ms(6),
  },
  dayBadgeGreen: {
    backgroundColor: colors.successBg,
  },
  dayBadgeRed: {
    backgroundColor: colors.dangerBg,
  },
  dayBadgeTeal: {
    backgroundColor: colors.primarySoft,
  },
  dayBadgeText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  dayBadgeTextGreen: {
    color: colors.successText,
  },
  dayBadgeTextRed: {
    color: colors.dangerText,
  },
  dayBadgeTextTeal: {
    color: colors.primaryLight,
  },
  dayAmount: {
    marginLeft: ms(10),
    flexShrink: 0,
    fontSize: fs(16),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  dayAmountOver: {
    color: colors.dangerText,
  },

  // Export Card
  exportCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(18),
    padding: ms(14),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  exportIconCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(12),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportTextWrap: {
    flex: 1,
  },
  exportTitle: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: ms(2),
  },
  exportSubtitle: {
    fontSize: fs(11.5),
    color: colors.textMuted,
  },
  shareBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: ms(16),
    paddingVertical: ms(8),
    borderRadius: ms(14),
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  shareBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
    color: colors.primary,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(24),
  },
  modalContent: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: colors.surface,
    borderRadius: ms(20),
    padding: ms(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontSize: fs(17),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  calendarTopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(14),
  },
  todayChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: ms(12),
    paddingVertical: ms(6),
    borderRadius: ms(12),
  },
  todayChipText: {
    fontSize: fs(12.5),
    fontWeight: '700',
    color: colors.primary,
  },
  yearNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ms(16),
    backgroundColor: colors.surfaceSecondary,
    borderRadius: ms(14),
    padding: ms(6),
  },
  yearNavBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearSelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingHorizontal: ms(14),
    paddingVertical: ms(7),
    borderRadius: ms(10),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yearSelectorPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  yearSelectorText: {
    fontSize: fs(15),
    fontWeight: '800',
    color: colors.textPrimary,
  },
  yearSelectorTextActive: {
    color: colors.onPrimary,
  },
  yearsScroll: {
    maxHeight: ms(260),
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: ms(10),
  },
  calendarCell: {
    width: '31%',
    paddingVertical: ms(13),
    borderRadius: ms(12),
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  calendarCellCurrent: {
    borderColor: colors.primary,
  },
  calendarCellSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  calendarCellText: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.textSecondary,
  },
  calendarCellTextSelected: {
    color: colors.onPrimary,
    fontWeight: '800',
  },
  calendarDataDot: {
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: colors.primary,
    marginTop: ms(4),
  },
  calendarDataDotSelected: {
    backgroundColor: colors.onPrimary,
  },
});