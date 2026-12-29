import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ClerkProvider, useAuth, useClerk } from "@clerk/clerk-expo";
import { resourceCache } from "@clerk/clerk-expo/resource-cache";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { Stack, useRouter, useSegments } from "expo-router";
import { DarkTheme, ThemeProvider } from "@react-navigation/native";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { tokenCache } from "../lib/clerk-token-cache";
import {
  clerkPublishableKey,
  convex,
  isOnlineBackendConfigured,
} from "../lib/convex";
import { LocalModeProvider, useLocalMode } from "../lib/local-mode";
import { palette } from "../constants/theme";
import { AuthLoadingView } from "../components/auth-loading-view";

void SplashScreen.preventAutoHideAsync();

const ClerkRetryContext = createContext<() => void>(() => {});

export function useClerkRetry() {
  return useContext(ClerkRetryContext);
}

interface ClerkWithStatus {
  status?: string;
  on?: (event: string, cb: (status: string) => void) => void;
  off?: (event: string, cb: (status: string) => void) => void;
}

function ClerkErrorOverlay({ onRetry }: { onRetry: () => void }) {
  const clerk = useClerk() as unknown as ClerkWithStatus;
  const [failed, setFailed] = useState(clerk?.status === "error");

  useEffect(() => {
    setFailed(clerk?.status === "error");
    const handleStatus = (status: string) => {
      setFailed(status === "error");
    };
    clerk?.on?.("status", handleStatus);
    return () => {
      clerk?.off?.("status", handleStatus);
    };
  }, [clerk]);

  if (!failed) return null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.errorOverlay]}>
      <AuthLoadingView failed onRetry={onRetry} />
    </View>
  );
}

const NavDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.canvas,
    card: palette.card,
    text: palette.fg,
    border: palette.border,
    primary: palette.signal,
  },
};

function InitialOnlineLayout({ onRetry }: { onRetry: () => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (isSignedIn && inAuthGroup) {
      router.replace("/(main)");
    } else if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    }
  }, [isLoaded, isSignedIn, segments, router]);

  if (!isLoaded) {
    return <AuthLoadingView onRetry={onRetry} />;
  }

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

function InitialLocalLayout() {
  const { isSignedIn } = useLocalMode();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const inAuthGroup = segments[0] === "(auth)";
    if (isSignedIn && inAuthGroup) {
      router.replace("/(main)");
    } else if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    }
  }, [isSignedIn, segments, router]);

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

export default function RootLayout() {
  const [retryKey, setRetryKey] = useState(0);

  const handleRetry = useCallback(() => {
    setRetryKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.canvas);
    void SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider style={styles.root}>
      <ThemeProvider value={NavDarkTheme}>
        <StatusBar style="light" />
        {isOnlineBackendConfigured && convex ? (
          <ClerkRetryContext.Provider value={handleRetry}>
            <ClerkProvider
              key={retryKey}
              publishableKey={clerkPublishableKey}
              tokenCache={tokenCache}
              __experimental_resourceCache={resourceCache}
            >
              <ClerkErrorOverlay onRetry={handleRetry} />
              <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
                <InitialOnlineLayout onRetry={handleRetry} />
              </ConvexProviderWithClerk>
            </ClerkProvider>
          </ClerkRetryContext.Provider>
        ) : (
          <LocalModeProvider>
            <InitialLocalLayout />
          </LocalModeProvider>
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: palette.canvas,
  },
  errorOverlay: {
    zIndex: 99,
  },
});
