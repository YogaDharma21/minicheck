import React from "react";
import { StyleSheet, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { palette, radii } from "../constants/theme";

interface BrandMarkProps {
  size?: "sm" | "lg";
}

export function BrandMark({ size = "sm" }: BrandMarkProps) {
  const isLarge = size === "lg";
  return (
    <View
      style={[
        styles.mark,
        isLarge ? styles.large : styles.small,
      ]}
    >
      <Feather
        name="check"
        size={isLarge ? 18 : 12}
        color={palette.pigmentFg}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    backgroundColor: palette.pigment,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  small: {
    width: 18,
    height: 18,
    borderRadius: radii.check,
  },
  large: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
  },
});
