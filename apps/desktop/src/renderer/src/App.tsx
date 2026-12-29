import { useState } from "react";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { AuthenticateWithRedirectCallback, useUser } from "@clerk/clerk-react";
import { TitleBar } from "@/components/TitleBar";
import { Dashboard } from "@/components/Dashboard";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { isOnlineBackendConfigured } from "@/components/ConvexClientProvider";

function getInitials(name: string, email?: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.length >= 2) {
    return email.slice(0, 2).toUpperCase();
  }
  return "AC";
}

function AuthenticatedShell({
  profileOpen,
  onProfileOpenChange,
}: {
  profileOpen: boolean;
  onProfileOpenChange: (open: boolean) => void;
}) {
  const { user } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName || user?.firstName || email || "Account";
  const initials = getInitials(name, email);

  return (
    <>
      <TitleBar
        showProfile
        userInitials={initials}
        onOpenProfile={() => onProfileOpenChange(true)}
      />
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <Dashboard
          profileOpen={profileOpen}
          onProfileOpenChange={onProfileOpenChange}
        />
      </div>
    </>
  );
}

export default function App() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [showOfflineWelcome, setShowOfflineWelcome] = useState(false);

  const isCallback =
    typeof window !== "undefined" &&
    (window.location.pathname === "/sso-callback" ||
      window.location.pathname.startsWith("/sso-callback"));

  if (isCallback && isOnlineBackendConfigured) {
    return (
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
        <TitleBar />
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <main className="auth-center">
            <p className="auth-line">Signing in...</p>
            <div className="hidden">
              <AuthenticateWithRedirectCallback
                afterSignInUrl="/"
                afterSignUpUrl="/"
              />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (isOnlineBackendConfigured) {
    return (
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
        <AuthLoading>
          <TitleBar />
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <main className="zen-wrap" aria-label="Loading">
              <div className="dest-tabs" style={{ overflow: "hidden" }}>
                <span className="skel-bar" style={{ width: 52 }} />
                <span className="skel-bar" style={{ width: 38 }} />
                <span className="skel-bar" style={{ width: 44 }} />
              </div>
              <div className="anchor-row">
                <span className="skel-bar" style={{ width: 128, height: 26 }} />
                <span className="skel-bar" style={{ width: 42 }} />
              </div>
              <div className="hairline" aria-hidden="true" />
              {[140, 184, 112, 160, 128].map((width) => (
                <div className="skel-row" key={width}>
                  <span className="skel-sq" />
                  <span className="skel-bar" style={{ width }} />
                </div>
              ))}
            </main>
          </div>
        </AuthLoading>
        <Unauthenticated>
          <TitleBar />
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <WelcomeScreen />
          </div>
        </Unauthenticated>
        <Authenticated>
          <AuthenticatedShell
            profileOpen={profileOpen}
            onProfileOpenChange={setProfileOpen}
          />
        </Authenticated>
      </div>
    );
  }

  if (showOfflineWelcome) {
    return (
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
        <TitleBar isLocal />
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <WelcomeScreen onOpenLocal={() => setShowOfflineWelcome(false)} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <TitleBar
        isLocal
        showProfile
        userInitials="LC"
        onOpenProfile={() => setProfileOpen(true)}
      />
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <Dashboard
          profileOpen={profileOpen}
          onProfileOpenChange={setProfileOpen}
          onSignOut={() => setShowOfflineWelcome(true)}
        />
      </div>
    </div>
  );
}
