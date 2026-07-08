import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import useAuthStore from './src/store/authStore';
import { colors } from './src/utils/theme';

// Auth & Setup
import LoginScreen from './src/screens/LoginScreen';
import SetupScreen from './src/screens/SetupScreen';
import SubscribeScreen from './src/screens/SubscribeScreen';

// Main tab screens
import DashboardScreen from './src/screens/DashboardScreen';
import GroupsScreen from './src/screens/GroupsScreen';
import StudyLogScreen from './src/screens/StudyLogScreen';
import PeerPapersScreen from './src/screens/PeerPapersScreen';
import RevisionScreen from './src/screens/RevisionScreen';
import ProfileScreen from './src/screens/ProfileScreen';

// Stack-only screens
import TestScreen from './src/screens/TestScreen';
import ResultScreen from './src/screens/ResultScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import GroupDetailScreen from './src/screens/GroupDetailScreen';
import PeerPaperSolveScreen from './src/screens/PeerPaperSolveScreen';
import RequestScreen from './src/screens/RequestScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import MarketplaceScreen from './src/screens/MarketplaceScreen';
import ReferralScreen from './src/screens/ReferralScreen';
import CreateMarketPaperScreen from './src/screens/CreateMarketPaperScreen';
import MarketSolveScreen from './src/screens/MarketSolveScreen';
import WalletScreen from './src/screens/WalletScreen';
import { getNotifications } from './src/utils/api';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home:     { active: '🏠', inactive: '🏡' },
  Groups:   { active: '👥', inactive: '👤' },
  StudyLog: { active: '📖', inactive: '📝' },
  Papers:   { active: '📋', inactive: '📄' },
  Revision: { active: '🔄', inactive: '↩️' },
  Profile:  { active: '⚙️', inactive: '⚙️' },
};

function TabIcon({ name, focused }) {
  const icon = TAB_ICONS[name];
  return <Text style={{ fontSize: 20 }}>{focused ? icon?.active : icon?.inactive}</Text>;
}

function BellButton({ navigation, unreadCount }) {
  return (
    <TouchableOpacity
      onPress={() => navigation.getParent()?.navigate('Notifications')}
      style={bellStyles.wrap}
    >
      <Text style={bellStyles.icon}>🔔</Text>
      {unreadCount > 0 && (
        <View style={bellStyles.badge}>
          <Text style={bellStyles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const bellStyles = StyleSheet.create({
  wrap: { marginRight: 14, padding: 4 },
  icon: { fontSize: 20 },
  badge: {
    position: 'absolute', top: 0, right: 6,
    backgroundColor: '#EF4444', borderRadius: 8,
    minWidth: 16, height: 16, paddingHorizontal: 3,
    alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: 'white', fontSize: 9, fontWeight: '800' },
});

function MainTabs() {
  const { isAuthenticated } = useAuthStore();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetch = async () => {
      try {
        const { data } = await getNotifications();
        setUnreadCount(data.unread_count || 0);
      } catch {}
    };
    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.bgCard, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.bgCard },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      })}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={({ navigation }) => ({
          title: '📚 TestPrep',
          tabBarLabel: 'Home',
          headerRight: () => <BellButton navigation={navigation} unreadCount={unreadCount} />,
        })}
      />
      <Tab.Screen name="Groups" component={GroupsScreen} options={{ title: 'Study Groups', tabBarLabel: 'Groups' }} />
      <Tab.Screen name="StudyLog" component={StudyLogScreen} options={{ title: 'Study Log', tabBarLabel: 'Log' }} />
      <Tab.Screen name="Papers" component={PeerPapersScreen} options={{ title: 'Peer Papers', tabBarLabel: 'Papers' }} />
      <Tab.Screen name="Revision" component={RevisionScreen} options={{ title: 'Revision', tabBarLabel: 'Revision' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile', tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const { initialize, isAuthenticated, user } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initialize().finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={{
        dark: true,
        colors: {
          primary: colors.primary,
          background: colors.bg,
          card: colors.bgCard,
          text: colors.text,
          border: colors.border,
          notification: colors.primary,
        },
      }}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!isAuthenticated ? (
            <Stack.Screen name="Login" component={LoginScreen} />
          ) : !user?.profileCompleted ? (
            <Stack.Screen name="Setup" component={SetupScreen} />
          ) : !user?.isAdmin && !user?.hasSubscription ? (
            <Stack.Screen name="Subscribe" component={SubscribeScreen} />
          ) : (
            <>
              <Stack.Screen name="Main" component={MainTabs} />
              <Stack.Screen name="Test" component={TestScreen} options={{ gestureEnabled: false }} />
              <Stack.Screen name="Result" component={ResultScreen} />
              <Stack.Screen
                name="History"
                component={HistoryScreen}
                options={{ headerShown: true, title: 'Test History', headerStyle: { backgroundColor: colors.bgCard }, headerTintColor: colors.text }}
              />
              <Stack.Screen
                name="GroupDetail"
                component={GroupDetailScreen}
                options={({ route }) => ({ headerShown: true, title: route.params?.groupName || 'Group', headerStyle: { backgroundColor: colors.bgCard }, headerTintColor: colors.text })}
              />
              <Stack.Screen
                name="PeerPaperSolve"
                component={PeerPaperSolveScreen}
                options={{ gestureEnabled: false }}
              />
              <Stack.Screen
                name="PeerPapersStack"
                component={PeerPapersScreen}
                options={{ headerShown: true, title: 'Peer Papers', headerStyle: { backgroundColor: colors.bgCard }, headerTintColor: colors.text }}
              />
              <Stack.Screen
                name="Requests"
                component={RequestScreen}
                options={{ headerShown: true, title: 'My Requests', headerStyle: { backgroundColor: colors.bgCard }, headerTintColor: colors.text }}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{ headerShown: true, title: 'Notifications', headerStyle: { backgroundColor: colors.bgCard }, headerTintColor: colors.text }}
              />
              <Stack.Screen name="Marketplace" component={MarketplaceScreen} options={{ headerShown: false }} />
              <Stack.Screen name="CreateMarketPaper" component={CreateMarketPaperScreen} options={{ headerShown: false }} />
              <Stack.Screen name="MarketSolve" component={MarketSolveScreen} options={{ headerShown: false, gestureEnabled: false }} />
              <Stack.Screen name="Wallet" component={WalletScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Referral" component={ReferralScreen} options={{ headerShown: false }} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
