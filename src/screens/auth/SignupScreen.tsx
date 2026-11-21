import { useAppNavigation } from '@/navigation';
import { googleSignin, signUpWithEmail } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUserProfile } from '@/store/Slice/userSlice';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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

export default function SignupScreen() {

  const navigation = useAppNavigation();
  const dispatch = useAppDispatch();
  const isSetupCompleted = useAppSelector((state) => state.budget.isSetupCompleted);
  const { maxContentWidth } = useResponsive();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [collegeName, setCollegeName] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  const handleSignUp = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      Alert.alert('Missing Details', 'Please enter your full name, email, and password.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters long.');
      return;
    }

    try {
      setLoading(true);
      const user = await signUpWithEmail({
        email,
        password,
        fullName,
      });

      dispatch(
        setUserProfile({
          uid: user.uid,
          fullName: fullName.trim(),
          collegeName: collegeName.trim(),
          email: user.email || email.trim(),
          photoURL: user.photoURL || '',
        })
      );

      navigation.reset({
        index: 0,
        routes: [{ name: 'Setup' }],
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to create account.';
      Alert.alert('Sign Up Failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      const user = await googleSignin();
      dispatch(
        setUserProfile({
          uid: user.uid,
          fullName: user.displayName || user.email?.split('@')[0] || 'Student',
          collegeName: collegeName.trim(),
          email: user.email || '',
          photoURL: user.photoURL || '',
        })
      );
      navigation.reset({
        index: 0,
        routes: [{ name: isSetupCompleted ? 'MainTabs' : 'Setup' }],
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Google Sign-In failed.';
      if (!message.toLowerCase().includes('cancelled')) {
        Alert.alert('Google Sign-In Failed', message);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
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
          <View style={styles.logoOuterGlow}>
            <View style={styles.logoBadge}>
              <View style={styles.logoDot} />
              <View style={styles.logoShapeTop} />
              <View style={styles.logoShapeStem} />
              <View style={styles.logoShapeLoop} />
              <View style={styles.logoShapeBar} />
            </View>
          </View>

          <Text style={styles.appTitle}>Kitna Bacha</Text>
          <Text style={styles.appSubtitle}>Know how much you can spend today</Text>
        </View>

        {/* Section Heading */}
        <View style={styles.titleSection}>
          <Text style={styles.heading}>Create your account</Text>
          <Text style={styles.subheading}>Track your daily pocket money seamlessly</Text>
        </View>

        {/* Form Fields */}
        <View style={styles.formSection}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>FULL NAME</Text>
            <View style={styles.inputContainer}>
              <Feather name="user" size={ms(19)} color="#0D5C4E" style={styles.inputIcon} />
              <TextInput
                placeholder="Enter your full name"
                placeholderTextColor="#9CA3AF"
                value={fullName}
                onChangeText={setFullName}
                style={styles.textInput}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* College Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>EMAIL</Text>
            <View style={styles.inputContainer}>
              <Feather name="mail" size={ms(19)} color="#0D5C4E" style={styles.inputIcon} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email"
                placeholderTextColor="#9CA3AF"
                style={styles.textInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Create Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>CREATE PASSWORD</Text>
            <View style={styles.inputContainer}>
              <Feather name="lock" size={ms(19)} color="#0D5C4E" style={styles.inputIcon} />
              <TextInput
                placeholder="Min. 8 characters"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                style={styles.textInput}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity activeOpacity={0.7} style={styles.eyeIconBtn} onPress={toggleShowPassword}>
                <Feather name={showPassword ? "eye" : "eye-off"} size={ms(20)} color="#8D99AE" />
              </TouchableOpacity>
            </View>
          </View>

          {/* College / Campus (Optional) */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>COLLEGE / CAMPUS</Text>
              <Text style={styles.optionalText}>optional</Text>
            </View>
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons
                name="school-outline"
                size={ms(21)}
                color="#0D5C4E"
                style={styles.inputIcon}
              />
              <TextInput
                placeholder="IIT Bombay, DU, etc."
                placeholderTextColor="#9CA3AF"
                value={collegeName}
                onChangeText={setCollegeName}
                style={styles.textInput}
              />
            </View>
          </View>
        </View>

        {/* Terms of Service & Privacy Policy */}
        <Text style={styles.termsText}>
          By signing up, you agree to our{' '}
          <Text style={styles.termsLink}>Terms of Service</Text> &{'\n'}
          <Text style={styles.termsLink}>Privacy Policy</Text>
        </Text>

        {/* Primary Action Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.createAccountBtn, (loading || googleLoading) && { opacity: 0.7 }]}
          onPress={handleSignUp}
          disabled={loading || googleLoading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.createAccountBtnText}>Create Account</Text>
              <Feather name="arrow-right" size={ms(18)} color="#FFFFFF" style={styles.arrowIcon} />
            </>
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
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginLink}>Log in</Text>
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
    marginTop: ms(8),
  },
  logoOuterGlow: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(22),
    backgroundColor: '#EEF0FB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8C98BA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1.5,
    borderColor: '#E2E6F5',
  },
  logoBadge: {
    width: ms(46),
    height: ms(46),
    borderRadius: ms(14),
    backgroundColor: '#0F5147',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoDot: {
    position: 'absolute',
    top: ms(9),
    right: ms(10),
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: '#E07A5F',
  },
  logoShapeTop: {
    position: 'absolute',
    top: ms(13),
    left: ms(12),
    width: ms(14),
    height: ms(2.5),
    borderRadius: ms(1),
    backgroundColor: '#FFFFFF',
  },
  logoShapeStem: {
    position: 'absolute',
    top: ms(13),
    left: ms(12),
    width: ms(2.5),
    height: ms(21),
    borderRadius: ms(1),
    backgroundColor: '#FFFFFF',
  },
  logoShapeLoop: {
    position: 'absolute',
    top: ms(20),
    left: ms(12),
    width: ms(14),
    height: ms(14),
    borderWidth: ms(2.5),
    borderColor: '#FFFFFF',
    borderRadius: ms(4),
  },
  logoShapeBar: {
    position: 'absolute',
    top: ms(23),
    left: ms(12),
    width: ms(9),
    height: ms(2.5),
    borderRadius: ms(1),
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
    marginTop: ms(26),
    marginBottom: ms(20),
    alignItems: 'center',
  },
  heading: {
    fontSize: fs(23),
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
  },
  subheading: {
    fontSize: fs(13.5),
    fontWeight: '400',
    color: '#4B5563',
    marginTop: ms(5),
  },
  formSection: {
    marginBottom: ms(4),
  },
  inputGroup: {
    marginBottom: ms(16),
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(8),
  },
  label: {
    flexShrink: 1,
    fontSize: fs(11.5),
    fontWeight: '700',
    color: '#374151',
    letterSpacing: 0.5,
    marginBottom: ms(8),
  },
  optionalText: {
    marginLeft: ms(8),
    fontSize: fs(12),
    fontWeight: '600',
    color: '#6B7280',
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
  termsText: {
    fontSize: fs(12),
    lineHeight: fs(18),
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: ms(8),
    marginBottom: ms(20),
  },
  termsLink: {
    color: '#0D5C4E',
    fontWeight: '600',
  },
  createAccountBtn: {
    backgroundColor: '#0D5C4E',
    height: ms(52),
    borderRadius: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D5C4E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  createAccountBtnText: {
    color: '#FFFFFF',
    fontSize: fs(15.5),
    fontWeight: '700',
  },
  arrowIcon: {
    marginLeft: ms(8),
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
    marginTop: ms(32),
    marginBottom: ms(12),
  },
  footerText: {
    fontSize: fs(14),
    fontWeight: '500',
    color: '#4B5563',
  },
  loginLink: {
    fontSize: fs(14),
    fontWeight: '700',
    color: '#0D5C4E',
  },
});