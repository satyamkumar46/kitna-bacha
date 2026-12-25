
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import {
    createExpense,
    deleteExpense,
    fetchExpenses,
    updateExpense,
} from '../../services/expenseService';

import type {
    CreateExpensePayload,
    ExpenseFilters,
    ExpensePagination,
    UpdateExpensePayload,
} from '../../services/expenseService';

// ----------------------------------
// Types
// ----------------------------------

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
    date: string;
    notes?: string;
    source?: 'MANUAL' | 'SHARE_INTENT';
    transactionId?: string;
}

export interface ExpenseState {
    transactions: ExpenseItem[];
    pagination: ExpensePagination | null;
    loading: boolean;
    error: string | null;
}

const initialState: ExpenseState = {
    transactions: [],
    pagination: null,
    loading: false,
    error: null,
};

// ----------------------------------
// Async Thunks
// ----------------------------------

// Fetch expenses from backend
export const fetchExpensesThunk = createAsyncThunk<
    Awaited<ReturnType<typeof fetchExpenses>>,
    ExpenseFilters | undefined,
    { rejectValue: string }
>(
    'expenses/fetchExpenses',
    async (filters, { rejectWithValue }) => {
        try {
            return await fetchExpenses(filters);
        } catch (error) {
            return rejectWithValue(
                error instanceof Error ? error.message : 'Failed to fetch expenses'
            );
        }
    }
);

// Create expense in backend
export const createExpenseThunk = createAsyncThunk<
    ExpenseItem,
    CreateExpensePayload,
    { rejectValue: string }
>(
    'expenses/createExpense',
    async (payload, { rejectWithValue }) => {
        try {
            return await createExpense(payload);
        } catch (error) {
            return rejectWithValue(
                error instanceof Error ? error.message : 'Failed to create expense'
            );
        }
    }
);

// Update expense in backend
export const updateExpenseThunk = createAsyncThunk<
    ExpenseItem,
    { id: string; payload: UpdateExpensePayload },
    { rejectValue: string }
>(
    'expenses/updateExpense',
    async ({ id, payload }, { rejectWithValue }) => {
        try {
            return await updateExpense(id, payload);
        } catch (error) {
            return rejectWithValue(
                error instanceof Error ? error.message : 'Failed to update expense'
            );
        }
    }
);

// Delete expense from backend
export const deleteExpenseThunk = createAsyncThunk<
    string,
    string,
    { rejectValue: string }
>(
    'expenses/deleteExpense',
    async (id, { rejectWithValue }) => {
        try {
            await deleteExpense(id);
            return id;
        } catch (error) {
            return rejectWithValue(
                error instanceof Error ? error.message : 'Failed to delete expense'
            );
        }
    }
);

// ----------------------------------
// Redux Slice
// ----------------------------------

export const expenseSlice = createSlice({
    name: 'expenses',
    initialState,

    reducers: {
        // Clear expenses when user logs out
        clearAllExpenses: (state) => {
            state.transactions = [];
            state.pagination = null;
            state.loading = false;
            state.error = null;
        },

        // Clear error manually
        clearExpenseError: (state) => {
            state.error = null;
        },

        // Optional: hydrate persisted expenses
        hydrateExpenses: (
            state,
            action: PayloadAction<ExpenseItem[]>
        ) => {
            state.transactions = action.payload;
        },
    },

    extraReducers: (builder) => {
        builder

            // FETCH EXPENSES
            .addCase(fetchExpensesThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchExpensesThunk.fulfilled, (state, action) => {
                state.loading = false;

                const { expenses, pagination } = action.payload;

                state.transactions = expenses;
                state.pagination = pagination;
            })
            .addCase(fetchExpensesThunk.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || 'Unable to fetch expenses';
            })

            // CREATE EXPENSE
            .addCase(createExpenseThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createExpenseThunk.fulfilled, (state, action) => {
                state.loading = false;

                // Prevent duplicate insertion
                const exists = state.transactions.some(
                    item => item.id === action.payload.id
                );

                if (!exists) {
                    state.transactions.unshift(action.payload);
                }

                if (state.pagination) {
                    state.pagination.total += 1;
                }
            })
            .addCase(createExpenseThunk.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || 'Unable to create expense';
            })

            // UPDATE EXPENSE
            .addCase(updateExpenseThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateExpenseThunk.fulfilled, (state, action) => {
                state.loading = false;

                const index = state.transactions.findIndex(
                    item => item.id === action.payload.id
                );

                if (index !== -1) {
                    state.transactions[index] = action.payload;
                }
            })
            .addCase(updateExpenseThunk.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || 'Unable to update expense';
            })

            // DELETE EXPENSE
            .addCase(deleteExpenseThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteExpenseThunk.fulfilled, (state, action) => {
                state.loading = false;

                state.transactions = state.transactions.filter(
                    item => item.id !== action.payload
                );

                if (state.pagination) {
                    state.pagination.total = Math.max(
                        0,
                        state.pagination.total - 1
                    );
                }
            })
            .addCase(deleteExpenseThunk.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || 'Unable to delete expense';
            });
    },
});

export const {
    clearAllExpenses,
    clearExpenseError,
    hydrateExpenses,
} = expenseSlice.actions;

export default expenseSlice.reducer;
