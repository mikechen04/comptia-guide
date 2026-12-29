import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookies",
  description: `What ${site.name} saves in your browser.`,
};

const sections = [
  {
    title: "The short version",
    body: (
      <p>
        {site.name} doesn&apos;t set any cookies of its own, and it has no ads or analytics. It uses your browser&apos;s
        local storage, which works like a small notebook the site keeps on your device.
      </p>
    ),
  },
  {
    title: "What the site saves in your browser",
    body: (
      <ul>
        <li>Your progress, quiz and mock exam answers, and Watch or Read choice, so you can pick up where you left off.</li>
        <li>A mock exam you&apos;re in the middle of, until you finish it.</li>
        <li>Your light or dark setting, if you change it.</li>
        <li>Your sign-in, if you have an account, so you stay signed in. Signing out removes it.</li>
      </ul>
    ),
  },
  {
    title: "Cookies from other services",
    body: (
      <ul>
        <li>
          YouTube plays the lesson videos. The site uses YouTube&apos;s privacy-enhanced player, but YouTube may still
          save cookies or similar data, mainly once you play a video. The Read tab has no videos.
        </li>
        <li>Google uses its own cookies on its sign-in page, if you choose to sign in with Google.</li>
        <li>Supabase, which runs accounts, may set a short-lived security cookie that helps block bots.</li>
      </ul>
    ),
  },
  {
    title: "Removing it",
    body: (
      <p>
        You can clear cookies and site data in your browser&apos;s settings. If you don&apos;t have an account, that also
        erases your progress. To erase only your progress, use the button on your{" "}
        <Link href="/dashboard">dashboard</Link>. The <Link href="/privacy">privacy policy</Link> covers what is saved
        outside your browser.
      </p>
    ),
  },
];

export default function CookiesPage() {
  return <TextPage title="Cookies" updated="December 28, 2026" sections={sections} />;
}
