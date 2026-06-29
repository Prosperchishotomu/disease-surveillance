import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View, StyleSheet, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import CaseLogScreen from './src/screens/CaseLogScreen';
import AlertsScreen from './src/screens/AlertsScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import DiseasesScreen from './src/screens/DiseasesScreen';
import RegionsScreen from './src/screens/RegionsScreen';
import MoreScreen from './src/screens/MoreScreen';
import ModelScreen from './src/screens/ModelScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AdminPanelScreen from './src/screens/AdminPanelScreen';

// API
import { verifyAuth, apiClient } from './src/api/client';
import { onAuthChange, emitAuthChange } from './src/api/authEvents';

const Stack = createNativeStackNavigator<any>();
const Tab = createBottomTabNavigator();
const MoreStackNav = createNativeStackNavigator<any>();

// ─────────────────────────────────────────
// Design tokens (spec §3.4)
// ─────────────────────────────────────────
const COLORS = {
  tabBar: '#0B2A1A',
  tabActive: '#2ECC71',
  tabInactive: '#A8D5B5',
  tabBorder: '#0D3320',
};

// Simple emoji icon component for tab bar
const TabIcon = ({ emoji, color }: { emoji: string; color: string }) => (
  <Text style={{ fontSize: 20, color }}>{emoji}</Text>
);

// ─────────────────────────────────────────
// More Stack (shared — role-aware)
// ─────────────────────────────────────────
const MoreStack = ({ route }: any) => {
  const adminPasscode: string = route?.params?.adminPasscode || '';
  const userRole: string = route?.params?.userRole || 'user';

  return (
    <MoreStackNav.Navigator screenOptions={{ headerShown: false }}>
      <MoreStackNav.Screen name="MoreMenu">
        {(props: any) => <MoreScreen {...props} userRole={userRole} adminPasscode={adminPasscode} />}
      </MoreStackNav.Screen>

      <MoreStackNav.Screen
        name="Model"
        component={ModelScreen}
        options={{
          headerShown: true,
          title: 'ML Model',
          headerStyle: { backgroundColor: '#0B2A1A' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
        }}
      />

      <MoreStackNav.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: true,
          title: 'Settings',
          headerStyle: { backgroundColor: '#0B2A1A' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
        }}
      />

      {/* Admin-only screen */}
      <MoreStackNav.Screen
        name="AdminPanel"
        options={{
          headerShown: true,
          title: '🔐 Admin Panel',
          headerStyle: { backgroundColor: '#0B2A1A' },
          headerTintColor: '#2ECC71',
          headerTitleStyle: { fontWeight: '800' },
        }}
      >
        {(props: any) => <AdminPanelScreen {...props} adminPasscode={adminPasscode} />}
      </MoreStackNav.Screen>
    </MoreStackNav.Navigator>
  );
};

// ─────────────────────────────────────────
// Admin Tabs (6 tabs + More w/ Admin Panel access)
// ─────────────────────────────────────────
const AdminTabs = ({ adminPasscode }: { adminPasscode: string }) => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.tabActive,
      tabBarInactiveTintColor: COLORS.tabInactive,
      tabBarStyle: {
        backgroundColor: COLORS.tabBar,
        borderTopWidth: 1,
        borderTopColor: COLORS.tabBorder,
        paddingBottom: 6,
        paddingTop: 6,
        height: 62,
      },
      tabBarLabelStyle: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.3,
        marginTop: 2,
      },
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={DashboardScreen}
      options={{
        tabBarLabel: 'Overview',
        tabBarIcon: ({ color }) => <TabIcon emoji="◈" color={color} />,
      }}
    />
    <Tab.Screen
      name="Alerts"
      component={AlertsScreen}
      options={{
        tabBarLabel: 'Alerts',
        tabBarIcon: ({ color }) => <TabIcon emoji="🔔" color={color} />,
      }}
    />
    <Tab.Screen
      name="CaseLog"
      component={CaseLogScreen}
      options={{
        tabBarLabel: 'Log Case',
        tabBarIcon: ({ color }) => <TabIcon emoji="✚" color={color} />,
      }}
    />
    <Tab.Screen
      name="Regions"
      component={RegionsScreen}
      options={{
        tabBarLabel: 'Regions',
        tabBarIcon: ({ color }) => <TabIcon emoji="⌖" color={color} />,
      }}
    />
    <Tab.Screen
      name="Reports"
      component={ReportsScreen}
      options={{
        tabBarLabel: 'Reports',
        tabBarIcon: ({ color }) => <TabIcon emoji="📊" color={color} />,
      }}
    />
    <Tab.Screen
      name="More"
      options={{
        tabBarLabel: 'More',
        tabBarIcon: ({ color }) => <TabIcon emoji="⋯" color={color} />,
      }}
    >
      {(props: any) => (
        <MoreStack {...props} route={{ ...props.route, params: { userRole: 'admin', adminPasscode } }} />
      )}
    </Tab.Screen>
  </Tab.Navigator>
);

// ─────────────────────────────────────────
// User Tabs (2 tabs)
// ─────────────────────────────────────────
const UserTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.tabActive,
      tabBarInactiveTintColor: COLORS.tabInactive,
      tabBarStyle: {
        backgroundColor: COLORS.tabBar,
        borderTopWidth: 1,
        borderTopColor: COLORS.tabBorder,
        paddingBottom: 6,
        paddingTop: 6,
        height: 62,
      },
      tabBarLabelStyle: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.3,
        marginTop: 2,
      },
    }}
  >
    <Tab.Screen
      name="CaseLog"
      component={CaseLogScreen}
      options={{
        tabBarLabel: 'Report Case',
        tabBarIcon: ({ color }) => <TabIcon emoji="✚" color={color} />,
      }}
    />
    <Tab.Screen
      name="More"
      component={MoreStack}
      options={{
        tabBarLabel: 'More',
        tabBarIcon: ({ color }) => <TabIcon emoji="⋯" color={color} />,
      }}
    />
  </Tab.Navigator>
);

// ─────────────────────────────────────────
// Root App
// ─────────────────────────────────────────
const App = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const role = await verifyAuth();
        if (role) {
          setIsSignedIn(true);
          setUserRole(role);
          if (role === 'admin') {
            const pc = await apiClient.getCurrentPasscode();
            setAdminPasscode(pc || 'admin2026');
          }
        } else {
          setIsSignedIn(false);
        }
      } catch (e) {
        console.log('Auth bootstrap error (fail-safe to Login):', e);
        setIsSignedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();

    const unsub = onAuthChange(async () => {
      const role = await verifyAuth();
      if (role) {
        setIsSignedIn(true);
        setUserRole(role);
        if (role === 'admin') {
          const pc = await apiClient.getCurrentPasscode();
          setAdminPasscode(pc || 'admin2026');
        }
      } else {
        setIsSignedIn(false);
        setUserRole(null);
        setAdminPasscode('');
      }
    });
    return () => unsub();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2ECC71" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {isSignedIn ? (
              <Stack.Screen name="MainApp">
                {() =>
                  userRole === 'admin'
                    ? <AdminTabs adminPasscode={adminPasscode} />
                    : <UserTabs />
                }
              </Stack.Screen>
            ) : (
              <Stack.Screen name="Login">
                {() => <LoginScreen onLoginSuccess={() => emitAuthChange()} />}
              </Stack.Screen>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B2A1A',
  },
});

export default App;
