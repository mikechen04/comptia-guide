import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: `The terms for using ${site.name}.`,
};

const sections = [
  {
    title: "Using the site",
    body: (
      <p>
        {site.name} is a free study site. You can use it with or without an account. By using it, you agree to these
        terms.
      </p>
    ),
  },
  {
    title: "Your account",
    body: (
      <p>
        Use an email address that belongs to you, and keep your password private. The{" "}
        <Link href="/privacy">privacy policy</Link> says what is saved.
      </p>
    ),
  },
  {
    title: "Fair use",
    body: (
      <p>
        Don&apos;t try to break the site, overload it, or get into someone else&apos;s account. Don&apos;t fake your
        XP, pretend to be someone else, or use an offensive name or picture. Accounts used that way can be hidden from the
        leaderboard or removed.
      </p>
    ),
  },
  {
    title: "Study content",
    body: (
      <>
        <p>
          The lessons, quizzes and mock exams are written for this site and aren&apos;t real exam questions. They can contain
          mistakes, so check anything important against CompTIA&apos;s official exam objectives. Using this site
          doesn&apos;t guarantee that you&apos;ll pass an exam.
        </p>
        <p>
          The videos belong to Professor Messer. The <Link href="/legal">legal page</Link> has more about who owns what.
        </p>
      </>
    ),
  },
  {
    title: "No guarantees",
    body: (
      <p>
        The site is provided as it is. It may change, lose data or go offline, and as far as the law allows, the person
        who runs it isn&apos;t responsible for losses from using it.
      </p>
    ),
  },
  {
    title: "Changes",
    body: <p>These terms may change. The date at the top shows the last update.</p>,
  },
];

export default function TermsPage() {
  return <TextPage title="Terms of service" updated="December 28, 2026" sections={sections} />;
}
