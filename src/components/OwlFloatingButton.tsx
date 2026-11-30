import { useAppNavigation } from '@/navigation';
import { AppColors } from '@/theme/colors';
import { ms } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const OWL_IMAGE = require('../../assets/images/owl-logo.png');

interface OwlFloatingButtonProps {
  onPress?: () => void;
  bottomOffset?: number;
}

export default function OwlFloatingButton({
  onPress,
  bottomOffset = 82,
}: OwlFloatingButtonProps) {
  const navigation = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  // Subtle idle float animation
  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const hoverLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -ms(4),
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    hoverLoop.start();
    return () => hoverLoop.stop();
  }, [floatAnim]);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      navigation.navigate('AIChat');
    }
  };

  return (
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
        accessibilityLabel="Open Kitna Bacha AI Chat"
      >
        <Image source={OWL_IMAGE} style={styles.fabImage} resizeMode="cover" />
      </TouchableOpacity>
    </Animated.View>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    fabWrap: {
      position: 'absolute',
      zIndex: 20,
    },
    fab: {
      width: ms(64),
      height: ms(64),
      borderRadius: ms(32),
      backgroundColor: '#E9F8F6',
      borderWidth: 2.5,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.45 : 0.28,
      shadowRadius: 12,
      elevation: 8,
    },
    fabImage: {
      width: '108%',
      height: '108%',
    },
  });
