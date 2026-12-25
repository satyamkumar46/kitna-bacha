import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { AlertProvider, showAlert } from '@/components/AlertModal';
import { RootNavigator, type RootStackParamList } from '@/navigation';
import { auth } from '@/services/firebase';
import {
  cleanupSharedTempFiles,
  consumeDeferredShare,
  getInitialSharedContent,
  isSupportedMimeType,
  peekDeferredShare,
  setDeferredShare,
  subscribeToShareIntents,
} from '@/services/shareIntentService';
import { store } from '@/store';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';
import type { SharedContent } from '@/types/shareIntent';

const navigationRef = createNavigationContainerRef<RootStackParamList>();
const BLOCKED_SHARE_ROUTES = new Set(['Splash', 'Login', 'Signup', 'Setup']);

function AppShell() {
  const { isDark, colors } = useTheme();

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [isDark, colors]);

  const openOrDeferShare = useCallback((content: SharedContent) => {
    if (!isSupportedMimeType(content.mimeType)) {
      void cleanupSharedTempFiles();
      showAlert({
        title: 'Unsupported Shared File',
        message:
          'Kitna Bacha supports sharing transaction text, receipt images, or PDF receipts.',
        type: 'warning',
      });
      return;
    }

    const currentRoute = navigationRef.isReady()
      ? navigationRef.getCurrentRoute()?.name
      : undefined;

    if (
      auth.currentUser &&
      navigationRef.isReady() &&
      currentRoute &&
      !BLOCKED_SHARE_ROUTES.has(currentRoute)
    ) {
      navigationRef.navigate('ImportTransaction', { sharedContent: content });
      return;
    }

    // Hold until Splash finishes or user signs in
    setDeferredShare(content);

    if (!auth.currentUser && currentRoute === 'Login') {
      showAlert({
        title: 'Sign In to Import',
        message:
          'Please sign in to your Kitna Bacha account to review and save your shared transaction.',
        type: 'info',
      });
    }
  }, []);

  const flushDeferredShareIfReady = useCallback(() => {
    if (!peekDeferredShare() || !auth.currentUser || !navigationRef.isReady()) {
      return;
    }
    const currentRoute = navigationRef.getCurrentRoute()?.name;
    if (!currentRoute || BLOCKED_SHARE_ROUTES.has(currentRoute)) {
      return;
    }
    const pending = consumeDeferredShare();
    if (pending) {
      navigationRef.navigate('ImportTransaction', { sharedContent: pending });
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    // Cold-start share intent
    void getInitialSharedContent().then((initial) => {
      if (mounted && initial) {
        openOrDeferShare(initial);
      }
    });

    // Warm-start share intents
    const unsubscribe = subscribeToShareIntents((incoming) => {
      if (mounted) {
        openOrDeferShare(incoming);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [openOrDeferShare]);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={flushDeferredShareIfReady}
      onStateChange={flushDeferredShareIfReady}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <AlertProvider>
          <SafeAreaProvider>
            <AppShell />
          </SafeAreaProvider>
        </AlertProvider>
      </ThemeProvider>
    </Provider>
  );
}
