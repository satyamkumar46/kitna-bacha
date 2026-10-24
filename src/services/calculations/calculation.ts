import { ExpenseCategory, ExpenseItem } from '@/store/Slice/expenseSlice';

export interface MonthStats {
  effectiveBudget: number;
  totalSpentThisMonth: number;
  totalLeftThisMonth: number;
  daysInMonth: number;
  currentDay: number;
  daysRemaining: number;
  dailyLimit: number;
  todaySpent: number;
  todayRemaining: number;
  todayPercentUsed: number;
}

export interface ExpenseProjection {
  projectedSpent: number;
  projectedRemaining: number;
  isOverLimit: boolean;
  overAmount: number;
  spentPercent: number;
}

export interface CategorySummaryItem {
  id: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  percentage: number;
  itemCount: number;
  icon: string;
  iconFamily: 'Ionicons' | 'MaterialCommunityIcons' | 'Feather';
  iconColor: string;
  iconBg: string;
  barColor: string;
}

export interface RecentDaySummary {
  id: string;
  dateStr: string;
  dayLabel: string;
  subLabel: string;
  tagLabel?: string;
  amount: number;
  isOver: boolean;
  status: 'within_limit' | 'over_limit' | 'super_saver';
  badgeText: string;
  items: string[];
}

export const CATEGORY_CONFIG: Record<
  ExpenseCategory,
  {
    id: string;
    title: string;
    icon: string;
    iconFamily: 'Ionicons' | 'MaterialCommunityIcons' | 'Feather';
    iconColor: string;
    iconBg: string;
    barColor: string;
  }
> = {
  'Food & Dining': {
    id: 'food',
    title: 'Food & Dining',
    icon: 'silverware-fork-knife',
    iconFamily: 'MaterialCommunityIcons',
    iconColor: '#EA580C',
    iconBg: '#FFEDD5',
    barColor: '#EA580C',
  },
  Transport: {
    id: 'transport',
    title: 'Travel & Metro',
    icon: 'bus',
    iconFamily: 'Ionicons',
    iconColor: '#0D9488',
    iconBg: '#CCFBF1',
    barColor: '#075246',
  },
  'Bills & Utilities': {
    id: 'bills',
    title: 'Recharge & Wi-Fi',
    icon: 'cellphone',
    iconFamily: 'MaterialCommunityIcons',
    iconColor: '#4338CA',
    iconBg: '#E0E7FF',
    barColor: '#475569',
  },
  Shopping: {
    id: 'shopping',
    title: 'Shopping & Clothes',
    icon: 'cart-outline',
    iconFamily: 'Ionicons',
    iconColor: '#D97706',
    iconBg: '#FEF3C7',
    barColor: '#D97706',
  },
  Entertainment: {
    id: 'entertainment',
    title: 'Movies & Outing',
    icon: 'game-controller-outline',
    iconFamily: 'Ionicons',
    iconColor: '#9333EA',
    iconBg: '#F3E8FF',
    barColor: '#9333EA',
  },
  Health: {
    id: 'health',
    title: 'Health & Medical',
    icon: 'medkit-outline',
    iconFamily: 'Ionicons',
    iconColor: '#E11D48',
    iconBg: '#FFE4E6',
    barColor: '#E11D48',
  },
  Other: {
    id: 'other',
    title: 'Stationery & Other',
    icon: 'ellipsis-horizontal',
    iconFamily: 'Ionicons',
    iconColor: '#64748B',
    iconBg: '#F1F5F9',
    barColor: '#94A3B8',
  },
};

/**
 * Calculates budget, burn limit, and spend statistics for the given month and today.
 */
export function calculateMonthStats(
  monthlyAllowance: number = 0,
  savingsTarget: number = 0,
  transactions: ExpenseItem[] = [],
  referenceDate: Date = new Date()
): MonthStats {
  const currentMonth = referenceDate.getMonth();
  const currentYear = referenceDate.getFullYear();
  const todayDateStr = referenceDate.toDateString();

  // Days calculations
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const currentDay = referenceDate.getDate();
  const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);

  // Month transactions
  const thisMonthTransactions = transactions.filter((item) => {
    const d = new Date(item.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });
  const totalSpentThisMonth = thisMonthTransactions.reduce((sum, item) => sum + (item.amount || 0), 0);

  // Net effective budget available for spending
  const effectiveBudget = Math.max(0, (monthlyAllowance || 0) - (savingsTarget || 0));
  const totalLeftThisMonth = Math.max(0, effectiveBudget - totalSpentThisMonth);

  // Safe daily spend target
  const dailyLimit =
    daysRemaining > 0 && totalLeftThisMonth > 0
      ? Math.round(totalLeftThisMonth / daysRemaining)
      : monthlyAllowance > 0
      ? Math.round(effectiveBudget / daysInMonth)
      : 500;

  // Today's expenses
  const todayExpenses = transactions.filter((item) => {
    return new Date(item.date).toDateString() === todayDateStr;
  });
  const todaySpent = todayExpenses.reduce((sum, item) => sum + (item.amount || 0), 0);

  const todayRemaining = Math.max(0, dailyLimit - todaySpent);
  const todayPercentUsed = dailyLimit > 0 ? Math.min(100, Math.round((todaySpent / dailyLimit) * 100)) : 0;

  return {
    effectiveBudget,
    totalSpentThisMonth,
    totalLeftThisMonth,
    daysInMonth,
    currentDay,
    daysRemaining,
    dailyLimit,
    todaySpent,
    todayRemaining,
    todayPercentUsed,
  };
}

/**
 * Calculates projected daily budget balance when entering a new expense.
 */
export function calculateExpenseProjection(
  dailyLimit: number,
  todaySpent: number,
  newAmount: number
): ExpenseProjection {
  const safeAmount = Math.max(0, newAmount || 0);
  const projectedSpent = todaySpent + safeAmount;
  const projectedRemaining = dailyLimit - projectedSpent;
  const isOverLimit = projectedRemaining < 0;
  const overAmount = isOverLimit ? Math.abs(projectedRemaining) : 0;
  const spentPercent = dailyLimit > 0 ? Math.min(100, Math.max(0, Math.round((projectedSpent / dailyLimit) * 100))) : 0;

  return {
    projectedSpent,
    projectedRemaining,
    isOverLimit,
    overAmount,
    spentPercent,
  };
}

/**
 * Aggregates month expenses into categorized summaries with percentages.
 */
export function calculateCategoryBreakdown(
  monthTransactions: ExpenseItem[]
): CategorySummaryItem[] {
  const totalSpent = monthTransactions.reduce((sum, item) => sum + (item.amount || 0), 0);
  const categoryTotals: Record<string, { amount: number; count: number }> = {};

  for (const item of monthTransactions) {
    const cat = item.category || 'Other';
    if (!categoryTotals[cat]) {
      categoryTotals[cat] = { amount: 0, count: 0 };
    }
    categoryTotals[cat].amount += item.amount || 0;
    categoryTotals[cat].count += 1;
  }

  const allCategories = Object.keys(CATEGORY_CONFIG) as ExpenseCategory[];

  // Return categories that have spending, sorted descending by amount
  const list: CategorySummaryItem[] = [];

  for (const cat of allCategories) {
    const config = CATEGORY_CONFIG[cat];
    const data = categoryTotals[cat];
    if (data && data.amount > 0) {
      const percentage = totalSpent > 0 ? Math.round((data.amount / totalSpent) * 100) : 0;
      list.push({
        id: config.id,
        category: cat,
        title: config.title,
        amount: data.amount,
        percentage,
        itemCount: data.count,
        icon: config.icon,
        iconFamily: config.iconFamily,
        iconColor: config.iconColor,
        iconBg: config.iconBg,
        barColor: config.barColor,
      });
    }
  }

  // Sort by highest spending first
  list.sort((a, b) => b.amount - a.amount);

  // If no transactions yet, show default categories with 0
  if (list.length === 0) {
    return [
      {
        ...CATEGORY_CONFIG['Food & Dining'],
        category: 'Food & Dining',
        amount: 0,
        percentage: 0,
        itemCount: 0,
      },
      {
        ...CATEGORY_CONFIG.Transport,
        category: 'Transport',
        amount: 0,
        percentage: 0,
        itemCount: 0,
      },
      {
        ...CATEGORY_CONFIG['Bills & Utilities'],
        category: 'Bills & Utilities',
        amount: 0,
        percentage: 0,
        itemCount: 0,
      },
      {
        ...CATEGORY_CONFIG.Other,
        category: 'Other',
        amount: 0,
        percentage: 0,
        itemCount: 0,
      },
    ];
  }

  return list;
}

/**
 * Generates day-by-day activity for the last N days (defaults to 7 days).
 */
export function calculateRecentDaysSummary(
  allTransactions: ExpenseItem[],
  dailySafeTarget: number,
  referenceDate: Date = new Date(),
  numDays: number = 7
): RecentDaySummary[] {
  const result: RecentDaySummary[] = [];

  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < numDays; i++) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() - i);

    const targetDateStr = targetDate.toDateString();
    const dayTransactions = allTransactions.filter(
      (item) => new Date(item.date).toDateString() === targetDateStr
    );

    const amount = dayTransactions.reduce((sum, item) => sum + (item.amount || 0), 0);
    const isToday = i === 0;
    const isYesterday = i === 1;

    let dayLabel = targetDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
    if (isToday) dayLabel = 'Today';
    else if (isYesterday) dayLabel = 'Yesterday';

    const subLabel = targetDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

    // Weekend tag
    const dayOfWeek = targetDate.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const tagLabel = isWeekend && amount > 0 ? 'Weekend' : undefined;

    // Status
    let status: 'within_limit' | 'over_limit' | 'super_saver' = 'within_limit';
    let badgeText = '✓ Within limit';

    if (dailySafeTarget > 0 && amount > dailySafeTarget) {
      status = 'over_limit';
      badgeText = '! Over limit';
    } else if (amount === 0 || (dailySafeTarget > 0 && amount <= dailySafeTarget * 0.5)) {
      status = 'super_saver';
      badgeText = amount === 0 ? '☆ No spend' : '☆ Super saver';
    }

    const items = dayTransactions.map((item) => `${item.title} (₹${item.amount})`);

    result.push({
      id: `day_${targetDate.getTime()}`,
      dateStr: targetDateStr,
      dayLabel,
      subLabel,
      tagLabel,
      amount,
      isOver: status === 'over_limit',
      status,
      badgeText,
      items,
    });
  }

  return result;
}
