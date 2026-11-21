import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UserState {
  uid: string;
  fullName: string;
  collegeName: string;
  email: string;
  photoURL: string;
  isAuthenticated: boolean;
}

const initialState: UserState = {
  uid: '',
  fullName: '',
  collegeName: '',
  email: '',
  photoURL: '',
  isAuthenticated: false,
};

export const UserSlice = createSlice({
  name: 'User',
  initialState,
  reducers: {
    setUsername: (state, action: PayloadAction<string>) => {
      state.fullName = action.payload.trim();
    },
    setUserProfile: (
      state,
      action: PayloadAction<{
        uid?: string;
        fullName: string;
        collegeName?: string;
        email: string;
        photoURL?: string;
      }>
    ) => {
      if (action.payload.uid !== undefined) {
        state.uid = action.payload.uid;
      }
      state.fullName = action.payload.fullName;
      if (action.payload.collegeName !== undefined) {
        state.collegeName = action.payload.collegeName;
      }
      state.email = action.payload.email;
      if (action.payload.photoURL !== undefined) {
        state.photoURL = action.payload.photoURL;
      }
      state.isAuthenticated = true;
    },
    clearUser: () => initialState,
  },
});

export const { setUsername, setUserProfile, clearUser } = UserSlice.actions;
export default UserSlice.reducer;
