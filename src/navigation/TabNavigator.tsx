import HomeScreen from '@/screens/Home/HomeScreen';
import MonthSummaryScreen from '@/screens/MonthSummary/MonthSummaryScreen';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet } from 'react-native';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function TabNavigator() {
    return (
        <Tab.Navigator
            initialRouteName="Home"
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#075246',
                tabBarInactiveTintColor: '#94A3B8',
                tabBarLabelStyle: styles.tabBarLabel,
                tabBarStyle: styles.tabBar,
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
                            size={focused ? 22 : 20}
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
                            size={focused ? 22 : 20}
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
        height: Platform.OS === 'ios' ? 84 : 64,
        paddingTop: 8,
        paddingBottom: Platform.OS === 'ios' ? 24 : 10,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 8,
    },
    tabBarLabel: {
        fontSize: 11,
        fontWeight: '600',
        marginTop: 2,
    },
});
