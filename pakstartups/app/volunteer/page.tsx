"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";
import { PageHeader, Container } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ErrorState } from "@/components/ui/States";
import { REGIONS } from "@/lib/location";
import { cn } from "@/lib/cn";

const ROLES = [
  { title: "Moderator", time: "1–2 hours a week", desc: "Review founder milestones and updates before they go public. Keep it kind, safe and spam-free." },
  { title: "Mentor", time: "2–4 hours a month", desc: "Answer founders' questions in your area: product, sales, tech, legal or finance." },
  { title: "Guide reviewer", time: "A few hours a quarter", desc: "Check the 20-step guide against current SECP, FBR and other rules, and suggest fixes." },
  { title: "Event organiser", time: "Per event", desc: "Run a small meetup or online session in your city." },
  { title: "Developer", time: "Whenever you like", desc: "Help build and maintain this site. Next.js, TypeScript and Firebase." },
  { title: "Writer or translator", time: "Whenever you like", desc: "Write short how-tos, or help translate the guide into Urdu." },
];

type FormState = { fullName: string; city: string; email: string; role: string; motivation: string; linkedin: string };

export default function VolunteerPage() {
  const { user, profile } = useAuth();
  const [form, setForm] = useState<FormState>({
    fullName: profile?.fullName || "",
    city: profile?.city || "",
    email: user?.email || "",
    role: "",
    motivation: "",
    linkedin: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fatal, setFatal] = useState("");

  const set = (k: keyof FormState, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = "Tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter an email address we can reply to.";
    if (!form.role) errs.role = "Pick the role that fits best.";
    if (form.motivation.trim().length < 20) errs.motivation = "A couple of sentences is enough.";
    if (form.linkedin.trim() && !/^https?:\/\//i.test(form.linkedin.trim())) errs.linkedin = "Paste the full link, starting with https://";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFatal("");
    try {
      await addDoc(collection(db, "volunteerApplications"), {
        fullName: form.fullName.trim(),
        city: form.city,
        email: form.email.trim(),
        role: form.role,
        motivation: form.motivation.trim(),
        linkedin: form.linkedin.trim(),
        uid: user?.uid || null,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch {
      setFatal("That didn't send. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader title="Volunteer">
        <p>
          PakStartups runs on people giving a little time. Pick something small that fits your week. You can stop whenever you need to.
        </p>
      </PageHeader>

      <Container className="space-y-12 py-10">
        <section aria-labelledby="roles-heading">
          <h2 id="roles-heading" className="font-display text-2xl font-bold text-ink">
            Ways to help
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r) => (
              <li key={r.title}>
                <button
                  type="button"
                  onClick={() => {
                    set("role", r.title);
                    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  aria-pressed={form.role === r.title}
                  className={cn(
                    "flex h-full w-full flex-col items-start rounded-[var(--radius-card)] border bg-surface p-5 text-left hover:border-emerald",
                    form.role === r.title ? "border-emerald ring-1 ring-emerald" : "border-line"
                  )}
                >
                  <span className="font-semibold text-ink">{r.title}</span>
                  <span className="mt-0.5 text-xs text-muted">{r.time}</span>
                  <span className="mt-2 text-sm leading-relaxed text-ink-soft">{r.desc}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section id="apply" aria-labelledby="apply-heading" className="max-w-2xl scroll-mt-24 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-8">
          <h2 id="apply-heading" className="font-display text-xl font-semibold text-ink">
            Put your hand up
          </h2>
          {submitted ? (
            <div className="mt-5 space-y-2" role="status">
              <p className="flex items-center gap-2 font-semibold text-emerald-deep">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5" /> Thank you.
              </p>
              <p className="text-ink-soft">Someone from the team will email you. It may take a week; we&apos;re volunteers too.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-5 space-y-5">
              {fatal && <ErrorState message={fatal} />}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" error={errors.fullName}>
                  {(p) => <Input {...p} autoComplete="name" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />}
                </Field>
                <Field label="Email" error={errors.email}>
                  {(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />}
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Role" error={errors.role}>
                  {(p) => (
                    <Select {...p} value={form.role} onChange={(e) => set("role", e.target.value)}>
                      <option value="">Choose one</option>
                      {ROLES.map((r) => (
                        <option key={r.title}>{r.title}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Where you're based" optional>
                  {(p) => (
                    <Select {...p} value={form.city} onChange={(e) => set("city", e.target.value)}>
                      <option value="">Prefer not to say</option>
                      {REGIONS.map((r) => (
                        <option key={r.id}>{r.label}</option>
                      ))}
                      <option>Outside Pakistan</option>
                    </Select>
                  )}
                </Field>
              </div>
              <Field label="Why you'd like to help, and what you're good at" error={errors.motivation}>
                {(p) => <Textarea {...p} rows={5} maxLength={2000} value={form.motivation} onChange={(e) => set("motivation", e.target.value)} />}
              </Field>
              <Field label="LinkedIn" optional error={errors.linkedin}>
                {(p) => <Input {...p} type="url" placeholder="https://" value={form.linkedin} onChange={(e) => set("linkedin", e.target.value)} />}
              </Field>
              <Button type="submit" loading={submitting}>
                Send
              </Button>
            </form>
          )}
        </section>
      </Container>
    </>
  );
}
