import React from "react";
import { Stack } from "expo-router";
import { palette } from "../../constants/theme";

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.canvas },
        animation: "fade",
      }}
    />
  );
}
