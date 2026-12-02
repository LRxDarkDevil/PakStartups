"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth, type UserProfile } from "@/lib/context/AuthContext";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { REGIONS, createCanonicalLocation, inferRegionIdFromCity, isRegionId, type RegionId } from "@/lib/location";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ErrorState } from "@/components/ui/States";

type Form = { fullName: string; bio: string; regionId: RegionId | ""; city: string; photoURL: string };

function fromProfile(p: UserProfile | null): Form {
  const loc = p as (UserProfile & { regionId?: unknown }) | null;
  return {
    fullName: p?.fullName || "",
    bio: p?.bio || "",
    regionId: loc && isRegionId(loc.regionId) ? loc.regionId : inferRegionIdFromCity(p?.city),
    city: p?.city || "",
    photoURL: p?.photoURL || "",
  };
}

function ProfileForm({ profile, uid }: { profile: UserProfile | null; uid: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Form>(() => fromProfile(profile));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fatal, setFatal] = useState("");
  const [uploading, setUploading] = useState(false);
  const [brokenImg, setBrokenImg] = useState<string | null>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setErrors((x) => ({ ...x, photo: "" }));
    try {
      const res = await uploadToCloudinary(file, { purpose: "avatar" });
      set("photoURL", res.secureUrl);
    } catch (err) {
      setErrors((x) => ({ ...x, photo: err instanceof Error ? err.message : "That image didn't upload." }));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = "Add the name you'd like people to see.";
    if (!isRegionId(form.regionId)) errs.regionId = "Choose your province or region.";
    setErrors(errs);
    if (Object.keys(errs).length || !isRegionId(form.regionId)) return;

    setSaving(true);
    setFatal("");
    try {
      const location = createCanonicalLocation({ regionId: form.regionId, city: form.city });
      await setDoc(
        doc(db, "users", uid),
        {
          fullName: form.fullName.trim().slice(0, 100),
          bio: form.bio.trim().slice(0, 1000),
          ...location,
          city: location.city ?? "",
          photoURL: form.photoURL.trim() || null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSaved(true);
    } catch {
      setFatal("Your changes didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const avatar = form.photoURL && brokenImg !== form.photoURL ? form.photoURL : null;

  return (
    <form onSubmit={save} noValidate className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-ink">Your profile</h2>
        <Link href={`/profile/${uid}`} className="text-sm font-semibold text-emerald hover:underline">
          View public profile
        </Link>
      </div>
      <p className="mt-1 text-sm text-ink-soft">Shown on your profile page unless you make it private.</p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" referrerPolicy="no-referrer" onError={() => setBrokenImg(avatar)} className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-mint font-display text-2xl font-bold text-emerald-deep">
            {form.fullName[0]?.toUpperCase() || "?"}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
            Upload photo
          </Button>
          {form.photoURL && (
            <Button variant="quiet" size="sm" onClick={() => set("photoURL", "")}>
              Remove
            </Button>
          )}
        </div>
        <p className="w-full text-xs text-muted">JPEG, PNG, WebP or GIF, up to 5 MB.</p>
        {errors.photo && <p className="w-full text-sm text-danger">{errors.photo}</p>}
      </div>

      <div className="mt-6 space-y-5">
        <Field label="Name" error={errors.fullName}>
          {(p) => <Input {...p} autoComplete="name" maxLength={100} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />}
        </Field>
        <Field label="About you" optional hint="A line or two: what you're building or what you're good at.">
          {(p) => <Textarea {...p} rows={3} maxLength={1000} value={form.bio} onChange={(e) => set("bio", e.target.value)} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Province or region" error={errors.regionId}>
            {(p) => (
              <Select {...p} value={form.regionId} onChange={(e) => set("regionId", e.target.value as RegionId | "")}>
                <option value="">Choose one</option>
                {REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="City" optional>
            {(p) => <Input {...p} maxLength={120} value={form.city} onChange={(e) => set("city", e.target.value)} />}
          </Field>
        </div>
      </div>

      {fatal && (
        <div className="mt-5">
          <ErrorState message={fatal} />
        </div>
      )}
      <div className="mt-6 flex items-center gap-4 border-t border-line pt-5">
        <Button type="submit" loading={saving} disabled={uploading}>
          Save
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          {saved ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { user, profile } = useAuth();
  if (!user) return null;
  // Remount once the profile arrives so the form starts from saved values.
  return <ProfileForm key={profile ? "loaded" : "empty"} profile={profile} uid={user.uid} />;
}
