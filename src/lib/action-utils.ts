import "server-only";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";

export function fail(error: string, fieldErrors?: Record<string, string[] | undefined>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/** Converts a database error into a safe, user-facing message (details are not leaked). */
export function dbFail(error: { code?: string; message?: string } | null, fallback = "Something went wrong. Please try again."): ActionResult<never> {
  if (error?.code === "23505") return fail("That already exists.");
  if (error?.code === "42501") return fail("You do not have permission to do that.");
  if (error?.code === "23514") return fail("Some values are outside the allowed range.");
  return fail(fallback);
}

export function revalidateApp(...paths: string[]) {
  for (const p of paths) revalidatePath(p);
}
