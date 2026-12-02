import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/Button";
import { UpdatesFeed } from "./UpdatesFeed";

export const metadata: Metadata = {
  title: "Founder updates",
  description: "What Pakistani founders shipped, learned and need help with this week. Every update is reviewed before it's published.",
  alternates: { canonical: "/updates" },
};

export default function UpdatesPage() {
  return (
    <>
      <PageHeader
        title="Founder updates"
        actions={
          <LinkButton href="/dashboard" variant="secondary">
            Post an update
          </LinkButton>
        }
      >
        <p>
          Short notes from founders building in public: progress, problems, and who they&apos;re looking for. Newest first. If you can help someone, reach out through their startup page.
        </p>
      </PageHeader>
      <Container size="md" className="py-8">
        <Suspense fallback={null}>
          <UpdatesFeed />
        </Suspense>
      </Container>
    </>
  );
}
