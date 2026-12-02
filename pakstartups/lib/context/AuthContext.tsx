// lib/context/AuthContext.tsx
// Global Firebase Auth state provider — wraps the entire app.

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/config";
import type { CanonicalLocation, RegionId } from "@/lib/location";
import { syncPublicProfile, toPublicProfile } from "@/lib/services/publicProfiles";

export type UserProfile = {
  uid: string;
  email: string;
  fullName: string;
  photoURL: string | null;
  role: string;
  city?: string;
  country?: CanonicalLocation["country"];
  countryCode?: CanonicalLocation["countryCode"];
  regionId?: RegionId;
  region?: string;
  bio: string;
  skills: string[];
  interests?: string[];
  socialLinks: Record<string, string>;
  savedStartupIds?: string[];
  savedOrganizationIds?: string[];
  savedEventIds?: string[];
  notificationPrefs?: Record<string, boolean>;
  privacyPrefs?: Record<string, string>;
};

type AuthContextType = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubSnapshot: (() => void) | null = null;
    let lastSynced = "";

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);

      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = null;
      }

      if (firebaseUser) {
        unsubSnapshot = onSnapshot(
          doc(db, "users", firebaseUser.uid),
          (docSnap) => {
            if (docSnap.exists()) {
              const next = { uid: firebaseUser.uid, ...docSnap.data() } as UserProfile;
              setProfile(next);
              // Keep the public projection in step with the private profile.
              const key = JSON.stringify([toPublicProfile(next), next.privacyPrefs?.profileVisibility]);
              if (key !== lastSynced) {
                lastSynced = key;
                syncPublicProfile(next).catch((err) =>
                  console.error("[AuthContext] Failed to sync public profile:", err)
                );
              }
            }
            setLoading(false);
          },
          (error) => {
            console.error("[AuthContext] Failed to load profile:", error);
            setLoading(false);
          }
        );
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
