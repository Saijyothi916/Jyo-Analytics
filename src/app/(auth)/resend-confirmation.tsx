"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "./auth-form-bits";
import { resendConfirmationAction, type AuthState } from "./actions";

/** "Didn't get the email?" — sends the confirmation email again. */
export function ResendConfirmation({ email, label = "Resend confirmation email" }: { email: string; label?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(resendConfirmationAction, {});
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="email" value={email} />
      {state.message && <FormAlert kind="success">{state.message}</FormAlert>}
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      <Button type="submit" variant="outline" className="w-full" loading={pending}>{label}</Button>
    </form>
  );
}
