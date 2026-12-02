import { Suspense } from "react";
import type { Metadata } from "next";
import { GoogleSignIn } from "@/components/auth/GoogleSignIn";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <GoogleSignIn mode="signup" />
    </Suspense>
  );
}
