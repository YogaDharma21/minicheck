import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { palette } from "../constants/theme";

export default function OAuthCallbackScreen() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="small" color={palette.signal} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.canvas,
  },
});
