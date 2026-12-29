import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legal",
  description: `Who ${site.name} is and isn't connected to.`,
};

const sections = [
  {
    title: "Not affiliated",
    body: (
      <p>
        {site.name} is an unofficial study site. It isn&apos;t affiliated with, sponsored by or approved by CompTIA or
        Professor Messer.
      </p>
    ),
  },
  {
    title: "Trademarks",
    body: (
      <p>
        CompTIA and A+ are trademarks of CompTIA. Other product and company names belong to their owners. They&apos;re
        used here only to say what a lesson or exam is about.
      </p>
    ),
  },
  {
    title: "Lessons, quizzes and mock exams",
    body: (
      <p>
        The lessons, quizzes and mock exams are written for this site. They aren&apos;t real exam questions and aren&apos;t official
        CompTIA material. They can contain mistakes, so check anything important against CompTIA&apos;s official exam
        objectives.
      </p>
    ),
  },
  {
    title: "Videos",
    body: (
      <p>
        The videos belong to Professor Messer and play from YouTube. This site doesn&apos;t host copies of them. The full
        course is at <a href="https://www.professormesser.com/">professormesser.com</a>.
      </p>
    ),
  },
  {
    title: "Other pages",
    body: (
      <ul>
        <li>
          <Link href="/terms">Terms of service</Link>
        </li>
        <li>
          <Link href="/privacy">Privacy policy</Link>
        </li>
        <li>
          <Link href="/cookies">Cookies</Link>
        </li>
      </ul>
    ),
  },
];

export default function LegalPage() {
  return <TextPage title="Legal" updated="December 28, 2026" sections={sections} />;
}
