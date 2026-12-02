"use client";

import { Icon } from "@/components/ui/Icon";
import { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export type PlatformUserDetail = {
  id: string;
  uid?: string;
  fullName?: string;
  email?: string;
  photoURL?: string | null;
  role?: string;
  status?: string;
  bio?: string;
  city?: string;
  region?: string;
  country?: string;
  skills?: string[];
  interests?: string[];
  socialLinks?: Record<string, string>;
  createdAt?: { toDate?: () => Date } | string | null;
};

type UserStartup = {
  id: string;
  name: string;
  stage: string;
  status: string;
  category: string;
};

type Props = {
  user: PlatformUserDetail | null;
  onClose: () => void;
  onRoleChange?: (userId: string, newRole: string) => Promise<void> | void;
  isUpdating?: boolean;
};

const ROLES = ["founder", "freelancer", "student", "investor", "mentor", "admin"];

const roleColors: Record<string, string> = {
  admin: "bg-emerald text-white",
  founder: "bg-mint text-emerald",
  investor: "bg-blue-100 text-blue-800",
  freelancer: "bg-purple-100 text-purple-800",
  student: "bg-amber-100 text-amber-800",
  mentor: "bg-mint text-emerald",
};

function formatDate(ts: PlatformUserDetail["createdAt"]) {
  if (!ts) return "–";
  const d = (ts as { toDate?: () => Date }).toDate
    ? (ts as { toDate: () => Date }).toDate()
    : new Date(ts as string);
  return d.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function UserDetailsModal({
  user,
  onClose,
  onRoleChange,
  isUpdating = false,
}: Props) {
  const [startups, setStartups] = useState<UserStartup[]>([]);
  const [loadingStartups, setLoadingStartups] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!user?.id) return;
    const fetchUserStartups = async () => {
      setLoadingStartups(true);
      try {
        const q = query(
          collection(db, "startups"),
          where("ownerId", "==", user.id)
        );
        const snap = await getDocs(q);
        const list: UserStartup[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UserStartup, "id">),
        }));
        setStartups(list);
      } catch (err) {
        console.error("Failed to load user startups:", err);
      } finally {
        setLoadingStartups(false);
      }
    };

    fetchUserStartups();
  }, [user?.id]);

  if (!user) return null;

  const displayName = user.fullName || "Unnamed User";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const currentRole = user.role || "member";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-surface rounded-2xl shadow-2xl overflow-hidden border border-line-strong/30 my-8 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-mint p-6 border-b border-line-strong/20 flex items-start justify-between">
          <div className="flex items-center gap-4 pr-8">
            <div className="w-16 h-16 rounded-full bg-emerald flex items-center justify-center text-white text-xl font-bold ring-4 ring-white shadow-md overflow-hidden shrink-0">
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-2xl font-bold text-ink tracking-tight">
                  {displayName}
                </h3>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold capitalize ${
                    roleColors[currentRole] ?? "bg-gray-100 text-gray-700"
                  }`}
                >
                  {currentRole}
                </span>
              </div>
              <p className="text-sm font-medium text-ink-soft mt-0.5">
                {user.email || "No email address"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-surface text-ink flex items-center justify-center transition-colors shadow-sm shrink-0"
            aria-label="Close modal"
          >
            <Icon name="close" className="text-lg" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Quick User Stats / Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-paper p-3 rounded-xl border border-line-strong/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                User ID
              </span>
              <span className="font-mono text-xs font-bold text-ink truncate block mt-1">
                {user.id}
              </span>
            </div>
            <div className="bg-paper p-3 rounded-xl border border-line-strong/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                Joined Date
              </span>
              <span className="text-xs font-bold text-ink block mt-1">
                {formatDate(user.createdAt)}
              </span>
            </div>
            <div className="bg-paper p-3 rounded-xl border border-line-strong/20 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                Location
              </span>
              <span className="text-xs font-bold text-ink block mt-1 truncate">
                {user.city
                  ? `${user.city}${user.region ? `, ${user.region}` : ""}`
                  : "Not specified"}
              </span>
            </div>
          </div>

          {/* Bio */}
          {user.bio && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
                Bio
              </h4>
              <p className="text-sm text-ink bg-paper p-4 rounded-xl border border-line-strong/20 leading-relaxed">
                {user.bio}
              </p>
            </div>
          )}

          {/* Role Management */}
          {onRoleChange && (
            <div className="bg-paper/60 p-4 rounded-xl border border-line-strong/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-emerald">
                  Manage User Role
                </h5>
                <p className="text-xs text-ink-soft">
                  Current role is <strong>{currentRole}</strong>.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={currentRole}
                  disabled={isUpdating}
                  onChange={(e) => onRoleChange(user.id, e.target.value)}
                  className="bg-surface border border-emerald/30 text-ink text-xs font-bold rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald outline-none disabled:opacity-50"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Associated Startups */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
              Associated Startups ({startups.length})
            </h4>
            {loadingStartups ? (
              <div className="p-4 text-center">
                <span className="inline-block w-5 h-5 border-2 border-emerald/20 border-t-emerald rounded-full animate-spin" />
              </div>
            ) : startups.length === 0 ? (
              <p className="text-xs text-muted italic bg-paper p-3 rounded-xl border border-line-strong/20">
                No startups submitted by this user yet.
              </p>
            ) : (
              <div className="space-y-2">
                {startups.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3 bg-paper rounded-xl border border-line-strong/20 text-xs"
                  >
                    <div>
                      <span className="font-bold text-ink">{s.name}</span>
                      <div className="flex gap-2 mt-0.5 text-[10px] text-muted">
                        <span>Stage: {s.stage}</span>
                        <span>•</span>
                        <span>Category: {s.category}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        s.status === "approved"
                          ? "bg-green-100 text-green-800"
                          : s.status === "rejected"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Skills & Interests */}
          {((user.skills && user.skills.length > 0) ||
            (user.interests && user.interests.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {user.skills && user.skills.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
                    Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {user.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-mint text-emerald text-xs font-bold rounded-lg"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {user.interests && user.interests.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
                    Interests
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {user.interests.map((interest, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-lg"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Social Links */}
          {user.socialLinks && Object.keys(user.socialLinks).length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
                Social Links
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(user.socialLinks).map(([platform, link]) => {
                  if (!link) return null;
                  const href = link.startsWith("http")
                    ? link
                    : `https://${link}`;
                  return (
                    <a
                      key={platform}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sand text-ink text-xs font-bold hover:bg-mint transition-colors"
                    >
                      <span className="capitalize">{platform}</span>
                      <Icon name="open_in_new" className="text-xs" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-paper p-4 border-t border-line-strong/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-emerald text-white text-xs font-bold hover:bg-emerald-hover transition-all shadow-md"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
