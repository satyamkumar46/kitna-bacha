import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BudgetSlice } from '@/store/Slice/budgetSlice';
import type { ExpenseState } from '@/store/Slice/expenseSlice';

export interface UserPersistedData {
  profile: {
    collegeName: string;
  };
  budget: BudgetSlice;
  expenses: ExpenseState;
}

const STORAGE_PREFIX = 'kitnabacha_user_';

export function getUserStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}${uid}`;
}

export async function loadUserData(uid: string): Promise<UserPersistedData | null> {
  if (!uid) return null;
  try {
    const raw = await AsyncStorage.getItem(getUserStorageKey(uid));
    if (!raw) return null;
    return JSON.parse(raw) as UserPersistedData;
  } catch (error) {
    console.warn('Failed to load user AsyncStorage data:', error);
    return null;
  }
}

export async function saveUserData(uid: string, data: UserPersistedData): Promise<void> {
  if (!uid) return;
  try {
    await AsyncStorage.setItem(getUserStorageKey(uid), JSON.stringify(data));
  } catch (error) {
    console.warn('Failed to save user AsyncStorage data:', error);
  }
}

export async function clearUserData(uid: string): Promise<void> {
  if (!uid) return;
  try {
    await AsyncStorage.removeItem(getUserStorageKey(uid));
  } catch (error) {
    console.warn('Failed to clear user AsyncStorage data:', error);
  }
}
