"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { ClerkProvider, useAuth } from "@clerk/nextjs"
import { ConvexProviderWithClerk } from "convex/react-clerk"
import { ConvexReactClient } from "convex/react"
import { dark } from "@clerk/themes"

const clerkPublishableKey = (
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? ""
).trim()

const convexUrl = (process.env.NEXT_PUBLIC_CONVEX_URL ?? "").trim()

export const isOnlineBackendConfigured =
  clerkPublishableKey.startsWith("pk_") &&
  !clerkPublishableKey.includes("pk_test_placeholder") &&
  convexUrl.startsWith("http") &&
  !convexUrl.includes("placeholder.convex.cloud")

const convexClient = isOnlineBackendConfigured
  ? new ConvexReactClient(convexUrl)
  : null

interface LocalSessionValue {
  isEntered: boolean
  enterLocal: () => void
  signOutLocal: () => void
}

const LocalSessionContext = createContext<LocalSessionValue | null>(null)

export function useLocalSession(): LocalSessionValue {
  const ctx = useContext(LocalSessionContext)
  if (!ctx) {
    throw new Error("useLocalSession must be used inside LocalAppProvider")
  }
  return ctx
}

function LocalAppProvider({ children }: { children: ReactNode }) {
  const [isEntered, setIsEntered] = useState(false)

  const enterLocal = useCallback(() => {
    setIsEntered(true)
  }, [])

  const signOutLocal = useCallback(() => {
    setIsEntered(false)
  }, [])

  const value = useMemo(
    () => ({ isEntered, enterLocal, signOutLocal }),
    [isEntered, enterLocal, signOutLocal]
  )

  return (
    <LocalSessionContext.Provider value={value}>
      {children}
    </LocalSessionContext.Provider>
  )
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!isOnlineBackendConfigured || !convexClient) {
    return <LocalAppProvider>{children}</LocalAppProvider>
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey} appearance={dark}>
      <ConvexProviderWithClerk client={convexClient} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  )
}
