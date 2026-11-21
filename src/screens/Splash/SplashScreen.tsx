import { useAppNavigation } from '@/navigation';
import { subscribeToAuthChanges } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearUser, setUserProfile } from '@/store/Slice/userSlice';
import Feather from '@expo/vector-icons/Feather';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    fs,
    isSmallDevice,
    MAX_CONTENT_WIDTH,
    MAX_FONT_MULTIPLIER,
    ms,
    s,
    useResponsive,
    vs,
} from '@/theme/responsive';

export default function SplashScreen() {
    const navigation = useAppNavigation();
    const dispatch = useAppDispatch();
    const isSetupCompleted = useAppSelector((state) => state.budget.isSetupCompleted);
    const { isLandscape, isCompactHeight, maxContentWidth } = useResponsive();
    const isLandscapePhone = isLandscape && isCompactHeight;

    const authResolvedRef = useRef(false);
    const currentUserRef = useRef<User | null>(null);
    const minDelayDoneRef = useRef(false);
    const navigatedRef = useRef(false);
    const isSetupCompletedRef = useRef(isSetupCompleted);
    isSetupCompletedRef.current = isSetupCompleted;

    // Animation values
    const logoScale = useRef(new Animated.Value(0.8)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const pulseScale = useRef(new Animated.Value(1)).current;
    const pulseOpacity = useRef(new Animated.Value(0.7)).current;
    const contentFade = useRef(new Animated.Value(0)).current;
    const contentSlide = useRef(new Animated.Value(ms(16))).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const footerFade = useRef(new Animated.Value(0)).current;

    const [statusText, setStatusText] = useState('Syncing daily limits...');

    useEffect(() => {
        ExpoSplashScreen.hideAsync().catch(() => {});

        // 1. Snappy entrance animation for logo & text
        Animated.parallel([
            Animated.timing(logoOpacity, {
                toValue: 1,
                duration: 450,
                useNativeDriver: true,
            }),
            Animated.spring(logoScale, {
                toValue: 1,
                friction: 7,
                tension: 60,
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(180),
                Animated.parallel([
                    Animated.timing(contentFade, {
                        toValue: 1,
                        duration: 450,
                        useNativeDriver: true,
                    }),
                    Animated.timing(contentSlide, {
                        toValue: 0,
                        duration: 450,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                    Animated.timing(footerFade, {
                        toValue: 1,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                ]),
            ]),
        ]).start();

        // 2. Ambient pulse ring animation around brand emblem
        const pulseLoop = Animated.loop(
            Animated.parallel([
                Animated.timing(pulseScale, {
                    toValue: 1.45,
                    duration: 1600,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseOpacity, {
                    toValue: 0,
                    duration: 1600,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
            ])
        );
        pulseLoop.start();

        // 3. Realistic loading progress
        Animated.timing(progressAnim, {
            toValue: 1,
            duration: 2300,
            easing: Easing.bezier(0.2, 0.8, 0.2, 1),
            useNativeDriver: false,
        }).start();

        const textTimer = setTimeout(() => {
            setStatusText('Calculated for today');
        }, 1300);

        const tryNavigate = () => {
            if (navigatedRef.current || !authResolvedRef.current || !minDelayDoneRef.current) {
                return;
            }
            navigatedRef.current = true;
            const user = currentUserRef.current;
            if (user) {
                dispatch(
                    setUserProfile({
                        uid: user.uid,
                        fullName: user.displayName || user.email?.split('@')[0] || 'Student',
                        email: user.email || '',
                        photoURL: user.photoURL || '',
                    })
                );
                navigation.replace(isSetupCompletedRef.current ? 'MainTabs' : 'Setup');
            } else {
                dispatch(clearUser());
                navigation.replace('Login');
            }
        };

        const unsubscribeAuth = subscribeToAuthChanges((user) => {
            currentUserRef.current = user;
            authResolvedRef.current = true;
            tryNavigate();
        });

        // 4. Smooth transition once splash finishes and auth state is resolved
        const navTimer = setTimeout(() => {
            minDelayDoneRef.current = true;
            tryNavigate();
        }, 2800);

        return () => {
            pulseLoop.stop();
            clearTimeout(textTimer);
            clearTimeout(navTimer);
            unsubscribeAuth();
        };
    }, [
        dispatch,
        navigation,
        logoScale,
        logoOpacity,
        pulseScale,
        pulseOpacity,
        contentFade,
        contentSlide,
        progressAnim,
        footerFade,
    ]);

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
            <StatusBar style="light" />

            {/* Decorative background aura rings */}
            <View style={styles.bgRingLarge} />
            <View style={styles.bgRingMedium} />

            <ScrollView
                contentContainerStyle={[
                    styles.scrollContent,
                    isLandscapePhone && styles.scrollContentLandscape,
                ]}
                showsVerticalScrollIndicator={false}
                bounces={false}
            >
                {/* Top Header Bar */}
                <View style={[styles.topBar, { maxWidth: maxContentWidth }]}>
                    <View style={styles.trustBadge}>
                        <Feather name="shield" size={ms(13)} color="#6EE7B7" />
                        <Text style={styles.trustBadgeText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>STUDENT EXPENSE COMPASS</Text>
                    </View>
                </View>

                {/* Hero Center Section */}
                <View
                    style={[
                        styles.centerSection,
                        { maxWidth: maxContentWidth },
                        isLandscapePhone && styles.centerSectionLandscape,
                    ]}
                >
                    {/* Animated Brand Emblem with Pulse Rings */}
                    <View style={[styles.logoWrapper, isLandscapePhone && styles.logoWrapperLandscape]}>
                        <Animated.View
                            style={[
                                styles.pulseRing,
                                {
                                    transform: [{ scale: pulseScale }],
                                    opacity: pulseOpacity,
                                },
                            ]}
                        />
                        <View style={styles.outerGlowBadge} />

                        {/* Core App Badge */}
                        <Animated.View
                            style={[
                                styles.logoBadge,
                                {
                                    opacity: logoOpacity,
                                    transform: [{ scale: logoScale }],
                                },
                            ]}
                        >
                            {/* Geometric Monogram Icon */}
                            <View style={styles.logoDot} />
                            <View style={styles.logoShapeTop} />
                            <View style={styles.logoShapeStem} />
                            <View style={styles.logoShapeLoop} />
                            <View style={styles.logoShapeBar} />
                        </Animated.View>
                    </View>

                    {/* Brand Text Section */}
                    <Animated.View
                        style={[
                            styles.brandTextSection,
                            isLandscapePhone && styles.brandTextSectionLandscape,
                            {
                                opacity: contentFade,
                                transform: [{ translateY: contentSlide }],
                            },
                        ]}
                    >
                        <Text style={styles.brandTitle} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>Kitna Bacha</Text>
                        <Text
                            style={[
                                styles.brandTagline,
                                isLandscapePhone && styles.brandTaglineLandscape,
                            ]}
                            maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                        >
                            Know how much you can spend today
                        </Text>

                        {/* Micro Feature Chip */}
                        <View style={styles.featurePill}>
                            <View style={styles.pillPulseDot} />
                            <Text style={styles.featurePillText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
                                Daily limit dynamically calculated
                            </Text>
                        </View>
                    </Animated.View>
                </View>

                {/* Bottom Progress Card & Caption */}
                <Animated.View
                    style={[
                        styles.bottomSection,
                        { maxWidth: maxContentWidth, opacity: footerFade },
                        isLandscapePhone && styles.bottomSectionLandscape,
                    ]}
                >
                    <View style={styles.progressCard}>
                        <View style={styles.progressBarBg}>
                            <Animated.View
                                style={[styles.progressBarFill, { width: progressWidth }]}
                            />
                        </View>

                        <View style={styles.progressRow}>
                            <Text style={styles.statusText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>{statusText}</Text>
                            <View style={styles.liveBadge}>
                                <View style={styles.liveGreenDot} />
                                <Text style={styles.liveText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>READY</Text>
                            </View>
                        </View>
                    </View>

                    {/* Footer Guarantee */}
                    <View style={styles.footerRow}>
                        <Feather name="check-circle" size={ms(13)} color="#6EE7B7" />
                        <Text style={styles.footerText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
                            Never run out of money before month end
                        </Text>
                    </View>
                </Animated.View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#063D34',
        position: 'relative',
        overflow: 'hidden',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: ms(24),
        paddingTop: ms(isSmallDevice ? 8 : 12),
        paddingBottom: ms(isSmallDevice ? 16 : 24),
    },
    scrollContentLandscape: {
        paddingTop: ms(6),
        paddingBottom: ms(10),
        gap: ms(12),
    },
    centerSectionLandscape: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: ms(28),
    },
    logoWrapperLandscape: {
        marginBottom: 0,
    },
    brandTextSectionLandscape: {
        alignItems: 'flex-start',
        flexShrink: 1,
    },
    brandTaglineLandscape: {
        textAlign: 'left',
        marginBottom: ms(10),
    },
    bottomSectionLandscape: {
        gap: ms(8),
    },
    // Subtle atmospheric circular accents
    bgRingLarge: {
        position: 'absolute',
        top: vs(-120),
        alignSelf: 'center',
        width: s(440),
        height: s(440),
        borderRadius: s(220),
        borderWidth: 1,
        borderColor: 'rgba(167, 243, 208, 0.06)',
        backgroundColor: 'rgba(11, 74, 63, 0.45)',
    },
    bgRingMedium: {
        position: 'absolute',
        top: vs(-40),
        alignSelf: 'center',
        width: s(280),
        height: s(280),
        borderRadius: s(140),
        borderWidth: 1,
        borderColor: 'rgba(167, 243, 208, 0.08)',
    },
    // Top Header Bar
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
        paddingTop: ms(4),
        width: '100%',
        maxWidth: MAX_CONTENT_WIDTH,
        alignSelf: 'center',
    },
    trustBadge: {
        flexDirection: 'row',
        flexShrink: 1,
        alignItems: 'center',
        gap: ms(6),
        backgroundColor: 'rgba(255, 255, 255, 0.07)',
        paddingHorizontal: ms(11),
        paddingVertical: ms(6),
        borderRadius: ms(20),
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    trustBadgeText: {
        fontSize: fs(10),
        fontWeight: '700',
        color: '#6EE7B7',
        letterSpacing: 0.8,
    },
    skipButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ms(3),
        paddingHorizontal: ms(12),
        paddingVertical: ms(6),
        borderRadius: ms(16),
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    skipText: {
        fontSize: fs(13),
        color: '#E2E8F0',
        fontWeight: '600',
    },
    // Center Section
    centerSection: {
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
        width: '100%',
        maxWidth: MAX_CONTENT_WIDTH,
        alignSelf: 'center',
        flexShrink: 1,
    },
    logoWrapper: {
        width: ms(130),
        height: ms(130),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: ms(isSmallDevice ? 14 : 24),
        position: 'relative',
    },
    pulseRing: {
        position: 'absolute',
        width: ms(96),
        height: ms(96),
        borderRadius: ms(30),
        backgroundColor: 'rgba(52, 211, 153, 0.18)',
        borderWidth: 1.5,
        borderColor: 'rgba(52, 211, 153, 0.35)',
    },
    outerGlowBadge: {
        position: 'absolute',
        width: ms(106),
        height: ms(106),
        borderRadius: ms(34),
        backgroundColor: 'rgba(7, 82, 70, 0.55)',
    },
    logoBadge: {
        width: ms(86),
        height: ms(86),
        borderRadius: ms(26),
        backgroundColor: '#075246',
        borderWidth: 1.5,
        borderColor: 'rgba(167, 243, 208, 0.35)',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 8,
    },
    logoDot: {
        position: 'absolute',
        top: ms(18),
        right: ms(20),
        width: ms(8),
        height: ms(8),
        borderRadius: ms(4),
        backgroundColor: '#E07A5F',
        shadowColor: '#E07A5F',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 4,
        elevation: 3,
    },
    logoShapeTop: {
        position: 'absolute',
        top: ms(25),
        left: ms(23),
        width: ms(24),
        height: ms(4),
        borderRadius: ms(2),
        backgroundColor: '#FFFFFF',
    },
    logoShapeStem: {
        position: 'absolute',
        top: ms(25),
        left: ms(23),
        width: ms(5),
        height: ms(34),
        borderRadius: ms(2.5),
        backgroundColor: '#FFFFFF',
    },
    logoShapeLoop: {
        position: 'absolute',
        bottom: ms(23),
        left: ms(23),
        width: ms(34),
        height: ms(22),
        borderRadius: ms(11),
        borderWidth: 4.5,
        borderColor: '#FFFFFF',
    },
    logoShapeBar: {
        position: 'absolute',
        top: ms(35),
        left: ms(23),
        width: ms(19),
        height: ms(4),
        borderRadius: ms(2),
        backgroundColor: '#FFFFFF',
    },
    // Typography
    brandTextSection: {
        alignItems: 'center',
    },
    brandTitle: {
        fontSize: fs(36),
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: -0.6,
        textAlign: 'center',
        marginBottom: ms(8),
    },
    brandTagline: {
        fontSize: fs(15),
        fontWeight: '500',
        color: '#A7F3D0',
        textAlign: 'center',
        marginBottom: ms(isSmallDevice ? 14 : 20),
    },
    featurePill: {
        flexDirection: 'row',
        maxWidth: '100%',
        alignItems: 'center',
        gap: ms(8),
        paddingHorizontal: ms(14),
        paddingVertical: ms(7),
        borderRadius: ms(20),
        backgroundColor: 'rgba(255, 255, 255, 0.09)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    pillPulseDot: {
        width: ms(6),
        height: ms(6),
        borderRadius: ms(3),
        backgroundColor: '#34D399',
    },
    featurePillText: {
        fontSize: fs(12),
        fontWeight: '600',
        color: '#F1F5F9',
        letterSpacing: 0.2,
        flexShrink: 1,
    },
    // Bottom Progress Card
    bottomSection: {
        width: '100%',
        maxWidth: MAX_CONTENT_WIDTH,
        alignSelf: 'center',
        alignItems: 'center',
        gap: ms(isSmallDevice ? 10 : 14),
        zIndex: 10,
    },
    progressCard: {
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: ms(16),
        padding: ms(isSmallDevice ? 12 : 16),
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    progressBarBg: {
        height: ms(5),
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        borderRadius: ms(2.5),
        overflow: 'hidden',
        marginBottom: ms(10),
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#34D399',
        borderRadius: ms(2.5),
    },
    progressRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusText: {
        fontSize: fs(12),
        fontWeight: '600',
        color: '#CBD5E1',
        flexShrink: 1,
        marginRight: ms(8),
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ms(5),
    },
    liveGreenDot: {
        width: ms(6),
        height: ms(6),
        borderRadius: ms(3),
        backgroundColor: '#34D399',
    },
    liveText: {
        fontSize: fs(10),
        fontWeight: '800',
        color: '#A7F3D0',
        letterSpacing: 0.8,
    },
    footerRow: {
        flexDirection: 'row',
        maxWidth: '100%',
        alignItems: 'center',
        gap: ms(6),
    },
    footerText: {
        fontSize: fs(12),
        color: '#94A3B8',
        fontWeight: '500',
        flexShrink: 1,
        textAlign: 'center',
    },
});
