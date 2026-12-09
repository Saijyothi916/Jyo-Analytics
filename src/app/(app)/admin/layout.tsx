import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // non-admins are redirected server-side; RLS also blocks every admin write
  return (
    <>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Administrator</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Admin panel</h1>
      </div>
      <AdminNav />
      <div className="mt-6">{children}</div>
    </>
  );
}
