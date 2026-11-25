import HomeScreen from '@/screens/Home/HomeScreen';
import MonthSummaryScreen from '@/screens/MonthSummary/MonthSummaryScreen';
import { fs, ms, useResponsive } from '@/theme/responsive';
import { useTheme } from '@/theme/ThemeContext';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function TabNavigator() {
    const insets = useSafeAreaInsets();
    const { isLandscape } = useResponsive();
    const { colors } = useTheme();
    const bottomPad = Math.max(insets.bottom, ms(isLandscape ? 6 : 10));

    return (
        <Tab.Navigator
            initialRouteName="Home"
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.tabActive,
                tabBarInactiveTintColor: colors.tabInactive,
                tabBarLabelStyle: styles.tabBarLabel,
                tabBarLabelPosition: isLandscape ? 'beside-icon' : 'below-icon',
                tabBarAllowFontScaling: false,
                tabBarStyle: [
                    styles.tabBar,
                    {
                        backgroundColor: colors.tabBarBg,
                        borderTopColor: colors.tabBarBorder,
                        height: (isLandscape ? ms(44) : ms(56)) + bottomPad,
                        paddingBottom: bottomPad,
                        paddingLeft: insets.left,
                        paddingRight: insets.right,
                    },
                ],
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name="home"
                            size={focused ? ms(22) : ms(20)}
                            color={color}
                        />
                    ),
                }}
            />
            <Tab.Screen
                name="Summary"
                component={MonthSummaryScreen}
                options={{
                    tabBarLabel: 'Summary',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name="stats-chart-sharp"
                            color={color}
                            size={focused ? ms(22) : ms(20)}
                        />
                    ),
                }}
            />
        </Tab.Navigator>
    );
}

const styles = StyleSheet.create({
    tabBar: {
        borderTopWidth: 1,
        paddingTop: ms(8),
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        elevation: 8,
    },
    tabBarLabel: {
        fontSize: fs(11),
        fontWeight: '600',
        marginTop: 2,
    },
});
