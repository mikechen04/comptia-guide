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

const legalPages = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/legal", label: "Legal" },
];

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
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
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold">
              <Logo className="size-7" />
              <span className="sr-only sm:not-sr-only">{site.name}</span>
            </Link>
            <nav aria-label="Main" className="flex items-center gap-2.5 whitespace-nowrap text-sm sm:gap-5 sm:text-base">
              <Link href="/dashboard" className="py-2.5 text-muted hover:text-ink">
                Dashboard
              </Link>
              <Link href="/mock-exams" className="py-2.5 text-muted hover:text-ink">
                Mock Exams
              </Link>
              <Link href="/leaderboard" className="py-2.5 text-muted hover:text-ink">
                Leaderboard
              </Link>
              <AccountLink />
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-5 py-14 outline-none sm:py-20">
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm text-muted">
            <p>Not affiliated with CompTIA or Professor Messer.</p>
            <nav aria-label="Legal" className="flex gap-5">
              {legalPages.map((page) => (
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
