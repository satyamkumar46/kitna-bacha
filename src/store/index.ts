import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

import userReducer from './Slice/userSlice';
import budgetReducer from './Slice/budgetSlice';
import expenseReducer from './Slice/expenseSlice';

const rootReducer = combineReducers({
  user: userReducer,
  budget: budgetReducer,
  expenses: expenseReducer,
});

const persistConfig = {
  key: 'kitnabacha_root',
  version: 1,
  storage: AsyncStorage,
  whitelist: ['user', 'budget', 'expenses'],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;