import { useAppNavigation } from '@/navigation';
import { useAppDispatch } from '@/store/hooks';
import { setMonthlyBudget } from '@/store/Slice/budgetSlice';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SetupScreen() {

    const [pocketMoney, setPocketMoney] = useState('');
    const [isPocketMoneyAdded, setIsPocketMoneyAdded] = useState(false);

    const navigation = useAppNavigation();
    const dispatch = useAppDispatch();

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
        <SafeAreaView style={styles.safeArea}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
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
                        <Text style={styles.cardHeaderTitle}>TOTAL MONTHLY POCKET MONEY</Text>
                        <TouchableOpacity activeOpacity={0.7} style={styles.clearBtn} onPress={() => setPocketMoney('')}>
                            <MaterialCommunityIcons
                                name="close-box-outline"
                                size={16}
                                color="#475569"
                            />
                            <Text style={styles.clearBtnText}>Clear</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Amount Input Area */}
                    <View style={styles.inputArea}>
                        <Text style={styles.currencySymbol}>₹</Text>
                        <TextInput
                            style={[
                                styles.amountInput,
                                {
                                    width: Math.max(36, ((pocketMoney || '0').length) * 23 + 14),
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
                        />
                    </View>

                    {/* Quick-add or Set pills */}
                    <Text style={styles.quickAddTitle}>TAP TO QUICK-ADD OR SET</Text>
                    <View style={styles.pillsContainer}>
                        <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(500)}>
                            <Text style={styles.pillText}>+ ₹500</Text>
                        </TouchableOpacity>
                        <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(1000)}>
                            <Text style={styles.pillText}>+ ₹1,000</Text>
                        </TouchableOpacity>
                        <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => handleQuickAdd(2000)}>
                            <Text style={styles.pillText}>+ ₹2,000</Text>
                        </TouchableOpacity>
                        <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => setPocketMoney("5000")}>
                            <Text style={styles.pillText}>₹5,000</Text>
                        </TouchableOpacity>
                        <TouchableOpacity activeOpacity={0.7} style={styles.pill} onPress={() => setPocketMoney("10000")}>
                            <Text style={styles.pillText}>₹10,000</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Daily Safe Burn Card */}
                <View style={styles.burnCard}>
                    <View style={styles.burnIconContainer}>
                        <MaterialCommunityIcons
                            name="lightbulb-on"
                            size={22}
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
                        size={20}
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
                    <Text style={styles.primaryBtnText}>Start Tracking</Text>
                    <Feather
                        name="arrow-right"
                        size={19}
                        color="#FFFFFF"
                        style={styles.btnArrow}
                    />
                </TouchableOpacity>

                {/* Footer Note */}
                <Text style={styles.footerNote}>
                    You can update or top up your allowance anytime
                </Text>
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
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 28,
    },
    headerSection: {
        marginTop: 8,
        marginBottom: 20,
    },
    backButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#E6F4FE',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    heading: {
        fontSize: 27,
        fontWeight: '800',
        color: '#131B2E',
        letterSpacing: -0.4,
        lineHeight: 35,
    },
    subheading: {
        fontSize: 14.5,
        fontWeight: '400',
        color: '#4B5563',
        lineHeight: 21,
        marginTop: 10,
    },
    pocketMoneyCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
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
        fontSize: 11.5,
        fontWeight: '700',
        color: '#475569',
        letterSpacing: 0.6,
    },
    clearBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    clearBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#475569',
    },
    inputArea: {
        marginTop: 18,
        backgroundColor: '#F5F7FD',
        borderRadius: 16,
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    currencySymbol: {
        fontSize: 34,
        fontWeight: '800',
        color: '#086756',
        marginRight: 4,
    },
    amountInput: {
        fontSize: 34,
        fontWeight: '800',
        color: '#086756',
        paddingVertical: 0,
        paddingHorizontal: 0,
        margin: 0,
    },
    quickAddTitle: {
        fontSize: 11.5,
        fontWeight: '700',
        color: '#475569',
        letterSpacing: 0.6,
        marginTop: 20,
        marginBottom: 12,
    },
    pillsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    pill: {
        backgroundColor: '#EEF2FF',
        paddingVertical: 9,
        paddingHorizontal: 15,
        borderRadius: 16,
    },
    pillText: {
        fontSize: 13.5,
        fontWeight: '700',
        color: '#1E293B',
    },
    burnCard: {
        marginTop: 18,
        backgroundColor: '#E2F8EE',
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    burnIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#BAF0D8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    burnTextContainer: {
        marginLeft: 14,
        flex: 1,
    },
    burnTag: {
        fontSize: 11.5,
        fontWeight: '800',
        color: '#0D5C4E',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    burnDescription: {
        fontSize: 14.5,
        fontWeight: '700',
        color: '#111827',
    },
    burnAmount: {
        color: '#0D5C4E',
        fontWeight: '800',
    },
    messCard: {
        marginTop: 18,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 18,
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
        marginTop: 2,
        marginRight: 12,
    },
    messTextContainer: {
        flex: 1,
    },
    messTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
    },
    messDescription: {
        fontSize: 13,
        fontWeight: '400',
        color: '#4B5563',
        lineHeight: 18.5,
        marginTop: 4,
    },
    primaryBtn: {
        marginTop: 26,
        backgroundColor: '#0D5C4E',
        height: 54,
        borderRadius: 16,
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
        fontSize: 16,
        fontWeight: '700',
    },
    btnArrow: {
        marginLeft: 8,
    },
    footerNote: {
        textAlign: 'center',
        color: '#6B7280',
        fontSize: 13,
        fontWeight: '500',
        marginTop: 14,
        marginBottom: 16,
    },
});