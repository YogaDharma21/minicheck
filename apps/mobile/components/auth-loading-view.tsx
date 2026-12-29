import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  palette,
  radii,
  spacing,
  typography,
} from "../constants/theme";
import { BrandMark } from "./BrandMark";

interface AuthLoadingViewProps {
  failed?: boolean;
  onRetry?: () => void;
}

const SKELETON_WIDTHS = [140, 184, 112, 160, 128] as const;

export function AuthLoadingView({
  failed = false,
  onRetry,
}: AuthLoadingViewProps) {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (failed) return;
    const timer = setTimeout(() => setTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, [failed]);

  const showRetry = (failed || timedOut) && Boolean(onRetry);

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <BrandMark size="sm" />
            <Text style={typography.brand}>MiniCheck</Text>
          </View>
        </View>

        <View style={styles.content} accessibilityLabel="Loading">
          <View style={styles.tabs}>
            <View style={[styles.skelBar, { width: 52 }]} />
            <View style={[styles.skelBar, { width: 38 }]} />
            <View style={[styles.skelBar, { width: 44 }]} />
          </View>

          <View style={styles.anchorRow}>
            <View style={[styles.skelBar, { width: 128, height: 26 }]} />
            <View style={[styles.skelBar, { width: 42 }]} />
          </View>

          <View style={styles.hairline} />

          <View>
            {SKELETON_WIDTHS.map((width) => (
              <View key={width} style={styles.skelRow}>
                <View style={styles.skelSq} />
                <View style={[styles.skelBar, { width }]} />
              </View>
            ))}
          </View>

          {showRetry ? (
            <View style={styles.retryBlock}>
              <Text style={styles.retryNote}>
                {failed
                  ? "Could not connect to authentication."
                  : "Taking longer than expected."}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setTimedOut(false);
                  onRetry?.();
                }}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.retryButtonPressed,
                ]}
              >
                <Text style={typography.control}>Retry</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: palette.canvas,
  },
  header: {
    height: 52,
    paddingHorizontal: spacing.mdl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.mdl,
    paddingTop: spacing.mdl,
  },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.mdl,
    marginBottom: spacing.xl,
    height: 32,
  },
  anchorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.smd + 2,
  },
  hairline: {
    width: "100%",
    height: 2,
    backgroundColor: palette.surface,
    borderRadius: radii.micro,
    borderCurve: "continuous",
    marginBottom: spacing.smd,
  },
  skelBar: {
    height: 12,
    borderRadius: radii.micro,
    borderCurve: "continuous",
    backgroundColor: palette.card,
  },
  skelRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  skelSq: {
    width: 18,
    height: 18,
    borderRadius: radii.check,
    borderCurve: "continuous",
    backgroundColor: palette.card,
  },
  retryBlock: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.smd,
  },
  retryNote: {
    ...typography.bodyMuted,
    flex: 1,
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonPressed: {
    backgroundColor: palette.active,
    transform: [{ scale: 0.98 }],
  },
});
