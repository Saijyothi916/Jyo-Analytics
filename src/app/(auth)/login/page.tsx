import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const notice = sp.created
    ? "Your account has been created. Please log in to start your comeback."
    : sp.signedOut
      ? "You have been signed out. See you soon."
      : undefined;
  const setupError =
    sp.setup || !isSupabaseConfigured()
      ? "Jyo Analytics is still being connected to its database. Sign-in will be available shortly."
      : undefined;
  return (
    <>
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">Let&apos;s take one small step today.</p>
      <div className="mt-8">
        <LoginForm next={sp.next} notice={notice} error={setupError ?? sp.error} supabase={isSupabaseConfigured() ? getSupabaseEnv() : undefined} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Jyo Analytics?{" "}
        <Link prefetch={false} href="/signup" className="font-medium text-primary hover:underline">Start your comeback</Link>
      </p>
    </>
  );
}
