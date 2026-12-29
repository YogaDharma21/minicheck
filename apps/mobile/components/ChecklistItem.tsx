import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  palette,
  radii,
  spacing,
  typography,
} from "../constants/theme";

export interface ItemData<TId extends string = string> {
  _id: TId;
  routine: string;
  name: string;
  isPacked: boolean;
  order?: number;
}

interface ChecklistItemProps<TId extends string = string> {
  item: ItemData<TId>;
  onToggle: (id: TId, currentPacked: boolean) => void;
  onRemove: (id: TId) => void;
}

export function ChecklistItem<TId extends string = string>({
  item,
  onToggle,
  onRemove,
}: ChecklistItemProps<TId>) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.isPacked }}
        onPress={() => onToggle(item._id, item.isPacked)}
        style={({ pressed }) => [
          styles.checkArea,
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.checkbox,
            item.isPacked ? styles.checkboxDone : styles.checkboxEmpty,
          ]}
        >
          {item.isPacked ? (
            <Feather name="check" size={12} color={palette.pigmentFg} />
          ) : null}
        </View>
        <Text
          style={[
            typography.body,
            styles.itemText,
            item.isPacked && styles.itemTextDone,
          ]}
        >
          {item.name}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.name}`}
        onPress={() => onRemove(item._id)}
        style={({ pressed }) => [
          styles.removeBtn,
          pressed && styles.removeBtnPressed,
        ]}
      >
        <Feather name="x" size={14} color={palette.fgSubtle} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  checkArea: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: spacing.sm,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: radii.check,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  checkboxEmpty: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: palette.checkboxStroke,
  },
  checkboxDone: {
    backgroundColor: palette.pigment,
    borderWidth: 0,
  },
  itemText: {
    flex: 1,
    minWidth: 0,
  },
  itemTextDone: {
    color: palette.fgSubtle,
    textDecorationLine: "line-through",
    textDecorationColor: palette.strike,
  },
  removeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.45,
    marginRight: -spacing.smd,
    flexShrink: 0,
  },
  removeBtnPressed: {
    opacity: 1,
    transform: [{ scale: 0.98 }],
  },
  pressed: {
    opacity: 0.78,
  },
});
