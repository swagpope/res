import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { Chip } from "@/components/ui/Chip";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EXERCISES, Exercise, MUSCLE_GROUPS, MuscleGroup } from "@/data/exercises";
import { addCustomExercise, getCustomExercises } from "@/lib/db";
import { identifyMachine, MachineAnalysis } from "@/lib/ai/vision";
import { hasApiKey } from "@/lib/ai/client";
import { useWorkoutStore } from "@/stores/workout";
import { haptic } from "@/lib/haptics";

export default function ExercisePicker() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const addExercise = useWorkoutStore((s) => s.addExercise);

  const [query, setQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const all = useMemo<Exercise[]>(() => {
    const custom = getCustomExercises().map((c) => ({
      name: c.name,
      muscles: c.muscles.split(",").filter(Boolean) as MuscleGroup[],
      equipment: (c.equipment || "other") as Exercise["equipment"],
    }));
    return [...custom, ...EXERCISES];
  }, [cameraOpen]); // refresh after a machine is identified & saved

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((e) => {
      if (muscleFilter && !e.muscles.includes(muscleFilter)) return false;
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, query, muscleFilter]);

  const pick = (name: string) => {
    haptic.log();
    addExercise(name);
    router.back();
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + 8 }]}>
      {/* Search — auto-focused, keyboard open immediately */}
      <View style={styles.searchRow}>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises"
            placeholderTextColor={colors.textSecondary}
            autoFocus
            accessibilityLabel="Search exercises"
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={styles.cancelBtn}
        >
          <Text style={{ color: colors.primary, fontFamily: fonts.medium, fontSize: 15 }}>Cancel</Text>
        </Pressable>
      </View>

      {/* Muscle group filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.chips}
      >
        <Chip label="All" selected={muscleFilter == null} onPress={() => setMuscleFilter(null)} />
        {MUSCLE_GROUPS.map((m) => (
          <Chip
            key={m}
            label={m}
            selected={muscleFilter === m}
            onPress={() => setMuscleFilter(muscleFilter === m ? null : m)}
          />
        ))}
      </ScrollView>

      <FlashList
        data={filtered}
        keyExtractor={(e) => e.name}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Identify an unknown machine with the camera"
            onPress={() => {
              haptic.tap();
              setCameraOpen(true);
            }}
            style={[styles.unknownTile, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
          >
            <Ionicons name="camera" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.unknownTitle, { color: colors.text }]}>Unknown Machine?</Text>
              <Text style={[styles.unknownBlurb, { color: colors.textSecondary }]}>
                Point your camera at it — AI identifies it and adds it to your library
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </Pressable>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${item.name}`}
            onPress={() => pick(item.name)}
            style={[styles.exerciseRow, { borderColor: colors.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.exerciseName, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.exerciseMeta, { color: colors.textSecondary }]}>
                {item.muscles.join(" · ")} · {item.equipment}
              </Text>
            </View>
            <Ionicons name="add-circle" size={24} color={colors.primary} />
          </Pressable>
        )}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
      />

      <MachineCamera
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onIdentified={(m) => {
          addCustomExercise(m.name, m.muscles, m.equipment);
          setCameraOpen(false);
          pick(m.name);
        }}
      />
    </View>
  );
}

function MachineCamera({
  visible,
  onClose,
  onIdentified,
}: {
  visible: boolean;
  onClose: () => void;
  onIdentified: (m: MachineAnalysis) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<MachineAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!visible) return null;

  const capture = async () => {
    if (!cameraRef.current || busy) return;
    haptic.tap();
    setBusy(true);
    setError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.6 });
      if (!photo?.base64) throw new Error("capture failed");
      const analysis = await identifyMachine(photo.base64, "image/jpeg");
      haptic.success();
      setResult(analysis);
    } catch {
      haptic.error();
      setError(
        hasApiKey()
          ? "Couldn't identify that — try a clearer angle."
          : "Machine recognition needs a Claude API key (see .env.example).",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]}>
      {permission?.granted ? (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <View style={[styles.permWrap, { paddingTop: insets.top + 80 }]}>
          <Button label="Allow camera" onPress={() => requestPermission()} />
        </View>
      )}

      <View style={[styles.machineTopBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close camera"
          onPress={onClose}
          style={styles.machineClose}
        >
          <Ionicons name="close" size={26} color="#FFF" />
        </Pressable>
      </View>

      {permission?.granted && (
        <View style={[styles.machineBottom, { paddingBottom: insets.bottom + 28 }]}>
          {busy ? (
            <ActivityIndicator color="#FFF" size="large" />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Identify machine"
              onPress={capture}
              style={styles.shutterOuter}
            >
              <View style={styles.shutterInner} />
            </Pressable>
          )}
          {error && (
            <Text style={{ color: "#FFF", fontFamily: fonts.body, fontSize: 13, textAlign: "center" }}>
              {error}
            </Text>
          )}
        </View>
      )}

      {result && (
        <BottomSheet visible onClose={() => setResult(null)}>
          <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.text }}>
            {result.name}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
            {result.muscles.join(" · ")} · {result.equipment}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.text, marginTop: 12, lineHeight: 20 }}>
            {result.howTo}
          </Text>
          <Button
            label="Add to workout"
            style={{ marginTop: 18 }}
            onPress={() => onIdentified(result)}
          />
        </BottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 15, height: "100%" },
  cancelBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  unknownTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 12,
  },
  unknownTitle: { fontFamily: fonts.heading, fontSize: 15 },
  unknownBlurb: { fontFamily: fonts.body, fontSize: 12, marginTop: 2, lineHeight: 16 },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  exerciseName: { fontFamily: fonts.medium, fontSize: 15 },
  exerciseMeta: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  permWrap: { flex: 1, alignItems: "center" },
  machineTopBar: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  machineClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  machineBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 24,
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#FFF" },
});
