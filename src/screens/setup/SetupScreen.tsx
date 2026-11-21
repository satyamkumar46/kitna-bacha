import { useAppNavigation } from '@/navigation';
import { useAppDispatch } from '@/store/hooks';
import { setMonthlyBudget } from '@/store/Slice/budgetSlice';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
    Alert,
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
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';

export default function SetupScreen() {

    const [pocketMoney, setPocketMoney] = useState('');
    const [isPocketMoneyAdded, setIsPocketMoneyAdded] = useState(false);

    const navigation = useAppNavigation();
    const dispatch = useAppDispatch();
    const insets = useSafeAreaInsets();
    const { maxContentWidth } = useResponsive();

    // Per-character width of the amount input, scaled with the font (and capped OS font scaling).
    const amountCharWidth = ms(23, 0.4) * Math.min(PixelRatio.getFontScale(), MAX_FONT_MULTIPLIER);

    const handleQuickAdd = (amount: number) => {
        const current = parseInt(pocketMoney, 10) || 0;
        setPocketMoney(String(current + amount));
    };

    const handleStartTracking = () => {

        const amount = Number(pocketMoney.trim());

        if (pocketMoney.trim() === '') {
            Alert.alert("Missing Pocket Money", "Please add your pocket money before starting")
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            Alert.alert(
                'Invalid Amount',
                'Please enter an amount greater than ₹ 0.'
            );
            return;
        }

        dispatch(setMonthlyBudget({ monthlyAllowance: amount }));
        navigation.navigate('MainTabs');
    }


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
                                color="#475569"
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
                            placeholderTextColor="#0F766E"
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
                            color="#0D5C4E"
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
                    style={styles.primaryBtn}
                    onPress={handleStartTracking}
                >
                    <Text style={styles.primaryBtnText} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>Start Tracking</Text>
                    <Feather
                        name="arrow-right"
                        size={ms(19)}
                        color="#FFFFFF"
                        style={styles.btnArrow}
                    />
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

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#FAF9FE',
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
        backgroundColor: '#E6F4FE',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: ms(12),
    },
    heading: {
        fontSize: fs(27),
        fontWeight: '800',
        color: '#131B2E',
        letterSpacing: -0.4,
        lineHeight: fs(35),
    },
    subheading: {
        fontSize: fs(14.5),
        fontWeight: '400',
        color: '#4B5563',
        lineHeight: fs(21),
        marginTop: ms(10),
    },
    pocketMoneyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: ms(24),
        padding: ms(20),
        borderWidth: 1,
        borderColor: '#EEF0F5',
        shadowColor: '#101828',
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
        color: '#475569',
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
        color: '#475569',
    },
    inputArea: {
        marginTop: ms(18),
        backgroundColor: '#F5F7FD',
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
        color: '#086756',
        marginRight: ms(4),
    },
    amountInput: {
        fontSize: fs(34),
        fontWeight: '800',
        color: '#086756',
        paddingVertical: 0,
        paddingHorizontal: 0,
        margin: 0,
        flexShrink: 1,
        minWidth: 0,
    },
    quickAddTitle: {
        fontSize: fs(11.5),
        fontWeight: '700',
        color: '#475569',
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
        backgroundColor: '#EEF2FF',
        paddingVertical: ms(9),
        paddingHorizontal: ms(15),
        borderRadius: ms(16),
    },
    pillText: {
        fontSize: fs(13.5),
        fontWeight: '700',
        color: '#1E293B',
    },
    burnCard: {
        marginTop: ms(18),
        backgroundColor: '#E2F8EE',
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
        backgroundColor: '#BAF0D8',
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
        color: '#0D5C4E',
        letterSpacing: 0.5,
        marginBottom: ms(4),
    },
    burnDescription: {
        fontSize: fs(14.5),
        fontWeight: '700',
        color: '#111827',
    },
    burnAmount: {
        color: '#0D5C4E',
        fontWeight: '800',
    },
    messCard: {
        marginTop: ms(18),
        backgroundColor: '#FFFFFF',
        borderRadius: ms(20),
        padding: ms(18),
        borderWidth: 1,
        borderColor: '#EEF0F5',
        flexDirection: 'row',
        alignItems: 'flex-start',
        shadowColor: '#101828',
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
        color: '#111827',
    },
    messDescription: {
        fontSize: fs(13),
        fontWeight: '400',
        color: '#4B5563',
        lineHeight: fs(18.5),
        marginTop: ms(4),
    },
    primaryBtn: {
        marginTop: ms(26),
        backgroundColor: '#0D5C4E',
        height: ms(54),
        borderRadius: ms(16),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#0D5C4E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    primaryBtnText: {
        color: '#FFFFFF',
        fontSize: fs(16),
        fontWeight: '700',
    },
    btnArrow: {
        marginLeft: ms(8),
    },
    footerNote: {
        textAlign: 'center',
        color: '#6B7280',
        fontSize: fs(13),
        fontWeight: '500',
        marginTop: ms(14),
        marginBottom: ms(16),
    },
});