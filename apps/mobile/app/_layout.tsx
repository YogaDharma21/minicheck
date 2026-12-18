import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ClerkProvider, useAuth, useClerk } from "@clerk/clerk-expo";
import { resourceCache } from "@clerk/clerk-expo/resource-cache";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import {
  Stack,
  useRouter,
  useSegments,
} from "expo-router";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { tokenCache } from "../lib/clerk-token-cache";
import { convex } from "../lib/convex";
import { Colors } from "../constants/theme";
import { AuthLoadingView } from "../components/auth-loading-view";

void SplashScreen.preventAutoHideAsync();

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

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
    <View style={[StyleSheet.absoluteFill, { zIndex: 99 }]}>
      <AuthLoadingView failed onRetry={onRetry} />
    </View>
  );
}

const NavDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.dark.background,
    card: Colors.dark.card,
    text: Colors.dark.foreground,
    border: Colors.dark.border,
    primary: Colors.dark.primary,
  },
};

const NavLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.light.background,
    card: Colors.light.card,
    text: Colors.light.foreground,
    border: Colors.light.border,
    primary: Colors.light.primary,
  },
};

function InitialLayout({ onRetry }: { onRetry: () => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? "dark";
  const colors = Colors[colorScheme];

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
        contentStyle: { backgroundColor: colors.background },
        animation: "fade",
      }}
    />
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme() ?? "dark";
  const colors = Colors[colorScheme];
  const [retryKey, setRetryKey] = useState(0);

  const handleRetry = useCallback(() => {
    setRetryKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    void SplashScreen.hideAsync();
  }, [colors.background]);

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <ThemeProvider value={colorScheme === "dark" ? NavDarkTheme : NavLightTheme}>
        <ClerkRetryContext.Provider value={handleRetry}>
          <ClerkProvider
            key={retryKey}
            publishableKey={publishableKey}
            tokenCache={tokenCache}
            __experimental_resourceCache={resourceCache}
          >
            <ClerkErrorOverlay onRetry={handleRetry} />
            <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
              <StatusBar
                style={colorScheme === "dark" ? "light" : "dark"}
              />
              <InitialLayout onRetry={handleRetry} />
            </ConvexProviderWithClerk>
          </ClerkProvider>
        </ClerkRetryContext.Provider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
