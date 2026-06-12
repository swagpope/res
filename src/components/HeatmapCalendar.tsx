import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { isoDate } from "@/lib/format";
import { haptic } from "@/lib/haptics";

const CELL = 13;
const CELL_GAP = 3;
const WEEKS = 52;

interface HeatmapCalendarProps {
  /** date (YYYY-MM-DD) → activity count */
  data: Record<string, number>;
  onDayPress?: (date: string) => void;
}

/** GitHub-style year heatmap — scrolls horizontally through months. */
export function HeatmapCalendar({ data, onDayPress }: HeatmapCalendarProps) {
  const { colors } = useTheme();

  const weeks = useMemo(() => {
    const out: { date: string; count: number }[][] = [];
    const today = new Date();
    // Start from the Monday WEEKS weeks ago
    const start = new Date(today);
    start.setDate(start.getDate() - (WEEKS * 7 - 1));
    const day = start.getDay();
    start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));

    const cursor = new Date(start);
    while (cursor <= today) {
      const week: { date: string; count: number }[] = [];
      for (let i = 0; i < 7 && cursor <= today; i++) {
        const iso = isoDate(cursor);
        week.push({ date: iso, count: data[iso] ?? 0 });
        cursor.setDate(cursor.getDate() + 1);
      }
      out.push(week);
    }
    return out;
  }, [data]);

  const cellColor = (count: number) => {
    if (count <= 0) return colors.elevated;
    if (count === 1) return `${colors.primary}66`;
    return colors.primary;
  };

  const monthLabels = useMemo(() => {
    const labels: { index: number; label: string }[] = [];
    let lastMonth = -1;
    weeks.forEach((week, i) => {
      const d = new Date(`${week[0].date}T12:00:00`);
      if (d.getMonth() !== lastMonth) {
        lastMonth = d.getMonth();
        labels.push({ index: i, label: d.toLocaleDateString(undefined, { month: "short" }) });
      }
    });
    return labels;
  }, [weeks]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
      // Heatmap reads right-to-left chronologically; open at the end (today).
      ref={(ref) => ref?.scrollToEnd({ animated: false })}
    >
      <View>
        <View style={styles.monthRow}>
          {monthLabels.map((m) => (
            <Text
              key={`${m.label}-${m.index}`}
              style={[
                styles.monthLabel,
                { color: colors.textSecondary, left: m.index * (CELL + CELL_GAP) },
              ]}
            >
              {m.label}
            </Text>
          ))}
        </View>
        <View style={styles.grid}>
          {weeks.map((week, wi) => (
            <View key={wi} style={styles.week}>
              {week.map((d) => (
                <Pressable
                  key={d.date}
                  accessibilityLabel={`${d.date}: ${d.count} workout${d.count === 1 ? "" : "s"}`}
                  hitSlop={4}
                  onPress={() => {
                    haptic.select();
                    onDayPress?.(d.date);
                  }}
                  style={[styles.cell, { backgroundColor: cellColor(d.count) }]}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingVertical: 4 },
  monthRow: { height: 16 },
  monthLabel: { position: "absolute", fontFamily: fonts.body, fontSize: 10 },
  grid: { flexDirection: "row", gap: CELL_GAP },
  week: { gap: CELL_GAP },
  cell: { width: CELL, height: CELL, borderRadius: 3 },
});
