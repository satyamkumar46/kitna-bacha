import HomeScreen from '@/screens/Home/HomeScreen';
import MonthSummaryScreen from '@/screens/MonthSummary/MonthSummaryScreen';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fs, ms, useResponsive } from '@/theme/responsive';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function TabNavigator() {
    const insets = useSafeAreaInsets();
    const { isLandscape } = useResponsive();
    const bottomPad = Math.max(insets.bottom, ms(isLandscape ? 6 : 10));

    return (
        <Tab.Navigator
            initialRouteName="Home"
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#075246',
                tabBarInactiveTintColor: '#94A3B8',
                tabBarLabelStyle: styles.tabBarLabel,
                tabBarLabelPosition: isLandscape ? 'beside-icon' : 'below-icon',
                tabBarAllowFontScaling: false,
                tabBarStyle: [
                    styles.tabBar,
                    {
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
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        paddingTop: ms(8),
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 8,
    },
    tabBarLabel: {
        fontSize: fs(11),
        fontWeight: '600',
        marginTop: 2,
    },
});
