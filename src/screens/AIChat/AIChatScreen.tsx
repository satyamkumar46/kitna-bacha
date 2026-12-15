import { useAppNavigation } from '@/navigation';
import {
  ChatMessage,
  formatChatTime,
  generateAIChatReply,
} from '@/services/aiChatService';
import { calculateMonthStats } from '@/services/calculations/calculation';
import { useAppSelector } from '@/store/hooks';
import { AppColors } from '@/theme/colors';
import { fs, MAX_CONTENT_WIDTH, MAX_FONT_MULTIPLIER, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const OWL_IMAGE = require('../../../assets/images/owl-logo.png');

const QUICK_PROMPTS = [
  { id: 'analyze', label: 'Analyze my spending', icon: 'bar-chart-2' as const, family: 'Feather' as const },
  { id: 'save', label: 'How can I save more?', icon: 'piggy-bank-outline' as const, family: 'MaterialCommunityIcons' as const },
  { id: 'budget', label: 'Monthly budget status', icon: 'wallet-outline' as const, family: 'Ionicons' as const },
];

/**
 * Parses star-wrapped markdown (**bold** or *bold*) in AI responses into bold <Text> spans,
 * and converts leading "* " markdown bullets into clean "• " bullets.
 */
function renderFormattedAIText(
  rawText: string,
  boldStyle: { fontWeight: '800'; color: string }
) {
  if (!rawText) return null;

  // Convert markdown list bullets at start of lines ("* item") to "• item"
  const normalized = rawText.replace(/(^|\n)[ \t]*\*[ \t]+/g, '$1• ');

  // Split by **bold** or *bold* segments
  const parts = normalized.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={index} style={boldStyle}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <Text key={index} style={boldStyle}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return <Text key={index}>{part}</Text>;
  });
}

function ThinkingDots({ color }: { color: string }) {
  const dot1 = useRef(new Animated.Value(0.35)).current;
  const dot2 = useRef(new Animated.Value(0.35)).current;
  const dot3 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const animateDot = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.35, duration: 350, useNativeDriver: true }),
          Animated.delay(350),
        ])
      );

    const a1 = animateDot(dot1, 0);
    const a2 = animateDot(dot2, 160);
    const a3 = animateDot(dot3, 320);
    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: ms(5) }}>
      {[dot1, dot2, dot3].map((anim, i) => (
        <Animated.View
          key={i}
          style={{
            width: ms(7),
            height: ms(7),
            borderRadius: ms(3.5),
            backgroundColor: color,
            opacity: anim,
          }}
        />
      ))}
    </View>
  );
}

export default function AIChatScreen() {
  const navigation = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { maxContentWidth } = useResponsive();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  // Redux live data
  const userName = useAppSelector((state) => state.user.fullName);
  const firstName = userName ? userName.split(' ')[0] : 'Student';
  const budget = useAppSelector((state) => state.budget);
  const transactions = useAppSelector((state) => state.expenses.transactions);
  const { monthlyAllowance = 0, savingsTarget = 0, currency = '₹' } = budget;

  const stats = useMemo(
    () => calculateMonthStats(monthlyAllowance, savingsTarget, transactions),
    [monthlyAllowance, savingsTarget, transactions]
  );

  const now = useMemo(() => new Date(), []);
  const currentDay = now.getDate();
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const shortMonth = now.toLocaleDateString('en-US', { month: 'short' });
  const fullMonth = now.toLocaleDateString('en-US', { month: 'long' });

  const buildWelcomeMessages = (): ChatMessage[] => {
    const remainingStr = `${currency}${stats.totalLeftThisMonth.toLocaleString('en-IN')}`;
    const onTrack = stats.totalLeftThisMonth > 0;
    return [
      {
        id: 'welcome-user',
        role: 'user',
        text: `How am I doing on my ${fullMonth} budget?`,
        timestamp: formatChatTime(),
      },
      {
        id: 'welcome-ai',
        role: 'assistant',
        text: onTrack
          ? `You're right on track, ${firstName}. You have `
          : `Heads up, ${firstName} — you have `,
        highlightText: remainingStr,
        highlightColor: onTrack ? 'primary' : 'danger',
        textAfterHighlight: ` left for the next ${stats.daysRemaining} days.`,
        timestamp: formatChatTime(),
        statTiles: [
          {
            label: `Spent (${shortMonth})`,
            value: `${currency}${stats.totalSpentThisMonth.toLocaleString('en-IN')}`,
          },
          {
            label: 'Daily pace',
            value: `${currency}${stats.dailyLimit.toLocaleString('en-IN')}/day`,
            highlight: true,
          },
        ],
      },
    ];
  };

  const buildNewChatMessages = (): ChatMessage[] => [
    {
      id: `fresh-${Date.now()}`,
      role: 'assistant',
      text: `Hi ${firstName}! Ask me anything about your ${fullMonth} budget, today's expenses, or how to save more.`,
      timestamp: formatChatTime(),
    },
  ];

  const [messages, setMessages] = useState<ChatMessage[]>(buildNewChatMessages);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };


  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? inputText).trim();

    if (!text || isThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatChatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);

    if (!customPrompt) {
      setInputText('');
    }

    setIsThinking(true);
    scrollToBottom();

    try {
      const [reply] = await Promise.all([
        generateAIChatReply(
          text,
          {
            firstName,
            monthlyAllowance,
            savingsTarget,
            currency,
            transactions,
          },
          sessionId
        ),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);

      setSessionId(reply.sessionId);

      setMessages((prev) => [...prev, reply.message]);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          text: errorMessage,
          timestamp: formatChatTime(),
        },
      ]);
    } finally {
      setIsThinking(false);
      scrollToBottom();
    }
  };


  const handleNewChat = () => {
    if (isThinking) return;

    setSessionId(null);
    setInputText('');
    setMessages(buildNewChatMessages());
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Top App Bar */}
      <View style={[styles.header, { maxWidth: maxContentWidth }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.sparkleBadge}
            activeOpacity={0.8}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
          >
            <Image source={OWL_IMAGE} style={styles.headerOwlImage} resizeMode="cover" />
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <View style={styles.brandRow}>
              <Text style={styles.brandLabel} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
                KITNA BACHA
              </Text>

            </View>
            <Text style={styles.headerTitle} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
              AI Chat
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.historyBtn}
            activeOpacity={0.75}
            onPress={() => setMessages(buildWelcomeMessages())}
            accessibilityLabel="Reload budget summary"
          >
            <MaterialCommunityIcons name="history" size={ms(20)} color={colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.newChatBtn}
            activeOpacity={0.85}
            onPress={handleNewChat}
          >
            <MaterialCommunityIcons
              name="message-plus-outline"
              size={ms(15)}
              color={colors.onPrimary}
            />
            <Text style={styles.newChatText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
              New chat
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.headerDivider} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Chat Body */}
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[styles.chatScroll, { maxWidth: maxContentWidth }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={scrollToBottom}
        >
          {/* Live Budget Status Banner */}
          <View style={styles.statusStrip}>
            <View style={styles.statusStripLeft}>
              <Ionicons name="wallet-outline" size={ms(16)} color={colors.primary} />
              <Text
                style={styles.statusStripText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
              >
                {currency}
                {stats.todayRemaining.toLocaleString('en-IN')} safe today • {currency}
                {stats.totalLeftThisMonth.toLocaleString('en-IN')} left
              </Text>
            </View>
            <View style={styles.dayPill}>
              <Text style={styles.dayPillText} maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}>
                Day {currentDay}/{totalDays}
              </Text>
            </View>
          </View>

          {/* Messages */}
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <View key={msg.id} style={styles.userMsgWrap}>
                  <View style={styles.userBubble}>
                    <Text style={styles.userBubbleText}>{msg.text}</Text>
                  </View>
                  <Text style={styles.userTimeText}>{msg.timestamp}</Text>
                </View>
              );
            }

            return (
              <View key={msg.id} style={styles.aiMsgWrap}>
                <View style={styles.aiCard}>
                  <Text style={styles.aiBodyText}>
                    {renderFormattedAIText(msg.text, styles.aiBoldText)}
                    {msg.highlightText ? (
                      <Text
                        style={
                          msg.highlightColor === 'danger'
                            ? styles.aiHighlightDanger
                            : styles.aiHighlightPrimary
                        }
                      >
                        {msg.highlightText}
                      </Text>
                    ) : null}
                    {msg.textAfterHighlight
                      ? renderFormattedAIText(msg.textAfterHighlight, styles.aiBoldText)
                      : null}
                  </Text>

                  {/* Optional 2-Column Stat Tiles */}
                  {msg.statTiles && msg.statTiles.length > 0 && (
                    <View style={styles.statTilesRow}>
                      {msg.statTiles.map((tile, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.statTile,
                            tile.highlight && styles.statTileHighlight,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statTileLabel,
                              tile.highlight && styles.statTileLabelHighlight,
                            ]}
                            numberOfLines={1}
                          >
                            {tile.label}
                          </Text>
                          <Text
                            style={[
                              styles.statTileValue,
                              tile.highlight && styles.statTileValueHighlight,
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                            maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                          >
                            {tile.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Optional Category Breakdown Rows */}
                  {msg.breakdownRows && msg.breakdownRows.length > 0 && (
                    <View style={styles.breakdownList}>
                      {msg.breakdownRows.map((row, idx) => (
                        <View key={idx} style={styles.breakdownRow}>
                          <View style={styles.breakdownRowLeft}>
                            <MaterialCommunityIcons
                              name={row.icon as any}
                              size={ms(16)}
                              color={row.iconColor}
                            />
                            <Text style={styles.breakdownLabel} numberOfLines={1}>
                              {row.label}
                            </Text>
                          </View>
                          <Text
                            style={styles.breakdownAmount}
                            maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                          >
                            {row.amount}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Optional Saving Tips List */}
                  {msg.tips && msg.tips.length > 0 && (
                    <View style={styles.tipsList}>
                      {msg.tips.map((tip, idx) => (
                        <View key={idx} style={styles.tipItem}>
                          <View style={styles.tipBullet} />
                          <Text style={styles.tipItemText}>
                            {renderFormattedAIText(tip, styles.aiBoldText)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                <View style={styles.aiMetaRow}>
                  <Ionicons name="sparkles" size={ms(12)} color={colors.primary} />
                  <Text style={styles.aiMetaText}>{msg.timestamp}</Text>
                </View>
              </View>
            );
          })}

          {/* Thinking Indicator */}
          {isThinking && (
            <View style={styles.thinkingRow}>
              <View style={styles.thinkingSparkle}>
                <Ionicons name="sparkles" size={ms(14)} color={colors.primary} />
              </View>
              <View style={styles.thinkingPill}>
                <ThinkingDots color={colors.primary} />
                <Text style={styles.thinkingText}>Kitna Bacha is thinking...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom Suggestion Chips + Input Composer */}
        <View
          style={[
            styles.composerOuter,
            { paddingBottom: Math.max(insets.bottom, ms(12)) },
          ]}
        >
          <View style={[styles.composerInner, { maxWidth: maxContentWidth }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
              keyboardShouldPersistTaps="handled"
            >
              {QUICK_PROMPTS.map((chip) => (
                <TouchableOpacity
                  key={chip.id}
                  style={styles.promptChip}
                  activeOpacity={0.75}
                  disabled={isThinking}
                  onPress={() => handleSend(chip.label)}
                >
                  {chip.family === 'Feather' ? (
                    <Feather name={chip.icon} size={ms(14)} color={colors.primary} />
                  ) : chip.family === 'Ionicons' ? (
                    <Ionicons name={chip.icon} size={ms(14)} color={colors.primary} />
                  ) : (
                    <MaterialCommunityIcons name={chip.icon} size={ms(15)} color={colors.primary} />
                  )}
                  <Text style={styles.promptChipText}>{chip.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                placeholder="Ask Kitna Bacha about your finances..."
                placeholderTextColor={colors.placeholder}
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSend()}
                returnKeyType="send"
                editable={!isThinking}
              />
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  (!inputText.trim() || isThinking) && styles.sendBtnDisabled,
                ]}
                activeOpacity={0.85}
                disabled={!inputText.trim() || isThinking}
                onPress={() => handleSend()}
                accessibilityLabel="Send message"
              >
                <Feather name="arrow-up" size={ms(20)} color={colors.onPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: ms(16),
      paddingVertical: ms(10),
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: ms(8),
    },
    sparkleBadge: {
      width: ms(42),
      height: ms(42),
      borderRadius: ms(21),
      backgroundColor: '#E9F8F6',
      borderWidth: 2,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      marginRight: ms(10),
    },
    headerOwlImage: {
      width: '108%',
      height: '108%',
    },
    headerTitleGroup: {
      flexShrink: 1,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
    },
    brandLabel: {
      fontSize: fs(11),
      fontWeight: '800',
      letterSpacing: 0.6,
      color: colors.primary,
    },
    headerTitle: {
      fontSize: fs(20),
      fontWeight: '800',
      color: colors.textPrimary,
      marginTop: ms(1),
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
    },
    historyBtn: {
      width: ms(38),
      height: ms(38),
      borderRadius: ms(19),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    newChatBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
      backgroundColor: colors.primary,
      paddingHorizontal: ms(14),
      paddingVertical: ms(9),
      borderRadius: ms(20),
    },
    newChatText: {
      fontSize: fs(13),
      fontWeight: '700',
      color: colors.onPrimary,
    },
    headerDivider: {
      height: 1,
      backgroundColor: colors.borderSubtle,
    },
    chatScroll: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingHorizontal: ms(16),
      paddingTop: ms(14),
      paddingBottom: ms(20),
    },
    statusStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderRadius: ms(16),
      paddingVertical: ms(10),
      paddingHorizontal: ms(14),
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: ms(18),
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.2 : 0.04,
      shadowRadius: 6,
      elevation: 2,
    },
    statusStripLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
      flex: 1,
      marginRight: ms(8),
    },
    statusStripText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: colors.textPrimary,
      flexShrink: 1,
    },
    dayPill: {
      backgroundColor: isDark ? colors.surfaceSecondary : '#EEF2FF',
      paddingHorizontal: ms(10),
      paddingVertical: ms(4),
      borderRadius: ms(10),
    },
    dayPillText: {
      fontSize: fs(11.5),
      fontWeight: '700',
      color: isDark ? colors.textSecondary : '#475569',
    },
    userMsgWrap: {
      alignItems: 'flex-end',
      marginBottom: ms(16),
    },
    userBubble: {
      maxWidth: '82%',
      backgroundColor: colors.primary,
      paddingHorizontal: ms(16),
      paddingVertical: ms(12),
      borderRadius: ms(18),
      borderBottomRightRadius: ms(6),
    },
    userBubbleText: {
      fontSize: fs(14),
      fontWeight: '600',
      color: colors.onPrimary,
      lineHeight: fs(20),
    },
    userTimeText: {
      fontSize: fs(11),
      fontWeight: '500',
      color: colors.textMuted,
      marginTop: ms(5),
      marginRight: ms(4),
    },
    aiMsgWrap: {
      alignItems: 'flex-start',
      marginBottom: ms(18),
    },
    aiCard: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: ms(20),
      padding: ms(16),
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.2 : 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
    aiBodyText: {
      fontSize: fs(14.5),
      lineHeight: fs(21),
      color: colors.textPrimary,
      fontWeight: '500',
    },
    aiBoldText: {
      fontWeight: '800',
      color: colors.textPrimary,
    },
    aiHighlightPrimary: {
      color: colors.primary,
      fontWeight: '800',
    },
    aiHighlightDanger: {
      color: colors.danger,
      fontWeight: '800',
    },
    statTilesRow: {
      flexDirection: 'row',
      gap: ms(10),
      marginTop: ms(14),
    },
    statTile: {
      flex: 1,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: ms(14),
      padding: ms(12),
    },
    statTileHighlight: {
      backgroundColor: colors.primarySoft,
    },
    statTileLabel: {
      fontSize: fs(11.5),
      fontWeight: '600',
      color: colors.textMuted,
      marginBottom: ms(4),
    },
    statTileLabelHighlight: {
      color: colors.primary,
    },
    statTileValue: {
      fontSize: fs(19),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    statTileValueHighlight: {
      color: colors.primary,
    },
    breakdownList: {
      marginTop: ms(12),
      gap: ms(8),
    },
    breakdownRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surfaceSecondary,
      borderRadius: ms(12),
      paddingVertical: ms(10),
      paddingHorizontal: ms(12),
    },
    breakdownRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(10),
      flex: 1,
      marginRight: ms(8),
    },
    breakdownLabel: {
      fontSize: fs(13.5),
      fontWeight: '600',
      color: colors.textPrimary,
      flexShrink: 1,
    },
    breakdownAmount: {
      fontSize: fs(14),
      fontWeight: '800',
      color: colors.textPrimary,
    },
    tipsList: {
      marginTop: ms(12),
      gap: ms(8),
    },
    tipItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: colors.surfaceSecondary,
      borderRadius: ms(12),
      padding: ms(10),
      gap: ms(8),
    },
    tipBullet: {
      width: ms(6),
      height: ms(6),
      borderRadius: ms(3),
      backgroundColor: colors.primary,
      marginTop: ms(6),
    },
    tipItemText: {
      flex: 1,
      fontSize: fs(13),
      lineHeight: fs(19),
      color: colors.textSecondary,
      fontWeight: '500',
    },
    aiMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(5),
      marginTop: ms(6),
      marginLeft: ms(4),
    },
    aiMetaText: {
      fontSize: fs(11.5),
      fontWeight: '600',
      color: colors.textMuted,
    },
    thinkingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(8),
      marginBottom: ms(12),
    },
    thinkingSparkle: {
      width: ms(32),
      height: ms(32),
      borderRadius: ms(16),
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    thinkingPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(10),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: ms(14),
      paddingVertical: ms(10),
      borderRadius: ms(18),
    },
    thinkingText: {
      fontSize: fs(13),
      fontWeight: '600',
      color: colors.textMuted,
    },
    composerOuter: {
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      paddingTop: ms(10),
    },
    composerInner: {
      width: '100%',
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      paddingHorizontal: ms(16),
    },
    chipsRow: {
      gap: ms(8),
      paddingBottom: ms(10),
    },
    promptChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(6),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: ms(14),
      paddingVertical: ms(8),
      borderRadius: ms(20),
    },
    promptChipText: {
      fontSize: fs(12.5),
      fontWeight: '700',
      color: colors.textPrimary,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: ms(10),
    },
    textInput: {
      flex: 1,
      height: ms(48),
      backgroundColor: colors.inputBg,
      borderRadius: ms(24),
      paddingHorizontal: ms(18),
      borderWidth: 1,
      borderColor: colors.inputBorder,
      fontSize: fs(14),
      color: colors.textPrimary,
    },
    sendBtn: {
      width: ms(46),
      height: ms(46),
      borderRadius: ms(23),
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendBtnDisabled: {
      opacity: 0.45,
    },
  });
