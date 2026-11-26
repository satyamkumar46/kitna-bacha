import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
import { Firestore, getFirestore, initializeFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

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

function createDb(): Firestore {
  if (Platform.OS === 'web') {
    return getFirestore(app);
  }
  try {
    return initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
}

export const auth = createAuth();

export const db = createDb();

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID,
  offlineAccess: false,
});

export default app;
