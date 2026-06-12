import { Redirect } from "expo-router";
import { useUserStore } from "@/stores/user";

/** Auth gate: onboarding runs exactly once, then the user lands on the tabs. */
export default function Index() {
  const onboarded = useUserStore((s) => s.onboarded);
  return onboarded ? (
    <Redirect href="/(tabs)/fuelscan" />
  ) : (
    <Redirect href="/onboarding/welcome" />
  );
}
