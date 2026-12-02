"use client";

import { useAuth } from "@/lib/context/AuthContext";
import { LinkButton } from "@/components/ui/Button";

export function OwnProfileActions({ uid }: { uid: string }) {
  const { user } = useAuth();
  if (user?.uid !== uid) return null;
  return (
    <LinkButton href="/settings" variant="secondary" size="sm">
      Edit profile
    </LinkButton>
  );
}
