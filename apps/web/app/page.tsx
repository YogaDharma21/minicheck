"use client"

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react"
import {
  isOnlineBackendConfigured,
  useLocalSession,
} from "@/components/convex-client-provider"
import { LocalDashboard, OnlineDashboard } from "@/components/dashboard"
import { DashboardSkeleton } from "@/components/dashboard-skeleton"
import { WelcomeScreen } from "@/components/welcome-screen"

function OnlineHome() {
  return (
    <>
      <AuthLoading>
        <DashboardSkeleton />
      </AuthLoading>
      <Unauthenticated>
        <WelcomeScreen mode="online" />
      </Unauthenticated>
      <Authenticated>
        <OnlineDashboard />
      </Authenticated>
    </>
  )
}

function LocalHome() {
  const { isEntered, enterLocal } = useLocalSession()
  if (!isEntered) {
    return <WelcomeScreen mode="local" onEnter={enterLocal} />
  }
  return <LocalDashboard />
}

export default function HomePage() {
  return isOnlineBackendConfigured ? <OnlineHome /> : <LocalHome />
}
