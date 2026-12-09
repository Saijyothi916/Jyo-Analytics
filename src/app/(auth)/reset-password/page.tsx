"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { FormAlert, PasswordInput } from "../auth-form-bits";
import { resetPasswordAction, type AuthState } from "../actions";

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <>
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <p className="mt-2 text-muted-foreground">Make it something you have not used before.</p>
      <form action={action} className="mt-8 space-y-4" noValidate>
        {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
        <Field label="New password" htmlFor="password" error={fe.password?.[0]} hint="At least 8 characters, with a letter and a number.">
          <PasswordInput id="password" name="password" autoComplete="new-password" required aria-invalid={!!fe.password} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" error={fe.confirm?.[0]}>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required aria-invalid={!!fe.confirm} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={pending}>Update password</Button>
      </form>
    </>
  );
}
