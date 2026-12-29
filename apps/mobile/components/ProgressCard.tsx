import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  palette,
  radii,
  spacing,
  typography,
} from "../constants/theme";

interface ProgressCardProps {
  title: string;
  totalItems: number;
  packedItems: number;
  onOpenMenu: () => void;
}

export function ProgressCard({
  title,
  totalItems,
  packedItems,
  onOpenMenu,
}: ProgressCardProps) {
  const ratio = totalItems > 0 ? Math.min(1, packedItems / totalItems) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.anchorRow}>
        <Text style={[typography.anchorTitle, styles.title]} numberOfLines={1}>
          {title || "MiniCheck"}
        </Text>

        <View style={styles.meta}>
          <Text style={typography.ratio}>
            {packedItems} / {totalItems}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="List options"
            onPress={onOpenMenu}
            style={({ pressed }) => [
              styles.moreBtn,
              pressed && styles.moreBtnPressed,
            ]}
          >
            <Feather name="more-horizontal" size={18} color={palette.fgSubtle} />
          </Pressable>
        </View>
      </View>

      <View style={styles.hairline} accessibilityElementsHidden>
        <View style={[styles.hairlineFill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.smd,
  },
  anchorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.smd,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexShrink: 0,
  },
  moreBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    marginRight: -spacing.smd,
  },
  moreBtnPressed: {
    backgroundColor: palette.surface,
    transform: [{ scale: 0.98 }],
  },
  hairline: {
    width: "100%",
    height: 2,
    backgroundColor: palette.surface,
    borderRadius: radii.micro,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  hairlineFill: {
    height: "100%",
    backgroundColor: palette.signal,
    borderRadius: radii.micro,
    borderCurve: "continuous",
  },
});
