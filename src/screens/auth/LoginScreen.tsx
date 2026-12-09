import { showAlert } from '@/components/AlertModal';
import { useAppNavigation } from '@/navigation';
import { googleSignin, signInWithEmail } from '@/services/authService';
import { hydrateUserSession } from '@/store';
import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';

export default function LoginScreen() {
  const navigation = useAppNavigation();
  const { maxContentWidth } = useResponsive();
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [isShowPassword, setIsShowPassword] = useState<boolean>(false);

  const navigateAfterAuth = (isSetupCompleted: boolean) => {
    navigation.reset({
      index: 0,
      routes: [{ name: isSetupCompleted ? 'MainTabs' : 'Setup' }],
    });
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      showAlert({
        title: 'Missing Details',
        message: 'Please enter your email and password.',
        type: 'warning',
      });
      return;
    }

    try {
      setLoading(true);
      const user = await signInWithEmail(email, password);
      const isSetupCompleted = await hydrateUserSession({
        uid: user.uid,
        fullName: user.displayName || user.email?.split('@')[0] || 'Student',
        email: user.email || email.trim(),
        photoURL: user.photoURL || '',
      });


      navigateAfterAuth(isSetupCompleted);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to log in.';
      showAlert({
        title: 'Login Failed',
        message,
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      const user = await googleSignin();
      const isSetupCompleted = await hydrateUserSession({
        uid: user.uid,
        fullName: user.displayName || user.email?.split('@')[0] || 'Student',
        email: user.email || '',
        photoURL: user.photoURL || '',
      });
      navigateAfterAuth(isSetupCompleted);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Google Sign-In failed.';
      if (!message.toLowerCase().includes('cancelled')) {
        showAlert({
          title: 'Google Sign-In Failed',
          message,
          type: 'error',
        });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // const handleForgotPassword = async () => {
  //   if (!email.trim()) {
  //     Alert.alert('Enter Email', 'Please enter your email address first so we can send a reset link.');
  //     return;
  //   }

  //   try {
  //     await resetPassword(email);
  //     Alert.alert('Reset Link Sent', `A password reset link has been sent to ${email.trim()}.`);
  //   } catch (error: unknown) {
  //     const message = error instanceof Error ? error.message : 'Could not send reset email.';
  //     Alert.alert('Reset Failed', message);
  //   }
  // };

  const toggleShowPassword = () => {
    setIsShowPassword(!isShowPassword);
  };


  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { maxWidth: maxContentWidth }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Theme Toggle */}
          <View style={styles.topUtilityRow}>
            <TouchableOpacity
              style={styles.themeToggleBtn}
              onPress={toggleTheme}
              activeOpacity={0.7}
              accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <Feather name={isDark ? 'sun' : 'moon'} size={ms(18)} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* App Logo & Header */}
          <View style={styles.headerSection}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../../assets/images/auth-logo.png')}
                style={styles.logoImage}
                resizeMode="cover"
              />
            </View>

            <Text style={styles.appTitle}>Kitna Bacha</Text>
            <Text style={styles.appSubtitle}>Know how much you can spend today</Text>
          </View>

          {/* Section Heading */}
          <View style={styles.titleSection}>
            <Text style={styles.heading}>Welcome back</Text>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>EMAIL</Text>
              <View style={styles.inputContainer}>
                <Feather name="mail" size={ms(19)} color={colors.iconMuted} style={styles.inputIcon} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email address"
                  placeholderTextColor={colors.placeholder}
                  style={styles.textInput}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>PASSWORD</Text>
              <View style={styles.inputContainer}>
                <Feather name="lock" size={ms(19)} color={colors.iconMuted} style={styles.inputIcon} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.placeholder}
                  style={styles.textInput}
                  secureTextEntry={!isShowPassword}
                />
                <TouchableOpacity activeOpacity={0.7} style={styles.eyeIconBtn} onPress={toggleShowPassword}>
                  <Feather name={isShowPassword ? "eye" : "eye-off"} size={ms(20)} color={colors.iconMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot Password Link */}
            {/* <TouchableOpacity
              activeOpacity={0.7}
              style={styles.forgotPasswordContainer}
              onPress={handleForgotPassword}
              disabled={loading || googleLoading}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity> */}
          </View>

          {/* Primary Action Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.loginBtn, (loading || googleLoading) && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading || googleLoading}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.loginBtnText}>Log in</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google Sign-In Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.googleBtn, (loading || googleLoading) && { opacity: 0.7 }]}
            onPress={handleGoogleSignIn}
            disabled={loading || googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={colors.textPrimary} />
            ) : (
              <>
                <Image
                  source={require('../../../assets/images/google.png')}
                  style={styles.googleIcon}
                />
                <Text style={styles.googleBtnText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New here? </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('Signup')}
            >
              <Text style={styles.signupLink}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: ms(24),
    paddingTop: ms(12),
    paddingBottom: ms(36),
  },
  topUtilityRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  themeToggleBtn: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSection: {
    alignItems: 'center',
    marginTop: ms(4),
  },
  logoBadge: {
    width: ms(76),
    height: ms(76),
    borderRadius: ms(22),
    backgroundColor: '#063D34',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 6,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoDot: {
    position: 'absolute',
    top: ms(15),
    right: ms(17),
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#E07A5F',
  },
  logoShapeTop: {
    position: 'absolute',
    top: ms(21),
    left: ms(20),
    width: ms(20),
    height: ms(3),
    borderRadius: ms(1.5),
    backgroundColor: '#FFFFFF',
  },
  logoShapeStem: {
    position: 'absolute',
    top: ms(21),
    left: ms(20),
    width: ms(3.5),
    height: ms(30),
    borderRadius: ms(1.5),
    backgroundColor: '#FFFFFF',
  },
  logoShapeLoop: {
    position: 'absolute',
    top: ms(31),
    left: ms(20),
    width: ms(20),
    height: ms(20),
    borderWidth: ms(3.5),
    borderColor: '#FFFFFF',
    borderRadius: ms(6),
  },
  logoShapeBar: {
    position: 'absolute',
    top: ms(35),
    left: ms(20),
    width: ms(13),
    height: ms(3),
    borderRadius: ms(1.5),
    backgroundColor: '#FFFFFF',
  },
  appTitle: {
    fontSize: fs(26),
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: ms(18),
    letterSpacing: -0.3,
  },
  appSubtitle: {
    fontSize: fs(14),
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: ms(6),
  },
  titleSection: {
    marginTop: ms(30),
    marginBottom: ms(20),
    alignItems: 'center',
  },
  heading: {
    fontSize: fs(23),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  formSection: {
    marginBottom: ms(4),
  },
  inputGroup: {
    marginBottom: ms(16),
  },
  label: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: ms(8),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: ms(16),
    height: ms(54),
    paddingHorizontal: ms(16),
    borderWidth: 1,
    borderColor: colors.inputBorder,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  inputIcon: {
    marginRight: ms(10),
  },
  textInput: {
    flex: 1,
    fontSize: fs(14.5),
    fontWeight: '500',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  eyeIconBtn: {
    padding: ms(4),
    marginLeft: ms(6),
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: ms(2),
    marginBottom: ms(18),
  },
  forgotPasswordText: {
    color: colors.primary,
    fontSize: fs(13.5),
    fontWeight: '700',
  },
  loginBtn: {
    backgroundColor: colors.primary,
    height: ms(52),
    borderRadius: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  loginBtnText: {
    color: colors.onPrimary,
    fontSize: fs(15.5),
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: ms(22),
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.divider,
  },
  dividerText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: colors.textSubtle,
    marginHorizontal: ms(14),
    letterSpacing: 0.5,
  },
  googleBtn: {
    backgroundColor: colors.surface,
    height: ms(52),
    borderRadius: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  googleIcon: {
    width: ms(20),
    height: ms(20),
    resizeMode: 'contain',
    marginRight: ms(10),
  },
  googleBtnText: {
    flexShrink: 1,
    color: colors.textPrimary,
    fontSize: fs(15),
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: ms(44),
    marginBottom: ms(16),
  },
  footerText: {
    fontSize: fs(14),
    fontWeight: '500',
    color: colors.textMuted,
  },
  signupLink: {
    fontSize: fs(14),
    fontWeight: '700',
    color: colors.primary,
  },
});
