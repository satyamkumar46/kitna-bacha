# Kitna Bacha — Folder Structure & Backend API Integration Guide

This document covers the full project folder structure, the REST API endpoints required for backend integration (with request/response contracts), authentication headers, and the existing client-side service layer.

---

## 1. Project Folder Structure

```text
kitna-bacha/
├── App.tsx                                 # Root Providers (Redux, ThemeProvider, AlertProvider, SafeArea, Navigation)
├── index.ts                                # Expo root registration
├── app.json                                # Expo config (bundle IDs, orientation, plugins)
├── package.json                            # Dependencies & scripts
├── .env                                    # EXPO_PUBLIC_* environment variables
├── google-services.json                    # Android Firebase config
├── GoogleService-Info.plist                # iOS Firebase config
├── API_README.md                           # This file
├── assets/
│   └── images/                             # App icons, Google icon, owl-logo.png, splash assets
└── src/
    ├── components/
    │   ├── AlertModal.tsx                  # Global themed Alert Popup (AlertProvider, useAlert, showAlert)
    │   └── OwlFloatingButton.tsx           # Floating owl FAB that opens AIChatScreen
    ├── navigation/
    │   ├── RootNavigator.tsx               # Native Stack (Splash, Login, Signup, Setup, MainTabs, AddExpense, AIChat)
    │   ├── TabNavigator.tsx                # Bottom Tabs (Home, Summary)
    │   ├── types.ts                        # Typed navigation params
    │   └── index.ts                        # useAppNavigation hook export
    ├── screens/
    │   ├── Splash/SplashScreen.tsx         # Animated splash + Firebase session check & hydration
    │   ├── auth/
    │   │   ├── LoginScreen.tsx             # Email/Password + Google Sign-In
    │   │   └── SignupScreen.tsx            # Registration + Google Sign-In
    │   ├── setup/SetupScreen.tsx           # Initial monthly pocket money setup
    │   ├── Home/HomeScreen.tsx             # Daily spend card, recent expenses, dark mode toggle, Owl FAB
    │   ├── AddExpense/AddExpenseScreen.tsx # Amount entry, categories + More Categories modal, payment mode, bill split
    │   ├── MonthSummary/MonthSummaryScreen.tsx # All-years calendar picker, category breakdown, recent days, CSV share
    │   └── AIChat/AIChatScreen.tsx         # Gemini AI Chat with live budget status & structured cards
    ├── services/
    │   ├── firebase.ts                     # Firebase App, persistent Auth, GoogleSignin.configure
    │   ├── authService.ts                  # Email/Google Auth, sign-out, auth listener, error mapping
    │   ├── aiChatService.ts                # AI Chat reply generator (local analytics + optional Gemini API)
    │   ├── userStorage.ts                  # User-scoped AsyncStorage (`kitnabacha_user_<uid>`)
    │   └── calculations/
    │       └── calculation.ts              # Month stats, daily safe limit, projections, category breakdown
    ├── store/
    │   ├── index.ts                        # Redux store, userStorageMiddleware, hydrateUserSession, clearActiveSession
    │   ├── hooks.ts                        # Typed useAppDispatch & useAppSelector
    │   ├── Slice/
    │   │   ├── userSlice.ts                # User profile & auth state
    │   │   ├── budgetSlice.ts              # Monthly allowance, savings target, currency, setup status
    │   │   └── expenseSlice.ts             # Expense transactions list & CRUD reducers
    │   └── selectors/
    │       └── budgetSelectors.ts          # Memoized selectors
    └── theme/
        ├── colors.ts                       # Semantic lightColors & darkColors palettes
        ├── ThemeContext.tsx                # ThemeProvider & useTheme (system/light/dark persisted)
        └── responsive.ts                   # Clamped scaling (s, vs, ms, fs), useResponsive()
```

---

## 2. Backend Integration — Authentication & Base Config

### Base URL & Environment Variables
Add your backend base URL to `.env`:

```env
EXPO_PUBLIC_API_BASE_URL=https://api.kitnabacha.app/api/v1

# Firebase Client Config (already used)
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID=...
```

### Auth Header (All Protected Endpoints)
Firebase Auth handles login/signup on the client. Every backend request sends the user's Firebase ID Token, which the backend verifies using the **Firebase Admin SDK** (`admin.auth().verifyIdToken(token)`):

```http
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

### Standard Error Response Shape
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Amount must be greater than 0"
  }
}
```

---

## 3. Required Backend Endpoints

### A. Auth & User Profile

| Method | Endpoint | Used By | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/sync` | `LoginScreen`, `SignupScreen`, `SplashScreen` | Upsert user record after Firebase Email/Google login and return initial profile + setup status. |
| `GET` | `/users/me` | `SplashScreen`, `HomeScreen` | Fetch authenticated user profile (`uid`, `fullName`, `email`, `collegeName`, `photoURL`). |
| `PATCH` | `/users/me` | Profile / Settings | Update `fullName`, `collegeName`, or `photoURL`. |
| `DELETE` | `/users/me` | Account deletion | Permanently delete user account & associated data. |

**`POST /auth/sync` Request:**
```json
{
  "fullName": "Rahul Sharma",
  "email": "rahul@college.edu",
  "collegeName": "IIT Bombay",
  "photoURL": "https://..."
}
```

**`POST /auth/sync` Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "uid": "firebase_uid_123",
      "fullName": "Rahul Sharma",
      "email": "rahul@college.edu",
      "collegeName": "IIT Bombay",
      "photoURL": "https://..."
    },
    "isSetupCompleted": true
  }
}
```

---

### B. Budget Management

| Method | Endpoint | Used By | Description |
| --- | --- | --- | --- |
| `GET` | `/budget` | `SplashScreen`, `HomeScreen`, `MonthSummaryScreen` | Fetch user's active monthly budget configuration. |
| `PUT` | `/budget` | `SetupScreen`, Budget Edit | Create or update monthly allowance, savings target, currency, and cycle start day. |

**`PUT /budget` Request:**
```json
{
  "monthlyAllowance": 8000,
  "savingsTarget": 1000,
  "currency": "₹",
  "cycleStartDay": 1
}
```

**`GET /budget` & `PUT /budget` Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "monthlyAllowance": 8000,
    "savingsTarget": 1000,
    "currency": "₹",
    "cycleStartDay": 1,
    "isSetupCompleted": true,
    "updatedAt": "2026-11-30T12:00:00.000Z"
  }
}
```

---

### C. Expenses CRUD

| Method | Endpoint | Used By | Description |
| --- | --- | --- | --- |
| `GET` | `/expenses` | `HomeScreen`, `MonthSummaryScreen` | List expenses. Supports query params: `?year=2026&month=10&category=Food%20%26%20Dining&paymentMode=UPI&limit=50&cursor=...` |
| `POST` | `/expenses` | `AddExpenseScreen`, `HomeScreen` | Create a new expense item. |
| `PATCH` | `/expenses/:id` | Expense Edit | Update an existing expense. |
| `DELETE` | `/expenses/:id` | Expense Delete | Delete an expense by ID. |

**`POST /expenses` Request:**
```json
{
  "title": "Canteen Samosa & Chai",
  "amount": 140,
  "category": "Food & Dining",
  "paymentMode": "UPI",
  "date": "2026-11-30T10:45:00.000Z",
  "notes": "Split with 3 roomies"
}
```

**Allowed `category` values:**
`"Food & Dining" | "Transport" | "Shopping" | "Entertainment" | "Bills & Utilities" | "Health" | "Other"`

**Allowed `paymentMode` values:**
`"UPI" | "Cash" | "Card" | "NetBanking"`

**`POST /expenses` Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "id": "exp_987654",
    "title": "Canteen Samosa & Chai",
    "amount": 140,
    "category": "Food & Dining",
    "paymentMode": "UPI",
    "date": "2026-11-30T10:45:00.000Z",
    "notes": "Split with 3 roomies"
  }
}
```

---

### D. Month Summary & Export

| Method | Endpoint | Used By | Description |
| --- | --- | --- | --- |
| `GET` | `/summary/month` | `MonthSummaryScreen` | Aggregated stats for `?year=2026&month=10` (0-indexed or 1-indexed — keep consistent). |
| `GET` | `/summary/years` | `MonthSummaryScreen` (All-Years Calendar) | Returns list of `{ year, monthsWithData: number[] }` so the calendar dots load fast across all years. |
| `GET` | `/summary/export` | `MonthSummaryScreen` (Share CSV) | Returns downloadable CSV (`text/csv`) for `?year=2026&month=10`. |

**`GET /summary/month?year=2026&month=10` Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "startingBudget": 7000,
    "totalSpent": 4200,
    "remaining": 2800,
    "dailySafeTarget": 292,
    "usedPercentage": 60.0,
    "categoryBreakdown": [
      { "category": "Food & Dining", "amount": 2100, "percentage": 50.0, "itemCount": 14 },
      { "category": "Transport", "amount": 900, "percentage": 21.4, "itemCount": 9 }
    ],
    "dailyTotals": [
      { "date": "2026-11-30", "amount": 180, "itemCount": 2 }
    ]
  }
}
```

---

### E. AI Chat (Gemini Backend Proxy)

> **Security Tip:** Proxy Gemini API calls through your backend instead of shipping a Gemini API key in the mobile bundle.

| Method | Endpoint | Used By | Description |
| --- | --- | --- | --- |
| `POST` | `/ai/chat` | `AIChatScreen` | Send a user prompt; backend injects the user's live budget/expenses context, calls Gemini, and returns text + optional structured cards. |
| `GET` | `/ai/history` | `AIChatScreen` (History button) | Fetch saved chat sessions / recent messages. |
| `DELETE` | `/ai/history` | `AIChatScreen` (New chat / Clear) | Clear chat history for the user. |

**`POST /ai/chat` Request:**
```json
{
  "sessionId": "chat_001",
  "message": "Analyze my spending today"
}
```

**`POST /ai/chat` Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "msg_456",
    "role": "assistant",
    "text": "Today's spend is ",
    "highlightText": "₹180",
    "highlightColor": "primary",
    "textAfterHighlight": " (36% of ₹500 limit):",
    "timestamp": "2026-11-30T10:48:00.000Z",
    "statTiles": [
      { "label": "Spent (Nov)", "value": "₹4,200" },
      { "label": "Daily pace", "value": "₹292/day", "highlight": true }
    ],
    "breakdownRows": [
      { "label": "Food & Dining", "amount": "₹140", "icon": "silverware-fork-knife", "iconColor": "#991B1B" },
      { "label": "Transport", "amount": "₹40", "icon": "train", "iconColor": "#075246" }
    ],
    "tips": []
  }
}
```

---

## 4. Suggested Database Tables / Collections

If using PostgreSQL, MongoDB, or Supabase on your backend:

1. **`users`**: `uid (PK)`, `full_name`, `email (unique)`, `college_name`, `photo_url`, `created_at`, `updated_at`
2. **`budgets`**: `id (PK)`, `user_uid (FK -> users.uid, unique)`, `monthly_allowance`, `savings_target`, `currency`, `cycle_start_day`, `is_setup_completed`, `updated_at`
3. **`expenses`**: `id (PK)`, `user_uid (FK -> users.uid, indexed)`, `title`, `amount`, `category`, `payment_mode`, `date (indexed)`, `notes`, `created_at`
4. **`ai_messages`** *(optional)*: `id (PK)`, `user_uid (FK -> users.uid)`, `session_id`, `role`, `content_json`, `created_at`

---

## 5. Current Client-Side Services (Already Implemented)

| Service File | Current Role |
| --- | --- |
| `src/services/firebase.ts` | Firebase App + persistent React Native Auth (`AsyncStorage`) + `GoogleSignin.configure`. |
| `src/services/authService.ts` | `signUpWithEmail`, `signInWithEmail`, `googleSignin`, `resetPassword`, `signOutUser`, `subscribeToAuthChanges`. |
| `src/services/userStorage.ts` | Offline/local per-user persistence under `kitnabacha_user_<uid>`. |
| `src/services/aiChatService.ts` | Structured AI replies from live Redux data (+ optional Gemini API call). |
| `src/services/calculations/calculation.ts` | Pure budget & expense math (`calculateMonthStats`, `calculateExpenseProjection`, `calculateCategoryBreakdown`, `calculateRecentDaysSummary`). |
| `src/store/index.ts` | Redux Toolkit store + `hydrateUserSession` / `clearActiveSession`. |

---

## 6. Screen-by-Screen Breakdown

### 1. Splash Screen
- **File:** `src/screens/Splash/SplashScreen.tsx` | **Route:** `Splash`
- **What it consists of:**
  - Deep emerald full-screen background (`#063D34`) with ambient aura rings.
  - Top trust badge (`STUDENT EXPENSE COMPASS`).
  - Animated brand emblem (geometric monogram + ambient pulse ring) with brand title **Kitna Bacha**, tagline, and feature chip (`Daily limit dynamically calculated`).
  - Bottom animated progress bar card (`Syncing daily limits...` → `Calculated for today` + `READY` live badge) and footer guarantee.
  - Responsive landscape mode (switches hero to horizontal two-column layout on landscape phones).
- **Logic & Navigation:**
  - Listens to Firebase Auth (`subscribeToAuthChanges`).
  - If signed in: calls `hydrateUserSession` (and `POST /auth/sync` / `GET /budget` once backend is connected) → routes to `MainTabs` (if setup completed) or `Setup`.
  - If signed out: calls `clearActiveSession()` → routes to `Login`.

---

### 2. Login Screen
- **File:** `src/screens/auth/LoginScreen.tsx` | **Route:** `Login`
- **What it consists of:**
  - Top-right Light/Dark mode toggle button (Sun/Moon icon).
  - App monogram logo badge, title, and subtitle.
  - **Email** input (mail icon, `email-address` keyboard) and **Password** input (lock icon + show/hide eye toggle).
  - **Log in** primary button with loading spinner (`ActivityIndicator`).
  - `OR` divider and **Continue with Google** button with Google logo & loading state.
  - Footer link (`New here? Sign up` → navigates to `Signup`).
  - Wrapped in `KeyboardAvoidingView` + responsive `ScrollView`.
- **Services & APIs:** `signInWithEmail`, `googleSignin`, `hydrateUserSession`, `showAlert`, `POST /auth/sync`.

---

### 3. Signup Screen
- **File:** `src/screens/auth/SignupScreen.tsx` | **Route:** `Signup`
- **What it consists of:**
  - Glowing monogram logo badge, title, and heading (`Create your account`).
  - 4 form inputs: **Full Name**, **Email**, **Create Password** (min. 8 chars + show/hide toggle), and **College / Campus** (optional).
  - Terms of Service & Privacy Policy notice.
  - **Create Account** primary button with loading spinner.
  - `OR` divider and **Continue with Google** button.
  - Footer link (`Already have an account? Log in` → navigates to `Login`).
- **Services & APIs:** `signUpWithEmail`, `googleSignin`, `hydrateUserSession`, `showAlert`, `POST /auth/sync`.

---

### 4. Budget Setup Screen
- **File:** `src/screens/setup/SetupScreen.tsx` | **Route:** `Setup`
- **What it consists of:**
  - Header prompt (`How much money do you have this month?`) with explanatory subtitle.
  - **Monthly Pocket Money Card**: `Clear` action, auto-focused large `₹` numeric input, and quick-add/preset pills (`+ ₹500`, `+ ₹1,000`, `+ ₹2,000`, `₹5,000`, `₹10,000`).
  - **Daily Safe Burn Preview Card**: live-calculated `₹{dailyBurn} / day for 30 days` preview.
  - **Student Info Card**: `"Mess bill & chai accounted for"` helper callout.
  - **Start Tracking** primary CTA button + footer note.
- **Redux & APIs:** Dispatches `setMonthlyBudget({ monthlyAllowance })`, `showAlert`, `PUT /budget` → navigates to `MainTabs`.

---

### 5. Home Screen (Tab 1)
- **File:** `src/screens/Home/HomeScreen.tsx` | **Route:** `MainTabs → Home`
- **What it consists of:**
  - **Header**: Personalized greeting (`Hey {firstName} 👋`), formatted date, **Dark/Light mode toggle button**, and **Sign Out button** (triggers themed confirmation popup).
  - **Today's Spend Hero Card**: `"Today you can spend"`, `Safe to spend` status badge, large remaining amount (`₹X remaining`), progress bar (`% used`), and daily limit vs. spent summary.
  - **Monthly Overview Strip**: Remaining monthly balance, total spent, and days left.
  - **Recent Transactions List**: Today's/recent expense rows with category-colored icons, title, time/payment mode, and `-₹amount` (plus empty-state prompt when none logged).
  - **Floating Owl Button (`OwlFloatingButton`)**: Bottom-right circular HD owl FAB with subtle hover animation → opens `AIChat`.
  - **Floating Add Expense Pill**: Bottom-center `+ Add expense` button → navigates to `AddExpense`.
  - **Quick Add Expense Bottom Sheet Modal**: Amount, title, note, category chips (`Snack`, `Meal`, `Travel`, `Other`), and `Save Expense` button.
- **Redux & APIs:** Reads `user`, `budget`, `expenses`; dispatches `addExpense`; calls `signOutUser`, `clearActiveSession`, `GET /budget`, `GET /expenses`, `POST /expenses`.

---

### 6. Add Expense Screen
- **File:** `src/screens/AddExpense/AddExpenseScreen.tsx` | **Route:** `AddExpense`
- **What it consists of:**
  - **Top Bar**: Back button, `TODAY'S TARGET` (`Daily Limit: ₹X`), and `Spent Today` badge.
  - **Hero Amount Input Card**: Large `₹` input with quick-add pills (`+₹20 Chai`, `+₹50 Snack`, `+₹100 Meal`, `+₹200 Party`).
  - **Category Grid** (2 columns in portrait, 3 columns in landscape): `Food`, `Travel`, `Recharge`, `Shopping`, `Fun`, and `Other`.
  - **More Categories Popup Modal** (opens when tapping `Other`): 2-column grid of 8 extra categories (`Health & Meds`, `Printouts`, `Hostel & Laundry`, `Stationery`, `Subscriptions`, `Gifts & Treats`, `Grooming`, `General Misc`).
  - **Paid Via Selector**: Flexible pills for `UPI`, `Cash`, `Card`, `NetBanking`.
  - **Note Input**: Optional description field.
  - **Live Pocket Buffer / Projection Card**: Shows how this expense affects today's remaining limit & percentage bar.
  - **Split with Roomies Card + Modal**: People stepper (`2–10`), live per-person share calculation, and `Apply My Share` action.
  - **Save Expense** primary CTA button (triggers themed success popup).
- **Redux & APIs:** Reads `budget`, `expenses`; uses `calculateMonthStats` & `calculateExpenseProjection`; dispatches `addExpense`; `POST /expenses`.

---

### 7. Month Summary Screen (Tab 2)
- **File:** `src/screens/MonthSummary/MonthSummaryScreen.tsx` | **Route:** `MainTabs → Summary`
- **What it consists of:**
  - **Header**: `Month Summary`, selected month subtitle (`November 2026 • X days remaining` / `Completed month` / `Upcoming month`), and tappable **Calendar Pill** (`Nov '26`).
  - **All-Years Calendar Picker Modal**:
    - 12-month grid (`Jan`–`Dec`) with `‹` / `›` year navigation and `Today` shortcut.
    - Tappable year pill switching to a scrollable **All-Years Grid** (`1990` to `currentYear + 10`).
    - Activity indicator dots on months/years that have recorded expenses.
  - **Month Progress Card**: Starting budget badge, total spent, `Kitna Bacha` remaining balance, percentage progress bar, and safe daily target.
  - **Key Insights / Stats Cards**: Daily average, unique days logged, highest spend day/category.
  - **Category Breakdown Section**: Filterable category rows with colored icons, horizontal progress bars, percentages, item counts, and amounts.
  - **Recent Days Breakdown**: Day-by-day spend rows (over/under daily limit tags); tapping a day opens a themed popup listing that day's items.
  - **Export Month Sheet Card**: `Share` button that generates and shares a CSV summary via native Share sheet.
- **Redux & APIs:** Reads `budget`, `expenses`; uses `calculateCategoryBreakdown` & `calculateRecentDaysSummary`; `GET /summary/month`, `GET /summary/years`, `GET /summary/export`.

---

### 8. AI Chat Screen
- **File:** `src/screens/AIChat/AIChatScreen.tsx` | **Route:** `AIChat`
- **What it consists of:**
  - **Header**: Circular **Owl Logo** button (taps back), `KITNA BACHA` + `Gemini` badge, `AI Chat` title, **History/Reload** icon button, and **`+ New chat`** pill button.
  - **Live Budget Status Strip**: Wallet icon + `₹{todayRemaining} safe today • ₹{totalLeftThisMonth} left` and `Day {currentDay}/{totalDays}` pill.
  - **Chat Feed**:
    - Right-aligned emerald user message bubbles with timestamps.
    - Left-aligned structured AI cards supporting highlighted figures, 2-column stat tiles (`Spent` & `Daily pace`), category breakdown rows, bullet saving tips, and `✦ Gemini • time` footers.
    - Animated 3-dot `Gemini is thinking...` indicator.
  - **Bottom Composer**: Horizontal quick-prompt chips (`Analyze my spending`, `How can I save more?`, `Monthly budget status`), rounded message `TextInput`, and circular send button (`↑`).
- **Services & APIs:** Reads `user`, `budget`, `expenses`; uses `generateAIChatReply` (`aiChatService.ts`); `POST /ai/chat`, `GET /ai/history`, `DELETE /ai/history`.

