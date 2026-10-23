import { useAppNavigation } from '@/navigation';
import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const navigation = useAppNavigation();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [isShowPassword, setIsShowPassword] = useState<boolean>(false);

  const handleLogin = () => {

    if (email === '' || password === '') {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }
    setLoading(true);
    console.log("Email: ", email);
    console.log("Password: ", password);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      navigation.navigate('Home');
    }, 2000);

  };

  const toggleShowPassword = () => {

    setIsShowPassword(!isShowPassword);

  }


  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
              <Feather name="mail" size={19} color="#6B7280" style={styles.inputIcon} />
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
              <Feather name="lock" size={19} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="#9CA3AF"
                style={styles.textInput}
                secureTextEntry={!isShowPassword}
              />
              <TouchableOpacity activeOpacity={0.7} style={styles.eyeIconBtn} onPress={toggleShowPassword}>
                <Feather name={isShowPassword ? "eye" : "eye-off"} size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot Password Link */}
          <TouchableOpacity activeOpacity={0.7} style={styles.forgotPasswordContainer}>
            <Text style={styles.forgotPasswordText}>Forgot password?</Text>
          </TouchableOpacity>
        </View>

        {/* Primary Action Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.loginBtn}
          onPress={handleLogin}
        >
          <Text style={styles.loginBtnText}>Log in</Text>
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google Sign-In Button */}
        <TouchableOpacity activeOpacity={0.85} style={styles.googleBtn}>
          <Image
            source={require('../../../assets/images/google.png')}
            style={styles.googleIcon}
          />
          <Text style={styles.googleBtnText}>Continue with Google</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9FE',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: 12,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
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
    top: 15,
    right: 17,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E07A5F',
  },
  logoShapeTop: {
    position: 'absolute',
    top: 21,
    left: 20,
    width: 20,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  logoShapeStem: {
    position: 'absolute',
    top: 21,
    left: 20,
    width: 3.5,
    height: 30,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  logoShapeLoop: {
    position: 'absolute',
    top: 31,
    left: 20,
    width: 20,
    height: 20,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    borderRadius: 6,
  },
  logoShapeBar: {
    position: 'absolute',
    top: 35,
    left: 20,
    width: 13,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  appTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#131B2E',
    marginTop: 18,
    letterSpacing: -0.3,
  },
  appSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    marginTop: 6,
  },
  titleSection: {
    marginTop: 34,
    marginBottom: 20,
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
  },
  formSection: {
    marginBottom: 4,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#374151',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#EEF0F5',
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    color: '#111827',
    paddingVertical: 0,
  },
  eyeIconBtn: {
    padding: 4,
    marginLeft: 6,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 18,
  },
  forgotPasswordText: {
    color: '#075246',
    fontSize: 13.5,
    fontWeight: '700',
  },
  loginBtn: {
    backgroundColor: '#075246',
    height: 52,
    borderRadius: 16,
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
    fontSize: 15.5,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#9CA3AF',
    marginHorizontal: 14,
    letterSpacing: 0.5,
  },
  googleBtn: {
    backgroundColor: '#FFFFFF',
    height: 52,
    borderRadius: 16,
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
    width: 20,
    height: 20,
    resizeMode: 'contain',
    marginRight: 10,
  },
  googleBtnText: {
    color: '#1F2937',
    fontSize: 15,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 48,
    marginBottom: 16,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
  },
  signupLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#075246',
  },
});
