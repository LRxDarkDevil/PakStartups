import type { Metadata } from "next";
import { PageHeader, Container } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What PakStartups collects, why, who can see it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 font-display text-xl font-semibold text-ink">{children}</h2>;

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy">
        <p>Plain language, no tricks. Last updated December 2026.</p>
      </PageHeader>
      <Container size="md" className="py-10 leading-relaxed text-ink-soft [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <H>What we collect</H>
        <ul>
          <li>
            <strong className="text-ink">Your account:</strong> name, email and photo from Google sign-in, plus anything you add to your profile.
          </li>
          <li>
            <strong className="text-ink">Your workspace:</strong> startup details, step statuses, notes, links and drafts you write.
          </li>
          <li>
            <strong className="text-ink">What you publish:</strong> listings, milestones and updates you send for review.
          </li>
          <li>
            <strong className="text-ink">Messages:</strong> contact and volunteer forms.
          </li>
          <li>
            <strong className="text-ink">Usage, only if you allow analytics:</strong> pages visited and actions like &ldquo;step completed&rdquo;. We never send what you type to analytics.
          </li>
        </ul>

        <H>Who can see it</H>
        <ul>
          <li>Your workspace (notes, links, step progress) is visible only to you. Volunteer admins can open it only to help with an ownership claim.</li>
          <li>Your email and account settings are visible only to you and admins.</li>
          <li>Your public profile shows your name, photo, bio, city, skills and social links, unless you set your profile to private in settings.</li>
          <li>Listings, milestones and updates are public once a moderator approves them. You can unpublish milestones and updates at any time.</li>
          <li>The share-progress number appears on your listing only if you switch it on.</li>
        </ul>

        <H>Services we use</H>
        <ul>
          <li>Google Firebase for sign-in and the database.</li>
          <li>Cloudinary to store images you upload.</li>
          <li>PostHog for analytics, only after you choose &ldquo;Allow analytics&rdquo;.</li>
          <li>Sanity for blog posts.</li>
          <li>Discord: contact form messages are delivered to a private channel our volunteers read.</li>
        </ul>
        <p>We don&apos;t sell your data or show ads.</p>

        <H>Your choices</H>
        <ul>
          <li>Change your analytics choice by clearing this site&apos;s data in your browser; the banner will ask again.</li>
          <li>Edit or make your profile private in settings.</li>
          <li>Delete your account from Settings, then Danger zone. To have published content removed too, contact us.</li>
        </ul>

        <H>Contact</H>
        <p>
          Questions or requests: <a href="mailto:hello@pakstartups.org" className="font-semibold text-emerald hover:underline">hello@pakstartups.org</a>.
        </p>
      </Container>
    </>
  );
}
