import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  BriefcaseMedical,
  Calendar,
  CalendarClock,
  LayoutDashboard,
  User
} from "lucide-react-native";
import { useAuth } from "../hooks/useAuth";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { RegisterScreen } from "../screens/auth/RegisterScreen";
import { SplashScreen } from "../screens/auth/SplashScreen";
import { WelcomeScreen } from "../screens/auth/WelcomeScreen";
import { AvailabilityScreen } from "../screens/availability/AvailabilityScreen";
import { BookingsScreen } from "../screens/bookings/BookingsScreen";
import { TherapistDashboardScreen } from "../screens/dashboard/TherapistDashboardScreen";
import { EarningsScreen } from "../screens/earnings/EarningsScreen";
import { EditTherapistProfileScreen } from "../screens/profile/EditTherapistProfileScreen";
import { TherapistProfileScreen } from "../screens/profile/TherapistProfileScreen";
import { ServicesScreen } from "../screens/services/ServicesScreen";
import { SupportScreen } from "../screens/support/SupportScreen";
import { VisitDetailScreen } from "../screens/visits/VisitDetailScreen";
import { colors } from "../theme/tokens";
import type {
  AuthStackParamList,
  TherapistRootStackParamList,
  TherapistTabParamList
} from "./types";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<TherapistTabParamList>();
const RootStack = createNativeStackNavigator<TherapistRootStackParamList>();

function TherapistTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal[700],
        tabBarInactiveTintColor: colors.slate[500],
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.white,
          minHeight: 60,
          paddingBottom: 6,
          paddingTop: 4
        }
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={TherapistDashboardScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size} color={color} />
          )
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Calendar size={size} color={color} />
        }}
      />
      <Tab.Screen
        name="Availability"
        component={AvailabilityScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <CalendarClock size={size} color={color} />
          )
        }}
      />
      <Tab.Screen
        name="Services"
        component={ServicesScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <BriefcaseMedical size={size} color={color} />
          )
        }}
      />
      <Tab.Screen
        name="Profile"
        component={TherapistProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {!user || user.role !== "therapist" ? (
        <AuthStack.Navigator
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.teal[700],
            headerStyle: { backgroundColor: colors.background }
          }}
        >
          <AuthStack.Screen
            name="Welcome"
            component={WelcomeScreen}
            options={{ headerShown: false }}
          />
          <AuthStack.Screen
            name="Login"
            component={LoginScreen}
            options={{ title: "Clinician Sign In" }}
          />
          <AuthStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: "Clinician Registration" }}
          />
        </AuthStack.Navigator>
      ) : (
        <RootStack.Navigator
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.teal[700],
            headerStyle: { backgroundColor: colors.white }
          }}
        >
          <RootStack.Screen
            name="MainTabs"
            component={TherapistTabs}
            options={{ headerShown: false }}
          />
          <RootStack.Screen
            name="VisitDetail"
            component={VisitDetailScreen}
            options={{ title: "Home Visit Details" }}
          />
          <RootStack.Screen
            name="EditTherapistProfile"
            component={EditTherapistProfileScreen}
            options={{ title: "Edit Clinician Profile" }}
          />
          <RootStack.Screen
            name="Earnings"
            component={EarningsScreen}
            options={{ title: "Earnings & Payouts" }}
          />
          <RootStack.Screen
            name="Support"
            component={SupportScreen}
            options={{ title: "Clinician Support" }}
          />
        </RootStack.Navigator>
      )}
    </NavigationContainer>
  );
}
