"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import {
  collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/lib/context/AuthContext";

type Notif = {
  id: string;
  type: string;
  text: string;
  link?: string;
  read: boolean;
  createdAt: Timestamp | null;
};

export function timeAgo(ts: Timestamp | null | undefined) {
  if (!ts?.toDate) return "";
  const diff = Math.floor((Date.now() - ts.toDate().getTime()) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return `${Math.floor(diff / 86400)} d ago`;
}

export default function NotificationMenu() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "notifications"),
      where("toUid", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(10)
    );
    return onSnapshot(
      q,
      (snap) => setNotifs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Notif)),
      (err) => console.error("[notifications]", err)
    );
  }, [user]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = notifs.filter((n) => !n.read).length;

  const markRead = (n: Notif) => {
    if (n.read) return;
    updateDoc(doc(db, "notifications", n.id), { read: true, readAt: serverTimestamp() }).catch(() => undefined);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-sand hover:text-ink"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald px-1 text-[0.65rem] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_12px_32px_-12px_rgba(20,32,26,0.25)]">
          <p className="border-b border-line px-4 py-3 text-sm font-semibold text-ink">Notifications</p>
          {notifs.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">
              Nothing yet. You&apos;ll hear from us here when a milestone, update or listing you submitted is reviewed.
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {notifs.map((n) => (
                <li key={n.id} className="border-b border-line last:border-0">
                  <Link
                    href={n.link || "/notifications"}
                    onClick={() => {
                      markRead(n);
                      setOpen(false);
                    }}
                    className="block px-4 py-3 hover:bg-paper"
                  >
                    <p className={n.read ? "text-sm text-ink-soft" : "text-sm font-semibold text-ink"}>{n.text}</p>
                    <p className="mt-0.5 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-emerald hover:bg-mint-soft"
          >
            See all
          </Link>
        </div>
      )}
    </div>
  );
}
