import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

/** Fires when the rest timer ends, so backgrounded users still get the cue. */
export async function scheduleRestDoneNotification(seconds: number): Promise<string | null> {
  try {
    if (!(await requestNotificationPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "Rest over 💪",
        body: "Back under the bar — next set is waiting.",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
      },
    });
  } catch {
    return null;
  }
}

export async function cancelNotification(id: string | null) {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already fired or cancelled
  }
}

/** Daily coach nudge at 8:00 local time. */
export async function scheduleDailyCoachReminder(enabled: boolean) {
  try {
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of existing) {
      if (n.content.data?.kind === "daily-coach") {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
    }
    if (!enabled) return;
    if (!(await requestNotificationPermission())) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Your coach checked in 🔥",
        body: "Today's plan is ready. Open Forge to see it.",
        data: { kind: "daily-coach" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 8,
        minute: 0,
      },
    });
  } catch {
    // notifications unavailable (e.g. simulator) — fail quietly
  }
}
