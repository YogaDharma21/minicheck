import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { palette, spacing, typography } from "../constants/theme";

export interface RoutineItem<TId extends string = string> {
  _id: TId;
  name: string;
  icon?: string;
}

interface RoutineSwitcherProps<TId extends string = string> {
  routines: RoutineItem<TId>[];
  selectedRoutine: string;
  onSelectRoutine: (name: string) => void;
  onAddRoutine: () => void;
}

export function RoutineSwitcher<TId extends string = string>({
  routines,
  selectedRoutine,
  onSelectRoutine,
  onAddRoutine,
}: RoutineSwitcherProps<TId>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      accessibilityRole="tablist"
      accessibilityLabel="Lists"
    >
      {routines.map((routine) => {
        const isActive = routine.name === selectedRoutine;
        return (
          <Pressable
            key={routine._id}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelectRoutine(routine.name)}
            style={({ pressed }) => [
              styles.tab,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                typography.tab,
                isActive && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              {routine.name}
            </Text>
            {isActive ? <View style={styles.underline} /> : null}
          </Pressable>
        );
      })}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New list"
        onPress={onAddRoutine}
        style={({ pressed }) => [
          styles.addBtn,
          pressed && styles.pressed,
        ]}
      >
        <Feather name="plus" size={16} color={palette.fgSubtle} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginBottom: spacing.xl - spacing.xs,
    flexGrow: 0,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.mdl,
    paddingRight: spacing.sm,
  },
  tab: {
    minHeight: 44,
    justifyContent: "center",
    position: "relative",
  },
  tabTextActive: {
    color: palette.fg,
  },
  underline: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 6,
    height: 1,
    backgroundColor: palette.signal,
  },
  addBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -spacing.smd,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }],
  },
});
