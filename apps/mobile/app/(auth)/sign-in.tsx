import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useOAuth } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import {
  palette,
  radii,
  spacing,
  typography,
} from "../../constants/theme";
import { BrandMark } from "../../components/BrandMark";
import { convex, isOnlineBackendConfigured } from "../../lib/convex";
import { useLocalMode } from "../../lib/local-mode";

WebBrowser.maybeCompleteAuthSession();

interface SignInViewProps {
  loading: boolean;
  errorMsg: string;
  onContinue: () => void;
}

function SignInView({ loading, errorMsg, onContinue }: SignInViewProps) {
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

        <View style={styles.center}>
          <BrandMark size="lg" />
          <Text style={typography.authTitle}>MiniCheck</Text>
          <Text style={styles.tagline}>
            Check what matters before you leave.
          </Text>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={onContinue}
            style={({ pressed }) => [
              styles.cta,
              loading && styles.ctaDisabled,
              pressed && !loading && styles.ctaPressed,
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={palette.signalFg} />
            ) : (
              <Text style={styles.ctaText}>Continue with Google</Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function OnlineSignInScreen() {
  const router = useRouter();
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGoogleAuth = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        path: "oauth-native-callback",
      });
      const { createdSessionId, setActive } = await startOAuthFlow({
        redirectUrl,
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace("/(main)");
      }
    } catch (err: unknown) {
      const maybeClerk = err as { errors?: Array<{ message?: string }> };
      setErrorMsg(
        maybeClerk?.errors?.[0]?.message || "Failed to sign in with Google."
      );
    } finally {
      setLoading(false);
    }
  }, [startOAuthFlow, router]);

  return (
    <SignInView
      loading={loading}
      errorMsg={errorMsg}
      onContinue={() => void handleGoogleAuth()}
    />
  );
}

function LocalSignInScreen() {
  const router = useRouter();
  const { signIn } = useLocalMode();

  const handleEnter = useCallback(() => {
    signIn();
    router.replace("/(main)");
  }, [signIn, router]);

  return <SignInView loading={false} errorMsg="" onContinue={handleEnter} />;
}

export default function SignInScreen() {
  if (isOnlineBackendConfigured && convex) {
    return <OnlineSignInScreen />;
  }
  return <LocalSignInScreen />;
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
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl + spacing.md,
    gap: 18,
  },
  tagline: {
    ...typography.bodyMuted,
    textAlign: "center",
    maxWidth: 280,
  },
  errorText: {
    ...typography.control,
    color: palette.err,
    textAlign: "center",
    maxWidth: 300,
  },
  cta: {
    minHeight: 44,
    paddingHorizontal: spacing.mdl,
    borderRadius: radii.control,
    borderCurve: "continuous",
    backgroundColor: palette.signal,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 196,
  },
  ctaPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  ctaDisabled: {
    opacity: 0.5,
  },
  ctaText: {
    ...typography.control,
    color: palette.signalFg,
    fontWeight: "600",
  },
});
