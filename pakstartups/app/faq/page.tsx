import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedFaqs, type FAQItem } from "@/lib/services/faqs";
import { PageHeader, Container } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about PakStartups: the guide, your private workspace, listings, updates and moderation.",
  alternates: { canonical: "/faq" },
};

export const revalidate = 3600;

// Shown when no FAQs have been published in the admin yet.
const DEFAULT_FAQS: FAQItem[] = [
  {
    question: "What is PakStartups?",
    answer: "A free, volunteer-run community for Pakistani founders. We have a step-by-step startup guide, a private workspace to track your progress, and a directory where you can share what you're building.",
    isPublished: true,
  },
  {
    question: "Is it free?",
    answer: "Yes. The guide, workspace, directory and updates are free.",
    isPublished: true,
  },
  {
    question: "Who can see my workspace?",
    answer: "Only you. Your notes, links and step progress are private. Nothing becomes public unless you publish a listing, milestone or update, and each of those is reviewed first. Legal, tax and money steps can never be published.",
    isPublished: true,
  },
  {
    question: "Is the guide legal or tax advice?",
    answer: "No. It explains the usual steps and links to official SECP, FBR and other portals. Rules change, so check the official source or a professional before you file anything.",
    isPublished: true,
  },
  {
    question: "Why was my listing or update not approved?",
    answer: "The moderator's reason is sent to your notifications. Common reasons are missing details, promotional copy, or personal information about other people. Edit it and send it again.",
    isPublished: true,
  },
  {
    question: "Someone else listed my startup. How do I take it over?",
    answer: "Open the startup's page and choose “Is this your startup?”. A moderator will check and transfer it to you.",
    isPublished: true,
  },
  {
    question: "What does the progress number on a listing mean?",
    answer: "It's how many of the guide's steps the founder has marked done, out of the ones that apply to them. It's shown only if the founder chooses to share it, and it's self-reported, not verified.",
    isPublished: true,
  },
];

export default async function FAQPage() {
  let faqs: FAQItem[] = [];
  try {
    faqs = await getPublishedFaqs();
  } catch (err) {
    console.error("[faq] load failed", err);
  }
  if (faqs.length === 0) faqs = DEFAULT_FAQS;

  return (
    <>
      <PageHeader title="Questions and answers" />
      <Container size="md" className="py-10">
        <div className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
          {faqs.map((f, i) => (
            <details key={f.id ?? i} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold text-ink sm:px-6">
                {f.question}
                <span aria-hidden="true" className="text-xl font-normal text-muted transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="whitespace-pre-line px-5 pb-5 leading-relaxed text-ink-soft sm:px-6">{f.answer}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-ink-soft">
          Still stuck?{" "}
          <Link href="/contact" className="font-semibold text-emerald hover:underline">
            Send us a message
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
