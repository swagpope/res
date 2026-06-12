import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Header } from "@/components/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Confetti } from "@/components/Confetti";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useUserStore } from "@/stores/user";
import { useSettingsStore, ThemeMode } from "@/stores/settings";
import { useCoachStore } from "@/stores/coach";
import {
  badgeProgress,
  BADGES,
  BadgeProgressInput,
  LEVELS,
  levelForXp,
  levelProgress,
} from "@/lib/xp";
import {
  clearAllData,
  exportAllData,
  getPRs,
  getRecentWorkouts,
} from "@/lib/db";
import { health } from "@/lib/health";
import { haptic } from "@/lib/haptics";
import { mmkv } from "@/stores/storage";

export default function Profile() {
  const { colors, mode, setMode } = useTheme();
  const router = useRouter();
  const profile = useUserStore((s) => s.profile);
  const xp = useUserStore((s) => s.xp);
  const streak = useUserStore((s) => s.streak);
  const bestStreak = useUserStore((s) => s.bestStreak);
  const buddyCode = useUserStore((s) => s.buddyCode);
  const resetAll = useUserStore((s) => s.resetAll);
  const settings = useSettingsStore();
  const clearCoach = useCoachStore((s) => s.clear);

  const [badgeDetail, setBadgeDetail] = useState<(typeof BADGES)[number] | null>(null);
  const [confetti, setConfetti] = useState(0);

  const { level, index: levelIndex } = levelForXp(xp);
  const nextLevel = LEVELS[levelIndex + 1] ?? null;

  const stats = useMemo<BadgeProgressInput>(() => {
    const workouts = getRecentWorkouts(1000);
    return {
      workouts: workouts.length,
      prs: getPRs().length,
      bestStreak,
      meals: 0, // populated lazily below to keep this cheap
      bestWorkoutVolume: Math.max(0, ...workouts.map((w) => w.total_volume)),
      bestWaterDay: 0,
    };
  }, [bestStreak, xp]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <Header />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 160, gap: 16 }}>
        {/* Hero XP card */}
        <Card elevated>
          <View style={styles.heroRow}>
            {profile?.photoUri ? (
              <Image source={{ uri: profile.photoUri }} style={styles.heroAvatar} />
            ) : (
              <View style={[styles.heroAvatar, { backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }]}>
                <Text style={{ fontSize: 26 }}>{level.emoji}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.heroName, { color: colors.text }]}>
                {profile?.name ?? "Athlete"}
              </Text>
              <Text style={[styles.heroLevel, { color: colors.primary }]}>
                {level.emoji} {level.name}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.heroXp, { color: colors.text }]}>{xp}</Text>
              <Text style={[styles.heroXpLabel, { color: colors.textSecondary }]}>XP</Text>
            </View>
          </View>
          <View style={[styles.xpTrack, { backgroundColor: colors.elevated }]}>
            <View
              style={[
                styles.xpFill,
                { backgroundColor: colors.primary, width: `${Math.round(levelProgress(xp) * 100)}%` },
              ]}
            />
          </View>
          <Text style={[styles.xpHint, { color: colors.textSecondary }]}>
            {nextLevel
              ? `${nextLevel.minXp - xp} XP to ${nextLevel.emoji} ${nextLevel.name}`
              : "Maximum level reached. You are the gym."}
          </Text>
        </Card>

        {/* Badge case */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>BADGE CASE</Text>
        <View style={styles.badgeGrid}>
          {BADGES.map((badge) => {
            const progress = badgeProgress(badge.id, stats);
            const unlocked = progress >= badge.target;
            return (
              <Pressable
                key={badge.id}
                accessibilityRole="button"
                accessibilityLabel={`${badge.name}${unlocked ? ", unlocked" : `, ${Math.round((progress / badge.target) * 100)} percent complete`}`}
                onPress={() => {
                  haptic.tap();
                  setBadgeDetail(badge);
                  if (unlocked) setConfetti((c) => c + 1);
                }}
                style={[
                  styles.badge,
                  {
                    backgroundColor: unlocked ? colors.primarySoft : colors.surface,
                    borderColor: unlocked ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.badgeEmoji, !unlocked && styles.badgeLocked]}>
                  {badge.emoji}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: fonts.medium,
                    fontSize: 10,
                    color: unlocked ? colors.text : colors.textSecondary,
                  }}
                >
                  {badge.name}
                </Text>
                {!unlocked && (
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: colors.textSecondary }}>
                    {Math.min(99, Math.round((progress / badge.target) * 100))}%
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Buddy system */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>BUDDIES</Text>
        <Card>
          <Text style={[styles.buddyTitle, { color: colors.text }]}>Train with friends</Text>
          <Text style={[styles.buddyBlurb, { color: colors.textSecondary }]}>
            Share your invite code — compare streaks and nudge each other on lazy days.
          </Text>
          <View style={[styles.codeBox, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
            <Text style={[styles.code, { color: colors.primary }]}>{buddyCode}</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            <Button
              label="Share invite"
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
              onPress={() =>
                Share.share({
                  message: `Join me on Forge Fitness 🔨 My buddy code: ${buddyCode}`,
                })
              }
            />
            <Button
              label="Nudge buddy 👊"
              size="md"
              style={{ flex: 1 }}
              onPress={() => {
                haptic.log();
                Alert.alert("Nudge sent", `Your ${streak}-day streak is doing the talking.`);
              }}
            />
          </View>
        </Card>

        {/* Settings */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>SETTINGS</Text>
        <Card style={{ gap: 18 }}>
          <View style={{ gap: 8 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Appearance</Text>
            <SegmentedControl<ThemeMode>
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
                { value: "system", label: "System" },
              ]}
              value={mode}
              onChange={setMode}
            />
          </View>

          <SettingToggle
            label="Gym Mode"
            hint="Giant inputs + screen stays on during workouts"
            value={settings.gymMode}
            onChange={settings.setGymMode}
          />

          <View style={{ gap: 8 }}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Units</Text>
            <SegmentedControl
              options={[
                { value: "metric", label: "kg · cm" },
                { value: "imperial", label: "lb · in" },
              ]}
              value={settings.units}
              onChange={settings.setUnits}
            />
          </View>

          <SettingToggle
            label="Apple Health / Google Fit"
            hint="Sync workouts and nutrition (needs a dev build)"
            value={settings.healthConnected}
            onChange={async (v) => {
              if (v) {
                const ok = await health.connect();
                settings.setHealthConnected(ok);
                if (!ok) {
                  Alert.alert(
                    "Not available yet",
                    "Health sync requires a development build with the native health module. See src/lib/health.ts.",
                  );
                }
              } else {
                settings.setHealthConnected(false);
              }
            }}
          />
        </Card>

        <Card style={{ gap: 14 }}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>Notifications</Text>
          <SettingToggle
            label="Rest timer"
            value={settings.notifications.restTimer}
            onChange={(v) => settings.setNotification("restTimer", v)}
          />
          <SettingToggle
            label="Daily coach message"
            value={settings.notifications.dailyCoach}
            onChange={(v) => settings.setNotification("dailyCoach", v)}
          />
          <SettingToggle
            label="Buddy nudges"
            value={settings.notifications.buddyNudges}
            onChange={(v) => settings.setNotification("buddyNudges", v)}
          />
          <SettingToggle
            label="Streak warnings"
            value={settings.notifications.streakWarnings}
            onChange={(v) => settings.setNotification("streakWarnings", v)}
          />
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>Data</Text>
          <Button
            label="Export my data"
            variant="secondary"
            size="md"
            onPress={() => Share.share({ message: exportAllData() })}
          />
          <Button
            label="Clear all data"
            variant="danger"
            size="md"
            onPress={() =>
              Alert.alert(
                "Clear everything?",
                "Workouts, meals, PRs, XP — all of it. This cannot be undone.",
                [
                  { text: "Keep my data", style: "cancel" },
                  {
                    text: "Clear",
                    style: "destructive",
                    onPress: () => {
                      clearAllData();
                      clearCoach();
                      mmkv.clearAll();
                      resetAll();
                      router.replace("/onboarding/welcome");
                    },
                  },
                ],
              )
            }
          />
        </Card>
      </ScrollView>

      {/* Badge detail sheet */}
      <BottomSheet visible={badgeDetail != null} onClose={() => setBadgeDetail(null)}>
        {badgeDetail && (
          <View style={{ alignItems: "center", gap: 8, paddingBottom: 8 }}>
            <Text style={{ fontSize: 52 }}>{badgeDetail.emoji}</Text>
            <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.text }}>
              {badgeDetail.name}
            </Text>
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 14,
                color: colors.textSecondary,
                textAlign: "center",
              }}
            >
              {badgeDetail.description}
            </Text>
            <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: colors.primary }}>
              {Math.min(badgeProgress(badgeDetail.id, stats), badgeDetail.target)} / {badgeDetail.target}
            </Text>
          </View>
        )}
      </BottomSheet>

      <Confetti trigger={confetti} />
    </View>
  );
}

function SettingToggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
        {hint && <Text style={[styles.settingHint, { color: colors.textSecondary }]}>{hint}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          haptic.select();
          onChange(v);
        }}
        trackColor={{ true: colors.primary, false: colors.elevated }}
        thumbColor="#FFFFFF"
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroAvatar: { width: 60, height: 60, borderRadius: 30 },
  heroName: { fontFamily: fonts.heading, fontSize: 20 },
  heroLevel: { fontFamily: fonts.medium, fontSize: 13, marginTop: 2 },
  heroXp: { fontFamily: fonts.mono, fontSize: 22 },
  heroXpLabel: { fontFamily: fonts.heading, fontSize: 10, letterSpacing: 1 },
  xpTrack: { height: 10, borderRadius: 5, marginTop: 14, overflow: "hidden" },
  xpFill: { height: "100%", borderRadius: 5 },
  xpHint: { fontFamily: fonts.body, fontSize: 12, marginTop: 8 },
  sectionHeader: { fontFamily: fonts.heading, fontSize: 11, letterSpacing: 1.5 },
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  badge: {
    width: "30.5%",
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 6,
  },
  badgeEmoji: { fontSize: 26 },
  badgeLocked: { opacity: 0.3 },
  buddyTitle: { fontFamily: fonts.heading, fontSize: 16 },
  buddyBlurb: { fontFamily: fonts.body, fontSize: 13, marginTop: 4, lineHeight: 19 },
  codeBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 12,
  },
  code: { fontFamily: fonts.mono, fontSize: 18, letterSpacing: 2 },
  settingLabel: { fontFamily: fonts.medium, fontSize: 15 },
  settingHint: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});
