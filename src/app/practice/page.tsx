import type { Metadata } from "next";
import Link from "next/link";
import { Practice } from "@/components/practice";
import { getCerts } from "@/lib/content/load";
import { loadAnswerKeys } from "@/lib/content/practice";

export const metadata: Metadata = {
  title: "Practice missed questions",
  robots: { index: false },
  description: "Go over the quiz and mock exam questions you got wrong until you get each one right.",
};

export default function PracticePage() {
  return (
    <>
      <Link href="/dashboard" className="text-sm text-accent underline underline-offset-4">
        Dashboard
      </Link>
      <h1 className="mt-4 text-4xl font-bold tracking-tight">Practice missed questions</h1>
      <Practice keys={getCerts().flatMap(loadAnswerKeys)} />
    </>
  );
}
