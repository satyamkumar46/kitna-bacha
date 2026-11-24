import { useAppNavigation } from '@/navigation';
import { googleSignin, signInWithEmail } from '@/services/authService';
import { hydrateUserSession } from '@/store';
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

import { fs, MAX_CONTENT_WIDTH, ms, useResponsive } from '@/theme/responsive';

export default function LoginScreen() {
  const navigation = useAppNavigation();
  const { maxContentWidth } = useResponsive();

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
      Alert.alert('Missing Details', 'Please enter your email and password.');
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
      Alert.alert('Login Failed', message);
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
        Alert.alert('Google Sign-In Failed', message);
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
          {/* App Logo & Header */}
          <View style={styles.headerSection}>
            <View style={styles.logoBadge}>
              <View style={styles.logoDot} />
              <View style={styles.logoShapeTop} />
              <View style={styles.logoShapeStem} />
              <View style={styles.logoShapeLoop} />
              <View style={styles.logoShapeBar} />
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
                <Feather name="mail" size={ms(19)} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email address"
                  placeholderTextColor="#9CA3AF"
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
                <Feather name="lock" size={ms(19)} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                  secureTextEntry={!isShowPassword}
                />
                <TouchableOpacity activeOpacity={0.7} style={styles.eyeIconBtn} onPress={toggleShowPassword}>
                  <Feather name={isShowPassword ? "eye" : "eye-off"} size={ms(20)} color="#6B7280" />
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
              <ActivityIndicator color="#FFFFFF" />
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
              <ActivityIndicator color="#1F2937" />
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9FE',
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
    paddingTop: ms(16),
    paddingBottom: ms(36),
  },
  headerSection: {
    alignItems: 'center',
    marginTop: ms(12),
  },
  logoBadge: {
    width: ms(72),
    height: ms(72),
    borderRadius: ms(22),
    backgroundColor: '#075246',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 6,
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
    color: '#131B2E',
    marginTop: ms(18),
    letterSpacing: -0.3,
  },
  appSubtitle: {
    fontSize: fs(14),
    fontWeight: '500',
    color: '#4B5563',
    marginTop: ms(6),
  },
  titleSection: {
    marginTop: ms(34),
    marginBottom: ms(20),
  },
  heading: {
    fontSize: fs(23),
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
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
    color: '#374151',
    letterSpacing: 0.5,
    marginBottom: ms(8),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    height: ms(54),
    paddingHorizontal: ms(16),
    borderWidth: 1,
    borderColor: '#EEF0F5',
    shadowColor: '#101828',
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
    color: '#111827',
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
    color: '#075246',
    fontSize: fs(13.5),
    fontWeight: '700',
  },
  loginBtn: {
    backgroundColor: '#075246',
    height: ms(52),
    borderRadius: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  loginBtnText: {
    color: '#FFFFFF',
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
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: fs(11.5),
    fontWeight: '700',
    color: '#9CA3AF',
    marginHorizontal: ms(14),
    letterSpacing: 0.5,
  },
  googleBtn: {
    backgroundColor: '#FFFFFF',
    height: ms(52),
    borderRadius: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEF0F5',
    shadowColor: '#101828',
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
    color: '#1F2937',
    fontSize: fs(15),
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: ms(48),
    marginBottom: ms(16),
  },
  footerText: {
    fontSize: fs(14),
    fontWeight: '500',
    color: '#4B5563',
  },
  signupLink: {
    fontSize: fs(14),
    fontWeight: '700',
    color: '#075246',
  },
});
