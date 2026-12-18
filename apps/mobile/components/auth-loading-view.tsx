import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { Colors } from "../constants/theme";

interface AuthLoadingViewProps {
  failed?: boolean;
  onRetry?: () => void;
}

export function AuthLoadingView({ failed = false, onRetry }: AuthLoadingViewProps) {
  const colorScheme = useColorScheme() ?? "dark";
  const colors = Colors[colorScheme];
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (failed) return;
    const timer = setTimeout(() => setTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, [failed]);

  const showRetry = (failed || timedOut) && Boolean(onRetry);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Image
        source={
          colorScheme === "light"
            ? require("../assets/images/splash-icon.png")
            : require("../assets/images/splash-icon-dark.png")
        }
        style={styles.logo}
        resizeMode="contain"
      />
      {failed ? (
        <>
          <Text style={[styles.title, { color: colors.foreground }]}>
            CONNECTION ISSUE
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Could not connect to PocketChecker authentication. Check your internet and try again.
          </Text>
        </>
      ) : (
        <>
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
            LOADING POCKETCHECKER...
          </Text>
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginTop: 12 }}
          />
          {timedOut ? (
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Taking longer than expected. Check your connection or retry.
            </Text>
          ) : null}
        </>
      )}
      {showRetry ? (
        <TouchableOpacity
          onPress={() => {
            setTimedOut(false);
            onRetry?.();
          }}
          style={[
            styles.retryButton,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
          activeOpacity={0.85}
        >
          <Text style={[styles.retryText, { color: colors.foreground }]}>
            Retry
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  logo: {
    width: 64,
    height: 64,
    marginBottom: 4,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 300,
    marginTop: 4,
  },
  retryButton: {
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
