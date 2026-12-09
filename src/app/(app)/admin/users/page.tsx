import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UsersTable, type AdminUser } from "./users-table";

export const metadata: Metadata = { title: "Admin · Users" };

export default async function AdminUsersPage() {
  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users");
  return (
    <Card>
      <CardHeader><CardTitle>Users</CardTitle><CardDescription>{error ? "Could not load users." : `${data?.length ?? 0} registered users`}</CardDescription></CardHeader>
      <CardContent><UsersTable users={(data ?? []) as AdminUser[]} currentUserId={user.id} /></CardContent>
    </Card>
  );
}
