import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface UserState {
    fullName: string;
    collegeName: string;
    email: string;
}

const initialState: UserState = {

    fullName: "",
    collegeName: "",
    email: "",
}

export const UserSlice = createSlice({
    name: "User",
    initialState,
    reducers: {
        setUsername: (state, action: PayloadAction<string>) => {
            state.fullName = action.payload.trim();
        },
        setUserProfile: (
            state,
            action: PayloadAction<{ fullName: string; collegeName: string; email: string; }>) => {
            state.fullName = action.payload.fullName;
            state.collegeName = action.payload.collegeName;
            state.email = action.payload.email;
        },
    },
});

export const { setUsername, setUserProfile } = UserSlice.actions;
export default UserSlice.reducer;