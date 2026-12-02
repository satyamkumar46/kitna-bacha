
import { apiGet } from "./apiClient";

export interface DashboardAnalytics {
    month: number;
    year: number;

    totalIncome: number;
    totalExpenses: number;
    totalSavings: number;
    savingsRate: number;

    totalBudget: number | null;
    remainingBudget: number | null;

    totalTransactions: number;

    todaySpent: number;
    todayTransactions: number;

    monthlySpent: number;
    monthlyTransactions: number;

    monthlyAllowance: number;
    savingsTarget: number;
    effectiveBudget: number | null;

    totalLeftThisMonth: number | null;
    dailyLimit: number | null;
    todayRemaining: number | null;
    daysRemaining: number | null;
}

export const fetchDashboardAnalytics = async (
    month?: number,
    year?: number
): Promise<DashboardAnalytics> => {
    let endpoint = "/analytics/dashboard";

    if (month !== undefined && year !== undefined) {
        endpoint += `?month=${month}&year=${year}`;
    }

    // apiGet already extracts response.data
    const response = await apiGet<DashboardAnalytics>(endpoint);

    console.log("Dashboard analytics received:", response);

    return response;
};
