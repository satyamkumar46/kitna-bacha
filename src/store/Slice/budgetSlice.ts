import { createSlice, PayloadAction } from "@reduxjs/toolkit";



export interface BudgetSlice {

    monthlyAllowance: number;
    currency: string;
    cycleStartDay: number;
    isSetupCompleted: boolean;
    savingsTarget: number;
    updatedAt: string;
}

export const initialState: BudgetSlice = {
    monthlyAllowance: 0,
    currency: '₹',
    cycleStartDay: 1,
    isSetupCompleted: false,
    savingsTarget: 0,
    updatedAt: new Date().toISOString(),
}

export const budgetSlice = createSlice({
    name: 'budget',
    initialState,
    reducers: {
        setMonthlyBudget: (
            state,
            action: PayloadAction<{
                monthlyAllowance: number,
                savingsTarget?: number,
                cycleStartDay?: number,
                currency?: string

            }>
        ) => {
            state.monthlyAllowance = action.payload.monthlyAllowance;

            if (action.payload.savingsTarget !== undefined) {
                state.savingsTarget = action.payload.savingsTarget;
            }

            if (action.payload.cycleStartDay !== undefined) {
                state.cycleStartDay = action.payload.cycleStartDay;
            }

            if (action.payload.currency !== undefined) {
                state.currency = action.payload.currency;
            }
            state.isSetupCompleted = true;
            state.updatedAt = new Date().toISOString();
        },
        updateCurrency: (state, action:
            PayloadAction<string>) => {
            state.currency = action.payload;
        },
        hydrateBudget: (_state, action: PayloadAction<BudgetSlice>) => ({
            ...initialState,
            ...action.payload,
        }),
        resetBudget: () => initialState,
    },
});

export const { setMonthlyBudget, updateCurrency, hydrateBudget, resetBudget } = budgetSlice.actions;
export default budgetSlice.reducer;