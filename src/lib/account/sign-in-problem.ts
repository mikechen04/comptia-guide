const cannotEmail = "This site can't send confirmation emails yet, so new accounts aren't working. Your progress is still saved in this browser.";

/** Supabase's error codes, in words a visitor can act on. */
const messages: Record<string, string> = {
  invalid_credentials: "That email and password don't match an account. Check both, or create an account.",
  user_already_exists: "There's already an account with that email. Sign in instead.",
  email_exists: "There's already an account with that email. Sign in instead.",
  email_not_confirmed: "Confirm your email first. Look for a link in your inbox.",
  email_address_invalid: "That email address doesn't look right.",
  email_address_not_authorized: cannotEmail,
  over_email_send_rate_limit: cannotEmail,
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  signup_disabled: "New accounts are turned off on this site right now.",
  email_provider_disabled: "Email sign-in is turned off on this site right now.",
};

export function signInProblem(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (code && messages[code]) return messages[code];
  return message ? `That didn't work: ${message}` : "That didn't work. Try again.";
}
