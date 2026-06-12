import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Header } from "@/components/Header";
import { MacroRings } from "@/components/MacroRings";
import { WaterTracker } from "@/components/WaterTracker";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { useNutritionStore } from "@/stores/nutrition";
import { useUserStore } from "@/stores/user";
import { getFavouriteMeals, MealRow, MealType } from "@/lib/db";
import { estimateRestaurantMeal } from "@/lib/ai/vision";
import { hasApiKey } from "@/lib/ai/client";
import { haptic } from "@/lib/haptics";
import { formatTime } from "@/lib/format";

const MEAL_SECTIONS: { type: MealType; label: string; emoji: string }[] = [
  { type: "breakfast", label: "Breakfast", emoji: "🌅" },
  { type: "lunch", label: "Lunch", emoji: "☀️" },
  { type: "dinner", label: "Dinner", emoji: "🌙" },
  { type: "snacks", label: "Snacks", emoji: "🍿" },
];

type Row =
  | { kind: "rings" }
  | { kind: "suggest" }
  | { kind: "section"; label: string; emoji: string }
  | { kind: "meal"; meal: MealRow }
  | { kind: "empty-section" };

export default function FuelScan() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const targets = useUserStore((s) => s.targets);
  const { meals, waterMl, refresh, logWater, logMeal, removeMeal } = useNutritionStore();
  const totals = useNutritionStore((s) => s.totals());

  const [addOpen, setAddOpen] = useState(false);
  const [restaurantOpen, setRestaurantOpen] = useState(false);
  const [favouritesOpen, setFavouritesOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refresh();
    setTimeout(() => setRefreshing(false), 400);
  }, [refresh]);

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [{ kind: "rings" }];
    if (targets && totals.calories < targets.calories * 0.6) out.push({ kind: "suggest" });
    for (const section of MEAL_SECTIONS) {
      const sectionMeals = meals.filter((m) => m.meal_type === section.type);
      out.push({ kind: "section", label: section.label, emoji: section.emoji });
      if (sectionMeals.length === 0) out.push({ kind: "empty-section" });
      else sectionMeals.forEach((meal) => out.push({ kind: "meal", meal }));
    }
    return out;
  }, [meals, targets, totals.calories]);

  const renderRow = ({ item }: { item: Row }) => {
    switch (item.kind) {
      case "rings":
        return (
          <View style={styles.ringsWrap}>
            <MacroRings
              calories={totals.calories}
              caloriesTarget={targets?.calories ?? 2200}
              protein={totals.protein}
              proteinTarget={targets?.protein ?? 140}
              carbs={totals.carbs}
              carbsTarget={targets?.carbs ?? 250}
              fat={totals.fat}
              fatTarget={targets?.fat ?? 70}
            />
          </View>
        );
      case "suggest":
        return (
          <Card
            onPress={() => router.push("/(tabs)/coach")}
            accessibilityLabel="Ask the coach what to eat"
            style={{ marginHorizontal: 16, marginBottom: 8, borderColor: colors.primary }}
          >
            <View style={styles.suggestRow}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
              <Text style={[styles.suggestText, { color: colors.text }]}>
                You're under target — ask your coach what to eat
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </View>
          </Card>
        );
      case "section":
        return (
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            {item.emoji} {item.label.toUpperCase()}
          </Text>
        );
      case "empty-section":
        return (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            Nothing logged yet
          </Text>
        );
      case "meal":
        return (
          <Animated.View entering={FadeInDown.springify().damping(20)}>
            <Card
              onPress={() => {
                haptic.warning();
                removeMeal(item.meal.id);
              }}
              accessibilityLabel={`${item.meal.name}, ${Math.round(item.meal.calories)} calories. Tap to remove.`}
              style={{ marginHorizontal: 16, marginBottom: 8 }}
            >
              <View style={styles.mealRow}>
                {item.meal.photo_uri ? (
                  <Image source={{ uri: item.meal.photo_uri }} style={styles.mealThumb} />
                ) : (
                  <View style={[styles.mealThumb, { backgroundColor: colors.elevated, alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name="restaurant" size={18} color={colors.textSecondary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.mealName, { color: colors.text }]} numberOfLines={1}>
                    {item.meal.name}
                  </Text>
                  <Text style={[styles.mealMeta, { color: colors.textSecondary }]}>
                    {Math.round(item.meal.calories)} kcal · {Math.round(item.meal.protein)}g protein ·{" "}
                    {formatTime(item.meal.created_at)}
                  </Text>
                </View>
              </View>
            </Card>
          </Animated.View>
        );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <Header />
      <FlashList
        data={rows}
        renderItem={renderRow}
        keyExtractor={(item, i) => (item.kind === "meal" ? `meal-${item.meal.id}` : `${item.kind}-${i}`)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: 240 }}
      />

      {/* Sticky water tracker above the tab bar */}
      <View style={[styles.waterWrap, { bottom: insets.bottom + 96 }]}>
        <WaterTracker ml={waterMl} targetMl={targets?.waterMl ?? 2500} onAdd={logWater} />
      </View>

      {/* FAB */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add food"
        onPress={() => {
          haptic.tap();
          setAddOpen(true);
        }}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: insets.bottom + 96 + 150 }]}
      >
        <Ionicons name="add" size={30} color="#FFF" />
      </Pressable>

      {/* Add food sheet */}
      <BottomSheet visible={addOpen} onClose={() => setAddOpen(false)}>
        <Text style={[styles.sheetTitle, { color: colors.text }]}>Add food</Text>
        <View style={styles.tileGrid}>
          <AddTile
            icon="camera"
            label="Snap a Meal"
            onPress={() => {
              setAddOpen(false);
              router.push("/fuelscan/camera?mode=photo");
            }}
          />
          <AddTile
            icon="barcode"
            label="Barcode Scan"
            onPress={() => {
              setAddOpen(false);
              router.push("/fuelscan/camera?mode=barcode");
            }}
          />
          <AddTile
            icon="storefront"
            label="Restaurant Mode"
            onPress={() => {
              setAddOpen(false);
              setTimeout(() => setRestaurantOpen(true), 250);
            }}
          />
          <AddTile
            icon="star"
            label="Favourites"
            onPress={() => {
              setAddOpen(false);
              setTimeout(() => setFavouritesOpen(true), 250);
            }}
          />
        </View>
      </BottomSheet>

      <RestaurantSheet
        visible={restaurantOpen}
        onClose={() => setRestaurantOpen(false)}
        onLog={(meal) => {
          logMeal(meal);
          setRestaurantOpen(false);
        }}
      />
      <FavouritesSheet
        visible={favouritesOpen}
        onClose={() => setFavouritesOpen(false)}
        onLog={(meal) => {
          logMeal(meal);
          setFavouritesOpen(false);
        }}
      />
    </View>
  );
}

function AddTile({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[styles.tile, { backgroundColor: colors.elevated, borderColor: colors.border }]}
    >
      <Ionicons name={icon} size={26} color={colors.primary} />
      <Text style={[styles.tileLabel, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

interface LogMealInput {
  mealType: MealType;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snacks";
}

function RestaurantSheet({
  visible,
  onClose,
  onLog,
}: {
  visible: boolean;
  onClose: () => void;
  onLog: (meal: LogMealInput) => void;
}) {
  const { colors } = useTheme();
  const [restaurant, setRestaurant] = useState("");
  const [dish, setDish] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await estimateRestaurantMeal(restaurant, dish);
      haptic.log();
      onLog({
        mealType: guessMealType(),
        name: result.name,
        calories: result.calories,
        protein: result.protein,
        carbs: result.carbs,
        fat: result.fat,
      });
      setRestaurant("");
      setDish("");
    } catch {
      setError(
        hasApiKey()
          ? "Couldn't reach your coach right now — try again in a moment."
          : "AI estimation needs an API key (see Settings).",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} avoidKeyboard>
      <Text style={[styles.sheetTitle, { color: colors.text }]}>Restaurant Mode</Text>
      <View style={{ gap: 12 }}>
        <TextInput
          value={restaurant}
          onChangeText={setRestaurant}
          placeholder="Restaurant (e.g. Nando's)"
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text, backgroundColor: colors.elevated, borderColor: colors.border }]}
        />
        <TextInput
          value={dish}
          onChangeText={setDish}
          placeholder="Dish (e.g. half chicken + rice)"
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text, backgroundColor: colors.elevated, borderColor: colors.border }]}
        />
        {error && <Text style={{ color: colors.danger, fontFamily: fonts.body, fontSize: 13 }}>{error}</Text>}
        <Button
          label={loading ? "Estimating..." : "Estimate & log"}
          onPress={submit}
          disabled={loading || !restaurant.trim() || !dish.trim()}
        />
      </View>
    </BottomSheet>
  );
}

function FavouritesSheet({
  visible,
  onClose,
  onLog,
}: {
  visible: boolean;
  onClose: () => void;
  onLog: (meal: LogMealInput) => void;
}) {
  const { colors } = useTheme();
  const favourites = useMemo(() => (visible ? getFavouriteMeals() : []), [visible]);

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={[styles.sheetTitle, { color: colors.text }]}>Favourites</Text>
      {favourites.length === 0 ? (
        <Text style={[styles.emptySection, { color: colors.textSecondary, marginHorizontal: 0 }]}>
          Star meals after logging them to re-log in one tap.
        </Text>
      ) : (
        <View style={{ gap: 8, maxHeight: 360 }}>
          {favourites.map((meal) => (
            <Pressable
              key={meal.id}
              accessibilityRole="button"
              accessibilityLabel={`Re-log ${meal.name}`}
              onPress={() => {
                haptic.log();
                onLog({
                  mealType: guessMealType(),
                  name: meal.name,
                  calories: meal.calories,
                  protein: meal.protein,
                  carbs: meal.carbs,
                  fat: meal.fat,
                });
              }}
              style={[styles.favRow, { backgroundColor: colors.elevated, borderColor: colors.border }]}
            >
              <Text style={[styles.mealName, { color: colors.text }]} numberOfLines={1}>
                {meal.name}
              </Text>
              <Text style={[styles.mealMeta, { color: colors.textSecondary }]}>
                {Math.round(meal.calories)} kcal
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  ringsWrap: { paddingVertical: 16, alignItems: "center" },
  suggestRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  suggestText: { flex: 1, fontFamily: fonts.medium, fontSize: 13 },
  sectionHeader: {
    fontFamily: fonts.heading,
    fontSize: 11,
    letterSpacing: 1.5,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySection: { fontFamily: fonts.body, fontSize: 13, marginHorizontal: 16, marginBottom: 4 },
  mealRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  mealThumb: { width: 44, height: 44, borderRadius: 10 },
  mealName: { fontFamily: fonts.medium, fontSize: 15 },
  mealMeta: { fontFamily: fonts.body, fontSize: 12, marginTop: 2 },
  waterWrap: { position: "absolute", left: 16, right: 16 },
  fab: {
    position: "absolute",
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 18, marginBottom: 16 },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 96,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tileLabel: { fontFamily: fonts.medium, fontSize: 14 },
  input: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  favRow: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: "center",
  },
});
