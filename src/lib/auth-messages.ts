// Friendly, non-technical messages for Supabase Auth errors.
// Shared by server actions and the browser login form.
export function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password do not match. Please try again.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the confirmation link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Try logging in instead.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("failed to fetch") || m.includes("network") || m.includes("load failed")) return "We couldn't reach the server. Check your internet connection and try again.";
  if (m.includes("same") && m.includes("password")) return "Your new password must be different from the old one.";
  if (m.includes("weak") || m.includes("password")) return "Please choose a stronger password.";
  return "Something went wrong. Please try again.";
}
