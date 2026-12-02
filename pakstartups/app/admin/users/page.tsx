"use client";

import { Icon } from "@/components/ui/Icon";
import { useState, useEffect } from "react";
import {
  collection, query, orderBy, getDocs, updateDoc, doc,
  serverTimestamp, onSnapshot, limit
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import UserDetailsModal, { PlatformUserDetail } from "@/components/admin/UserDetailsModal";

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
  const d = (ts as { toDate?: () => Date }).toDate ? (ts as { toDate: () => Date }).toDate() : new Date(ts as string);
  return d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
}

const ROLES = ["founder", "freelancer", "student", "investor", "mentor", "admin"];

function UserManagementContent() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<PlatformUserDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [updating, setUpdating] = useState<Set<string>>(new Set());
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<PlatformUserDetail | null>(null);

  useEffect(() => {
    const queryParam = searchParams.get("search") || "";
    if (queryParam) {
      setSearch(queryParam);
    }
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PlatformUserDetail));
      setLoading(false);
    }, (err) => { console.error(err); setLoading(false); });
    return () => unsub();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdating((prev) => new Set([...prev, userId]));
    setOpenDropdown(null);
    try {
      await updateDoc(doc(db, "users", userId), { role: newRole, updatedAt: serverTimestamp() });
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, role: newRole } : null));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating((prev) => { const s = new Set(prev); s.delete(userId); return s; });
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return !q || u.fullName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
  });

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-3xl font-extrabold text-ink tracking-tight">User Management</h2>
        <p className="text-ink-soft font-medium">Manage all platform members, their roles, and statuses. Click any user to view full details.</p>
      </div>

      {/* Search */}
      <div className="flex items-center relative w-72">
        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft text-sm" />
        <input
          className="w-full bg-surface border border-line-strong/20 rounded-lg py-2 pl-9 pr-4 text-sm focus:ring-1 focus:ring-emerald outline-none placeholder:text-ink-soft/60 shadow-sm"
          placeholder="Search by name or email"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden bg-surface border border-line-strong/20 rounded-xl">
        {loading ? (
          <div className="p-12 text-center">
            <span className="inline-block w-8 h-8 border-4 border-emerald/20 border-t-emerald rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <Icon name="person_off" className="font-display text-5xl text-line-strong" />
            <p className="text-ink-soft mt-2">{search ? "No users match your search." : "No users registered yet."}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead className="bg-paper border-b border-line-strong/20">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft">Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft">Email</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft">Role</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft">Joined</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-widest text-ink-soft text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-strong/20">
                {filtered.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    className="hover:bg-paper/50 transition-colors cursor-pointer group relative"
                  >
                    <td className="px-6 py-4 font-bold text-ink">
                      <div className="flex items-center gap-2">
                        <span className="group-hover:text-emerald group-hover:underline transition-colors">
                          {user.fullName || "—"}
                        </span>
                        <Icon name="info" className="text-xs text-emerald opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-ink-soft">{user.email || "—"}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded text-xs font-bold capitalize ${roleColors[user.role || ""] ?? "bg-gray-100 text-gray-600"}`}>
                        {user.role || "member"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-ink-soft">{formatDate(user.createdAt)}</td>
                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="relative inline-flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUser(user);
                          }}
                          className="text-emerald hover:bg-mint px-2.5 py-1 rounded-lg text-xs font-bold transition-colors"
                          title="View User Details"
                        >
                          Details
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdown(openDropdown === user.id ? null : user.id);
                          }}
                          disabled={updating.has(user.id)}
                          className="text-ink-soft hover:text-emerald p-1.5 rounded-lg transition-colors disabled:opacity-60"
                          title="Change Role"
                        >
                          <Icon name={updating.has(user.id) ? "progress_activity" : "manage_accounts"} className="text-[20px]" />
                        </button>
                        {openDropdown === user.id && (
                          <div className="absolute right-0 top-9 z-50 w-44 bg-surface rounded-xl shadow-2xl border border-line overflow-hidden text-left">
                            <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted border-b border-line">
                              Change role to
                            </p>
                            {ROLES.map((role) => (
                              <button
                                key={role}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRoleChange(user.id, role);
                                }}
                                className={`w-full text-left px-4 py-2 text-sm hover:bg-paper capitalize transition-colors ${user.role === role ? "font-bold text-emerald" : "text-ink-soft"}`}
                              >
                                {role}
                                {user.role === role && " ✓"}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between px-6 py-4 border-t border-line-strong/20 bg-paper">
          <span className="text-sm text-ink-soft font-medium">
            {loading ? "Loading…" : `${filtered.length} of ${users.length} users`}
          </span>
        </div>
      </div>

      {/* User Details Modal */}
      <UserDetailsModal
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onRoleChange={handleRoleChange}
        isUpdating={selectedUser ? updating.has(selectedUser.id) : false}
      />
    </div>
  );
}

export default function UserManagementPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center"><span className="inline-block w-8 h-8 border-4 border-emerald/20 border-t-emerald rounded-full animate-spin" /></div>}>
      <UserManagementContent />
    </Suspense>
  );
}

