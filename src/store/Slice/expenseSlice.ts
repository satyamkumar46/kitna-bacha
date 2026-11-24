// src/store/slices/expenseSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ExpenseCategory =
    | 'Food & Dining'
    | 'Transport'
    | 'Shopping'
    | 'Entertainment'
    | 'Bills & Utilities'
    | 'Health'
    | 'Other';

export interface ExpenseItem {
    id: string;
    title: string;
    amount: number;
    category: ExpenseCategory;
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'NetBanking';
    date: string; // ISO string for persistence serialization
    notes?: string;
}

export interface ExpenseState {
    transactions: ExpenseItem[];
}

const initialState: ExpenseState = {
    transactions: [],
};

export const expenseSlice = createSlice({
    name: 'expenses',
    initialState,
    reducers: {
        addExpense: (state, action: PayloadAction<ExpenseItem>) => {
            state.transactions.unshift(action.payload);
        },
        removeExpense: (state, action: PayloadAction<string>) => {
            state.transactions = state.transactions.filter(item => item.id !== action.payload);
        },
        updateExpense: (state, action: PayloadAction<ExpenseItem>) => {
            const index = state.transactions.findIndex(item => item.id === action.payload.id);
            if (index !== -1) {
                state.transactions[index] = action.payload;
            }
        },
        hydrateExpenses: (state, action: PayloadAction<ExpenseState>) => {
            state.transactions = Array.isArray(action.payload.transactions)
                ? action.payload.transactions
                : [];
        },
        clearAllExpenses: (state) => {
            state.transactions = [];
        },
    },
});

export const { addExpense, removeExpense, updateExpense, hydrateExpenses, clearAllExpenses } = expenseSlice.actions;
export default expenseSlice.reducer;
