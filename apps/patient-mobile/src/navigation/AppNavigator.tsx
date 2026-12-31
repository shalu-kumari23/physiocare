import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Calendar, Compass, Home, User } from "lucide-react-native";
import { useAuth } from "../hooks/useAuth";
import { AppointmentsScreen } from "../screens/appointments/AppointmentsScreen";
import { BookingDetailScreen } from "../screens/appointments/BookingDetailScreen";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { RegisterScreen } from "../screens/auth/RegisterScreen";
import { SplashScreen } from "../screens/auth/SplashScreen";
import { WelcomeScreen } from "../screens/auth/WelcomeScreen";
import { BookingFlowScreen } from "../screens/booking/BookingFlowScreen";
import { ExploreScreen } from "../screens/discovery/ExploreScreen";
import { TherapistDetailScreen } from "../screens/discovery/TherapistDetailScreen";
import { LocationManagerScreen } from "../screens/home/LocationManagerScreen";
import { PatientHomeScreen } from "../screens/home/PatientHomeScreen";
import { MedicalRecoveryScreen } from "../screens/medical/MedicalRecoveryScreen";
import { EditProfileScreen } from "../screens/profile/EditProfileScreen";
import { ProfileScreen } from "../screens/profile/ProfileScreen";
import { SupportScreen } from "../screens/support/SupportScreen";
import { colors } from "../theme/tokens";
import type {
  AuthStackParamList,
  PatientRootStackParamList,
  PatientTabParamList
} from "./types";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<PatientTabParamList>();
const RootStack = createNativeStackNavigator<PatientRootStackParamList>();

function PatientTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand[600],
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
        name="Home"
        component={PatientHomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />
        }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Compass size={size} color={color} />
        }}
      />
      <Tab.Screen
        name="Appointments"
        component={AppointmentsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Calendar size={size} color={color} />
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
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
      {!user || user.role !== "patient" ? (
        <AuthStack.Navigator
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.brand[700],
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
            options={{ title: "Sign In" }}
          />
          <AuthStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: "Patient Registration" }}
          />
        </AuthStack.Navigator>
      ) : (
        <RootStack.Navigator
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.brand[700],
            headerStyle: { backgroundColor: colors.white }
          }}
        >
          <RootStack.Screen
            name="MainTabs"
            component={PatientTabs}
            options={{ headerShown: false }}
          />
          <RootStack.Screen
            name="TherapistDetail"
            component={TherapistDetailScreen}
            options={{ title: "Clinician Profile" }}
          />
          <RootStack.Screen
            name="BookingFlow"
            component={BookingFlowScreen}
            options={{ title: "Book Appointment" }}
          />
          <RootStack.Screen
            name="BookingDetail"
            component={BookingDetailScreen}
            options={{ title: "Appointment Details" }}
          />
          <RootStack.Screen
            name="LocationManager"
            component={LocationManagerScreen}
            options={{ title: "Visit Location" }}
          />
          <RootStack.Screen
            name="EditProfile"
            component={EditProfileScreen}
            options={{ title: "Edit Profile" }}
          />
          <RootStack.Screen
            name="MedicalRecovery"
            component={MedicalRecoveryScreen}
            options={{ title: "Medical & Recovery" }}
          />
          <RootStack.Screen
            name="Support"
            component={SupportScreen}
            options={{ title: "Support & Privacy" }}
          />
        </RootStack.Navigator>
      )}
    </NavigationContainer>
  );
}
