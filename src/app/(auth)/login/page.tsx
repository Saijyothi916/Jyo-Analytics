import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const notice = sp.signedOut ? "You have been signed out. See you soon." : undefined;
  return (
    <>
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">Let&apos;s take one small step today.</p>
      <div className="mt-8">
        <LoginForm next={sp.next} notice={notice} error={sp.error} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Jyo Analytics?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">Start your comeback</Link>
      </p>
    </>
  );
}
