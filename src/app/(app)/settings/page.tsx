import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { PageHeader } from "@/components/app/page-header";
import { SettingsForms } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, profile } = await requireProfile();
  return (
    <>
      <PageHeader title="Settings" description="Your profile, learning preferences, appearance and account." />
      <SettingsForms profile={profile} email={user.email ?? ""} />
    </>
  );
}
