import { useAppSelector } from '@/store/hooks';
import { AppColors } from '@/theme/colors';
import { fs, MAX_FONT_MULTIPLIER, ms } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const OWL_IMAGE = require('../../assets/images/owl-spectacles.jpg');

interface OwlFloatingButtonProps {
  onPress?: () => void;
  bottomOffset?: number;
}

export default function OwlFloatingButton({
  onPress,
  bottomOffset = 82,
}: OwlFloatingButtonProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [tipVisible, setTipVisible] = useState(false);

  // Subtle idle float animation
  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -ms(4),
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Compute a quick wise budget tip from Redux state
  const budget = useAppSelector((state) => state.budget);
  const transactions = useAppSelector((state) => state.expenses.transactions);

  const owlTip = useMemo(() => {
    const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;
    if (monthlyAllowance <= 0) {
      return 'Set your monthly pocket money so I can calculate your daily safe spend!';
    }
    const now = new Date();
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysRemaining = Math.max(1, totalDays - now.getDate() + 1);
    const spentThisMonth = transactions
      .filter((t) => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, t) => sum + t.amount, 0);

    const spendable = Math.max(0, monthlyAllowance - savingsTarget - spentThisMonth);
    const safeDaily = Math.floor(spendable / daysRemaining);

    if (spendable <= 0) {
      return `Heads up! You've hit your monthly spendable limit. Stick to essentials for the remaining ${daysRemaining} days.`;
    }
    return `You have ${currency}${spendable.toLocaleString('en-IN')} left for ${daysRemaining} days — keep daily spending around ${currency}${safeDaily.toLocaleString('en-IN')} to finish the month comfortably!`;
  }, [budget, transactions]);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      setTipVisible(true);
    }
  };

  return (
    <>
      <Animated.View
        style={[
          styles.fabWrap,
          {
            bottom: ms(bottomOffset),
            right: ms(18) + insets.right,
            transform: [{ translateY: floatAnim }],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel="Wise Owl budget assistant"
        >
          <Image source={OWL_IMAGE} style={styles.fabImage} resizeMode="cover" />
        </TouchableOpacity>
      </Animated.View>

      {/* Wise Owl Tip Modal */}
      <Modal
        visible={tipVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTipVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setTipVisible(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <View style={styles.modalOwlBadge}>
                    <Image source={OWL_IMAGE} style={styles.modalOwlImage} resizeMode="cover" />
                  </View>
                  <View style={styles.modalTitleWrap}>
                    <Text
                      style={styles.modalTitle}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      Professor Owl
                    </Text>
                    <Text
                      style={styles.modalSubtitle}
                      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                    >
                      Your pocket-money mathematician
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setTipVisible(false)}
                    style={styles.closeBtn}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={ms(18)} color={colors.iconMuted} />
                  </TouchableOpacity>
                </View>

                <Text
                  style={styles.tipText}
                  maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                >
                  {owlTip}
                </Text>

                <TouchableOpacity
                  style={styles.gotItBtn}
                  activeOpacity={0.85}
                  onPress={() => setTipVisible(false)}
                >
                  <Text
                    style={styles.gotItText}
                    maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                  >
                    Got it!
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    fabWrap: {
      position: 'absolute',
      zIndex: 20,
    },
    fab: {
      width: ms(60),
      height: ms(60),
      borderRadius: ms(30),
      backgroundColor: '#063D34',
      borderWidth: 2.5,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.45 : 0.3,
      shadowRadius: 12,
      elevation: 8,
    },
    fabImage: {
      width: '100%',
      height: '100%',
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: ms(24),
    },
    modalCard: {
      width: '100%',
      maxWidth: ms(380),
      backgroundColor: colors.modalBg,
      borderRadius: ms(22),
      padding: ms(20),
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 10,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: ms(14),
    },
    modalOwlBadge: {
      width: ms(50),
      height: ms(50),
      borderRadius: ms(25),
      borderWidth: 2,
      borderColor: colors.primary,
      overflow: 'hidden',
      marginRight: ms(12),
    },
    modalOwlImage: {
      width: '100%',
      height: '100%',
    },
    modalTitleWrap: {
      flex: 1,
    },
    modalTitle: {
      fontSize: fs(17),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    modalSubtitle: {
      fontSize: fs(12),
      fontWeight: '500',
      color: colors.textMuted,
      marginTop: ms(2),
    },
    closeBtn: {
      padding: ms(4),
    },
    tipText: {
      fontSize: fs(14),
      lineHeight: fs(21),
      color: colors.textSecondary,
      backgroundColor: colors.surfaceSecondary,
      padding: ms(14),
      borderRadius: ms(14),
      marginBottom: ms(16),
    },
    gotItBtn: {
      backgroundColor: colors.primary,
      borderRadius: ms(14),
      paddingVertical: ms(12),
      alignItems: 'center',
      justifyContent: 'center',
    },
    gotItText: {
      color: colors.onPrimary,
      fontSize: fs(14.5),
      fontWeight: '700',
    },
  });
