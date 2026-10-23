import { useAppNavigation } from '@/navigation';
import { useAppDispatch } from '@/store/hooks';
import { setUserProfile } from '@/store/Slice/userSlice';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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

export default function SignupScreen() {

  const navigation = useAppNavigation();
  const dispatch = useAppDispatch();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [collegeName, setCollegeName] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const handleSignUp = () => {

    if (fullName === '' || email === '' || password === '') {
      Alert.alert("Please Enter required Detail")
    }

    // Validate email using regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (email != '') {

      // check that email id contain @ and .

      if (!emailRegex.test(email)) {
        // console.log(Error);
        Alert.alert("Please enter valid email");
        return;
      }
    }

    // password 8 characters check

    if (password != '') {

      // check that password contain atleast one special charater
      // check that password contain atleast one uppercase letter
      // check that password contain atleast one number
      // check that password contain atleast one lowercase letter

      if (password.length < 8) {
        Alert.alert("Please enter min 8 character");
        return;
      }
    }

    dispatch(
      setUserProfile({
        fullName,
        collegeName,
        email,
      })
    );

    navigation.navigate('Setup');

    // Simulate API call
    setTimeout(() => {
      navigation.navigate('Setup');
      Alert.alert("Account created successfully");
    }, 2000);
  }

  const toggleShowPassword = () => {
    setShowPassword(!showPassword);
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
              <Feather name="user" size={19} color="#0D5C4E" style={styles.inputIcon} />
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
              <Feather name="mail" size={19} color="#0D5C4E" style={styles.inputIcon} />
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
              <Feather name="lock" size={19} color="#0D5C4E" style={styles.inputIcon} />
              <TextInput
                placeholder="Min. 8 characters"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                style={styles.textInput}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity activeOpacity={0.7} style={styles.eyeIconBtn} onPress={toggleShowPassword}>
                <Feather name={showPassword ? "eye" : "eye-off"} size={20} color="#8D99AE" />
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
                size={21}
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
          style={styles.createAccountBtn}
          onPress={handleSignUp}
        >
          <Text style={styles.createAccountBtnText}>Create Account</Text>
          <Feather name="arrow-right" size={18} color="#FFFFFF" style={styles.arrowIcon} />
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
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginLink}>Log in</Text>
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
    marginTop: 8,
  },
  logoOuterGlow: {
    width: 68,
    height: 68,
    borderRadius: 22,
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
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0F5147',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E07A5F',
  },
  logoShapeTop: {
    position: 'absolute',
    top: 13,
    left: 12,
    width: 14,
    height: 2.5,
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
  },
  logoShapeStem: {
    position: 'absolute',
    top: 13,
    left: 12,
    width: 2.5,
    height: 21,
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
  },
  logoShapeLoop: {
    position: 'absolute',
    top: 20,
    left: 12,
    width: 14,
    height: 14,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    borderRadius: 4,
  },
  logoShapeBar: {
    position: 'absolute',
    top: 23,
    left: 12,
    width: 9,
    height: 2.5,
    borderRadius: 1,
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
    marginTop: 26,
    marginBottom: 20,
    alignItems: 'center',
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
  },
  subheading: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#4B5563',
    marginTop: 5,
  },
  formSection: {
    marginBottom: 4,
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#374151',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optionalText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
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
  termsText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  termsLink: {
    color: '#0D5C4E',
    fontWeight: '600',
  },
  createAccountBtn: {
    backgroundColor: '#0D5C4E',
    height: 52,
    borderRadius: 16,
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
    fontSize: 15.5,
    fontWeight: '700',
  },
  arrowIcon: {
    marginLeft: 8,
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
    marginTop: 32,
    marginBottom: 12,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D5C4E',
  },
});