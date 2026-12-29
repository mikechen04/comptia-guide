import type { Metadata } from "next";
import { SignIn } from "@/components/sign-in";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function LoginPage() {
  return <SignIn />;
}
