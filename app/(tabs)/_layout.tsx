import React, { useEffect } from "react";
import { Tabs } from "expo-router";
import { TabBar } from "@/components/TabBar";
import { useCoachStore } from "@/stores/coach";
import { useNutritionStore } from "@/stores/nutrition";
import { scheduleDailyCoachReminder } from "@/lib/notifications";
import { useSettingsStore } from "@/stores/settings";

export default function TabsLayout() {
  const ensureMorningMessage = useCoachStore((s) => s.ensureMorningMessage);
  const refresh = useNutritionStore((s) => s.refresh);
  const dailyCoach = useSettingsStore((s) => s.notifications.dailyCoach);

  useEffect(() => {
    refresh();
    // The coach's proactive daily message (badge appears on the tab).
    ensureMorningMessage();
    scheduleDailyCoachReminder(dailyCoach);
  }, [refresh, ensureMorningMessage, dailyCoach]);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="fuelscan" />
      <Tabs.Screen name="liftlog" />
      <Tabs.Screen name="coach" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
