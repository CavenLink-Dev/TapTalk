/**
 * TapTalk — Practitioner Surface Layout
 */
import { useAppStore } from "@/store/appStore";
import { Redirect, Stack } from "expo-router";

export default function PractitionerLayout() {
  const session = useAppStore((s) => s.session);
  const isDemo = useAppStore((s) => s.isDemo);
  const role = useAppStore((s) => s.role);
  const surface = useAppStore((s) => s.surface);

  if (!session && !isDemo) return <Redirect href="/(auth)/welcome" />;
  if (role !== "practitioner" && surface !== "practitioner")
    return <Redirect href="/" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="submissions" />
      <Stack.Screen name="aap" />
      <Stack.Screen name="participant-detail" />
    </Stack>
  );
}
