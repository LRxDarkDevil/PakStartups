"use client";

import { Icon } from "@/components/ui/Icon";
import { useEffect, useState } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
  limit,
  getDocs,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";
import { isRegionId, REGIONS, type RegionId } from "@/lib/location";
import {
  createEventByAdmin,
  getEventById,
  updateEventByAdmin,
  type EventBookingMode,
  type EventItem as FullEventItem,
  type EventPriceType,
  type EventType,
  type EventUpdateState,
} from "@/lib/services/events";
import { formatDateTimeLocal, zonedDateTimeToDate } from "@/lib/events/presentation";

type EventListItem = {
  id: string;
  title: string;
  organizerName: string;
  type: string;
  status: string;
  updateState?: EventUpdateState;
  isFeatured: boolean;
  dateLabel: string;
  createdAt: { toDate?: () => Date; toMillis?: () => number } | string | null;
};

type EditorForm = {
  title: string;
  desc: string;
  organizerName: string;
  type: EventType;
  startsAt: string;
  timezone: string;
  isOnline: boolean;
  regionId: "" | RegionId;
  city: string;
  location: string;
  onlineAccessPolicy: string;
  agenda: string;
  speakers: string;
  capacity: string;
  priceType: EventPriceType;
  priceAmount: string;
  registrationDeadline: string;
  bookingMode: EventBookingMode;
  bookingUrl: string;
  accessibilityDetails: string;
  updateState: EventUpdateState;
  updateMessage: string;
};

const EVENT_TYPES: EventType[] = ["MEETUP", "WORKSHOP", "TALK", "CONFERENCE", "PITCHING", "DEMO"];
const UPDATE_STATES: EventUpdateState[] = ["scheduled", "updated", "postponed", "cancelled"];

function emptyEditor(organizerName = ""): EditorForm {
  return {
    title: "",
    desc: "",
    organizerName,
    type: "MEETUP",
    startsAt: "",
    timezone: "Asia/Karachi",
    isOnline: true,
    regionId: "remote-online",
    city: "",
    location: "Online event",
    onlineAccessPolicy: "Access details will be shared with confirmed attendees.",
    agenda: "",
    speakers: "",
    capacity: "",
    priceType: "free",
    priceAmount: "",
    registrationDeadline: "",
    bookingMode: "internal-rsvp",
    bookingUrl: "",
    accessibilityDetails: "",
    updateState: "scheduled",
    updateMessage: "",
  };
}

function eventToEditor(event: FullEventItem): EditorForm {
  const timezone = event.timezone || "Asia/Karachi";
  return {
    title: event.title,
    desc: event.desc,
    organizerName: event.organizerName,
    type: event.type,
    startsAt: event.dateTs ? formatDateTimeLocal(event.dateTs.toDate(), timezone) : "",
    timezone,
    isOnline: event.isOnline,
    regionId: event.regionId ?? (event.isOnline ? "remote-online" : ""),
    city: event.city || "",
    location: event.location || "",
    onlineAccessPolicy: event.onlineAccessPolicy || "",
    agenda: event.agenda?.join("\n") || "",
    speakers: event.speakers?.map((speaker) => [speaker.name, speaker.role, speaker.organization].filter(Boolean).join(" | ")).join("\n") || "",
    capacity: event.capacity ? String(event.capacity) : "",
    priceType: event.priceType ?? "free",
    priceAmount: event.priceAmount ? String(event.priceAmount) : "",
    registrationDeadline: event.registrationDeadlineTs ? formatDateTimeLocal(event.registrationDeadlineTs.toDate(), timezone) : "",
    bookingMode: event.bookingMode ?? "internal-rsvp",
    bookingUrl: event.bookingUrl || "",
    accessibilityDetails: event.accessibilityDetails || "",
    updateState: event.updateState ?? "scheduled",
    updateMessage: event.updateMessage || "",
  };
}

function formatCreatedAt(ts: EventListItem["createdAt"]) {
  if (!ts) return "–";
  const date = typeof ts === "string" ? new Date(ts) : ts.toDate?.();
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })
    : "–";
}

function parseSpeakers(value: string) {
  return value.split("\n").map((line) => {
    const [name = "", role = "", organization = ""] = line.split("|").map((part) => part.trim());
    return { name, role: role || undefined, organization: organization || undefined };
  }).filter((speaker) => speaker.name);
}

export default function AdminEventsPage() {
  const { user, profile } = useAuth();
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "approved" | "all">("pending");
  const [updating, setUpdating] = useState<Set<string>>(new Set());
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EditorForm>(() => emptyEditor());
  const [editorBusy, setEditorBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const eventsQuery = tab === "all"
      ? query(collection(db, "events"), limit(50))
      : query(collection(db, "events"), where("status", "==", tab), limit(50));
    const unsubscribe = onSnapshot(eventsQuery, (snapshot) => {
      const all = snapshot.docs.map((eventDoc) => ({ id: eventDoc.id, ...eventDoc.data() }) as EventListItem);
      all.sort((left, right) => {
        const leftMs = typeof left.createdAt === "object" ? left.createdAt?.toMillis?.() ?? 0 : 0;
        const rightMs = typeof right.createdAt === "object" ? right.createdAt?.toMillis?.() ?? 0 : 0;
        return rightMs - leftMs;
      });
      setEvents(all);
      setLoading(false);
    }, () => {
      setMessage("Events could not be loaded. Check your admin access and try again.");
      setLoading(false);
    });
    return () => unsubscribe();
  }, [tab]);

  const markUpdating = (id: string, active: boolean) => {
    setUpdating((current) => {
      const next = new Set(current);
      if (active) next.add(id); else next.delete(id);
      return next;
    });
  };

  const handleAction = async (id: string, status: "approved" | "rejected") => {
    markUpdating(id, true);
    setMessage("");
    try {
      await updateDoc(doc(db, "events", id), { status, updatedAt: serverTimestamp() });
      setMessage(`Event ${status}.`);
    } catch {
      setMessage(`The event could not be ${status}.`);
    } finally {
      markUpdating(id, false);
    }
  };

  const handlePin = async (id: string, currentlyFeatured: boolean) => {
    markUpdating(id, true);
    setMessage("");
    try {
      if (!currentlyFeatured) {
        const featuredSnapshot = await getDocs(query(collection(db, "events"), where("isFeatured", "==", true), limit(10)));
        await Promise.all(featuredSnapshot.docs.map((eventDoc) => updateDoc(eventDoc.ref, { isFeatured: false })));
      }
      await updateDoc(doc(db, "events", id), { isFeatured: !currentlyFeatured, updatedAt: serverTimestamp() });
      setMessage(currentlyFeatured ? "Event removed from featured." : "Event featured.");
    } catch {
      setMessage("The featured state could not be updated.");
    } finally {
      markUpdating(id, false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyEditor(profile?.fullName || user?.displayName || user?.email || "PakStartups organizer"));
    setMessage("");
    setEditorOpen(true);
  };

  const openEdit = async (id: string) => {
    markUpdating(id, true);
    setMessage("");
    try {
      const event = await getEventById(id);
      if (!event) throw new Error("Event not found");
      setEditingId(id);
      setForm(eventToEditor(event));
      setEditorOpen(true);
    } catch {
      setMessage("The event could not be opened for editing.");
    } finally {
      markUpdating(id, false);
    }
  };

  const saveEditor = async (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    setMessage("");

    const regionId = form.isOnline ? "remote-online" : form.regionId;
    if (!isRegionId(regionId)) {
      setMessage("Select a canonical region.");
      return;
    }
    const startDate = zonedDateTimeToDate(form.startsAt, form.timezone);
    const deadlineDate = form.registrationDeadline
      ? zonedDateTimeToDate(form.registrationDeadline, form.timezone)
      : null;
    if (!startDate) {
      setMessage("Enter a valid date, time, and IANA timezone such as Asia/Karachi.");
      return;
    }
    if (form.registrationDeadline && !deadlineDate) {
      setMessage("Enter a valid registration deadline in the selected timezone.");
      return;
    }

    const dateTs = Timestamp.fromDate(startDate);
    const capacity = form.capacity ? Number(form.capacity) : undefined;
    const priceAmount = form.priceAmount ? Number(form.priceAmount) : undefined;
    const payload = {
      title: form.title,
      desc: form.desc,
      organizerName: form.organizerName,
      type: form.type,
      location: form.location,
      city: form.city || undefined,
      regionId,
      isOnline: form.isOnline,
      dateTs,
      dateLabel: new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: form.timezone }).format(startDate),
      timezone: form.timezone,
      agenda: form.agenda.split("\n").map((item) => item.trim()).filter(Boolean),
      speakers: parseSpeakers(form.speakers),
      capacity,
      priceType: form.priceType,
      priceAmount: form.priceType === "paid" ? priceAmount : undefined,
      currency: form.priceType === "paid" ? "PKR" : undefined,
      registrationDeadlineTs: deadlineDate ? Timestamp.fromDate(deadlineDate) : null,
      accessibilityDetails: form.accessibilityDetails || undefined,
      updateState: form.updateState,
      updateMessage: form.updateMessage || undefined,
      bookingMode: form.bookingMode,
      bookingUrl: form.bookingMode === "external-booking" ? form.bookingUrl : undefined,
      onlineAccessPolicy: form.isOnline ? form.onlineAccessPolicy || undefined : undefined,
    };

    setEditorBusy(true);
    try {
      if (editingId) {
        await updateEventByAdmin(editingId, payload);
        setMessage("Event details saved.");
      } else {
        if (!user) throw new Error("Sign in again to create an event.");
        await createEventByAdmin(payload, user.uid);
        setMessage("Event created in Pending Review.");
      }
      setEditorOpen(false);
      setEditingId(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The event could not be saved.");
    } finally {
      setEditorBusy(false);
    }
  };

  const fieldClass = "w-full rounded-lg border border-line-strong bg-surface px-4 py-3 text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint disabled:bg-sand";

  return (
    <div className="space-y-8 p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink">Events Management</h2>
          <p className="mt-1 font-medium text-ink-soft">Create, review, edit, approve, and feature community event submissions.</p>
        </div>
        <button type="button" onClick={openCreate} className="min-h-11 rounded-lg bg-emerald px-5 py-3 font-bold text-white transition hover:bg-emerald-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint motion-reduce:transition-none">Create event</button>
      </div>

      {message && <p role="status" className="rounded-xl border border-mint-soft bg-surface p-4 font-semibold text-emerald">{message}</p>}

      {editorOpen && (
        <section aria-labelledby="event-editor-heading" className="rounded-2xl border border-line-strong bg-paper p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-emerald">{editingId ? "Edit event" : "New event"}</p>
              <h3 id="event-editor-heading" className="mt-1 text-2xl font-bold text-ink">Expanded event details</h3>
            </div>
            <button type="button" onClick={() => setEditorOpen(false)} className="min-h-11 rounded-lg px-3 font-bold text-emerald focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint">Close</button>
          </div>

          <form onSubmit={saveEditor} className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold text-ink">Title<input required minLength={5} maxLength={200} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
              <label className="text-sm font-bold text-ink">Organizer name<input required value={form.organizerName} onChange={(event) => setForm((current) => ({ ...current, organizerName: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
            </div>
            <label className="block text-sm font-bold text-ink">Description<textarea required minLength={20} maxLength={3000} value={form.desc} onChange={(event) => setForm((current) => ({ ...current, desc: event.target.value }))} className={`${fieldClass} mt-2 min-h-32`} /></label>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-sm font-bold text-ink">Type<select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as EventType }))} className={`${fieldClass} mt-2`}>{EVENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label className="text-sm font-bold text-ink">Start date and time<input type="datetime-local" required value={form.startsAt} onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
              <label className="text-sm font-bold text-ink">IANA timezone<input required value={form.timezone} onChange={(event) => setForm((current) => ({ ...current, timezone: event.target.value }))} className={`${fieldClass} mt-2`} placeholder="Asia/Karachi" /></label>
            </div>

            <label className="flex min-h-11 items-center gap-3 font-bold text-ink"><input type="checkbox" checked={form.isOnline} onChange={(event) => setForm((current) => ({ ...current, isOnline: event.target.checked, regionId: event.target.checked ? "remote-online" : "", location: event.target.checked && !current.location ? "Online event" : current.location }))} /> Online event</label>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-sm font-bold text-ink">Region<select required={!form.isOnline} disabled={form.isOnline} value={form.isOnline ? "remote-online" : form.regionId} onChange={(event) => setForm((current) => ({ ...current, regionId: event.target.value as EditorForm["regionId"] }))} className={`${fieldClass} mt-2`}><option value="">Select region</option>{REGIONS.map((region) => <option key={region.id} value={region.id}>{region.label}</option>)}</select></label>
              <label className="text-sm font-bold text-ink">City<input value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
              <label className="text-sm font-bold text-ink">Venue or access destination<input required value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
            </div>

            {form.isOnline && <label className="block text-sm font-bold text-ink">Online access policy<textarea value={form.onlineAccessPolicy} onChange={(event) => setForm((current) => ({ ...current, onlineAccessPolicy: event.target.value }))} className={`${fieldClass} mt-2 min-h-24`} /></label>}

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold text-ink">Agenda, one item per line<textarea value={form.agenda} onChange={(event) => setForm((current) => ({ ...current, agenda: event.target.value }))} className={`${fieldClass} mt-2 min-h-32`} /></label>
              <label className="text-sm font-bold text-ink">Speakers, one per line: Name | Role | Organization<textarea value={form.speakers} onChange={(event) => setForm((current) => ({ ...current, speakers: event.target.value }))} className={`${fieldClass} mt-2 min-h-32`} /></label>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              <label className="text-sm font-bold text-ink">Capacity<input type="number" min="1" step="1" value={form.capacity} onChange={(event) => setForm((current) => ({ ...current, capacity: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
              <label className="text-sm font-bold text-ink">Price type<select value={form.priceType} onChange={(event) => setForm((current) => ({ ...current, priceType: event.target.value as EventPriceType, priceAmount: event.target.value === "free" ? "" : current.priceAmount }))} className={`${fieldClass} mt-2`}><option value="free">Free</option><option value="paid">Paid</option></select></label>
              <label className="text-sm font-bold text-ink">Price in PKR<input type="number" min="1" disabled={form.priceType === "free"} required={form.priceType === "paid"} value={form.priceAmount} onChange={(event) => setForm((current) => ({ ...current, priceAmount: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
              <label className="text-sm font-bold text-ink">Registration deadline<input type="datetime-local" value={form.registrationDeadline} onChange={(event) => setForm((current) => ({ ...current, registrationDeadline: event.target.value }))} className={`${fieldClass} mt-2`} /></label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold text-ink">Registration method<select value={form.bookingMode} onChange={(event) => setForm((current) => ({ ...current, bookingMode: event.target.value as EventBookingMode, bookingUrl: event.target.value === "internal-rsvp" ? "" : current.bookingUrl }))} className={`${fieldClass} mt-2`}><option value="internal-rsvp">PakStartups RSVP</option><option value="external-booking">External organizer booking</option></select></label>
              <label className="text-sm font-bold text-ink">External HTTPS booking URL<input type="url" disabled={form.bookingMode === "internal-rsvp"} required={form.bookingMode === "external-booking"} value={form.bookingUrl} onChange={(event) => setForm((current) => ({ ...current, bookingUrl: event.target.value }))} className={`${fieldClass} mt-2`} placeholder="https://" /></label>
            </div>

            <label className="block text-sm font-bold text-ink">Accessibility details<textarea value={form.accessibilityDetails} onChange={(event) => setForm((current) => ({ ...current, accessibilityDetails: event.target.value }))} className={`${fieldClass} mt-2 min-h-24`} /></label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold text-ink">Lifecycle state<select value={form.updateState} onChange={(event) => setForm((current) => ({ ...current, updateState: event.target.value as EventUpdateState }))} className={`${fieldClass} mt-2`}>{UPDATE_STATES.map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
              <label className="text-sm font-bold text-ink">Public update or cancellation message<textarea value={form.updateMessage} onChange={(event) => setForm((current) => ({ ...current, updateMessage: event.target.value }))} className={`${fieldClass} mt-2 min-h-24`} /></label>
            </div>

            <button type="submit" disabled={editorBusy} className="min-h-12 rounded-lg bg-emerald px-6 py-3 font-bold text-white transition hover:bg-emerald-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint disabled:opacity-60 motion-reduce:transition-none">{editorBusy ? "Saving…" : editingId ? "Save event" : "Create pending event"}</button>
          </form>
        </section>
      )}

      <div className="flex gap-4 overflow-x-auto border-b border-line" role="tablist" aria-label="Event status filters">
        {(["pending", "approved", "all"] as const).map((statusTab) => (
          <button key={statusTab} type="button" role="tab" aria-selected={tab === statusTab} onClick={() => { setLoading(true); setTab(statusTab); }} className={`min-h-11 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-bold capitalize transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint motion-reduce:transition-none ${tab === statusTab ? "border-emerald text-emerald" : "border-transparent text-ink-soft hover:text-emerald"}`}>{statusTab === "all" ? "All events" : statusTab === "pending" ? "Pending review" : "Approved"}</button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line-strong/20 bg-surface">
        {loading ? (
          <div className="p-12 text-center" aria-busy="true"><span className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-emerald/20 border-t-emerald motion-reduce:animate-none" /><span className="sr-only">Loading events</span></div>
        ) : events.length === 0 ? (
          <div className="p-16 text-center"><Icon name="event" className="font-display text-5xl text-line-strong" /><p className="mt-2 text-ink-soft">No {tab} events found.</p></div>
        ) : (
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="border-b border-line-strong/20 bg-paper"><tr>{["Title", "Organizer", "Type", "When", "State", "Status", "Actions"].map((heading) => <th key={heading} scope="col" className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft">{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-line-strong/20">
              {events.map((event) => (
                <tr key={event.id} className="transition-colors hover:bg-paper motion-reduce:transition-none">
                  <td className="max-w-[260px] px-6 py-4"><div className="flex items-center gap-2">{event.isFeatured && <span title="Featured"><Icon name="push_pin" className="text-sm text-amber" /><span className="sr-only">Featured</span></span>}<span className="truncate font-bold text-ink">{event.title}</span></div></td>
                  <td className="px-6 py-4 text-sm text-ink-soft">{event.organizerName}</td>
                  <td className="px-6 py-4"><span className="rounded bg-mint/30 px-2 py-0.5 text-xs font-bold text-emerald-deep">{event.type}</span></td>
                  <td className="px-6 py-4 text-sm text-ink-soft">{event.dateLabel || formatCreatedAt(event.createdAt)}</td>
                  <td className="px-6 py-4 text-sm capitalize text-ink-soft">{event.updateState || "scheduled"}</td>
                  <td className="px-6 py-4"><span className={`rounded px-2 py-0.5 text-xs font-bold capitalize ${event.status === "approved" ? "bg-mint text-emerald" : event.status === "pending" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"}`}>{event.status}</span></td>
                  <td className="px-6 py-4"><div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => void openEdit(event.id)} disabled={updating.has(event.id)} className="rounded-lg bg-mint-soft px-3 py-1.5 text-xs font-bold text-emerald focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint disabled:opacity-60">Edit</button>
                    {event.status !== "approved" && <button type="button" onClick={() => void handleAction(event.id, "approved")} disabled={updating.has(event.id)} className="rounded-lg bg-emerald px-3 py-1.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint disabled:opacity-60">Approve</button>}
                    {event.status === "approved" && <button type="button" onClick={() => void handlePin(event.id, event.isFeatured)} disabled={updating.has(event.id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint disabled:opacity-60 ${event.isFeatured ? "bg-amber-soft text-amber" : "bg-mint-soft text-emerald-deep"}`}>{event.isFeatured ? "Unpin" : "Feature"}</button>}
                    {event.status !== "rejected" && <button type="button" onClick={() => void handleAction(event.id, "rejected")} disabled={updating.has(event.id)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200 disabled:opacity-60">Reject</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
