import { useAppNavigation } from '@/navigation';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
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

type CategoryType = 'food' | 'travel' | 'recharge' | 'other';

export default function AddExpenseScreen() {
  const navigation = useAppNavigation();

  // Initial daily budget
  const dailyBudget = 320;

  // Form states
  const [amount, setAmount] = useState<string>('120');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('food');
  const [note, setNote] = useState<string>('');
  const [isEditingAmount, setIsEditingAmount] = useState<boolean>(false);

  // Parse numeric amount
  const parsedAmount = Math.max(0, parseFloat(amount) || 0);
  const remainingBudget = dailyBudget - parsedAmount;
  const isOverBudget = remainingBudget < 0;

  // Progress segments
  const spentRatio = Math.min(1, parsedAmount / dailyBudget);
  const spentPercentage = Math.round(spentRatio * 100);

  // Category subtitles
  const categorySubtitles: Record<CategoryType, string> = {
    food: 'Food & Snacks',
    travel: 'Commute & Travel',
    recharge: 'Mobile & Metro',
    other: 'Stationery & Hostel',
  };

  const handleQuickAdd = (value: number) => {
    const current = parseFloat(amount) || 0;
    setAmount((current + value).toString());
  };

  const handleSaveExpense = () => {
    if (parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an expense amount greater than 0.');
      return;
    }

    Alert.alert(
      'Expense Saved!',
      `Added ₹${parsedAmount} for ${categorySubtitles[selectedCategory]}.`,
      [
        {
          text: 'OK',
          onPress: () => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('MainTabs');
            }
          },
        },
      ]
    );
  };

  const handleSplitWithFriends = () => {
    Alert.alert('Split with Roomies', 'Select friends to split this ₹' + parsedAmount + ' bill with.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Bar Header */}
          <View style={styles.topBar}>
            <View style={styles.budgetBadgeContainer}>
              {navigation.canGoBack() && (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  style={styles.backBtn}
                  activeOpacity={0.7}
                >
                  <Feather name="arrow-left" size={18} color="#0F172A" />
                </TouchableOpacity>
              )}
              <View style={styles.walletIconBox}>
                <Ionicons name="wallet-outline" size={16} color="#075246" />
              </View>
              <Text style={styles.budgetTitle}>Daily Budget: ₹{dailyBudget}</Text>
            </View>
          </View>

          {/* Amount Question Card */}
          <View style={styles.amountCard}>
            {/* Soft decorative background shape at top right */}
            <View style={styles.decorativeCornerShape} />

            <Text style={styles.amountPrompt}>How much did you spend?</Text>

            {/* Big Amount Row */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.amountDisplayRow}
              onPress={() => setIsEditingAmount(true)}
            >
              <Text style={styles.rupeeSymbol}>₹</Text>
              {isEditingAmount ? (
                <TextInput
                  style={styles.amountTextInput}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  autoFocus
                  onBlur={() => setIsEditingAmount(false)}
                />
              ) : (
                <Text style={styles.amountNumber}>{amount || '0'}</Text>
              )}
            </TouchableOpacity>

            {/* Quick-add Pills */}
            <View style={styles.quickAddRow}>
              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(20)}
              >
                <Text style={styles.quickAddAmount}>+₹20 </Text>
                <Text style={styles.quickAddLabel}>Chai</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(50)}
              >
                <Text style={styles.quickAddAmount}>+₹50 </Text>
                <Text style={styles.quickAddLabel}>Snack</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickAddPill}
                activeOpacity={0.7}
                onPress={() => handleQuickAdd(100)}
              >
                <Text style={styles.quickAddAmount}>+₹100 </Text>
                <Text style={styles.quickAddLabel}>Meal</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Select Category Section */}
          <View style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryMainTitle}>Select Category</Text>
              <Text style={styles.categorySubtitle}>
                {categorySubtitles[selectedCategory]}
              </Text>
            </View>

            {/* 2x2 Grid */}
            <View style={styles.gridContainer}>
              {/* Food */}
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  selectedCategory === 'food' && styles.categoryCardSelected,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory('food')}
              >
                <View
                  style={[
                    styles.categoryIconBox,
                    selectedCategory === 'food' && styles.categoryIconBoxSelected,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="hamburger"
                    size={24}
                    color={selectedCategory === 'food' ? '#FFFFFF' : '#0D9488'}
                  />
                </View>
                <Text
                  style={[
                    styles.categoryTitle,
                    selectedCategory === 'food' && styles.categoryTitleSelected,
                  ]}
                >
                  Food
                </Text>
                <Text
                  style={[
                    styles.categoryMeta,
                    selectedCategory === 'food' && styles.categoryMetaSelected,
                  ]}
                >
                  Tapri, Mess, Car
                </Text>
              </TouchableOpacity>

              {/* Travel */}
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  selectedCategory === 'travel' && styles.categoryCardSelected,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory('travel')}
              >
                <View
                  style={[
                    styles.categoryIconBox,
                    selectedCategory === 'travel'
                      ? styles.categoryIconBoxSelected
                      : { backgroundColor: '#E0F2FE' },
                  ]}
                >
                  <Ionicons
                    name="bus"
                    size={22}
                    color={selectedCategory === 'travel' ? '#FFFFFF' : '#0284C7'}
                  />
                </View>
                <Text
                  style={[
                    styles.categoryTitle,
                    selectedCategory === 'travel' && styles.categoryTitleSelected,
                  ]}
                >
                  Travel
                </Text>
                <Text
                  style={[
                    styles.categoryMeta,
                    selectedCategory === 'travel' && styles.categoryMetaSelected,
                  ]}
                >
                  Auto, Metro, Bus
                </Text>
              </TouchableOpacity>

              {/* Recharge */}
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  selectedCategory === 'recharge' && styles.categoryCardSelected,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory('recharge')}
              >
                <View
                  style={[
                    styles.categoryIconBox,
                    selectedCategory === 'recharge'
                      ? styles.categoryIconBoxSelected
                      : { backgroundColor: '#EEF2FF' },
                  ]}
                >
                  <Feather
                    name="zap"
                    size={20}
                    color={selectedCategory === 'recharge' ? '#FFFFFF' : '#4F46E5'}
                  />
                </View>
                <Text
                  style={[
                    styles.categoryTitle,
                    selectedCategory === 'recharge' && styles.categoryTitleSelected,
                  ]}
                >
                  Recharge
                </Text>
                <Text
                  style={[
                    styles.categoryMeta,
                    selectedCategory === 'recharge' && styles.categoryMetaSelected,
                  ]}
                >
                  Data, Metro card
                </Text>
              </TouchableOpacity>

              {/* Other */}
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  selectedCategory === 'other' && styles.categoryCardSelected,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory('other')}
              >
                <View
                  style={[
                    styles.categoryIconBox,
                    selectedCategory === 'other'
                      ? styles.categoryIconBoxSelected
                      : { backgroundColor: '#EEF2FF' },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="shape-outline"
                    size={22}
                    color={selectedCategory === 'other' ? '#FFFFFF' : '#0284C7'}
                  />
                </View>
                <Text
                  style={[
                    styles.categoryTitle,
                    selectedCategory === 'other' && styles.categoryTitleSelected,
                  ]}
                >
                  Other
                </Text>
                <Text
                  style={[
                    styles.categoryMeta,
                    selectedCategory === 'other' && styles.categoryMetaSelected,
                  ]}
                >
                  Printouts, Hostel
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Note Section */}
          <View style={styles.noteSection}>
            <Text style={styles.noteTitle}>Note (optional)</Text>
            <View style={styles.noteInputCard}>
              <MaterialCommunityIcons
                name="playlist-edit"
                size={20}
                color="#94A3B8"
              />
              <TextInput
                style={styles.noteTextInput}
                placeholder="e.g., Maggi at tapri, Printouts, Auto fare..."
                placeholderTextColor="#94A3B8"
                value={note}
                onChangeText={setNote}
              />
            </View>
          </View>

          {/* Safe Pocket Buffer Card */}
          <View style={styles.bufferCard}>
            <View style={styles.bufferHeaderRow}>
              <View style={styles.bufferLeftHeader}>
                <View style={styles.bufferIconCircle}>
                  <MaterialCommunityIcons name="chart-timeline-variant" size={18} color="#FFFFFF" />
                </View>
                <Text style={styles.bufferTitle}>Safe Pocket Buffer</Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  isOverBudget && styles.statusBadgeDanger,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isOverBudget && styles.statusBadgeTextDanger,
                  ]}
                >
                  {isOverBudget ? 'OVER LIMIT' : 'ON TRACK'}
                </Text>
              </View>
            </View>

            <Text style={styles.bufferDescription}>
              After this expense, you'll have{' '}
              <Text
                style={[
                  styles.bufferRemainingHighlight,
                  isOverBudget && styles.bufferRemainingDanger,
                ]}
              >
                ₹{Math.max(0, remainingBudget)}
              </Text>{' '}
              left for today.
            </Text>

            {/* Split Progress Track */}
            <View style={styles.splitTrack}>
              <View
                style={[
                  styles.spentTrackSegment,
                  { width: `${Math.min(100, Math.max(0, spentPercentage))}%` },
                ]}
              />
              <View style={styles.remainingTrackSegment} />
            </View>

            <View style={styles.bufferFooterRow}>
              <Text style={styles.bufferSpentFooter}>
                Spent ₹{parsedAmount}
              </Text>
              <Text
                style={[
                  styles.bufferRemainingFooter,
                  isOverBudget && styles.bufferRemainingDanger,
                ]}
              >
                ₹{Math.max(0, remainingBudget)} remaining
              </Text>
            </View>
          </View>

          {/* Sharing with Friends Card */}
          <View style={styles.sharingCard}>
            <Image
              source={require('../../../assets/images/tapri_food.jpg')}
              style={styles.sharingThumbnail}
            />

            <View style={styles.sharingTextWrapper}>
              <Text style={styles.sharingTitle}>Sharing with friends?</Text>
              <Text style={styles.sharingDesc}>
                Split mess or tapri bills directly with your roomies.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.splitBtn}
              activeOpacity={0.8}
              onPress={handleSplitWithFriends}
            >
              <Text style={styles.splitBtnText}>Split</Text>
            </TouchableOpacity>
          </View>

          {/* Save Expense Button */}
          <TouchableOpacity
            style={styles.saveExpenseBtn}
            activeOpacity={0.85}
            onPress={handleSaveExpense}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.saveExpenseBtnText}>Save Expense</Text>
          </TouchableOpacity>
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
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 28,
  },
  // Top Bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  budgetBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  walletIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  campusPassBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  campusPassText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  // Amount Card
  amountCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 20,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  decorativeCornerShape: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 86,
    height: 86,
    borderBottomLeftRadius: 86,
    backgroundColor: 'rgba(209, 250, 229, 0.45)',
  },
  amountPrompt: {
    fontSize: 15,
    fontWeight: '500',
    color: '#475569',
    marginBottom: 8,
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  rupeeSymbol: {
    fontSize: 34,
    fontWeight: '800',
    color: '#075246',
    marginRight: 6,
  },
  amountNumber: {
    fontSize: 46,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -1,
  },
  amountTextInput: {
    fontSize: 46,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -1,
    minWidth: 80,
    textAlign: 'center',
  },
  quickAddRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16,
  },
  quickAddAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickAddLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  // Category Grid
  categorySection: {
    marginBottom: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryMainTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  categorySubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  categoryCardSelected: {
    backgroundColor: '#075246',
    borderColor: '#075246',
  },
  categoryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  categoryIconBoxSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  categoryTitleSelected: {
    color: '#FFFFFF',
  },
  categoryMeta: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  categoryMetaSelected: {
    color: '#A7F3D0',
  },
  // Note Section
  noteSection: {
    marginBottom: 16,
  },
  noteTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  noteInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  noteTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  // Buffer Card
  bufferCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  bufferHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bufferLeftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bufferIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#075246',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  bufferTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeDanger: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#075246',
    letterSpacing: 0.5,
  },
  statusBadgeTextDanger: {
    color: '#DC2626',
  },
  bufferDescription: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 10,
  },
  bufferRemainingHighlight: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#075246',
  },
  bufferRemainingDanger: {
    color: '#DC2626',
  },
  splitTrack: {
    height: 6,
    backgroundColor: '#075246',
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  spentTrackSegment: {
    height: '100%',
    backgroundColor: '#EA580C',
  },
  remainingTrackSegment: {
    flex: 1,
    height: '100%',
    backgroundColor: '#075246',
  },
  bufferFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bufferSpentFooter: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  bufferRemainingFooter: {
    fontSize: 12,
    color: '#075246',
    fontWeight: '700',
  },
  // Sharing with Friends
  sharingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  sharingThumbnail: {
    width: 48,
    height: 48,
    borderRadius: 10,
    marginRight: 10,
  },
  sharingTextWrapper: {
    flex: 1,
    paddingRight: 6,
  },
  sharingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  sharingDesc: {
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 15,
  },
  splitBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  splitBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#3B82F6',
  },
  // Save Expense Button
  saveExpenseBtn: {
    backgroundColor: '#075246',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#075246',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  saveExpenseBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
