import { ConvexReactClient } from "convex/react";

const rawClerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
const rawConvexUrl = process.env.EXPO_PUBLIC_CONVEX_URL?.trim() ?? "";

export const clerkPublishableKey = rawClerkKey;

export const isOnlineBackendConfigured =
  rawClerkKey.startsWith("pk_") &&
  !clerkPublishableKey.includes("pk_test_placeholder") &&
  rawConvexUrl.startsWith("http") &&
  !rawConvexUrl.includes("placeholder.convex.cloud");

export const convex = isOnlineBackendConfigured
  ? new ConvexReactClient(rawConvexUrl, {
      unsavedChangesWarning: false,
    })
  : null;
