import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette, spacing, typography } from "../constants/theme";

export type FilterType = "all" | "left" | "done";

interface FilterTabsProps {
  filter: FilterType;
  onFilterChange: (next: FilterType) => void;
}

const FILTERS: ReadonlyArray<{ id: FilterType; label: string }> = [
  { id: "all", label: "All" },
  { id: "left", label: "Left" },
  { id: "done", label: "Done" },
];

export function FilterTabs({ filter, onFilterChange }: FilterTabsProps) {
  return (
    <View
      style={styles.row}
      accessibilityRole="tablist"
      accessibilityLabel="Filter items"
    >
      {FILTERS.map((entry) => {
        const active = filter === entry.id;
        return (
          <Pressable
            key={entry.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onFilterChange(entry.id)}
            style={({ pressed }) => [
              styles.link,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[typography.filter, active && styles.activeText]}>
              {entry.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: spacing.smd,
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
    paddingRight: spacing.xs,
  },
  activeText: {
    color: palette.fg,
  },
  pressed: {
    opacity: 0.72,
  },
});
