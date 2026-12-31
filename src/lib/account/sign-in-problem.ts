/** Supabase's error codes, in words a visitor can act on. */
const messages: Record<string, string> = {
  invalid_credentials: "That email and password don't match an account. Check both, or create an account.",
  user_already_exists: "There's already an account with that email. Sign in instead.",
  email_exists: "There's already an account with that email. Sign in instead.",
  email_not_confirmed: "Confirm your email first. Look for a link in your inbox.",
  email_address_invalid: "That email address doesn't look right.",
  email_address_not_authorized: "This site can't send email to that address yet. Your progress is still saved in this browser.",
  over_email_send_rate_limit: "Too many emails were asked for. Wait a few minutes, then try again.",
  otp_expired: "This link has expired or was already used. Ask for a new one.",
  same_password: "That's already your password, and you're signed in. To change it, enter a different one.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  signup_disabled: "New accounts are turned off on this site right now.",
  email_provider_disabled: "Email sign-in is turned off on this site right now.",
};

export function signInProblem(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (code && messages[code]) return messages[code];
  return message ? `That didn't work: ${message}` : "That didn't work. Try again.";
}
