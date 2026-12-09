"use client";

import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { CAREER_STATUS_LABELS } from "@/lib/constants";
import type { AppRole, CareerStatus } from "@/lib/types";
import { setUserRole } from "../actions";

export type AdminUser = {
  id: string; email: string; full_name: string; role: AppRole; career_status: CareerStatus | null; career_domain: string | null;
  onboarded: boolean; created_at: string; last_sign_in_at: string | null; task_count: number;
};

export function UsersTable({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const [q, setQ] = useState("");
  const [, start] = useTransition();
  const n = q.trim().toLowerCase();
  const shown = users.filter((u) => !n || `${u.email} ${u.full_name} ${u.career_domain ?? ""}`.toLowerCase().includes(n));
  return (
    <>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label className="sr-only" htmlFor="u-search">Search users</label>
        <Input id="u-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or domain" className="pl-10" />
      </div>
      <div className="-mx-5 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-3 py-2 font-medium">User</th><th className="px-3 py-2 font-medium">Status</th><th className="px-3 py-2 font-medium">Domain</th><th className="px-3 py-2 font-medium">Tasks</th><th className="px-3 py-2 font-medium">Joined</th><th className="px-3 py-2 font-medium">Role</th></tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-3"><p className="font-medium">{u.full_name || "—"}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                <td className="px-3 py-3">{u.onboarded ? <span>{u.career_status ? CAREER_STATUS_LABELS[u.career_status] : "—"}</span> : <Badge tone="warning">Not onboarded</Badge>}</td>
                <td className="px-3 py-3">{u.career_domain ?? "—"}</td>
                <td className="px-3 py-3 tabular-nums">{u.task_count}</td>
                <td className="px-3 py-3 text-muted-foreground">{u.created_at.slice(0, 10)}</td>
                <td className="px-3 py-3">
                  {u.id === currentUserId ? (
                    <Badge tone="lavender">Admin (you)</Badge>
                  ) : (
                    <>
                      <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.email}</label>
                      <Select id={`role-${u.id}`} defaultValue={u.role} className="h-9 w-28 text-sm"
                        onChange={(e) => { const role = e.target.value as AppRole; start(async () => { const r = await setUserRole(u.id, role); if (r.ok) toast.success(r.message ?? "Saved"); else toast.error(r.error); }); }}>
                        <option value="user">User</option><option value="admin">Admin</option>
                      </Select>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
