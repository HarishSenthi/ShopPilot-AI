"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, ErrorBanner } from "@/components/ui/primitives";
import { supabase } from "@/lib/supabase";

const fieldClass = "mt-1 block h-9 w-full rounded-md border border-[#D9D7CC] bg-transparent px-3 dark:border-[#2C3B32]";

export function AccountPanel() {
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [signUp, setSignUp] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      setSignedInEmail(session?.user.email ?? null);
    });
    return () => subscription?.data.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    setPending(true);
    setNotice(null);
    setError(null);
    try {
      const result = signUp
        ? await supabase.auth.signUp({
            email, password, options: { emailRedirectTo: `${location.origin}/settings` },
          })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      form.reset();
      if (signUp && !result.data.session) {
        setNotice("Check your email to confirm your account, then sign in.");
        setSignUp(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Try again.");
    } finally {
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
      {notice && <p role="status">{notice}</p>}
      {signedInEmail ? (
        <>
          <p>Signed in as <strong>{signedInEmail}</strong></p>
          <Button type="button" size="sm" disabled={pending} onClick={() => void signOut()}>
            Sign out
          </Button>
        </>
      ) : (
        <form key={String(signUp)} onSubmit={submit} className="space-y-3" aria-label="ShopPilot account">
          <label className="block">Email
            <input className={fieldClass} name="email" type="email" autoComplete="email" required />
          </label>
          <label className="block">Password
            <input className={fieldClass} name="password" type="password" required
              autoComplete={signUp ? "new-password" : "current-password"} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" variant="emerald" disabled={pending}>
              {signUp ? "Create account" : "Sign in"}
            </Button>
            <Button type="button" size="sm" variant="secondary" disabled={pending}
              onClick={() => { setSignUp(!signUp); setError(null); }}>
              {signUp ? "Use existing account" : "Create an account"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
