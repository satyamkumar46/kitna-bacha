import { showAlert } from '@/components/AlertModal';
import { useAppNavigation } from '@/navigation';
import { deleteAccount, signOutUser } from '@/services/authService';
import { clearActiveSession } from '@/store';
import { useAppSelector } from '@/store/hooks';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { ThemeMode, useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const THEME_MODES: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const navigation = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { maxContentWidth } = useResponsive();
  const { colors, isDark, mode, setMode, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const user = useAppSelector((state) => state.user);
  const displayName = user.fullName || 'Student';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'S';

  const [isPrivacyVisible, setIsPrivacyVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleLogout = () => {
    showAlert({
      title: 'Log Out',
      message: 'Are you sure you want to log out of Kitna Bacha?',
      type: 'warning',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOutUser();
            } catch (error) {
              console.warn('Sign out error:', error);
            } finally {
              clearActiveSession();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            }
          },
        },
      ],
    });
  };

  const handleDeleteAccount = () => {
    showAlert({
      title: 'Delete Account',
      message:
        'This will permanently delete your account, monthly budget, and all recorded expenses. This action cannot be undone.',
      type: 'error',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);
              await deleteAccount();
              clearActiveSession();
              showAlert({
                title: 'Account Deleted',
                message: 'Your account and local data have been permanently deleted.',
                type: 'success',
                cancelable: false,
                buttons: [
                  {
                    text: 'OK',
                    onPress: () => {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }],
                      });
                    },
                  },
                ],
              });
            } catch (error: unknown) {
              const message =
                error instanceof Error ? error.message : 'Unable to delete account.';
              showAlert({
                title: 'Delete Failed',
                message,
                type: 'error',
              });
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Top Bar */}
      <View style={[styles.header, { maxWidth: maxContentWidth }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.75}
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={ms(20)} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
          Settings
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: maxContentWidth, paddingBottom: ms(32) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
              {initials}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text
              style={styles.profileName}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
            >
              {displayName}
            </Text>
            {user.email ? (
              <Text style={styles.profileEmail} numberOfLines={1}>
                {user.email}
              </Text>
            ) : null}
            {user.collegeName ? (
              <Text style={styles.profileCollege} numberOfLines={1}>
                {user.collegeName}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Appearance Section */}
        <Text style={styles.sectionLabel}>APPEARANCE</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.rowIconWrap, { backgroundColor: colors.primarySoft }]}>
              <Feather
                name={isDark ? 'moon' : 'sun'}
                size={ms(18)}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Dark Mode</Text>
              <Text style={styles.rowSubtitle}>
                {mode === 'system'
                  ? `Following system (${isDark ? 'Dark' : 'Light'})`
                  : isDark
                    ? 'Dark theme enabled'
                    : 'Light theme enabled'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.rowDivider} />

          {/* Theme Mode Segmented Selector */}
          <View style={styles.modeRow}>
            {THEME_MODES.map((item) => {
              const active = mode === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.modePill, active && styles.modePillActive]}
                  activeOpacity={0.75}
                  onPress={() => setMode(item.key)}
                >
                  <Text
                    style={[styles.modePillText, active && styles.modePillTextActive]}
                    maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Legal & Privacy Section */}
        <Text style={styles.sectionLabel}>PRIVACY & LEGAL</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
            onPress={() => setIsPrivacyVisible(true)}
          >
            <View style={[styles.rowIconWrap, { backgroundColor: colors.surfaceSecondary }]}>
              <Feather name="shield" size={ms(18)} color={colors.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Privacy Policy</Text>
              <Text style={styles.rowSubtitle}>How your data is stored & protected</Text>
            </View>
            <Feather name="chevron-right" size={ms(18)} color={colors.iconMuted} />
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
            onPress={handleLogout}
            disabled={isDeleting}
          >
            <View style={[styles.rowIconWrap, { backgroundColor: colors.warningBg }]}>
              <Feather name="log-out" size={ms(18)} color={colors.warningText} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Log Out</Text>
              <Text style={styles.rowSubtitle}>Sign out of your account on this device</Text>
            </View>
            <Feather name="chevron-right" size={ms(18)} color={colors.iconMuted} />
          </TouchableOpacity>

          <View style={styles.rowDivider} />

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.75}
            onPress={handleDeleteAccount}
            disabled={isDeleting}
          >
            <View style={[styles.rowIconWrap, { backgroundColor: colors.dangerBg }]}>
              {isDeleting ? (
                <ActivityIndicator size="small" color={colors.danger} />
              ) : (
                <Ionicons name="trash-outline" size={ms(18)} color={colors.danger} />
              )}
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.danger }]}>Delete Account</Text>
              <Text style={styles.rowSubtitle}>
                Permanently remove your account and all data
              </Text>
            </View>
            <Feather name="chevron-right" size={ms(18)} color={colors.danger} />
          </TouchableOpacity>
        </View>

        {/* App Version Footer */}
        <Text style={styles.versionText}>Kitna Bacha • v1.0.0</Text>
      </ScrollView>

      {/* Privacy Policy Modal */}
      <Modal
        visible={isPrivacyVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPrivacyVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsPrivacyVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleRow}>
                    <Feather name="shield" size={ms(18)} color={colors.primary} />
                    <Text style={styles.modalTitle}>Privacy Policy</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setIsPrivacyVisible(false)}
                    style={styles.closeBtn}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={ms(18)} color={colors.iconMuted} />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.policyScroll}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={styles.policyHeading}>1. Information We Collect</Text>
                  <Text style={styles.policyBody}>
                    Kitna Bacha stores only the information needed to track your budget and
                    expenses: your name, email address, optional college name, monthly budget
                    allowance, and the expense entries you log.
                  </Text>

                  <Text style={styles.policyHeading}>2. How Your Data Is Used</Text>
                  <Text style={styles.policyBody}>
                    Your financial entries are used solely to compute your daily safe spending
                    limit, monthly summaries, category breakdowns, and personalized AI Chat
                    insights. We never sell your personal or financial data to third parties.
                  </Text>

                  <Text style={styles.policyHeading}>3. Authentication & Security</Text>
                  <Text style={styles.policyBody}>
                    Account sign-in is secured by Firebase Authentication. All requests to the
                    Kitna Bacha API are authenticated with short-lived Firebase ID tokens over
                    HTTPS, and local cache data is isolated per user account.
                  </Text>

                  <Text style={styles.policyHeading}>4. Data Control & Deletion</Text>
                  <Text style={styles.policyBody}>
                    You can export your monthly expense sheet as CSV at any time from Month
                    Summary, or permanently delete your account and associated data directly from
                    Settings → Delete Account.
                  </Text>
                </ScrollView>

                <TouchableOpacity
                  style={styles.modalDoneBtn}
                  activeOpacity={0.85}
                  onPress={() => setIsPrivacyVisible(false)}
                >
                  <Text style={styles.modalDoneText}>Close</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(18),
      paddingVertical: ms(12),
    },
    backBtn: {
      width: ms(40),
      height: ms(40),
      borderRadius: ms(20),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: fs(19),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    headerSpacer: {
      width: ms(40),
    },
    scrollContent: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingHorizontal: ms(18),
      paddingTop: ms(6),
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: ms(20),
      padding: ms(16),
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: ms(22),
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.2 : 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
    avatarCircle: {
      width: ms(52),
      height: ms(52),
      borderRadius: ms(26),
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: ms(14),
    },
    avatarText: {
      fontSize: fs(19),
      fontWeight: '800',
      color: colors.onPrimary,
    },
    profileInfo: {
      flex: 1,
    },
    profileName: {
      fontSize: fs(17),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    profileEmail: {
      fontSize: fs(13),
      fontWeight: '500',
      color: colors.textMuted,
      marginTop: ms(2),
    },
    profileCollege: {
      fontSize: fs(12),
      fontWeight: '600',
      color: colors.primary,
      marginTop: ms(3),
    },
    sectionLabel: {
      fontSize: fs(11.5),
      fontWeight: '700',
      letterSpacing: 0.6,
      color: colors.textMuted,
      marginBottom: ms(8),
      marginLeft: ms(4),
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: ms(18),
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: ms(20),
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(14),
      paddingVertical: ms(14),
    },
    rowIconWrap: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(12),
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: ms(12),
    },
    rowTextWrap: {
      flex: 1,
      marginRight: ms(8),
    },
    rowTitle: {
      fontSize: fs(15),
      fontWeight: '700',
      color: colors.textPrimary,
    },
    rowSubtitle: {
      fontSize: fs(12),
      fontWeight: '500',
      color: colors.textMuted,
      marginTop: ms(2),
    },
    rowDivider: {
      height: 1,
      backgroundColor: colors.borderSubtle,
      marginHorizontal: ms(14),
    },
    modeRow: {
      flexDirection: 'row',
      gap: ms(8),
      padding: ms(12),
    },
    modePill: {
      flex: 1,
      paddingVertical: ms(8),
      borderRadius: ms(12),
      backgroundColor: colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modePillActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryBorder,
    },
    modePillText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: colors.textSecondary,
    },
    modePillTextActive: {
      color: colors.primary,
      fontWeight: '800',
    },
    versionText: {
      textAlign: 'center',
      fontSize: fs(12),
      fontWeight: '600',
      color: colors.textSubtle,
      marginTop: ms(4),
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: ms(20),
    },
    modalCard: {
      width: '100%',
      maxWidth: ms(420),
      maxHeight: '82%',
      backgroundColor: colors.modalBg,
      borderRadius: ms(22),
      padding: ms(20),
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: ms(12),
    },
    modalTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
    },
    modalTitle: {
      fontSize: fs(18),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    closeBtn: {
      padding: ms(4),
    },
    policyScroll: {
      marginBottom: ms(16),
    },
    policyHeading: {
      fontSize: fs(14),
      fontWeight: '800',
      color: colors.textPrimary,
      marginTop: ms(10),
      marginBottom: ms(4),
    },
    policyBody: {
      fontSize: fs(13.5),
      lineHeight: fs(20),
      color: colors.textSecondary,
      fontWeight: '400',
    },
    modalDoneBtn: {
      backgroundColor: colors.primary,
      borderRadius: ms(14),
      paddingVertical: ms(12),
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalDoneText: {
      fontSize: fs(14.5),
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
