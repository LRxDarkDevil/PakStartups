"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ErrorState } from "@/components/ui/States";

const CATEGORIES = [
  "General question",
  "My startup listing",
  "Report a problem on the site",
  "Volunteering",
  "Partnership or sponsorship",
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", category: CATEGORIES[0], subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [fatal, setFatal] = useState("");

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter an email address we can reply to.";
    if (form.message.trim().length < 10) errs.message = "Write a little more so we can help.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFatal("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          category: form.category,
          subject: form.subject.trim() || undefined,
          message: form.message.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setFatal("Your message didn't send. Try again, or reach us on Discord.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader title="Contact">
        <p>
          Volunteers read every message, usually within a few days. For quick questions, the community chats are faster. Looking for a step-by-step answer? The{" "}
          <Link href="/guide" className="font-semibold text-emerald hover:underline">
            guide
          </Link>{" "}
          or{" "}
          <Link href="/faq" className="font-semibold text-emerald hover:underline">
            FAQ
          </Link>{" "}
          may already cover it.
        </p>
      </PageHeader>

      <Container className="grid gap-10 py-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="form-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-8">
          <h2 id="form-heading" className="font-display text-xl font-semibold text-ink">
            Send a message
          </h2>
          {sent ? (
            <div className="mt-6 space-y-4" role="status">
              <p className="flex items-center gap-2 font-semibold text-emerald-deep">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5" /> Thanks, we&apos;ve got it.
              </p>
              <p className="text-ink-soft">We&apos;ll reply to {form.email} as soon as a volunteer picks it up.</p>
              <Button
                variant="secondary"
                onClick={() => {
                  setForm({ name: "", email: "", category: CATEGORIES[0], subject: "", message: "" });
                  setSent(false);
                }}
              >
                Send another
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-5">
              {fatal && <ErrorState message={fatal} />}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" error={errors.name}>
                  {(p) => <Input {...p} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />}
                </Field>
                <Field label="Email" error={errors.email}>
                  {(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />}
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="About">
                  {(p) => (
                    <Select {...p} value={form.category} onChange={(e) => set("category", e.target.value)}>
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Subject" optional>
                  {(p) => <Input {...p} maxLength={120} value={form.subject} onChange={(e) => set("subject", e.target.value)} />}
                </Field>
              </div>
              <Field label="Message" error={errors.message}>
                {(p) => <Textarea {...p} rows={6} maxLength={4000} value={form.message} onChange={(e) => set("message", e.target.value)} />}
              </Field>
              <Button type="submit" loading={submitting}>
                Send message
              </Button>
            </form>
          )}
        </section>

        <aside className="space-y-5">
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Community chats</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/whatsapp" className="font-semibold text-emerald hover:underline">
                  WhatsApp group
                </Link>
              </li>
              <li>
                <a href="https://discord.gg/v336zDnYrF" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald hover:underline">
                  Discord
                </a>
              </li>
              <li>
                <a href="https://reddit.com/r/PakStartups" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald hover:underline">
                  r/PakStartups
                </a>
              </li>
            </ul>
          </section>
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Listing problems</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              To change your own listing, open it from{" "}
              <Link href="/dashboard" className="font-semibold text-emerald hover:underline">
                your workspace
              </Link>
              . If someone else listed your startup, use &ldquo;Is this your startup?&rdquo; on its page.
            </p>
          </section>
        </aside>
      </Container>
    </>
  );
}
