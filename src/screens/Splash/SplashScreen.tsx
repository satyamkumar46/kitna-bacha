import { useAppNavigation } from '@/navigation';
import Feather from '@expo/vector-icons/Feather';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SplashScreen() {
    const navigation = useAppNavigation();

    // Animation values
    const logoScale = useRef(new Animated.Value(0.8)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const pulseScale = useRef(new Animated.Value(1)).current;
    const pulseOpacity = useRef(new Animated.Value(0.7)).current;
    const contentFade = useRef(new Animated.Value(0)).current;
    const contentSlide = useRef(new Animated.Value(16)).current;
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

        // 4. Smooth transition to Login
        const navTimer = setTimeout(() => {
            navigation.replace('Login');
        }, 2800);

        return () => {
            pulseLoop.stop();
            clearTimeout(textTimer);
            clearTimeout(navTimer);
        };
    }, [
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
        <SafeAreaView style={styles.container}>
            <StatusBar style="light" />

            {/* Decorative background aura rings */}
            <View style={styles.bgRingLarge} />
            <View style={styles.bgRingMedium} />

            {/* Top Header Bar */}
            <View style={styles.topBar}>
                <View style={styles.trustBadge}>
                    <Feather name="shield" size={13} color="#6EE7B7" />
                    <Text style={styles.trustBadgeText}>STUDENT EXPENSE COMPASS</Text>
                </View>
            </View>

            {/* Hero Center Section */}
            <View style={styles.centerSection}>
                {/* Animated Brand Emblem with Pulse Rings */}
                <View style={styles.logoWrapper}>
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
                        {
                            opacity: contentFade,
                            transform: [{ translateY: contentSlide }],
                        },
                    ]}
                >
                    <Text style={styles.brandTitle}>Kitna Bacha</Text>
                    <Text style={styles.brandTagline}>
                        Know how much you can spend today
                    </Text>

                    {/* Micro Feature Chip */}
                    <View style={styles.featurePill}>
                        <View style={styles.pillPulseDot} />
                        <Text style={styles.featurePillText}>
                            Daily limit dynamically calculated
                        </Text>
                    </View>
                </Animated.View>
            </View>

            {/* Bottom Progress Card & Caption */}
            <Animated.View style={[styles.bottomSection, { opacity: footerFade }]}>
                <View style={styles.progressCard}>
                    <View style={styles.progressBarBg}>
                        <Animated.View
                            style={[styles.progressBarFill, { width: progressWidth }]}
                        />
                    </View>

                    <View style={styles.progressRow}>
                        <Text style={styles.statusText}>{statusText}</Text>
                        <View style={styles.liveBadge}>
                            <View style={styles.liveGreenDot} />
                            <Text style={styles.liveText}>READY</Text>
                        </View>
                    </View>
                </View>

                {/* Footer Guarantee */}
                <View style={styles.footerRow}>
                    <Feather name="check-circle" size={13} color="#6EE7B7" />
                    <Text style={styles.footerText}>
                        Never run out of money before month end
                    </Text>
                </View>
            </Animated.View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#063D34',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 24,
        position: 'relative',
        overflow: 'hidden',
    },
    // Subtle atmospheric circular accents
    bgRingLarge: {
        position: 'absolute',
        top: -120,
        alignSelf: 'center',
        width: 440,
        height: 440,
        borderRadius: 220,
        borderWidth: 1,
        borderColor: 'rgba(167, 243, 208, 0.06)',
        backgroundColor: 'rgba(11, 74, 63, 0.45)',
    },
    bgRingMedium: {
        position: 'absolute',
        top: -40,
        alignSelf: 'center',
        width: 280,
        height: 280,
        borderRadius: 140,
        borderWidth: 1,
        borderColor: 'rgba(167, 243, 208, 0.08)',
    },
    // Top Header Bar
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
        paddingTop: 4,
    },
    trustBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255, 255, 255, 0.07)',
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    trustBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#6EE7B7',
        letterSpacing: 0.8,
    },
    skipButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    skipText: {
        fontSize: 13,
        color: '#E2E8F0',
        fontWeight: '600',
    },
    // Center Section
    centerSection: {
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    logoWrapper: {
        width: 130,
        height: 130,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        position: 'relative',
    },
    pulseRing: {
        position: 'absolute',
        width: 96,
        height: 96,
        borderRadius: 30,
        backgroundColor: 'rgba(52, 211, 153, 0.18)',
        borderWidth: 1.5,
        borderColor: 'rgba(52, 211, 153, 0.35)',
    },
    outerGlowBadge: {
        position: 'absolute',
        width: 106,
        height: 106,
        borderRadius: 34,
        backgroundColor: 'rgba(7, 82, 70, 0.55)',
    },
    logoBadge: {
        width: 86,
        height: 86,
        borderRadius: 26,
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
        top: 18,
        right: 20,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E07A5F',
        shadowColor: '#E07A5F',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 4,
        elevation: 3,
    },
    logoShapeTop: {
        position: 'absolute',
        top: 25,
        left: 23,
        width: 24,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#FFFFFF',
    },
    logoShapeStem: {
        position: 'absolute',
        top: 25,
        left: 23,
        width: 5,
        height: 34,
        borderRadius: 2.5,
        backgroundColor: '#FFFFFF',
    },
    logoShapeLoop: {
        position: 'absolute',
        bottom: 23,
        left: 23,
        width: 34,
        height: 22,
        borderRadius: 11,
        borderWidth: 4.5,
        borderColor: '#FFFFFF',
    },
    logoShapeBar: {
        position: 'absolute',
        top: 35,
        left: 23,
        width: 19,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#FFFFFF',
    },
    // Typography
    brandTextSection: {
        alignItems: 'center',
    },
    brandTitle: {
        fontSize: 36,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: -0.6,
        textAlign: 'center',
        marginBottom: 8,
    },
    brandTagline: {
        fontSize: 15,
        fontWeight: '500',
        color: '#A7F3D0',
        textAlign: 'center',
        marginBottom: 20,
    },
    featurePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.09)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    pillPulseDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#34D399',
    },
    featurePillText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#F1F5F9',
        letterSpacing: 0.2,
    },
    // Bottom Progress Card
    bottomSection: {
        width: '100%',
        alignItems: 'center',
        gap: 14,
        zIndex: 10,
    },
    progressCard: {
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    progressBarBg: {
        height: 5,
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        borderRadius: 2.5,
        overflow: 'hidden',
        marginBottom: 10,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#34D399',
        borderRadius: 2.5,
    },
    progressRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#CBD5E1',
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    liveGreenDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#34D399',
    },
    liveText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#A7F3D0',
        letterSpacing: 0.8,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    footerText: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },
});
