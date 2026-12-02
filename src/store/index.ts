import { loadUserData, saveUserData } from '@/services/userStorage';
import { combineReducers, configureStore, Middleware } from '@reduxjs/toolkit';
import analyticsReducer from "./Slice/analyticsSlice";
import budgetReducer, { hydrateBudget, resetBudget } from './Slice/budgetSlice';
import expenseReducer, { clearAllExpenses, fetchExpensesThunk } from './Slice/expenseSlice';
import userReducer, { clearUser, setUserProfile } from './Slice/userSlice';

const rootReducer = combineReducers({
  user: userReducer,
  budget: budgetReducer,
  expenses: expenseReducer,
  analytics: analyticsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

// Actions that mutate persisted user data and should trigger a save to kitnabacha_user_<uid>
const PERSIST_TRIGGER_PREFIXES = [
  'budget/',
  'User/setUserProfile',
  'User/setUsername'
];
const SKIP_PERSIST_ACTIONS = new Set([
  'budget/hydrateBudget',
  'budget/resetBudget',
  'expenses/hydrateExpenses',
  'expenses/clearAllExpenses',
  'User/clearUser',
]);

let isHydratingSession = false;

const userStorageMiddleware: Middleware<object, RootState> =
  (storeApi) => (next) => (action) => {
    const result = next(action);

    if (isHydratingSession) {
      return result;
    }

    const actionType = (action as { type?: string })?.type;
    if (!actionType || SKIP_PERSIST_ACTIONS.has(actionType)) {
      return result;
    }

    const shouldPersist = PERSIST_TRIGGER_PREFIXES.some((prefix) =>
      actionType.startsWith(prefix)
    );

    if (shouldPersist) {
      const state = storeApi.getState();
      const uid = state.user.uid;
      if (uid) {
        void saveUserData(uid, {
          profile: {
            collegeName: state.user.collegeName,
          },
          budget: state.budget,
          expenses: state.expenses,
        });
      }
    }

    return result;
  };

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(userStorageMiddleware),
});

export type AppDispatch = typeof store.dispatch;

/**
 * Loads user-specific data from AsyncStorage (`kitnabacha_user_<uid>`) into Redux.
 * Returns whether the user has already completed initial budget setup.
 */

export async function hydrateUserSession(params: {
  uid: string;
  fullName: string;
  email: string;
  collegeName?: string;
  photoURL?: string;
}): Promise<boolean> {
  isHydratingSession = true;

  try {
    const saved = await loadUserData(params.uid);

    const resolvedCollege =
      params.collegeName?.trim() ||
      saved?.profile?.collegeName ||
      '';

    // Initialize user profile
    store.dispatch(
      setUserProfile({
        uid: params.uid,
        fullName: params.fullName,
        collegeName: resolvedCollege,
        email: params.email,
        photoURL: params.photoURL || '',
      })
    );

    // Restore local budget temporarily
    if (saved?.budget) {
      store.dispatch(hydrateBudget(saved.budget));
    } else {
      store.dispatch(resetBudget());
    }

    // Clear old expenses
    store.dispatch(clearAllExpenses());

    // Fetch expenses from MongoDB
    const expenseResult = await store.dispatch(
      fetchExpensesThunk({
        page: 1,
        limit: 10,
      })
    );

    if (fetchExpensesThunk.rejected.match(expenseResult)) {
      console.error(
        'Expense loading failed:',
        expenseResult.payload || expenseResult.error.message
      );
    }

    // Save updated college name if necessary
    if (
      params.collegeName?.trim() &&
      params.collegeName.trim() !== saved?.profile?.collegeName
    ) {
      const state = store.getState();

      await saveUserData(params.uid, {
        profile: {
          collegeName: resolvedCollege,
        },
        budget: state.budget,
        expenses: state.expenses,
      });
    }

    return Boolean(saved?.budget?.isSetupCompleted);
  } finally {
    isHydratingSession = false;
  }
}


/**
 * Clears in-memory Redux state on sign-out without deleting the user's saved AsyncStorage data,
 * so other users on the same device start fresh and this user's data is restored when they return.
 */
export function clearActiveSession(): void {
  isHydratingSession = true;
  try {
    store.dispatch(clearUser());
    store.dispatch(resetBudget());
    store.dispatch(clearAllExpenses());
  } finally {
    isHydratingSession = false;
  }
}
