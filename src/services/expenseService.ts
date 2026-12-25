
import {
    apiDelete,
    apiGet,
    apiPatch,
    apiPost,
} from './apiClient';

import type {
    ExpenseCategory,
    ExpenseItem,
} from '../store/Slice/expenseSlice';

// ----------------------------------
// Types
// ----------------------------------

export interface CreateExpensePayload {
    title: string;
    amount: number;
    category: ExpenseCategory;
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'NetBanking';
    date: string;
    notes?: string;
    source?: 'MANUAL' | 'SHARE_INTENT';
    transactionId?: string;
}

export type UpdateExpensePayload = Partial<CreateExpensePayload>;

export interface ExpenseFilters {
    page?: number;
    limit?: number;
    category?: string;
    startDate?: string;
    endDate?: string;
}

export interface ExpensePagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface ExpenseListResponse {
    expenses: ExpenseItem[];
    pagination: ExpensePagination;
}

// Backend MongoDB document
interface BackendExpense {
    _id: string;
    title: string;
    amount: number;
    category: string;
    paymentMethod?: string;
    paymentMode?: string;
    date: string;
    notes?: string;
    description?: string;
    source?: 'MANUAL' | 'SHARE_INTENT';
    transactionId?: string;
}

interface BackendExpenseList {
    expenses: BackendExpense[];
    pagination: ExpensePagination;
}

// ----------------------------------
// Convert backend payment method
// into frontend payment mode
// ----------------------------------

function mapPaymentMode(
    method?: string
): ExpenseItem['paymentMode'] {
    switch (method?.toLowerCase()) {
        case 'upi':
            return 'UPI';

        case 'cash':
            return 'Cash';

        case 'card':
            return 'Card';

        case 'bank':
        case 'netbanking':
            return 'NetBanking';

        default:
            throw new Error(
                `Unsupported payment method received: ${method ?? 'undefined'}`
            );
    }
}

// ----------------------------------
// Convert MongoDB expense into
// frontend ExpenseItem
// ----------------------------------

function normalizeExpense(
    expense: BackendExpense
): ExpenseItem {
    if (!expense._id) {
        throw new Error('Expense response is missing its MongoDB ID.');
    }

    const parsedDate = new Date(expense.date);

    if (Number.isNaN(parsedDate.getTime())) {
        throw new Error('Invalid expense date received from server.');
    }

    return {
        id: expense._id,
        title: expense.title,
        amount: Number(expense.amount),
        category: expense.category as ExpenseCategory,
        paymentMode: mapPaymentMode(
            expense.paymentMode || expense.paymentMethod
        ),
        date: parsedDate.toISOString(),
        notes: expense.notes || expense.description || '',
        ...(expense.source ? { source: expense.source } : {}),
        ...(expense.transactionId ? { transactionId: expense.transactionId } : {}),
    };
}

// ----------------------------------
// GET: Fetch expenses
// GET /api/v1/expenses
// ----------------------------------

export async function fetchExpenses(
    filters: ExpenseFilters = {}
): Promise<ExpenseListResponse> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
            params.append(key, String(value));
        }
    });

    const query = params.toString();

    const result = await apiGet<BackendExpenseList>(
        `/expenses${query ? `?${query}` : ''}`
    );

    if (!result || !Array.isArray(result.expenses)) {
        throw new Error('Invalid expenses response from server.');
    }

    return {
        expenses: result.expenses.map(normalizeExpense),
        pagination: result.pagination,
    };
}

// ----------------------------------
// POST: Create expense
// POST /api/v1/expenses
// ----------------------------------

export async function createExpense(
    payload: CreateExpensePayload
): Promise<ExpenseItem> {
    const result = await apiPost<BackendExpense, CreateExpensePayload>(
        '/expenses',
        payload
    );

    return normalizeExpense(result);
}

// ----------------------------------
// PATCH: Update expense
// PATCH /api/v1/expenses/:id
// ----------------------------------

export async function updateExpense(
    id: string,
    payload: UpdateExpensePayload
): Promise<ExpenseItem> {
    const result = await apiPatch<BackendExpense, UpdateExpensePayload>(
        `/expenses/${id}`,
        payload
    );

    return normalizeExpense(result);
}

// ----------------------------------
// DELETE: Delete expense
// DELETE /api/v1/expenses/:id
// ----------------------------------

export async function deleteExpense(
    id: string
): Promise<void> {
    await apiDelete<null>(`/expenses/${id}`);
}
