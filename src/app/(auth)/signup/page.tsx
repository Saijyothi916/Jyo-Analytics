import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Start your comeback" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Start your comeback</h1>
      <p className="mt-2 text-muted-foreground">Starting again is a strength. Create your free account.</p>
      <div className="mt-8"><SignupForm /></div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account? <Link prefetch={false} href="/login" className="font-medium text-primary hover:underline">Log in</Link>
      </p>
    </>
  );
}
