import type { Metadata } from "next";
import { FinishSignIn } from "@/components/finish-sign-in";

export const metadata: Metadata = { title: "Signing in", robots: { index: false } };

export default function CallbackPage() {
  return <FinishSignIn />;
}
