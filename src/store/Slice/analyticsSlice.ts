
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    DashboardAnalytics,
    fetchDashboardAnalytics,
} from "../../services/analyticsService";

interface AnalyticsState {
    dashboard: DashboardAnalytics | null;
    loading: boolean;
    error: string | null;
}

const initialState: AnalyticsState = {
    dashboard: null,
    loading: false,
    error: null,
};

export const fetchDashboardAnalyticsThunk = createAsyncThunk<
    DashboardAnalytics,
    { month?: number; year?: number } | undefined,
    { rejectValue: string }
>(
    "analytics/fetchDashboard",
    async (params, { rejectWithValue }) => {
        try {
            console.log("Fetching dashboard analytics...");

            const result = await fetchDashboardAnalytics(
                params?.month,
                params?.year
            );

            console.log("Dashboard API result:", result);

            return result;
        } catch (error) {
            console.log("Dashboard API error:", error);

            return rejectWithValue(
                error instanceof Error
                    ? error.message
                    : "Failed to fetch dashboard analytics"
            );
        }
    }
);

const analyticsSlice = createSlice({
    name: "analytics",
    initialState,
    reducers: {
        clearAnalytics: (state) => {
            state.dashboard = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchDashboardAnalyticsThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(
                fetchDashboardAnalyticsThunk.fulfilled,
                (state, action) => {
                    state.loading = false;
                    state.dashboard = action.payload;
                    state.error = null;
                }
            )
            .addCase(
                fetchDashboardAnalyticsThunk.rejected,
                (state, action) => {
                    state.loading = false;
                    state.error =
                        action.payload ?? "Something went wrong";
                }
            );
    },
});

export const { clearAnalytics } = analyticsSlice.actions;

export default analyticsSlice.reducer;
