import { apiPut } from "./apiClient";

export const updateBudget = async (amount: number) => {
    return apiPut("/budget", {
        monthlyAllowance: amount,
        savingsTarget: 0,
        currency: "₹",
        cycleStartDay: 1,
        isSetupCompleted: true,
    });
};