import { showAlert } from '@/components/AlertModal';
import { useAppNavigation } from '@/navigation';
import { updateBudget } from '@/services/budgetService';
import { useAppDispatch } from '@/store/hooks';
import { setMonthlyBudget } from '@/store/Slice/budgetSlice';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useState } from 'react';
import {
    KeyboardAvoidingView,
    PixelRatio,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SetupScreen() {

    const [pocketMoney, setPocketMoney] = useState('');
    const [isPocketMoneyAdded, setIsPocketMoneyAdded] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const navigation = useAppNavigation();
    const dispatch = useAppDispatch();
    const insets = useSafeAreaInsets();
    const { maxContentWidth } = useResponsive();
    const { colors } = useTheme();
    const styles = useMemo(() => createStyles(colors), [colors]);

    // Per-character width of the amount input, scaled with the font (and capped OS font scaling).
    const amountCharWidth = ms(23, 0.4) * Math.min(PixelRatio.getFontScale(), MAX_FONT_MULTIPLIER);

    const handleQuickAdd = (amount: number) => {
        const current = parseInt(pocketMoney, 10) || 0;
        setPocketMoney(String(current + amount));
    };


    const handleStartTracking = async () => {
        const amount = Number(pocketMoney.trim());

        if (pocketMoney.trim() === '') {
            showAlert({
                title: 'Missing Pocket Money',
                message: 'Please add your pocket money before starting.',
                type: 'warning',
            });
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            showAlert({
                title: 'Invalid Amount',
                message: 'Please enter an amount greater than ₹ 0.',
                type: 'warning',
            });
            return;
        }

        if (isSaving) return;

        try {
            setIsSaving(true);

            console.log('Saving budget to MongoDB:', amount);

            // 1. Call backend PUT API
            const response = await updateBudget(amount);

            console.log('Budget saved successfully:', response);

            // 2. Update Redux after successful API response
            dispatch(
                setMonthlyBudget({
                    monthlyAllowance: amount,
                })
            );

            // 3. Navigate after successful save
            navigation.navigate('MainTabs');

        } catch (error) {
            console.error('Budget save error:', error);

            showAlert({
                title: 'Budget Save Failed',
                message:
                    error instanceof Error
                        ? error.message
                        : 'Unable to save budget. Please try again.',
                type: 'error',
            });
        } finally {
            setIsSaving(false);
        }
    };



    const parsedAmount = parseInt(pocketMoney, 10);
    const dailyBurn = !isNaN(parsedAmount) && parsedAmount > 0 ? Math.round(parsedAmount / 30) : 100;

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { maxWidth: maxContentWidth, paddingBottom: ms(28) + insets.bottom },
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Header Title & Subtitle */}
                    <View style={styles.headerSection}>
                        <Text style={styles.heading}>
                            How much money do you{'\n'}have this month?
                        </Text>
                        <Text style={styles.subheading}>
                            Enter your monthly allowance or pocket money. We will calculate what
                            you can spend each day so you never run out before month-end.
                        </Text>
                    </View>

                    {/* Pocket Money Input Card */}
                    <View style={styles.pocketMoneyCard}>
                        <View style={styles.cardHeader}>
                            <Text
                                style={styles.cardHeaderTitle}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.8}
                                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                            >TOTAL MONTHLY POCKET MONEY</Text>
                            <TouchableOpacity activeOpacity={0.7} style={styles.clearBtn} onPress={() => setPocketMoney('')}>
                                <MaterialCommunityIcons
                                    name="close-box-outline"
                                    size={ms(16)}
                                    color={colors.textMuted}
                                />
                                <Text style={styles.clearBtnText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>Clear</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Amount Input Area */}
                        <View style={styles.inputArea}>
                            <Text style={styles.currencySymbol} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>₹</Text>
                            <TextInput
                                style={[
                                    styles.amountInput,
                                    {
                                        width: Math.max(ms(36), ((pocketMoney || '0').length) * amountCharWidth + ms(14)),
                                    },
                                ]}
                                placeholder="0"
                                placeholderTextColor={colors.primary}
                                value={pocketMoney}
                                onChangeText={setPocketMoney}
                                keyboardType="number-pad"
                                maxLength={10}
                                autoFocus={true}
                                selectionColor="#EA580C"
                                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                            />
                        </View>

                        {/* Quick-add or Set pills */}
                        <Text style={styles.quickAddTitle}>TAP TO QUICK-ADD OR SET</Text>
                        <View style={styles.pillsContainer}>
                            <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(500)}>
                                <Text style={styles.pillText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>+ ₹500</Text>
                            </TouchableOpacity>
                            <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(1000)}>
                                <Text style={styles.pillText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>+ ₹1,000</Text>
                            </TouchableOpacity>
                            <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(2000)}>
                                <Text style={styles.pillText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>+ ₹2,000</Text>
                            </TouchableOpacity>
                            <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => setPocketMoney("5000")}>
                                <Text style={styles.pillText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>₹5,000</Text>
                            </TouchableOpacity>
                            <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => setPocketMoney("10000")}>
                                <Text style={styles.pillText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>₹10,000</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Daily Safe Burn Card */}
                    <View style={styles.burnCard}>
                        <View style={styles.burnIconContainer}>
                            <MaterialCommunityIcons
                                name="lightbulb-on"
                                size={ms(22)}
                                color={colors.primary}
                            />
                        </View>
                        <View style={styles.burnTextContainer}>
                            <Text style={styles.burnTag}>DAILY SAFE BURN</Text>
                            <Text style={styles.burnDescription}>
                                That's roughly <Text style={styles.burnAmount}>₹{dailyBurn}</Text> / day for
                                30 days
                            </Text>
                        </View>
                    </View>

                    {/* Mess Bill Info Card */}
                    <View style={styles.messCard}>
                        <MaterialCommunityIcons
                            name="coffee"
                            size={ms(20)}
                            color="#EA580C"
                            style={styles.messIcon}
                        />
                        <View style={styles.messTextContainer}>
                            <Text style={styles.messTitle}>Mess bill & chai accounted for</Text>
                            <Text style={styles.messDescription}>
                                We adjust your daily limit dynamically whenever you grab canteen
                                snacks, pay hostel dues, or order midnight Maggi.
                            </Text>
                        </View>
                    </View>

                    {/* Primary Action Button */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        style={[
                            styles.primaryBtn,
                            isSaving && { opacity: 0.6 },
                        ]}
                        onPress={handleStartTracking}
                        disabled={isSaving}
                    >
                        <Text style={styles.primaryBtnText}>
                            {isSaving ? 'Saving...' : 'Start Tracking'}
                        </Text>

                        {!isSaving && (
                            <Feather
                                name="arrow-right"
                                size={ms(19)}
                                color={colors.onPrimary}
                                style={styles.btnArrow}
                            />
                        )}
                    </TouchableOpacity>

                    {/* Footer Note */}
                    <Text style={styles.footerNote}>
                        You can update or top up your allowance anytime
                    </Text>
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
    scrollContent: {
        width: '100%',
        maxWidth: MAX_CONTENT_WIDTH,
        alignSelf: 'center',
        paddingHorizontal: ms(20),
        paddingTop: ms(12),
        paddingBottom: ms(28),
    },
    headerSection: {
        marginTop: ms(8),
        marginBottom: ms(20),
    },
    backButton: {
        width: ms(38),
        height: ms(38),
        borderRadius: ms(19),
        backgroundColor: colors.surfaceSecondary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: ms(12),
    },
    heading: {
        fontSize: fs(27),
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -0.4,
        lineHeight: fs(35),
    },
    subheading: {
        fontSize: fs(14.5),
        fontWeight: '400',
        color: colors.textMuted,
        lineHeight: fs(21),
        marginTop: ms(10),
    },
    pocketMoneyCard: {
        backgroundColor: colors.surface,
        borderRadius: ms(24),
        padding: ms(20),
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardHeaderTitle: {
        fontSize: fs(11.5),
        fontWeight: '700',
        color: colors.textMuted,
        letterSpacing: 0.6,
        flexShrink: 1,
        marginRight: ms(8),
    },
    clearBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ms(4),
    },
    clearBtnText: {
        fontSize: fs(13),
        fontWeight: '600',
        color: colors.textMuted,
    },
    inputArea: {
        marginTop: ms(18),
        backgroundColor: colors.surfaceSecondary,
        borderRadius: ms(16),
        height: ms(70),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: ms(20),
    },
    currencySymbol: {
        fontSize: fs(34),
        fontWeight: '800',
        color: colors.primary,
        marginRight: ms(4),
    },
    amountInput: {
        fontSize: fs(34),
        fontWeight: '800',
        color: colors.primary,
        paddingVertical: 0,
        paddingHorizontal: 0,
        margin: 0,
        flexShrink: 1,
        minWidth: 0,
    },
    quickAddTitle: {
        fontSize: fs(11.5),
        fontWeight: '700',
        color: colors.textMuted,
        letterSpacing: 0.6,
        marginTop: ms(20),
        marginBottom: ms(12),
    },
    pillsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: ms(8),
    },
    pill: {
        backgroundColor: colors.surfaceSecondary,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: ms(9),
        paddingHorizontal: ms(15),
        borderRadius: ms(16),
    },
    pillText: {
        fontSize: fs(13.5),
        fontWeight: '700',
        color: colors.textPrimary,
    },
    burnCard: {
        marginTop: ms(18),
        backgroundColor: colors.primarySoft,
        borderRadius: ms(20),
        paddingVertical: ms(16),
        paddingHorizontal: ms(16),
        flexDirection: 'row',
        alignItems: 'center',
    },
    burnIconContainer: {
        width: ms(44),
        height: ms(44),
        borderRadius: ms(22),
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    burnTextContainer: {
        marginLeft: ms(14),
        flex: 1,
    },
    burnTag: {
        fontSize: fs(11.5),
        fontWeight: '800',
        color: colors.primary,
        letterSpacing: 0.5,
        marginBottom: ms(4),
    },
    burnDescription: {
        fontSize: fs(14.5),
        fontWeight: '700',
        color: colors.textPrimary,
    },
    burnAmount: {
        color: colors.primary,
        fontWeight: '800',
    },
    messCard: {
        marginTop: ms(18),
        backgroundColor: colors.surface,
        borderRadius: ms(20),
        padding: ms(18),
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        alignItems: 'flex-start',
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
        elevation: 1,
    },
    messIcon: {
        marginTop: ms(2),
        marginRight: ms(12),
    },
    messTextContainer: {
        flex: 1,
    },
    messTitle: {
        fontSize: fs(15),
        fontWeight: '700',
        color: colors.textPrimary,
    },
    messDescription: {
        fontSize: fs(13),
        fontWeight: '400',
        color: colors.textMuted,
        lineHeight: fs(18.5),
        marginTop: ms(4),
    },
    primaryBtn: {
        marginTop: ms(26),
        backgroundColor: colors.primary,
        height: ms(54),
        borderRadius: ms(16),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    primaryBtnText: {
        color: colors.onPrimary,
        fontSize: fs(16),
        fontWeight: '700',
    },
    btnArrow: {
        marginLeft: ms(8),
    },
    footerNote: {
        textAlign: 'center',
        color: colors.textMuted,
        fontSize: fs(13),
        fontWeight: '500',
        marginTop: ms(14),
        marginBottom: ms(16),
    },
});