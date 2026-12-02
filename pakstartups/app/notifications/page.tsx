"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "firebase/auth";
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { RequireAuth } from "@/components/journey/RequireAuth";
import { timeAgo } from "@/components/layout/NotificationMenu";
import { Container } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, PageLoading } from "@/components/ui/States";
import { cn } from "@/lib/cn";

type Notif = { id: string; type: string; text: string; link?: string; read: boolean; createdAt: Timestamp | null };

function List({ user }: { user: User }) {
  const [items, setItems] = useState<Notif[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "notifications"), where("toUid", "==", user.uid), orderBy("createdAt", "desc"), limit(50));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Notif)),
      () => setError(true)
    );
  }, [user.uid]);

  const markRead = (id: string) => updateDoc(doc(db, "notifications", id), { read: true, readAt: serverTimestamp() }).catch(() => undefined);
  const unread = (items ?? []).filter((n) => !n.read);

  return (
    <Container size="md" className="py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Notifications</h1>
        {unread.length > 0 && (
          <Button variant="quiet" size="sm" onClick={() => Promise.all(unread.map((n) => markRead(n.id)))}>
            Mark all as read
          </Button>
        )}
      </div>
      <div className="mt-6">
        {error ? (
          <ErrorState message="We couldn't load your notifications." />
        ) : items === null ? (
          <PageLoading label="Loading notifications" />
        ) : items.length === 0 ? (
          <EmptyState title="Nothing yet">You&apos;ll hear from us here when a moderator reviews something you sent.</EmptyState>
        ) : (
          <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
            {items.map((n) => {
              const body = (
                <>
                  <span className="flex items-start gap-3">
                    <span aria-hidden="true" className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-emerald")} />
                    <span className={cn("flex-1 text-sm leading-relaxed", n.read ? "text-ink-soft" : "font-medium text-ink")}>
                      {!n.read && <span className="sr-only">Unread: </span>}
                      {n.text}
                    </span>
                  </span>
                  <span className="mt-1 block pl-5 text-xs text-muted">{timeAgo(n.createdAt)}</span>
                </>
              );
              return (
                <li key={n.id}>
                  {n.link?.startsWith("/") ? (
                    <Link href={n.link} onClick={() => !n.read && markRead(n.id)} className="block px-5 py-4 hover:bg-paper">
                      {body}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => !n.read && markRead(n.id)} className="block w-full px-5 py-4 text-left hover:bg-paper">
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Container>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RequireAuth>{(user) => <List user={user} />}</RequireAuth>
    </Suspense>
  );
}
