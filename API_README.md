# Kitna Bacha — API & Services Reference

This document describes all backend integrations, service APIs, local persistence helpers, Redux session helpers, and calculation utilities used in **Kitna Bacha**.

---

## 1. Environment Configuration

All client-side Firebase and Google Sign-In credentials are loaded from `.env` using Expo's `EXPO_PUBLIC_` prefix:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_web_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_web_app_id
EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID=your_oauth_web_client_id.apps.googleusercontent.com
```

> After updating `.env`, restart Metro with `npx expo start -c` so the new environment variables are bundled.

---

## 2. Firebase Initialization

**File:** `src/services/firebase.ts`

Initializes the Firebase App, persistent Auth, Firestore, and native Google Sign-In.

| Export | Type | Description |
| --- | --- | --- |
| `default` (`app`) | `FirebaseApp` | Singleton Firebase app instance (`getApps().length ? getApp() : initializeApp(...)`). |
| `auth` | `Auth` | Firebase Auth initialized with `getReactNativePersistence(AsyncStorage)` on iOS/Android (falls back to `getAuth(app)` on Web/Fast Refresh). |
| `db` | `Firestore` | Firestore initialized with `experimentalForceLongPolling: true` on native platforms for stable React Native connectivity. |

Also calls `GoogleSignin.configure({ webClientId, offlineAccess: false })`.

---

## 3. Authentication Service

**File:** `src/services/authService.ts`

Wraps Firebase Auth and `@react-native-google-signin/google-signin` with normalized error messages.

### Functions

#### `signUpWithEmail(params)`
Creates a new Firebase Auth account and sets the user's `displayName`.
- **Parameters:** `{ email: string; password: string; fullName: string }`
- **Returns:** `Promise<User>`
- **Throws:** `Error` with user-friendly message from `getAuthErrorMessage`.

#### `signInWithEmail(email, password)`
Signs in an existing user with email and password.
- **Parameters:** `email: string`, `password: string`
- **Returns:** `Promise<User>`
- **Throws:** `Error` with user-friendly message.

#### `googleSignin()`
Runs the native Google Sign-In flow (checking Google Play Services on Android), exchanges the Google `idToken` for a Firebase credential, and signs in with `signInWithCredential`.
- **Returns:** `Promise<User>`
- **Throws:** `Error` (handles cancellation, in-progress, Play Services unavailable, or missing `idToken`).

#### `resetPassword(email)`
Sends a Firebase password reset email.
- **Parameters:** `email: string`
- **Returns:** `Promise<void>`

#### `signOutUser()`
Signs the user out of Firebase Auth and native Google Sign-In.
- **Returns:** `Promise<void>`

#### `subscribeToAuthChanges(callback)`
Subscribes to Firebase `onAuthStateChanged`.
- **Parameters:** `callback: (user: User | null) => void`
- **Returns:** `Unsubscribe`

#### `getAuthErrorMessage(error)`
Maps Firebase error codes to user-facing messages:

| Firebase Code | Mapped Message |
| --- | --- |
| `auth/invalid-email` | Please enter a valid email address. |
| `auth/user-disabled` | This account has been disabled. |
| `auth/user-not-found`, `auth/wrong-password`, `auth/invalid-credential` | Invalid email or password. |
| `auth/email-already-in-use` | An account with this email already exists. |
| `auth/weak-password` | Password should be at least 6 characters. |
| `auth/too-many-requests` | Too many attempts. Please try again later. |
| `auth/network-request-failed` | Network error. Please check your internet connection. |
| `auth/operation-not-allowed` | This sign-in method is not enabled in Firebase Console. |

---

## 4. Firestore User Service

**File:** `src/services/userService.ts`

### `createUserProfile(userData)`
Creates or merges a user profile document in Cloud Firestore at `users/{uid}`.

- **Collection Path:** `users/{uid}`
- **Parameters:**
  ```ts
  interface UserProfile {
    uid: string;
    fullName: string;
    email: string;
    collegeName?: string;
    photoURL?: string;
  }
  ```
- **Document Payload (`merge: true`):**
  ```json
  {
    "uid": "string",
    "fullName": "string",
    "email": "string",
    "collegeName": "string",
    "photoURL": "string",
    "updatedAt": "serverTimestamp()"
  }
  ```
- **Returns:** `Promise<void>`

### `testFirestore()` (`src/services/firestoreTest.ts`)
Diagnostic helper that writes a test document to `users/{uid}/test` for the currently authenticated user.

---

## 5. User-Scoped Local Storage

**File:** `src/services/userStorage.ts`

Stores each signed-in user's local budget, expenses, and profile metadata under an isolated AsyncStorage key (`kitnabacha_user_<uid>`), preventing data bleed across accounts on the same device.

| Function | Signature | Description |
| --- | --- | --- |
| `getUserStorageKey` | `(uid: string) => string` | Returns `kitnabacha_user_${uid}`. |
| `loadUserData` | `(uid: string) => Promise<UserPersistedData \| null>` | Reads and parses the user's saved data. |
| `saveUserData` | `(uid: string, data: UserPersistedData) => Promise<void>` | Serializes and persists `{ profile, budget, expenses }`. |
| `clearUserData` | `(uid: string) => Promise<void>` | Deletes the user's AsyncStorage entry. |

### `UserPersistedData` Schema
```ts
export interface UserPersistedData {
  profile: {
    collegeName: string;
  };
  budget: BudgetSlice;
  expenses: ExpenseState;
}
```

---

## 6. Redux Store & Session API

**File:** `src/store/index.ts`

### Session Lifecycle Helpers
- **`hydrateUserSession(params)`**
  - Loads `kitnabacha_user_<uid>` from AsyncStorage into Redux (`user`, `budget`, `expenses` slices).
  - Returns `Promise<boolean>` indicating whether `budget.isSetupCompleted` is `true` (used to route to `MainTabs` vs. `Setup`).
- **`clearActiveSession()`**
  - Clears in-memory Redux state (`clearUser`, `resetBudget`, `clearAllExpenses`) on sign-out without erasing the user's persisted AsyncStorage record.

### Slices & Actions

| Slice | File | Key Actions |
| --- | --- | --- |
| `user` | `src/store/Slice/userSlice.ts` | `setUsername`, `setUserProfile`, `clearUser` |
| `budget` | `src/store/Slice/budgetSlice.ts` | `setMonthlyBudget`, `updateCurrency`, `hydrateBudget`, `resetBudget` |
| `expenses` | `src/store/Slice/expenseSlice.ts` | `addExpense`, `removeExpense`, `updateExpense`, `hydrateExpenses`, `clearAllExpenses` |

### Memoized Selectors (`src/store/selectors/budgetSelectors.ts`)
- `selectMonthlyAllowance(state)`
- `selectTransactions(state)`
- `selectTotalMonthExpense(state)`
- `selectRemainingBudget(state)`
- `selectDailyBurnLimit(state)`

---

## 7. Budget & Expense Calculation Engine

**File:** `src/services/calculations/calculation.ts`

Pure functions powering daily limits, projections, category breakdowns, and recent-day summaries:

| Function | Purpose |
| --- | --- |
| `calculateMonthStats(...)` | Computes `MonthStats` (monthly spend, remaining balance, daily budget, today's spend, days remaining, etc.). |
| `calculateExpenseProjection(...)` | Projects remaining daily/monthly budget impact for a candidate expense amount (`ExpenseProjection`). |
| `calculateCategoryBreakdown(...)` | Groups transactions by `ExpenseCategory` with totals, percentages, and UI metadata (`CATEGORY_CONFIG`). |
| `calculateRecentDaysSummary(...)` | Aggregates recent daily spending totals (`RecentDaySummary[]`). |

---

## 8. Core Data Models

### `ExpenseItem`
```ts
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
  date: string; // ISO 8601 timestamp
  notes?: string;
}
```

### `BudgetSlice`
```ts
export interface BudgetSlice {
  monthlyAllowance: number;
  currency: string;
  cycleStartDay: number;
  isSetupCompleted: boolean;
  savingsTarget: number;
  updatedAt: string; // ISO 8601 timestamp
}
```

### `UserState`
```ts
export interface UserState {
  uid: string;
  fullName: string;
  collegeName: string;
  email: string;
  photoURL: string;
  isAuthenticated: boolean;
}
```
