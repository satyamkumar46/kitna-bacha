import {
  calculateCategoryBreakdown,
  calculateMonthStats,
} from '@/services/calculations/calculation';
import type { ExpenseItem } from '@/store/Slice/expenseSlice';

export interface StatTile {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface BreakdownRow {
  label: string;
  amount: string;
  icon: string;
  iconColor: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  highlightText?: string;
  highlightColor?: 'primary' | 'danger';
  textAfterHighlight?: string;
  timestamp: string;
  statTiles?: StatTile[];
  breakdownRows?: BreakdownRow[];
  tips?: string[];
}

export interface BudgetContextData {
  firstName: string;
  monthlyAllowance: number;
  savingsTarget: number;
  currency: string;
  transactions: ExpenseItem[];
}

export function formatChatTime(date = new Date()): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function getCategoryRowStyle(category: string): { icon: string; color: string } {
  switch (category) {
    case 'Food & Dining':
      return { icon: 'silverware-fork-knife', color: '#991B1B' };
    case 'Transport':
      return { icon: 'train', color: '#075246' };
    case 'Shopping':
      return { icon: 'shopping-outline', color: '#B45309' };
    case 'Entertainment':
      return { icon: 'gamepad-variant-outline', color: '#7C3AED' };
    case 'Bills & Utilities':
      return { icon: 'lightning-bolt-outline', color: '#2563EB' };
    case 'Health':
      return { icon: 'medical-bag', color: '#DC2626' };
    default:
      return { icon: 'shape-outline', color: '#475569' };
  }
}

/**
 * Generates a structured AI chat reply backed by the user's real Redux budget & expenses.
 * If EXPO_PUBLIC_GEMINI_API_KEY is present in .env, enriches open-ended queries via Gemini API.
 */
export async function generateAIChatReply(
  query: string,
  ctx: BudgetContextData
): Promise<ChatMessage> {
  const { firstName, monthlyAllowance, savingsTarget, currency, transactions } = ctx;
  const stats = calculateMonthStats(monthlyAllowance, savingsTarget, transactions);
  const now = new Date();
  const shortMonth = now.toLocaleDateString('en-US', { month: 'short' });
  const fullMonth = now.toLocaleDateString('en-US', { month: 'long' });
  const lower = query.toLowerCase();

  // 1. Budget status / monthly pace query
  if (
    lower.includes('budget') ||
    lower.includes('doing') ||
    lower.includes('status') ||
    lower.includes('left') ||
    lower.includes('pace') ||
    lower.includes('month')
  ) {
    const remainingStr = `${currency}${stats.totalLeftThisMonth.toLocaleString('en-IN')}`;
    const onTrack = stats.totalLeftThisMonth > 0;
    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      text: onTrack
        ? `You're right on track, ${firstName}. You have `
        : `Heads up, ${firstName} — you've crossed your monthly limit with `,
      highlightText: remainingStr,
      highlightColor: onTrack ? 'primary' : 'danger',
      textAfterHighlight: ` left for the next ${stats.daysRemaining} days.`,
      timestamp: formatChatTime(),
      statTiles: [
        {
          label: `Spent (${shortMonth})`,
          value: `${currency}${stats.totalSpentThisMonth.toLocaleString('en-IN')}`,
        },
        {
          label: 'Daily pace',
          value: `${currency}${stats.dailyLimit.toLocaleString('en-IN')}/day`,
          highlight: true,
        },
      ],
    };
  }

  // 2. Analyze today's spending / category breakdown
  if (
    lower.includes('analyze') ||
    lower.includes('today') ||
    lower.includes('spending') ||
    lower.includes('breakdown') ||
    lower.includes('category')
  ) {
    const todayTx = transactions.filter((t) => {
      const d = new Date(t.date);
      return (
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    });

    const sourceTx = todayTx.length > 0 ? todayTx : transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const isToday = todayTx.length > 0;
    const totalForScope = isToday ? stats.todaySpent : stats.totalSpentThisMonth;
    const limitForScope = isToday ? stats.dailyLimit : stats.effectiveBudget;
    const pct = limitForScope > 0 ? Math.round((totalForScope / limitForScope) * 100) : 0;

    const breakdown = calculateCategoryBreakdown(sourceTx);
    const rows: BreakdownRow[] = breakdown.slice(0, 4).map((cat) => {
      const style = getCategoryRowStyle(cat.category);
      return {
        label: cat.category,
        amount: `${currency}${cat.amount.toLocaleString('en-IN')}`,
        icon: style.icon,
        iconColor: style.color,
      };
    });

    if (rows.length === 0) {
      return {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: `No expenses logged yet for ${fullMonth}, ${firstName}! Your safe daily spend is `,
        highlightText: `${currency}${stats.dailyLimit.toLocaleString('en-IN')}/day`,
        highlightColor: 'primary',
        textAfterHighlight: '.',
        timestamp: formatChatTime(),
      };
    }

    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      text: isToday ? `Today's spend is ` : `${fullMonth} spend is `,
      highlightText: `${currency}${totalForScope.toLocaleString('en-IN')}`,
      highlightColor: pct > 80 ? 'danger' : 'primary',
      textAfterHighlight:
        limitForScope > 0
          ? ` (${pct}% of ${currency}${limitForScope.toLocaleString('en-IN')} limit):`
          : ':',
      timestamp: formatChatTime(),
      breakdownRows: rows,
    };
  }

  // 3. How can I save more?
  if (lower.includes('save') || lower.includes('tip') || lower.includes('cut') || lower.includes('advice')) {
    const monthTx = transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const breakdown = calculateCategoryBreakdown(monthTx);
    const topCat = breakdown[0];
    const savePerDay = Math.max(20, Math.round(stats.dailyLimit * 0.15));
    const projectedSave = savePerDay * stats.daysRemaining;

    const tips = [
      topCat
        ? `Your biggest spend is ${topCat.category} (${currency}${topCat.amount.toLocaleString('en-IN')}). Trimming 15% here saves ~${currency}${Math.round(topCat.amount * 0.15).toLocaleString('en-IN')}.`
        : 'Log small canteen/UPI expenses right away — micro-spends add up fastest.',
      `Cap daily discretionary spend at ${currency}${Math.max(0, stats.dailyLimit - savePerDay).toLocaleString('en-IN')} to pocket an extra ${currency}${projectedSave.toLocaleString('en-IN')} by month-end.`,
      'Use the Split with Roomies option in Add Expense so shared bills never skew your personal limit.',
    ];

    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      text: `Here's how you can save an extra `,
      highlightText: `${currency}${projectedSave.toLocaleString('en-IN')}`,
      highlightColor: 'primary',
      textAfterHighlight: ` over the remaining ${stats.daysRemaining} days:`,
      timestamp: formatChatTime(),
      tips,
    };
  }

  // 4. Optional live Gemini API call if user adds EXPO_PUBLIC_GEMINI_API_KEY in .env
  const geminiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `You are Kitna Bacha AI, a friendly, concise student pocket-money assistant.
User: ${firstName}
Currency: ${currency}
Monthly allowance: ${currency}${monthlyAllowance}
Spent this month (${fullMonth}): ${currency}${stats.totalSpentThisMonth}
Remaining this month: ${currency}${stats.totalLeftThisMonth}
Safe daily limit: ${currency}${stats.dailyLimit}/day
Spent today: ${currency}${stats.todaySpent}
Days remaining: ${stats.daysRemaining}

Reply concisely in 2-3 short sentences to: "${query}"`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const replyText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (replyText) {
          return {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            text: replyText,
            timestamp: formatChatTime(),
          };
        }
      }
    } catch {
      // Fall back cleanly to local budget summary
    }
  }

  // 5. Smart local fallback
  return {
    id: `ai-${Date.now()}`,
    role: 'assistant',
    text: `Right now you have `,
    highlightText: `${currency}${stats.totalLeftThisMonth.toLocaleString('en-IN')}`,
    highlightColor: stats.totalLeftThisMonth > 0 ? 'primary' : 'danger',
    textAfterHighlight: ` remaining for ${stats.daysRemaining} days (${currency}${stats.dailyLimit.toLocaleString('en-IN')}/day safe limit). Try asking "Analyze my spending today" or "How can I save more?"!`,
    timestamp: formatChatTime(),
  };
}
