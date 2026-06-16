import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config"; // Update this path to match your config location
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";

export const unstable_settings = {
  anchor: "(auth)", // Changes anchor to auth for unauthenticated users
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();

  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);

  // 1. Listen for authentication state changes on app load/refresh
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setInitializing(false);
    });

    return unsubscribe;
  }, []);

  // 2. Control navigation boundaries securely based on auth status
  useEffect(() => {
    if (initializing) return;

    // Determine if the user is currently inside an admin, user, or auth route segment
    const inAdminGroup = segments[0] === "(admin)";
    const inUserGroup = segments[0] === "(user)";
    const inAuthGroup = segments[0] === "(auth)";

    if (!user) {
      // If not logged in, force them back to the login screens
      if (!inAuthGroup) {
        router.replace("/(auth)/login");
      }
    } else {
      // Hardcoded Admin Bypass matching your dashboard credentials
      const isAdminUser = user.email?.toLowerCase() === "admin@gmail.com";

      if (isAdminUser) {
        // If they are an admin but not in the admin directory, send them to admin dashboard
        if (!inAdminGroup) {
          router.replace("/(admin)/dashboard");
        }
      } else {
        // Regular authenticated user: send them to the user dashboard group
        if (!inUserGroup) {
          router.replace("/(user)/dashboard");
        }
      }
    }
  }, [user, initializing, segments]);

  // 3. Show a safe loading barrier on refresh while Firebase initializes
  if (initializing) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colorScheme === "dark" ? "#0f172a" : "#f8fafc",
        }}
      >
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(user)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", title: "Modal" }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
