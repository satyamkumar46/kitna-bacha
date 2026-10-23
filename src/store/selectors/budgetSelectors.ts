// src/store/selectors/budgetSelectors.ts
import { createSelector } from '@reduxjs/toolkit';
import { RootState } from '../index';

export const selectMonthlyAllowance = (state: RootState) => state.budget.monthlyAllowance;
export const selectTransactions = (state: RootState) => state.expenses.transactions;

// Total spent this month
export const selectTotalMonthExpense = createSelector(
    [selectTransactions],
    (transactions) => {
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        return transactions
            .filter((item: any) => {
                const itemDate = new Date(item.date);
                return itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear;
            })
            .reduce((sum: number, item: { amount: number }) => sum + item.amount, 0);
    }
);

// "Kitna Bacha" (Remaining balance)
export const selectRemainingBudget = createSelector(
    [selectMonthlyAllowance, selectTotalMonthExpense],
    (allowance, spent) => Math.max(0, allowance - spent)
);

// Dynamic Daily Safe-to-Spend limit
export const selectDailyBurnLimit = createSelector(
    [selectRemainingBudget],
    (remaining) => {
        const today = new Date();
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        const daysLeft = Math.max(1, daysInMonth - today.getDate() + 1);
        return Math.round(remaining / daysLeft);
    }
);
