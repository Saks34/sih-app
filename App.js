import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import AttendanceScreen from './screens/AttendanceScreen';
import TimetableScreen from './screens/TimetableScreen';
import QRScanner from './QRScanner';
import AnnouncementsScreen from './screens/AnnouncementsScreen';
import AnnouncementDetail from './screens/AnnouncementDetail';
import ResultsScreen from './screens/ResultsScreen';
import ChatbotScreen from './screens/ChatbotScreen';
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#4F46E5',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
          borderTopColor: '#E5E7EB',
          backgroundColor: '#fff',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName = 'home';
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'QRScanner') iconName = 'qr-code-scanner';
          else if (route.name === 'Profile') iconName = 'person';
          return <Icon name={iconName} size={focused ? 26 : 22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="QRScanner" component={QRScanner} options={{ title: 'Scan' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const LightTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: '#FFFFFF',
      card: '#FFFFFF',
      text: '#111827',
      border: '#E5E7EB',
      primary: '#4F46E5',
    },
  };
  return (
    <NavigationContainer theme={LightTheme}>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        {/* Main Tabs */}
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        {/* Secondary screens reachable from Home or elsewhere */}
        <Stack.Screen name="Attendance" component={AttendanceScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Timetable" component={TimetableScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Announcements" component={AnnouncementsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetail} options={{ title: 'Announcement' }} />
        <Stack.Screen name="Results" component={ResultsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Chatbot" component={ChatbotScreen} options={{ title: 'AI Chatbot' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
