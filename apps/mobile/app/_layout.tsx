import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../lib/auth";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="notifications" options={{ presentation: "card" }} />
          <Stack.Screen name="login" options={{ presentation: "modal" }} />
          <Stack.Screen name="thread/[id]" options={{ presentation: "card" }} />
          <Stack.Screen name="contact/[id]" options={{ presentation: "modal" }} />
          <Stack.Screen name="edit-profile" options={{ presentation: "modal" }} />
          <Stack.Screen name="verify" options={{ presentation: "card" }} />
          <Stack.Screen name="requests" options={{ presentation: "card" }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
