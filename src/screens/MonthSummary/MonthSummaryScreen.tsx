import React, { useState } from 'react';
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
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

interface MonthData {
  id: string;
  label: string;
  monthName: string;
  year: number;
  daysRemaining: number;
  startingBudget: number;
  totalSpent: number;
  daysLogged: number;
  dailySafeTarget: number;
  pacingTitle: string;
  pacingSubtitle: string;
  categories: {
    id: string;
    title: string;
    percentage: number;
    amount: number;
    icon: string;
    iconFamily: 'Ionicons' | 'MaterialCommunityIcons';
    iconColor: string;
    iconBg: string;
    barColor: string;
  }[];
  recentDays: {
    id: string;
    dayLabel: string;
    subLabel?: string;
    tagLabel?: string;
    status: 'within_limit' | 'over_limit' | 'super_saver';
    badgeText: string;
    amount: number;
    isOver: boolean;
    items?: string[];
  }[];
}

const MONTH_DATA_MAP: Record<string, MonthData> = {
  oct26: {
    id: 'oct26',
    label: "Oct '26",
    monthName: 'October 2026',
    year: 2026,
    daysRemaining: 13,
    startingBudget: 8000,
    totalSpent: 4200,
    daysLogged: 17,
    dailySafeTarget: 292,
    pacingTitle: "You're pacing comfortably!",
    pacingSubtitle: 'Spend under ₹300 today to earn weekend chai bonus',
    categories: [
      {
        id: 'food',
        title: 'Food & Mess',
        percentage: 55,
        amount: 2310,
        icon: 'silverware-fork-knife',
        iconFamily: 'MaterialCommunityIcons',
        iconColor: '#EA580C',
        iconBg: '#FFEDD5',
        barColor: '#EA580C',
      },
      {
        id: 'travel',
        title: 'Travel & Metro',
        percentage: 25,
        amount: 1050,
        icon: 'bus',
        iconFamily: 'Ionicons',
        iconColor: '#0D9488',
        iconBg: '#CCFBF1',
        barColor: '#075246',
      },
      {
        id: 'recharge',
        title: 'Recharge & Wi-Fi',
        percentage: 12,
        amount: 504,
        icon: 'cellphone',
        iconFamily: 'MaterialCommunityIcons',
        iconColor: '#4338CA',
        iconBg: '#E0E7FF',
        barColor: '#475569',
      },
      {
        id: 'other',
        title: 'Stationery & Other',
        percentage: 8,
        amount: 336,
        icon: 'ellipsis-horizontal',
        iconFamily: 'Ionicons',
        iconColor: '#64748B',
        iconBg: '#F1F5F9',
        barColor: '#94A3B8',
      },
    ],
    recentDays: [
      {
        id: 'day1',
        dayLabel: 'Today',
        subLabel: 'Thu, 24 Oct',
        status: 'within_limit',
        badgeText: '✓ Within limit',
        amount: 180,
        isOver: false,
        items: ['Tapri Chai & Bun Maska (₹60)', 'Metro Smartcard (₹120)'],
      },
      {
        id: 'day2',
        dayLabel: 'Yesterday',
        subLabel: 'Wed, 23 Oct',
        status: 'within_limit',
        badgeText: '✓ Within limit',
        amount: 260,
        isOver: false,
        items: ['Mess Lunch (₹120)', 'Snacks & Juice (₹140)'],
      },
      {
        id: 'day3',
        dayLabel: 'Tue, 22 Oct',
        status: 'over_limit',
        badgeText: '! Over limit',
        amount: 410,
        isOver: true,
        items: ['College Canteen Meal (₹250)', 'Auto Fare (₹160)'],
      },
      {
        id: 'day4',
        dayLabel: 'Mon, 21 Oct',
        status: 'super_saver',
        badgeText: '☆ Super saver',
        amount: 150,
        isOver: false,
        items: ['Hostel Mess (₹100)', 'Printout & Xerox (₹50)'],
      },
      {
        id: 'day5',
        dayLabel: 'Sun, 20 Oct',
        status: 'within_limit',
        badgeText: '✓ Within limit',
        amount: 310,
        isOver: false,
        items: ['Sunday Biryani (₹230)', 'Evening Tea (₹80)'],
      },
      {
        id: 'day6',
        dayLabel: 'Sat, 19 Oct',
        tagLabel: 'Weekend treat',
        status: 'over_limit',
        badgeText: '! Over limit',
        amount: 490,
        isOver: true,
        items: ['Movie Snack & Combo (₹350)', 'Cab Share (₹140)'],
      },
      {
        id: 'day7',
        dayLabel: 'Fri, 18 Oct',
        status: 'within_limit',
        badgeText: '✓ Within limit',
        amount: 190,
        isOver: false,
        items: ['Maggi Point (₹110)', 'Evening Chai (₹80)'],
      },
    ],
  },
  sep26: {
    id: 'sep26',
    label: "Sep '26",
    monthName: 'September 2026',
    year: 2026,
    daysRemaining: 0,
    startingBudget: 8000,
    totalSpent: 7350,
    daysLogged: 30,
    dailySafeTarget: 0,
    pacingTitle: 'Month Completed with Savings!',
    pacingSubtitle: 'You saved ₹650 from your monthly budget',
    categories: [
      {
        id: 'food',
        title: 'Food & Mess',
        percentage: 52,
        amount: 3822,
        icon: 'silverware-fork-knife',
        iconFamily: 'MaterialCommunityIcons',
        iconColor: '#EA580C',
        iconBg: '#FFEDD5',
        barColor: '#EA580C',
      },
      {
        id: 'travel',
        title: 'Travel & Metro',
        percentage: 26,
        amount: 1911,
        icon: 'bus',
        iconFamily: 'Ionicons',
        iconColor: '#0D9488',
        iconBg: '#CCFBF1',
        barColor: '#075246',
      },
      {
        id: 'recharge',
        title: 'Recharge & Wi-Fi',
        percentage: 14,
        amount: 1029,
        icon: 'cellphone',
        iconFamily: 'MaterialCommunityIcons',
        iconColor: '#4338CA',
        iconBg: '#E0E7FF',
        barColor: '#475569',
      },
      {
        id: 'other',
        title: 'Stationery & Other',
        percentage: 8,
        amount: 588,
        icon: 'ellipsis-horizontal',
        iconFamily: 'Ionicons',
        iconColor: '#64748B',
        iconBg: '#F1F5F9',
        barColor: '#94A3B8',
      },
    ],
    recentDays: [
      {
        id: 'sep_d1',
        dayLabel: 'Wed, 30 Sep',
        status: 'within_limit',
        badgeText: '✓ Within limit',
        amount: 190,
        isOver: false,
      },
      {
        id: 'sep_d2',
        dayLabel: 'Tue, 29 Sep',
        status: 'super_saver',
        badgeText: '☆ Super saver',
        amount: 140,
        isOver: false,
      },
      {
        id: 'sep_d3',
        dayLabel: 'Mon, 28 Sep',
        status: 'over_limit',
        badgeText: '! Over limit',
        amount: 420,
        isOver: true,
      },
    ],
  },
};

export default function MonthSummaryScreen() {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('oct26');
  const [isMonthPickerVisible, setIsMonthPickerVisible] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);

  const currentMonthData = MONTH_DATA_MAP[selectedMonthKey] || MONTH_DATA_MAP.oct26;

  // Computed values
  const kitnaBacha = currentMonthData.startingBudget - currentMonthData.totalSpent;
  const usedPercentage = (
    (currentMonthData.totalSpent / currentMonthData.startingBudget) *
    100
  ).toFixed(1);

  // Average per day calculation for 7 days
  const avg7Days = Math.round(
    currentMonthData.recentDays.reduce((acc, curr) => acc + curr.amount, 0) /
      currentMonthData.recentDays.length
  );

  const handleShareCSV = async () => {
    try {
      const csvContent =
        `Category,Amount,Percentage\n` +
        currentMonthData.categories
          .map((cat) => `${cat.title},₹${cat.amount},${cat.percentage}%`)
          .join('\n') +
        `\nTotal Spent,₹${currentMonthData.totalSpent}\nKitna Bacha,₹${kitnaBacha}`;

      await Share.share({
        title: `${currentMonthData.monthName} Expense Summary`,
        message: `KitnaBacha Summary for ${currentMonthData.monthName}:\n` +
          `• Total Spent: ₹${currentMonthData.totalSpent.toLocaleString()}\n` +
          `• Kitna Bacha: ₹${kitnaBacha.toLocaleString()}\n` +
          `• Safe daily budget: ₹${currentMonthData.dailySafeTarget}/day\n\n` +
          csvContent,
      });
    } catch {
      Alert.alert('Export Sheet', 'CSV export ready for download.');
    }
  };

  const handleDayPress = (day: MonthData['recentDays'][0]) => {
    if (day.items && day.items.length > 0) {
      Alert.alert(
        `${day.dayLabel} ${day.subLabel || ''} - ₹${day.amount}`,
        day.items.join('\n'),
        [{ text: 'Close', style: 'cancel' }]
      );
    } else {
      Alert.alert(
        `${day.dayLabel} ${day.subLabel || ''}`,
        `Total spent on this day: ₹${day.amount} (${day.badgeText})`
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
              <Text style={styles.headerSubtitleMonth}>
                {currentMonthData.monthName}{' '}
              </Text>
              <Text style={styles.headerSubtitleBullet}>• </Text>
              <Text style={styles.headerSubtitleDays}>
                {currentMonthData.daysRemaining} days remaining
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
            <Text style={styles.monthPillText}>{currentMonthData.label}</Text>
          </TouchableOpacity>
        </View>

        {/* Main Month Progress Card */}
        <View style={styles.monthProgressCard}>
          {/* Top Badges */}
          <View style={styles.badgeRow}>
            <View style={styles.budgetPill}>
              <Ionicons name="card-outline" size={14} color="#075246" />
              <Text style={styles.budgetText}>
                Starting budget: ₹{currentMonthData.startingBudget.toLocaleString()}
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
                ₹{currentMonthData.totalSpent.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Feather name="trending-up" size={13} color="#EA580C" />
                <Text style={styles.metricMetaText}>
                  {currentMonthData.daysLogged} days logged
                </Text>
              </View>
            </View>

            {/* Kitna Bacha? */}
            <View style={styles.metricTileTeal}>
              <Text style={styles.metricTileLabelTeal}>Kitna Bacha?</Text>
              <Text style={styles.metricTileAmountTeal}>
                ₹{kitnaBacha.toLocaleString()}
              </Text>
              <View style={styles.metricMetaRow}>
                <Ionicons name="time-outline" size={13} color="#075246" />
                <Text style={styles.metricMetaTextTeal}>
                  ₹{currentMonthData.dailySafeTarget} / day safe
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
              ]}
            />
          </View>

          {/* Progress Bar Footer Labels */}
          <View style={styles.progressFooterRow}>
            <Text style={styles.progressFooterLabel}>₹0</Text>
            <Text style={styles.progressFooterMid}>Halfway mark crossed</Text>
            <Text style={styles.progressFooterLabel}>
              ₹{currentMonthData.startingBudget.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Pacing Comfortable Banner */}
        <View style={styles.pacingBanner}>
          <View style={styles.piggyCircle}>
            <MaterialCommunityIcons
              name="piggy-bank-outline"
              size={22}
              color="#EA580C"
            />
          </View>
          <View style={styles.pacingTextWrapper}>
            <Text style={styles.pacingTitle}>{currentMonthData.pacingTitle}</Text>
            <Text
              style={styles.pacingSubtitle}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {currentMonthData.pacingSubtitle}
            </Text>
          </View>
        </View>

        {/* Category Breakdown Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Category Breakdown</Text>
          <Text style={styles.sectionCount}>
            {currentMonthData.categories.length} categories
          </Text>
        </View>

        <View style={styles.categoriesCard}>
          {currentMonthData.categories.map((cat, index) => {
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
                onPress={() =>
                  setActiveCategoryFilter(isSelected ? null : cat.id)
                }
              >
                <View style={styles.categoryTopRow}>
                  <View style={styles.categoryInfoLeft}>
                    <View
                      style={[
                        styles.categoryIconWrap,
                        { backgroundColor: cat.iconBg },
                      ]}
                    >
                      {cat.iconFamily === 'Ionicons' ? (
                        <Ionicons
                          name={cat.icon as any}
                          size={18}
                          color={cat.iconColor}
                        />
                      ) : (
                        <MaterialCommunityIcons
                          name={cat.icon as any}
                          size={18}
                          color={cat.iconColor}
                        />
                      )}
                    </View>
                    <Text style={styles.categoryItemTitle}>{cat.title}</Text>
                  </View>

                  <View style={styles.categoryInfoRight}>
                    <Text style={styles.categoryPercent}>{cat.percentage}%</Text>
                    <Text style={styles.categoryAmount}>
                      ₹{cat.amount.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {/* Individual Category Progress Bar */}
                <View style={styles.categoryBarTrack}>
                  <View
                    style={[
                      styles.categoryBarFill,
                      {
                        width: `${cat.percentage}%`,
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
          <Text style={styles.sectionTitle}>Last 7 Days</Text>
          <Text style={styles.sectionAvgBadge}>AVG ₹{avg7Days}/DAY</Text>
        </View>

        <View style={styles.daysCard}>
          {currentMonthData.recentDays.map((day, idx) => (
            <TouchableOpacity
              key={day.id}
              activeOpacity={0.7}
              style={[
                styles.dayRow,
                idx !== currentMonthData.recentDays.length - 1 &&
                  styles.dayRowBorder,
              ]}
              onPress={() => handleDayPress(day)}
            >
              <View style={styles.dayLeftCol}>
                <View style={styles.dayTitleRow}>
                  <Text style={styles.dayPrimaryText}>{day.dayLabel}</Text>
                  {day.subLabel && (
                    <Text style={styles.daySecondaryText}>
                      {' '}
                      • {day.subLabel}
                    </Text>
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
                style={[
                  styles.dayAmount,
                  day.isOver && styles.dayAmountOver,
                ]}
              >
                ₹{day.amount}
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
            <Text style={styles.exportSubtitle}>
              CSV ready for hostel mess split
            </Text>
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
                {Object.values(MONTH_DATA_MAP).map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.modalOption,
                      selectedMonthKey === m.id && styles.modalOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedMonthKey(m.id);
                      setIsMonthPickerVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selectedMonthKey === m.id &&
                          styles.modalOptionTextSelected,
                      ]}
                    >
                      {m.monthName} ({m.label})
                    </Text>
                    {selectedMonthKey === m.id && (
                      <Ionicons name="checkmark" size={18} color="#075246" />
                    )}
                  </TouchableOpacity>
                ))}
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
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
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  budgetText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  usedBadge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  usedBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: 0.3,
  },
  // Side-by-side metric tiles
  metricTilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  metricTile: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  metricTileTeal: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  metricTileLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  metricTileLabelTeal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#075246',
    marginBottom: 4,
  },
  metricTileAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  metricTileAmountTeal: {
    fontSize: 24,
    fontWeight: '800',
    color: '#075246',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  metricMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metricMetaText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  metricMetaTextTeal: {
    fontSize: 11.5,
    color: '#075246',
    fontWeight: '600',
  },
  // Progress Bar
  progressBarTrack: {
    height: 7,
    backgroundColor: '#EEF2FF',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#075246',
    borderRadius: 4,
  },
  progressFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressFooterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  progressFooterMid: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#075246',
  },
  // Pacing Banner
  pacingBanner: {
    backgroundColor: '#F5F3FF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 12,
  },
  piggyCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacingTextWrapper: {
    flex: 1,
  },
  pacingTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  pacingSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  // Section Headers
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionCount: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  sectionAvgBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#075246',
    letterSpacing: 0.3,
  },
  // Categories Card
  categoriesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  categoryRowItem: {
    paddingVertical: 10,
  },
  categoryItemSeparator: {
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  categoryRowSelected: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 6,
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
  categoryInfoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryPercent: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  categoryBarTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Days Card
  daysCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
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
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  dayTagText: {
    fontSize: 11.5,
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
    fontSize: 11,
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
    fontSize: 16.5,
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