import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { analyzeFoodPhoto, FoodAnalysis } from "@/lib/ai/vision";
import { hasApiKey } from "@/lib/ai/client";
import { useNutritionStore } from "@/stores/nutrition";
import type { MealType } from "@/lib/db";
import { haptic } from "@/lib/haptics";

function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snacks";
}

export default function FoodCamera() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isBarcode = mode === "barcode";

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const logMeal = useNutritionStore((s) => s.logMeal);

  const [scanning, setScanning] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [result, setResult] = useState<FoodAnalysis | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const barcodeHandled = useRef(false);

  const pulse = useSharedValue(0);
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + pulse.value * 0.6,
  }));

  const startScanningEffect = useCallback(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [pulse]);

  const capture = async () => {
    if (!cameraRef.current || scanning) return;
    haptic.tap();
    setScanning(true);
    setError(null);
    startScanningEffect();
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.6 });
      if (!photo?.base64) throw new Error("capture failed");
      setPhotoUri(photo.uri);
      const analysis = await analyzeFoodPhoto(photo.base64, "image/jpeg");
      haptic.success();
      setResult(analysis);
    } catch {
      haptic.error();
      setError(
        hasApiKey()
          ? "Couldn't analyse that photo — check your connection and try again."
          : "Photo analysis needs a Claude API key. Add one in your .env to enable AI features.",
      );
    } finally {
      setScanning(false);
    }
  };

  const onBarcode = async ({ data }: { data: string }) => {
    if (barcodeHandled.current || scanning) return;
    barcodeHandled.current = true;
    haptic.log();
    setScanning(true);
    setError(null);
    try {
      // Open Food Facts — free, no key required.
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${data}.json`);
      const json = await res.json();
      if (json.status !== 1) throw new Error("not found");
      const p = json.product;
      const n = p.nutriments ?? {};
      setResult({
        name: p.product_name || "Scanned product",
        calories: Number(n["energy-kcal_serving"] ?? n["energy-kcal_100g"] ?? 0),
        protein: Number(n.proteins_serving ?? n.proteins_100g ?? 0),
        carbs: Number(n.carbohydrates_serving ?? n.carbohydrates_100g ?? 0),
        fat: Number(n.fat_serving ?? n.fat_100g ?? 0),
        confidence: "high",
        items: [p.product_name ?? data],
      });
      haptic.success();
    } catch {
      haptic.error();
      setError("Couldn't find that barcode. Try Snap a Meal instead.");
      barcodeHandled.current = false;
    } finally {
      setScanning(false);
    }
  };

  const confirm = (analysis: FoodAnalysis) => {
    logMeal({
      mealType: guessMealType(),
      name: analysis.name,
      calories: analysis.calories,
      protein: analysis.protein,
      carbs: analysis.carbs,
      fat: analysis.fat,
      photoUri,
    });
    haptic.log();
    router.back();
  };

  if (!permission) return <View style={[styles.screen, { backgroundColor: "#000" }]} />;

  if (!permission.granted) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, justifyContent: "center" }]}>
        <ErrorState
          icon="camera-outline"
          title="Camera access needed"
          message="Forge uses the camera to analyse meals and scan barcodes. Nothing is stored without your say-so."
          onRetry={requestPermission}
        />
        <Button label="Go back" variant="ghost" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={
          isBarcode
            ? { barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128"] }
            : undefined
        }
        onBarcodeScanned={isBarcode ? onBarcode : undefined}
      />

      {/* framing guide */}
      <View pointerEvents="none" style={styles.guideWrap}>
        <Animated.View
          style={[
            styles.guide,
            { borderColor: scanning ? colors.primary : "rgba(255,255,255,0.7)" },
            isBarcode && styles.guideBarcode,
            scanning && pulseStyle,
          ]}
        />
        <Text style={styles.guideText}>
          {scanning
            ? isBarcode
              ? "Looking it up..."
              : "Analysing your meal..."
            : isBarcode
              ? "Line the barcode up inside the frame"
              : "Frame your whole meal in the square"}
        </Text>
      </View>

      {/* top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close camera"
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={26} color="#FFF" />
        </Pressable>
      </View>

      {/* shutter */}
      {!isBarcode && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 28 }]}>
          {scanning ? (
            <ActivityIndicator color="#FFF" size="large" />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              onPress={capture}
              style={styles.shutterOuter}
            >
              <View style={styles.shutterInner} />
            </Pressable>
          )}
        </View>
      )}

      {/* error toast */}
      {error && (
        <View style={[styles.errorToast, { backgroundColor: colors.surface, borderColor: colors.border, bottom: insets.bottom + 130 }]}>
          <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: 13 }}>{error}</Text>
        </View>
      )}

      {/* result sheet */}
      <ResultSheet
        result={result}
        adjusting={adjusting}
        onAdjust={() => setAdjusting(true)}
        onConfirm={confirm}
        onClose={() => {
          setResult(null);
          setAdjusting(false);
          barcodeHandled.current = false;
        }}
      />
    </View>
  );
}

function MacroPill({ icon, label, value }: { icon: string; label: string; value: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.macroPill, { backgroundColor: colors.elevated }]}>
      <Text style={{ fontSize: 16 }}>{icon}</Text>
      <Text style={{ color: colors.text, fontFamily: fonts.mono, fontSize: 15 }}>
        {Math.round(value)}
      </Text>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.body, fontSize: 11 }}>
        {label}
      </Text>
    </View>
  );
}

function ResultSheet({
  result,
  adjusting,
  onAdjust,
  onConfirm,
  onClose,
}: {
  result: FoodAnalysis | null;
  adjusting: boolean;
  onAdjust: () => void;
  onConfirm: (a: FoodAnalysis) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [edited, setEdited] = useState<FoodAnalysis | null>(null);
  const current = edited ?? result;

  if (!result || !current) return null;

  const numField = (key: "calories" | "protein" | "carbs" | "fat", label: string) => (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.body, fontSize: 12 }}>{label}</Text>
      <TextInput
        defaultValue={`${Math.round(current[key])}`}
        keyboardType="numeric"
        onChangeText={(t) => setEdited({ ...current, [key]: Number(t) || 0 })}
        style={[styles.editInput, { color: colors.text, backgroundColor: colors.elevated, borderColor: colors.border }]}
      />
    </View>
  );

  return (
    <BottomSheet visible onClose={onClose} avoidKeyboard={adjusting}>
      <Text style={[styles.resultTitle, { color: colors.text }]}>{current.name}</Text>
      <Text style={[styles.resultConfidence, { color: colors.textSecondary }]}>
        {result.items.join(" · ")} — confidence: {result.confidence}
      </Text>

      {adjusting ? (
        <View style={{ gap: 14, marginTop: 16 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {numField("calories", "kcal")}
            {numField("protein", "Protein g")}
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {numField("carbs", "Carbs g")}
            {numField("fat", "Fat g")}
          </View>
          <Button label="Log it" onPress={() => onConfirm(current)} />
        </View>
      ) : (
        <>
          <View style={styles.macroRow}>
            <MacroPill icon="🔥" label="kcal" value={current.calories} />
            <MacroPill icon="🥩" label="protein" value={current.protein} />
            <MacroPill icon="🍚" label="carbs" value={current.carbs} />
            <MacroPill icon="🥑" label="fat" value={current.fat} />
          </View>
          <View style={{ flexDirection: "row", gap: 12, marginTop: 18 }}>
            <Button label="Adjust" variant="secondary" style={{ flex: 1 }} onPress={onAdjust} />
            <Button label="Looks right ✓" style={{ flex: 1.4 }} onPress={() => onConfirm(current)} />
          </View>
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000" },
  guideWrap: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", gap: 18 },
  guide: {
    width: 260,
    height: 260,
    borderWidth: 3,
    borderRadius: 28,
  },
  guideBarcode: { height: 140 },
  guideText: {
    color: "#FFF",
    fontFamily: fonts.medium,
    fontSize: 14,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: "hidden",
  },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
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
  errorToast: {
    position: "absolute",
    left: 24,
    right: 24,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  resultTitle: { fontFamily: fonts.heading, fontSize: 20 },
  resultConfidence: { fontFamily: fonts.body, fontSize: 12, marginTop: 4 },
  macroRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  macroPill: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
    gap: 2,
  },
  editInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: fonts.mono,
    fontSize: 16,
  },
});
