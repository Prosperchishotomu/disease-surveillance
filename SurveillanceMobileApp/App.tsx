import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import CaseLogScreen from './src/screens/CaseLogScreen';
import ModelScreen from './src/screens/ModelScreen';
import SettingsScreen from './src/screens/SettingsScreen';

// API
import { verifyAuth } from './src/api/client';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const DashboardTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#9ca3af',
      }}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen
        name="CaseLog"
        component={CaseLogScreen}
        options={{
          title: 'Log Case',
          tabBarLabel: 'Cases',
        }}
      />
      <Tab.Screen
        name="Model"
        component={ModelScreen}
        options={{
          title: 'ML Model',
          tabBarLabel: 'Model',
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
        }}
      />
    </Tab.Navigator>
  );
};

const App = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        // Check if user is already authenticated
        const authenticated = await verifyAuth();
        setIsSignedIn(authenticated);
      } catch (e) {
        console.log('Auth error:', e);
        setIsSignedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animationEnabled: true,
          }}>
          {isSignedIn ? (
            <Stack.Screen
              name="MainApp"
              component={DashboardTabs}
              options={{
                animationEnabled: false,
              }}
            />
          ) : (
            <Stack.Screen name="Login" options={{ animationEnabled: false }}>
              {() => <LoginScreen onLoginSuccess={() => setIsSignedIn(true)} />}
            </Stack.Screen>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});

export default App;
