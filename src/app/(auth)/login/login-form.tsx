"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { friendlyAuthError } from "@/lib/auth-messages";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { fieldErrors, loginSchema, safeNext } from "@/lib/validation";
import { FormAlert, PasswordInput } from "../auth-form-bits";
import { confirmLegacyAccountAction, signInAction, type AuthState } from "../actions";
import { ResendConfirmation } from "../resend-confirmation";

type Props = {
  next?: string;
  notice?: string;
  error?: string;
  /** Public Supabase URL + publishable key. Without them the form falls back to the server action. */
  supabase?: { url: string; key: string };
};

export function LoginForm({ next, notice, error: initialError, supabase }: Props) {
  // Server action: used only when JavaScript is unavailable (progressive enhancement).
  const [serverState, serverAction, serverPending] = useActionState<AuthState, FormData>(signInAction, {});
  const [clientState, setClientState] = useState<AuthState>({});
  const [clientPending, setClientPending] = useState(false);
  const state = clientState.error || clientState.fieldErrors || clientState.values ? clientState : serverState;
  const pending = serverPending || clientPending;
  const fe = state.fieldErrors ?? {};

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (!supabase) return; // let the server action handle it
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const raw = { email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "") };
    const values = { email: raw.email };
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      setClientState({ fieldErrors: fieldErrors(parsed.error), values });
      return;
    }
    setClientPending(true);
    try {
      // Signing in from the browser: Supabase applies its login limit per person, not per server.
      const client = createBrowserSupabase(supabase.url, supabase.key);
      let { error } = await client.auth.signInWithPassword(parsed.data);
      if (error && /email not confirmed/i.test(error.message) && (await confirmLegacyAccountAction(parsed.data.email))) {
        ({ error } = await client.auth.signInWithPassword(parsed.data));
      }
      if (error) {
        setClientState({ error: friendlyAuthError(error.message), values });
        setClientPending(false);
        return;
      }
      // Full page load so the server sees the new session cookies.
      window.location.assign(safeNext(next, "/dashboard"));
    } catch (err) {
      setClientState({ error: friendlyAuthError(err instanceof Error ? err.message : ""), values });
      setClientPending(false);
    }
  }

  return (
    <>
      <form action={serverAction} onSubmit={onSubmit} className="space-y-4" noValidate>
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
          <Link prefetch={false} href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>Log in</Button>
      </form>
      {state.error?.includes("confirm your email") && state.values?.email && (
        <ResendConfirmation email={state.values.email} />
      )}
    </>
  );
}
