import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  useAnimatedValue,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  motion,
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from "../constants/theme";

interface UndoToastProps {
  message: string;
  showUndo: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({
  message,
  showUndo,
  onUndo,
  onDismiss,
}: UndoToastProps) {
  const opacity = useAnimatedValue(0);
  const translateY = useAnimatedValue(12);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    let cancelled = false;
    let exitAnim: Animated.CompositeAnimation | null = null;

    const enterAnim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: motion.fast,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.fast,
        useNativeDriver: true,
      }),
    ]);
    enterAnim.start();

    const timer = setTimeout(() => {
      if (cancelled) return;
      exitAnim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: motion.fast,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 12,
          duration: motion.fast,
          useNativeDriver: true,
        }),
      ]);
      exitAnim.start(({ finished }) => {
        if (!cancelled && finished) {
          onDismissRef.current();
        }
      });
    }, 5000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      enterAnim.stop();
      exitAnim?.stop();
    };
  }, [opacity, translateY, message]);

  return (
    <View style={styles.host} pointerEvents="box-none">
      <Animated.View
        accessibilityRole="alert"
        style={[
          styles.bar,
          { opacity, transform: [{ translateY }] },
        ]}
      >
        <Text style={styles.message} numberOfLines={1}>
          {message}
        </Text>

        {showUndo ? (
          <Pressable
            accessibilityRole="button"
            onPress={onUndo}
            style={({ pressed }) => [
              styles.undoBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.undoText}>Undo</Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          onPress={onDismiss}
          style={({ pressed }) => [
            styles.closeBtn,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="x" size={14} color={palette.fgSubtle} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    alignItems: "center",
    zIndex: 180,
  },
  bar: {
    maxWidth: 480,
    width: "100%",
    minHeight: 48,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radii.card,
    borderCurve: "continuous",
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    boxShadow: shadows.overlay,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.smd,
  },
  message: {
    ...typography.control,
    color: palette.fgMuted,
    fontWeight: "400",
    flex: 1,
    minWidth: 0,
  },
  undoBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: "center",
  },
  undoText: {
    ...typography.control,
    color: palette.signal,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }],
  },
});
