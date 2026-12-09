import "server-only";
import { createHash } from "node:crypto";

// The owner's email, stored only as a SHA-256 fingerprint (not in plain text).
// While no administrator exists, the owner's account becomes the first admin
// the next time they log in. OWNER_EMAIL_SHA256 can override it (tests).
const DEFAULT_OWNER_SHA256 = "3adfe01a8926670e3ee15d62b60ab4171005909d97ce5c013bf84cca6a567015";

export function isOwnerEmail(email: string | null | undefined) {
  if (!email) return false;
  const expected = process.env.OWNER_EMAIL_SHA256 || DEFAULT_OWNER_SHA256;
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex") === expected;
}
