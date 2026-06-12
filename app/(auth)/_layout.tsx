import { Stack } from "expo-router";
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // This removes the automatic (auth)/login header entirely
      }}
    />
  );
}
