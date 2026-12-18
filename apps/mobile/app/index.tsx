import React from "react";
import { useAuth } from "@clerk/clerk-expo";
import { Redirect, useLocalSearchParams } from "expo-router";
import { AuthLoadingView } from "../components/auth-loading-view";
import { useClerkRetry } from "./_layout";

export default function Index() {
  const { isLoaded, isSignedIn } = useAuth();
  const retryClerk = useClerkRetry();
  const params = useLocalSearchParams<{ import?: string; data?: string }>();

  if (!isLoaded) {
    return <AuthLoadingView onRetry={retryClerk} />;
  }

  if (isSignedIn) {
    const importParam = params.import || params.data;
    if (importParam) {
      return (
        <Redirect
          href={{
            pathname: "/(main)",
            params: { import: importParam },
          }}
        />
      );
    }
    return <Redirect href="/(main)" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
