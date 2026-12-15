<div align="center">
  <img src="./assets/images/icon.png" alt="Kitna Bacha Logo" width="110" />
  <h1>Kitna Bacha</h1>
  <p><strong>Student Expense Compass — Know how much you can spend today, never run out before month-end.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=white" alt="React Native" />
    <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Redux%20Toolkit-State-764ABC?logo=redux&logoColor=white" alt="Redux Toolkit" />
    <img src="https://img.shields.io/badge/Firebase-Auth-FFCA28?logo=firebase&logoColor=black" alt="Firebase Auth" />
  </p>
</div>

---

## Overview

**Kitna Bacha** (*"How much is left?"*) is a cross-platform iOS & Android pocket-money and daily expense tracker crafted for college and hostel students. Instead of just showing past transactions, it dynamically calculates your **safe daily spending limit** based on your monthly allowance, savings target, and days remaining in the month — paired with a built-in **Gemini-powered AI Chat assistant**.

---

## Key Features

- **Dynamic Daily Safe Limit** — Automatically recalculates how much you can safely spend today as you log expenses throughout the month.
- **Fast Expense Logging** — Quick-add pills (`+₹20 Chai`, `+₹50 Snack`, `+₹100 Meal`, `+₹200 Party`), primary & expandable **More Categories** popup (Health, Printouts, Hostel/Laundry, Stationery, Subscriptions, etc.), and payment mode selector (`UPI`, `Cash`, `Card`, `NetBanking`).
- **Split with Roomies** — Built-in bill splitter (`2–10` people) that calculates and applies only your personal share.
- **Kitna Bacha AI Chat (Gemini)** — Floating Owl assistant button opening a conversational AI screen with live budget context, structured spending cards, category breakdowns, and personalized saving tips.
- **Month Summary & All-Years Calendar** — Full year & month calendar picker with transaction activity dots, category progress bars, day-by-day history, and one-tap **CSV export**.
- **Firebase Authentication** — Email/Password sign-up & login, native Google Sign-In, persistent sessions, and isolated per-user local storage.
- **Dark Mode & Responsive Design** — System-aware Light/Dark theme with manual toggle, custom themed alert popups, and full portrait + landscape support across compact phones, large phones, and tablets.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | React Native `0.88` + Expo SDK `58` (TypeScript) |
| **Navigation** | React Navigation (`@react-navigation/native-stack`, `@react-navigation/bottom-tabs`) |
| **State Management** | Redux Toolkit + React Redux + user-scoped AsyncStorage |
| **Authentication** | Firebase Auth (`firebase`) + `@react-native-google-signin/google-signin` |
| **Backend & AI** | REST API (`apiClient.ts` with Firebase Bearer ID Token) + Gemini AI Chat |
| **Build & Release** | EAS Build (`expo-build-properties` with R8/ProGuard & ARM ABI filtering) |

---

## Project Structure

```text
kitna-bacha/
├── App.tsx                       # Root providers (Redux, Theme, Alert, SafeArea, Navigation)
├── app.json                      # Expo config, icons, splash, build properties
├── eas.json                      # EAS Build profiles (development, preview APK, production)
├── API_README.md                 # Full REST API contract & screen-by-screen documentation
├── assets/images/                # App icons, auth logo, owl mascot
└── src/
    ├── components/               # AlertModal (global themed alerts), OwlFloatingButton
    ├── navigation/               # RootNavigator, TabNavigator, typed route params
    ├── screens/
    │   ├── Splash/               # Animated splash & session hydration
    │   ├── auth/                 # LoginScreen & SignupScreen
    │   ├── setup/                # Monthly pocket-money setup
    │   ├── Home/                 # Daily spend card, monthly stats, recent expenses
    │   ├── AddExpense/           # Expense entry, More Categories modal, Split with Roomies
    │   ├── MonthSummary/         # All-years calendar, category breakdown, CSV share
    │   └── AIChat/               # Gemini AI Chat screen
    ├── services/                 # apiClient, authService, budgetService, expenseService, analyticsService, aiChatService, firebase
    ├── store/                    # Redux store, slices (user, budget, expenses, analytics), selectors
    └── theme/                    # colors.ts (Light/Dark), ThemeContext.tsx, responsive.ts
```

For full backend endpoint contracts and screen-by-screen specs, see [API_README.md](./API_README.md).

---

## Getting Started

### Prerequisites
- Node.js `>= 22`
- npm
- Expo CLI / EAS CLI (`npx eas-cli@latest`)
- Xcode (for iOS Simulator) or Android Studio (for Android Emulator / physical device)

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/kitna-bacha.git
cd kitna-bacha
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID=your_web_client_id.apps.googleusercontent.com
EXPO_PUBLIC_API_BASE_URL=https://your-backend-url/api/v1
```

Place your Firebase native config files in the project root (required for native builds & Google Sign-In):
- `google-services.json` (Android)
- `GoogleService-Info.plist` (iOS)

### 3. Run the App

```bash
# Start Metro bundler (clear cache after editing .env)
npx expo start -c

# Run native development builds (required for Google Sign-In)
npx expo run:android
npx expo run:ios
```

> **Note:** In **Expo Go**, Email/Password auth and all core features work out of the box, while native Google Sign-In gracefully requires a development build.

---

## Building for Release (EAS)

```bash
# Android preview APK (minified with R8/ProGuard + ARM-only ABIs)
npx eas-cli@latest build --profile preview --platform android

# Production builds (Android AAB / iOS IPA)
npx eas-cli@latest build --profile production --platform android
npx eas-cli@latest build --profile production --platform ios
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start Expo dev server |
| `npm run android` | Build & run on Android device/emulator |
| `npm run ios` | Build & run on iOS simulator/device |
| `npx tsc --noEmit` | Run strict TypeScript typecheck |
| `npm run lint` | Run Expo ESLint checks |

---

## License

This project is licensed under the MIT License.
