import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Link from "next/link";
import { AccountLink } from "@/components/account-link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  // Next.js has no size data for this font, so it can't build a matching fallback.
  adjustFontFallback: false,
});

const footerPages = [
  { href: "/suggestions", label: "Suggestions" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/legal", label: "Legal" },
];

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: Free CompTIA A+ lessons and mock exams`, template: `%s | ${site.name}` },
  description: site.description,
  // "./" means "this page at the main address", so search engines treat other addresses as copies of it.
  alternates: { canonical: "./" },
  // Proves to Google Search Console who owns the site. It's public, and removing it undoes the proof.
  verification: { google: "Dy9pdEB2nwNKCH1Ec04IZBSAFiJ2z0Rolq3g9Wq8Ge0" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The theme script changes <html> before React loads, which React would otherwise warn about.
    <html lang="en" className={atkinson.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-page font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <header className="border-b border-line">
          {/* On phones, the page links get a row of their own. */}
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 px-5 pt-2 whitespace-nowrap sm:h-16 sm:flex-nowrap sm:gap-x-5 sm:pt-0">
            <Link href="/" className="mr-auto flex items-center gap-2.5 text-lg font-semibold">
              <Logo className="size-7" />
              {site.name}
            </Link>
            <nav aria-label="Main" className="order-last flex w-full flex-wrap gap-x-3 text-sm sm:order-none sm:w-auto sm:flex-nowrap sm:gap-5 sm:text-base">
              <Link href="/dashboard" className="py-2.5 text-muted hover:text-ink">
                Dashboard
              </Link>
              <Link href="/roadmap" className="py-2.5 text-muted hover:text-ink">
                Roadmap
              </Link>
              <Link href="/mock-exams" className="py-2.5 text-muted hover:text-ink">
                Mock Exams
              </Link>
              <Link href="/leaderboard" className="py-2.5 text-muted hover:text-ink">
                Leaderboard
              </Link>
            </nav>
            <AccountLink />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-5 py-14 outline-none sm:py-20">
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm text-muted">
            <p>Not affiliated with CompTIA or Professor Messer.</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
              {footerPages.map((page) => (
                <Link key={page.href} href={page.href} className="py-2.5 hover:text-ink">
                  {page.label}
                </Link>
              ))}
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
