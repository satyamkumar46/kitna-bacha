import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
import { Platform, TurboModuleRegistry } from 'react-native';

type GoogleSigninPkg = typeof import('@react-native-google-signin/google-signin');

/**
 * Safely loads `@react-native-google-signin/google-signin` only when the native
 * `RNGoogleSignin` TurboModule is registered in the binary (Development / Production build).
 * Returns `null` in Expo Go so the app launches without crashing.
 */
export function getGoogleSigninModule(): GoogleSigninPkg | null {
  if (Platform.OS === 'web') return null;
  if (!TurboModuleRegistry.get('RNGoogleSignin')) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin') as GoogleSigninPkg;
  } catch {
    return null;
  }
}

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

if (__DEV__ && (!firebaseConfig.apiKey || !firebaseConfig.projectId)) {
  console.warn(
    '[Firebase] Missing EXPO_PUBLIC_FIREBASE_* env vars. Restart Metro with `npx expo start -c`.'
  );
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }

  try {
    // getReactNativePersistence is exported by the React Native bundle of firebase/auth
    const getRNPersistence = (
      FirebaseAuth as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
      }
    ).getReactNativePersistence;

    if (getRNPersistence) {
      return initializeAuth(app, {
        persistence: getRNPersistence(AsyncStorage),
      });
    }
  } catch {
    // Already initialized (e.g. Fast Refresh) — fall through to getAuth(app)
  }

  return getAuth(app);
}

export const auth = createAuth();

const googleSigninPkg = getGoogleSigninModule();
if (googleSigninPkg) {
  try {
    const webClientId = process.env.EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID;
    googleSigninPkg.GoogleSignin.configure({
      ...(webClientId ? { webClientId } : {}),
      offlineAccess: false,
    });
  } catch (err) {
    if (__DEV__) {
      console.warn('[GoogleSignin] Failed to configure:', err);
    }
  }
}

export default app;
