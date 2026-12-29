import { useState, useEffect, useRef, useCallback } from "react";
import { useSignIn, useClerk } from "@clerk/clerk-react";
import { isOnlineBackendConfigured } from "@/components/ConvexClientProvider";
import { CheckIcon } from "@/components/ZenIcons";

interface WelcomeScreenProps {
  onOpenLocal?: () => void;
}

function ClerkWelcomeScreen() {
  const { signIn, isLoaded } = useSignIn();
  const { client, setActive, handleRedirectCallback } = useClerk();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const completeAuth = useCallback(
    async (fullUrl?: string) => {
      if (!isLoaded) return false;
      try {
        if (fullUrl && handleRedirectCallback) {
          try {
            await handleRedirectCallback({
              redirectUrl: fullUrl,
            });
          } catch {
            // Ignore duplicate redirect handling errors
          }
        }

        if (signIn) {
          try {
            const reloaded = await signIn.reload();
            if (reloaded.status === "complete" && reloaded.createdSessionId) {
              await setActive({ session: reloaded.createdSessionId });
              setLoading(false);
              return true;
            }
          } catch {
            // Session may still be settling in browser callback
          }
        }

        if (client?.sessions && client.sessions.length > 0) {
          const activeSession = client.sessions[0];
          if (activeSession?.id) {
            await setActive({ session: activeSession.id });
            setLoading(false);
            return true;
          }
        }
      } catch (err) {
        console.error("Redirect completion error", err);
      }
      return false;
    },
    [isLoaded, signIn, client, setActive, handleRedirectCallback]
  );

  useEffect(() => {
    if (!window.electronAPI?.onAuthCallback) return;

    const unsubscribe = window.electronAPI.onAuthCallback(async (fullUrl) => {
      setLoading(true);
      await completeAuth(fullUrl);
    });

    return () => {
      unsubscribe?.();
    };
  }, [completeAuth]);

  useEffect(() => {
    const onFocus = () => {
      if (loading || !signIn) {
        void completeAuth();
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loading, signIn, completeAuth]);

  useEffect(() => {
    if (loading) {
      pollIntervalRef.current = setInterval(async () => {
        const success = await completeAuth();
        if (success && pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
      }, 500);
    } else if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [loading, completeAuth]);

  const handleGoogleAuth = async () => {
    if (!isLoaded || !signIn) return;
    try {
      setLoading(true);
      setErrorMsg("");

      const port = (await window.electronAPI?.getAuthPort?.()) || 49152;
      const redirectUrl = `http://127.0.0.1:${port}/sso-callback`;

      const res = await signIn.create({
        strategy: "oauth_google",
        redirectUrl,
      });

      const externalUrl =
        res.firstFactorVerification?.externalVerificationRedirectURL;
      if (externalUrl) {
        await window.electronAPI?.openExternal?.(externalUrl.toString());
      } else {
        throw new Error("Unable to generate Google sign-in URL.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Authentication error occurred.";
      setErrorMsg(msg);
      setLoading(false);
    }
  };

  return (
    <main className="auth-center">
      <span className="brand-dot lg">
        <CheckIcon />
      </span>
      <h1 className="auth-name">MiniCheck</h1>
      <p className="auth-line">Check what matters before you leave.</p>
      {errorMsg && (
        <p className="auth-error" role="alert">
          {errorMsg}
        </p>
      )}
      <button
        type="button"
        className="btn-primary"
        disabled={loading || !isLoaded}
        onClick={() => void handleGoogleAuth()}
      >
        {loading ? "Waiting for browser..." : "Continue with Google"}
      </button>
    </main>
  );
}

export function WelcomeScreen({ onOpenLocal }: WelcomeScreenProps) {
  if (isOnlineBackendConfigured) {
    return <ClerkWelcomeScreen />;
  }

  return (
    <main className="auth-center">
      <span className="brand-dot lg">
        <CheckIcon />
      </span>
      <h1 className="auth-name">MiniCheck</h1>
      <p className="auth-line">Check what matters before you leave.</p>
      <button type="button" className="btn-primary" onClick={onOpenLocal}>
        Open local workspace
      </button>
    </main>
  );
}
