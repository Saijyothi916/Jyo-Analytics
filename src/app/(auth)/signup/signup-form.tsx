"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { FormAlert, PasswordInput } from "../auth-form-bits";
import { signUpAction, type AuthState } from "../actions";
import { ResendConfirmation } from "../resend-confirmation";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.message) {
    return (
      <div className="rounded-2xl border bg-surface p-6 text-center" data-testid="signup-success">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-success-soft text-success"><MailCheck className="size-6" aria-hidden /></div>
        <h2 className="mt-4 font-display text-lg font-semibold">Account created</h2>
        <p role="status" className="mt-2 text-sm text-muted-foreground">{state.message}</p>
        <p className="mt-3 text-xs text-muted-foreground">Can&apos;t find it? Check your spam or promotions folder.</p>
        <ResendConfirmation email={state.values?.email ?? ""} label="Didn't get it? Send the email again" />
        <p className="mt-4 text-sm">
          Already confirmed? <Link prefetch={false} href="/login" className="font-medium text-primary hover:underline">Log in</Link>
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <Field label="Your name" htmlFor="fullName" error={fe.fullName?.[0]}>
        <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} aria-invalid={!!fe.fullName} />
      </Field>
      <Field label="Email" htmlFor="email" error={fe.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={!!fe.email} />
      </Field>
      <Field label="Create password" htmlFor="password" error={fe.password?.[0]} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required aria-invalid={!!fe.password} />
      </Field>
      <Field label="Confirm password" htmlFor="confirmPassword" error={fe.confirmPassword?.[0]} hint="Type the same password again.">
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required aria-invalid={!!fe.confirmPassword} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Create account</Button>
      <p className="text-center text-xs text-muted-foreground">Free to use. No credit card needed.</p>
    </form>
  );
}
