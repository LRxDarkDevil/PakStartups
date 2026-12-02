import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Container } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using PakStartups.",
  alternates: { canonical: "/terms" },
};

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 font-display text-xl font-semibold text-ink">{children}</h2>;

export default function TermsPage() {
  return (
    <>
      <PageHeader title="Terms of use">
        <p>Last updated December 2026.</p>
      </PageHeader>
      <Container size="md" className="py-10 leading-relaxed text-ink-soft [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <H>The short version</H>
        <p>PakStartups is a free community project run by volunteers. Be honest, be kind, and don&apos;t post anything you don&apos;t have the right to share.</p>

        <H>The guide is not professional advice</H>
        <p>
          The startup guide and resources are general, educational information. They are not legal, tax, accounting or investment advice. Completing the checklist does not mean your business is compliant with any law. Check the official source or a qualified professional before you register, file or sign anything.
        </p>

        <H>What you post</H>
        <ul>
          <li>You&apos;re responsible for listings, milestones and updates you publish. Keep them accurate.</li>
          <li>Don&apos;t include other people&apos;s personal details without their permission. Only list team members who agreed to it.</li>
          <li>No spam, scams, hate, harassment, or anything unlawful.</li>
          <li>You keep ownership of your content. You let us display it on PakStartups while it&apos;s published.</li>
        </ul>

        <H>Moderation</H>
        <p>
          Volunteers review public content before it appears and may decline or remove anything that breaks these rules. Progress shown on listings is reported by founders and is not verified by PakStartups.
        </p>

        <H>No guarantees</H>
        <p>
          We provide the site as it is and may change or pause features. We aren&apos;t responsible for decisions you make based on what you read here, or for dealings between members.
        </p>

        <H>Contact</H>
        <p>
          See the{" "}
          <Link href="/privacy" className="font-semibold text-emerald hover:underline">
            privacy page
          </Link>{" "}
          for how we handle data, or{" "}
          <Link href="/contact" className="font-semibold text-emerald hover:underline">
            contact us
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
