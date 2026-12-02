"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { User } from "firebase/auth";
import { useAuth } from "@/lib/context/AuthContext";
import { PageLoading } from "@/components/ui/States";

/** Renders children only for signed-in users; otherwise sends them to log in and back. */
export function RequireAuth({
  children,
  signup = false,
}: {
  children: (user: User) => ReactNode;
  signup?: boolean;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    if (!loading && !user) {
      const qs = params.toString();
      const next = `${pathname}${qs ? `?${qs}` : ""}`;
      router.replace(`/auth/${signup ? "signup" : "login"}?next=${encodeURIComponent(next)}`);
    }
  }, [loading, user, pathname, params, router, signup]);

  if (loading || !user) return <PageLoading label="Checking your account" />;
  return <>{children(user)}</>;
}
