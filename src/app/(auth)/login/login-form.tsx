"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { FormAlert, PasswordInput } from "../auth-form-bits";
import { signInAction, type AuthState } from "../actions";
import { ResendConfirmation } from "../resend-confirmation";

export function LoginForm({ next, notice, error: initialError }: { next?: string; notice?: string; error?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signInAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <>
    <form action={action} className="space-y-4" noValidate>
      {notice && !state.error && <FormAlert kind="success">{notice}</FormAlert>}
      {(state.error || (initialError && !state.values)) && <FormAlert kind="error">{state.error ?? initialError}</FormAlert>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" htmlFor="email" error={fe.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={!!fe.email} aria-describedby={fe.email ? "email-error" : undefined} />
      </Field>
      <Field label="Password" htmlFor="password" error={fe.password?.[0]}>
        <PasswordInput id="password" name="password" autoComplete="current-password" required aria-invalid={!!fe.password} aria-describedby={fe.password ? "password-error" : undefined} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Log in</Button>
    </form>
    {state.error?.includes("confirm your email") && state.values?.email && (
      <ResendConfirmation email={state.values.email} />
    )}
    </>
  );
}
