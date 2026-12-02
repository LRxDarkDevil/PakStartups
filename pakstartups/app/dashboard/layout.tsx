import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My workspace",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
