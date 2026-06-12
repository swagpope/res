import React, { useRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { useTheme } from "@/theme/ThemeContext";
import { fonts } from "@/theme/colors";
import { haptic } from "@/lib/haptics";

const ITEM_HEIGHT = 44;
const VISIBLE = 5;

interface DrumPickerProps {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  format?: (v: number) => string;
  label?: string;
}

/** Scrollable drum picker with snap + haptic ticks (onboarding height/weight). */
export function DrumPicker({ values, value, onChange, format, label }: DrumPickerProps) {
  const { colors } = useTheme();
  const lastIndex = useRef(values.indexOf(value));
  const initialIndex = Math.max(0, values.indexOf(value));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    if (index !== lastIndex.current && index >= 0 && index < values.length) {
      lastIndex.current = index;
      haptic.select();
      onChange(values[index]);
    }
  };

  return (
    <View style={styles.wrap}>
      {label && <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>}
      <View style={{ height: ITEM_HEIGHT * VISIBLE }}>
        <View
          pointerEvents="none"
          style={[
            styles.selection,
            { borderColor: colors.primary, backgroundColor: colors.primarySoft },
          ]}
        />
        <FlatList
          data={values}
          keyExtractor={(v) => `${v}`}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: ITEM_HEIGHT,
            offset: ITEM_HEIGHT * index,
            index,
          })}
          contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 2 }}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <Text
                style={[
                  styles.itemText,
                  { color: item === value ? colors.text : colors.textSecondary },
                  item === value && styles.itemSelected,
                ]}
              >
                {format ? format(item) : `${item}`}
              </Text>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 8 },
  label: { fontFamily: fonts.medium, fontSize: 13, textAlign: "center" },
  selection: {
    position: "absolute",
    top: ITEM_HEIGHT * 2,
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    borderWidth: 1.5,
    zIndex: 1,
  },
  item: { height: ITEM_HEIGHT, alignItems: "center", justifyContent: "center" },
  itemText: { fontFamily: fonts.mono, fontSize: 18 },
  itemSelected: { fontSize: 22 },
});
