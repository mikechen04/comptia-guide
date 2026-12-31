import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What ${site.name} saves about you, and what it's used for.`,
};

// Keep this page true. Update it, and its date, when the site starts saving or sharing something new.
const sections = [
  {
    title: "Without an account",
    body: (
      <p>
        Your lesson progress, quiz and mock exam answers, and light or dark setting are saved in your own browser. They aren&apos;t sent
        to this site. Clearing your browser&apos;s data for this site removes them. The{" "}
        <Link href="/cookies">cookies page</Link> has the details.
      </p>
    ),
  },
  {
    title: "With an account",
    body: (
      <>
        <p>If you make an account, these are saved so your progress works on every device:</p>
        <ul>
          <li>Your email address.</li>
          <li>Your password, if you made one. It&apos;s stored scrambled (hashed), so it can&apos;t be read back.</li>
          <li>Your progress: finished lessons, ticked tasks and lab steps, quiz and mock exam answers and scores, and the last lesson you opened.</li>
          <li>Your profile, if you make one: display name, picture and whether you&apos;re on the leaderboard.</li>
          <li>Sign-in records, such as the time, IP address and browser, which help keep accounts secure.</li>
        </ul>
        <p>
          Progress you made in this browser before signing in moves to your account. Other people can&apos;t see your data
          unless you join the leaderboard. The person who runs this site can see it, except your password.
        </p>
      </>
    ),
  },
  {
    title: "If you join the leaderboard",
    body: (
      <>
        <p>
          The leaderboard is off until you turn it on in your account. While it&apos;s on, anyone who visits the site can
          see your display name, picture, level and XP. Your email, quiz answers and lesson history aren&apos;t shown.
        </p>
        <p>
          You can leave at any time by turning it off. Pictures are shrunk in your browser before they&apos;re saved,
          which also removes hidden details such as where a photo was taken.
        </p>
      </>
    ),
  },
  {
    title: "If you sign in with Google",
    body: (
      <>
        <p>
          Google shares your name, email address, profile picture and Google account ID. They&apos;re stored with your
          account and used only to sign you in and show which account you&apos;re using.
        </p>
        <p>
          This site never sees your Google password, and it doesn&apos;t ask for your Gmail, Drive, contacts or anything
          else in your Google account. You can remove its access at any time in your{" "}
          <a href="https://myaccount.google.com/connections">Google account settings</a>.
        </p>
      </>
    ),
  },
  {
    title: "If you report a mistake or send a suggestion",
    body: (
      <>
        <p>
          Your message is saved with the time, the page you sent it from and, for a quiz question, which question. If
          you&apos;re signed in, it&apos;s also linked to your account. Without an account, no name or email is saved
          with it.
        </p>
        <p>Only the person who runs this site can read these messages. They&apos;re used to fix and improve the site.</p>
      </>
    ),
  },
  {
    title: "Who else handles data",
    body: (
      <>
        <p>Your data isn&apos;t sold, and this site has no ads or tracking of its own. It relies on these services:</p>
        <ul>
          <li>
            <a href="https://supabase.com/privacy">Supabase</a> stores accounts, progress and messages, in the United States.
          </li>
          <li>
            <a href="https://vercel.com/legal/privacy-policy">Vercel</a> hosts the site. Like most hosts, it gets your IP
            address and browser details when you visit.
          </li>
          <li>
            <a href="https://policies.google.com/privacy">Gmail</a>, part of Google, delivers password reset emails. It
            gets your email address if you ask for one.
          </li>
          <li>
            <a href="https://policies.google.com/privacy">YouTube</a>, part of Google, plays the lesson videos. It gets
            your IP address and browser details when a video loads, and may set cookies when you play one. The Read tab
            has no videos.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Deleting your data",
    body: (
      <>
        <p>
          <strong>To erase your progress,</strong> use &ldquo;Erase all progress&rdquo; on your{" "}
          <Link href="/dashboard">dashboard</Link>. It removes finished lessons, ticked tasks and lab steps, and quiz, exam and practice results.
          If you&apos;re signed in, it clears them from your account, and your other devices drop their copies the next
          time they connect. Your account and profile stay.
        </p>
        <p>
          <strong>To delete your account,</strong> use &ldquo;Delete account&rdquo; on your{" "}
          <Link href="/login">account page</Link>. It deletes your email, password, sign-ins, progress, profile,
          picture, and the reports and suggestions you sent while signed in right away, and takes you off the leaderboard. Another browser you were signed in on may keep its own
          copy of your progress until you clear its data for this site.
        </p>
        <p>
          Neither can be undone. Account data is kept until you delete it. Reports and
          suggestions sent without an account are kept until they&apos;re no longer needed. Supabase and Vercel may keep security logs and
          backups for a limited time after that.
        </p>
        {site.contactUrl && (
          <p>
            To ask about your data, <a href={site.contactUrl}>get in touch</a>.
          </p>
        )}
      </>
    ),
  },
];

export default function PrivacyPage() {
  return <TextPage title="Privacy policy" updated="December 29, 2026" sections={sections} />;
}
