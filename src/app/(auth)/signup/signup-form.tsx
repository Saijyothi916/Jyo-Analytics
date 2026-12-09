"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { FormAlert, PasswordInput } from "../auth-form-bits";
import { signUpAction, type AuthState } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.message) {
    return (
      <div className="rounded-2xl border bg-surface p-6 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-lavender text-lavender-foreground"><MailCheck className="size-6" aria-hidden /></div>
        <p role="status" className="mt-4 text-sm">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      <Field label="Your name" htmlFor="fullName" error={fe.fullName?.[0]}>
        <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} aria-invalid={!!fe.fullName} />
      </Field>
      <Field label="Email" htmlFor="email" error={fe.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={!!fe.email} />
      </Field>
      <Field label="Password" htmlFor="password" error={fe.password?.[0]} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required aria-invalid={!!fe.password} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Create my account</Button>
      <p className="text-center text-xs text-muted-foreground">Free to use. No credit card needed.</p>
    </form>
  );
}
