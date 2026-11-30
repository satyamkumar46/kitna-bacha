import { AppColors } from '@/theme/colors';
import { fs, MAX_FONT_MULTIPLIER, ms } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

export type AlertType = 'info' | 'success' | 'warning' | 'error';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void | Promise<void>;
}

export interface AlertOptions {
  title: string;
  message?: string;
  type?: AlertType;
  buttons?: AlertButton[];
  cancelable?: boolean;
}

interface AlertContextValue {
  showAlert: (options: AlertOptions) => void;
  hideAlert: () => void;
}

// Global imperative bridge so `showAlert(...)` works anywhere in the app
let globalShowAlert: ((options: AlertOptions) => void) | null = null;
let globalHideAlert: (() => void) | null = null;

export function showAlert(options: AlertOptions): void {
  globalShowAlert?.(options);
}

export function hideAlert(): void {
  globalHideAlert?.();
}

const AlertContext = createContext<AlertContextValue>({
  showAlert: () => {},
  hideAlert: () => {},
});

export function useAlert(): AlertContextValue {
  return useContext(AlertContext);
}

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [alertState, setAlertState] = useState<AlertOptions | null>(null);
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const hide = useCallback(() => {
    setAlertState(null);
  }, []);

  const show = useCallback(
    (options: AlertOptions) => {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
      setAlertState(options);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [scaleAnim, opacityAnim]
  );

  useEffect(() => {
    globalShowAlert = show;
    globalHideAlert = hide;
    return () => {
      globalShowAlert = null;
      globalHideAlert = null;
    };
  }, [show, hide]);

  const contextValue = useMemo(
    () => ({ showAlert: show, hideAlert: hide }),
    [show, hide]
  );

  const alertType: AlertType = alertState?.type || 'info';
  const buttons: AlertButton[] =
    alertState?.buttons && alertState.buttons.length > 0
      ? alertState.buttons
      : [{ text: 'OK', style: 'default' }];

  const iconConfig = useMemo(() => {
    switch (alertType) {
      case 'success':
        return { name: 'check-circle' as const, bg: colors.successBg, color: colors.success };
      case 'error':
        return { name: 'alert-circle' as const, bg: colors.dangerBg, color: colors.danger };
      case 'warning':
        return { name: 'alert-triangle' as const, bg: colors.warningBg, color: colors.warning };
      default:
        return { name: 'info' as const, bg: colors.primarySoft, color: colors.primary };
    }
  }, [alertType, colors]);

  const handleBackdropPress = () => {
    if (alertState?.cancelable !== false) {
      const cancelBtn = buttons.find((b) => b.style === 'cancel');
      hide();
      cancelBtn?.onPress?.();
    }
  };

  const handleButtonPress = (btn: AlertButton) => {
    hide();
    if (btn.onPress) {
      setTimeout(() => {
        void btn.onPress?.();
      }, 40);
    }
  };

  const isHorizontalButtons = buttons.length === 2;

  return (
    <AlertContext.Provider value={contextValue}>
      {children}

      <Modal
        visible={alertState !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={handleBackdropPress}
      >
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: opacityAnim,
                    transform: [{ scale: scaleAnim }],
                  },
                ]}
              >
                {/* Icon Badge */}
                <View style={[styles.iconBadge, { backgroundColor: iconConfig.bg }]}>
                  <Feather name={iconConfig.name} size={ms(24)} color={iconConfig.color} />
                </View>

                {/* Title */}
                <Text
                  style={styles.title}
                  maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                >
                  {alertState?.title}
                </Text>

                {/* Message */}
                {alertState?.message ? (
                  <ScrollView
                    style={styles.messageScroll}
                    contentContainerStyle={styles.messageScrollContent}
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                  >
                    <Text
                      style={styles.message}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      {alertState.message}
                    </Text>
                  </ScrollView>
                ) : null}

                {/* Action Buttons */}
                <View
                  style={[
                    styles.buttonContainer,
                    isHorizontalButtons && styles.buttonRow,
                  ]}
                >
                  {buttons.map((btn, index) => {
                    const isCancel = btn.style === 'cancel';
                    const isDestructive = btn.style === 'destructive';
                    return (
                      <TouchableOpacity
                        key={`${btn.text}-${index}`}
                        activeOpacity={0.82}
                        onPress={() => handleButtonPress(btn)}
                        style={[
                          styles.btn,
                          isHorizontalButtons && styles.btnFlex,
                          isCancel
                            ? styles.btnCancel
                            : isDestructive
                              ? styles.btnDestructive
                              : styles.btnPrimary,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.85}
                          maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                          style={[
                            styles.btnText,
                            isCancel
                              ? styles.btnCancelText
                              : isDestructive
                                ? styles.btnDestructiveText
                                : styles.btnPrimaryText,
                          ]}
                        >
                          {btn.text}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </Animated.View>
        </TouchableWithoutFeedback>
      </Modal>
    </AlertContext.Provider>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: ms(24),
    },
    card: {
      width: '100%',
      maxWidth: ms(360),
      maxHeight: '85%',
      backgroundColor: colors.modalBg,
      borderRadius: ms(24),
      paddingHorizontal: ms(22),
      paddingTop: ms(24),
      paddingBottom: ms(20),
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: isDark ? 0.45 : 0.18,
      shadowRadius: 20,
      elevation: 12,
    },
    iconBadge: {
      width: ms(52),
      height: ms(52),
      borderRadius: ms(26),
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: ms(14),
    },
    title: {
      fontSize: fs(18),
      fontWeight: '800',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: ms(8),
    },
    messageScroll: {
      width: '100%',
      maxHeight: ms(200),
      marginBottom: ms(20),
    },
    messageScrollContent: {
      alignItems: 'center',
    },
    message: {
      fontSize: fs(14),
      lineHeight: fs(21),
      color: colors.textSecondary,
      textAlign: 'center',
      fontWeight: '500',
    },
    buttonContainer: {
      width: '100%',
      gap: ms(10),
    },
    buttonRow: {
      flexDirection: 'row',
    },
    btn: {
      height: ms(46),
      borderRadius: ms(14),
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: ms(16),
    },
    btnFlex: {
      flex: 1,
    },
    btnPrimary: {
      backgroundColor: colors.primary,
    },
    btnCancel: {
      backgroundColor: colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnDestructive: {
      backgroundColor: colors.danger,
    },
    btnText: {
      fontSize: fs(14.5),
      fontWeight: '700',
    },
    btnPrimaryText: {
      color: colors.onPrimary,
    },
    btnCancelText: {
      color: colors.textSecondary,
    },
    btnDestructiveText: {
      color: '#FFFFFF',
    },
  });
