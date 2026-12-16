"use client";

import { useEffect, useState } from "react";
import { Button, ErrorBanner } from "@/components/ui/primitives";
import { supabase } from "@/lib/supabase";

export function AccountPanel() {
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      setSignedInEmail(session?.user.email ?? null);
    });
    return () => subscription?.data.subscription.unsubscribe();
  }, []);

  async function signInWithGoogle() {
    if (!supabase || pending) return;
    setPending(true);
    setError(null);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/settings" },
      });
      if (authError) throw authError;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed. Try again.");
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      const result = await supabase?.auth.signOut({ scope: "local" });
      if (result?.error) throw result.error;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-out failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <ErrorBanner message={error} />}
      {signedInEmail ? (
        <>
          <p>Signed in as <strong>{signedInEmail}</strong></p>
          <Button type="button" size="sm" disabled={pending} onClick={() => void signOut()}>
            Sign out
          </Button>
        </>
      ) : (
        <Button type="button" size="sm" variant="emerald" disabled={pending || !supabase}
          onClick={() => void signInWithGoogle()}>
          {pending ? "Opening Google…" : "Continue with Google"}
        </Button>
      )}
    </div>
  );
}
