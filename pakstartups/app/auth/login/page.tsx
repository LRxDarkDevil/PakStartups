import { Suspense } from "react";
import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <GoogleSignIn mode="login" />
    </Suspense>
  );
}
