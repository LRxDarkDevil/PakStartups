"use client";

import { useCallback, useEffect, useState } from "react";
import { getStartupById, type Startup } from "@/lib/services/startups";
import {
  getTasks,
  getWorkspace,
  listMyRequests,
  type PublicationRequest,
  type Workspace,
} from "@/lib/services/workspace";
import type { TaskMap } from "@/lib/journey/progress";

export type WorkspaceData = {
  workspace: Workspace;
  tasks: TaskMap;
  listing: Startup | null;
  requests: PublicationRequest[];
};

async function fetchWorkspaceData(id: string, uid: string): Promise<{ data: WorkspaceData | null; error: string | null }> {
  try {
    const workspace = await getWorkspace(id);
    if (!workspace || workspace.ownerUid !== uid) return { data: null, error: "not_found" };
    const [tasks, listing, requests] = await Promise.all([
      getTasks(id),
      getStartupById(id),
      listMyRequests(uid).then((r) => r.filter((x) => x.startupId === id)),
    ]);
    return { data: { workspace, tasks, listing, requests }, error: null };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    return { data: null, error: code === "permission-denied" ? "not_found" : "load_failed" };
  }
}

/** Loads a workspace, its tasks, its public listing (if any) and the owner's requests for it. */
export function useWorkspace(id: string, uid: string | undefined) {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!uid) return Promise.resolve();
    return fetchWorkspaceData(id, uid).then((r) => {
      setError(r.error);
      setData(r.data);
      setLoading(false);
    });
  }, [id, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    return load();
  }, [load]);

  return { data, setData, error, loading, reload };
}
