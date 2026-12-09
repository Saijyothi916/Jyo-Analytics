import { AppShell } from "@/components/app/app-shell";
import { Reminders } from "@/components/app/reminders";
import { getToday, requireProfile } from "@/lib/auth";
import { getQuoteOfTheDay } from "@/lib/data/content";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireProfile();
  const quote = profile.notifications_enabled ? await getQuoteOfTheDay(await getToday()) : null;
  return (
    <AppShell name={profile.full_name} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      {children}
      <Reminders enabled={profile.notifications_enabled} reminderTime={profile.reminder_time} quote={quote?.text ?? null} />
    </AppShell>
  );
}
