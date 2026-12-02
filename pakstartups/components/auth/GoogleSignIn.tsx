"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loginWithGoogle } from "@/lib/firebase/auth";
import { useAuth } from "@/lib/context/AuthContext";
import { ErrorState } from "@/components/ui/States";

/** Only allow same-site relative paths as a post-login destination. */
export function safeNext(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export function GoogleSignIn({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, loading: authLoading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && user) router.replace(next);
  }, [authLoading, user, next, router]);

  const signIn = async () => {
    setError("");
    setBusy(true);
    try {
      await loginWithGoogle();
      router.replace(next);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setError("Google sign-in didn't work. Check that pop-ups are allowed and try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  const isSignup = mode === "signup";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-5 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">{isSignup ? "Start your startup" : "Welcome back"}</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">
        {isSignup
          ? "Create a free account to get a private workspace. You can work through the guide at your own pace; nothing is public until you choose to publish it."
          : "Sign in to pick up where you left off."}
      </p>

      {error && (
        <div className="mt-6">
          <ErrorState message={error} />
        </div>
      )}

      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="mt-8 flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-surface px-5 font-semibold text-ink transition-colors hover:border-ink-soft hover:bg-paper disabled:opacity-60"
      >
        {busy ? (
          <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-line-strong border-t-emerald" />
        ) : (
          <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
        )}
        Continue with Google
      </button>

      <p className="mt-6 text-sm leading-relaxed text-muted">
        By continuing you agree to our{" "}
        <Link href="/terms" className="font-semibold text-emerald underline-offset-4 hover:underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-semibold text-emerald underline-offset-4 hover:underline">
          privacy policy
        </Link>
        . Your email stays private.
      </p>

      <p className="mt-10 border-t border-line pt-6 text-sm text-ink-soft">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link
          href={`${isSignup ? "/auth/login" : "/auth/signup"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-emerald underline-offset-4 hover:underline"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
