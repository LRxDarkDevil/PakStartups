"use client";

import { useAuth } from "@/lib/context/AuthContext";
import { LinkButton } from "@/components/ui/Button";

export function HeroActions() {
  const { user, loading } = useAuth();
  const signedIn = !loading && Boolean(user);
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {signedIn ? (
        <LinkButton href="/dashboard" size="lg">
          Continue my journey
        </LinkButton>
      ) : (
        <LinkButton href="/startups/submit" size="lg">
          Start your startup
        </LinkButton>
      )}
      <LinkButton href="/startups" variant="secondary" size="lg">
        Explore startups
      </LinkButton>
    </div>
  );
}
