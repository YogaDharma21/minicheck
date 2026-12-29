import React from "react";
import { useAuth } from "@clerk/clerk-expo";
import { Redirect } from "expo-router";
import { AuthLoadingView } from "../components/auth-loading-view";
import { convex, isOnlineBackendConfigured } from "../lib/convex";
import { useLocalMode } from "../lib/local-mode";
import { useClerkRetry } from "./_layout";

function OnlineIndex() {
  const { isLoaded, isSignedIn } = useAuth();
  const retryClerk = useClerkRetry();

  if (!isLoaded) {
    return <AuthLoadingView onRetry={retryClerk} />;
  }

  return <Redirect href={isSignedIn ? "/(main)" : "/(auth)/sign-in"} />;
}

function LocalIndex() {
  const { isSignedIn } = useLocalMode();
  return <Redirect href={isSignedIn ? "/(main)" : "/(auth)/sign-in"} />;
}

export default function Index() {
  if (isOnlineBackendConfigured && convex) {
    return <OnlineIndex />;
  }
  return <LocalIndex />;
}
