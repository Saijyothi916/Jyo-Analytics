"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { FormAlert } from "../auth-form-bits";
import { forgotPasswordAction, type AuthState } from "../actions";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(forgotPasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <>
      <Link prefetch={false} href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back to log in
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-muted-foreground">Enter your email and we will send you a secure link.</p>
      <form action={action} className="mt-8 space-y-4" noValidate>
        {state.message && <FormAlert kind="success">{state.message}</FormAlert>}
        {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
        <Field label="Email" htmlFor="email" error={fe.email?.[0]}>
          <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={!!fe.email} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>Send reset link</Button>
      </form>
    </>
  );
}
