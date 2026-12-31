import { expect, it } from "vitest";
import { signInProblem } from "@/lib/account/sign-in-problem";

it("explains known problems, and falls back to Supabase's own words", () => {
  expect(signInProblem({ code: "invalid_credentials", message: "Invalid login credentials" })).toMatch(/don't match/);
  expect(signInProblem({ code: "user_already_exists" })).toMatch(/Sign in instead/);
  expect(signInProblem({ code: "weak_password", message: "Password is too weak" })).toBe("That didn't work: Password is too weak");
  expect(signInProblem({ code: "otp_expired" })).toMatch(/Ask for a new one/);
  expect(signInProblem(undefined)).toBe("That didn't work. Try again.");
});
