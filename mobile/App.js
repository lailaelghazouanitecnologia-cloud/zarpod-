import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';

import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import AgentDetailScreen from './src/screens/AgentDetailScreen';
import TerminalScreen from './src/screens/TerminalScreen';
import PowerScreen from './src/screens/PowerScreen';
import FilesScreen from './src/screens/FilesScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const darkTheme = {
  dark: true,
  colors: {
    primary: '#6c5ce7',
    background: '#0a0a1a',
    card: '#141428',
    text: '#ffffff',
    border: '#2a2a4a',
    notification: '#ff6b6b',
  },
};

function AgentTabs({ route }) {
  const { agentId, agentName } = route.params;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#141428',
          borderTopColor: '#2a2a4a',
        },
        tabBarActiveTintColor: '#6c5ce7',
        tabBarInactiveTintColor: '#606080',
        headerStyle: { backgroundColor: '#141428' },
        headerTintColor: '#fff',
      }}
    >
      <Tab.Screen
        name="Stats"
        component={AgentDetailScreen}
        initialParams={{ agentId, agentName }}
        options={{
          title: 'Estado',
          headerShown: false,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="Terminal"
        component={TerminalScreen}
        initialParams={{ agentId, agentName }}
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>💻</Text>,
        }}
      />
      <Tab.Screen
        name="Archivos"
        component={FilesScreen}
        initialParams={{ agentId, agentName }}
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📁</Text>,
        }}
      />
      <Tab.Screen
        name="Energia"
        component={PowerScreen}
        initialParams={{ agentId, agentName }}
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>⚡</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer theme={darkTheme}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#141428' },
          headerTintColor: '#fff',
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Main" component={DashboardScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="AgentDetail"
          component={AgentTabs}
          options={({ route }) => ({
            title: route.params?.agentName || 'Agente',
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
