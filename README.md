# CompTIA Guide

A study site for CompTIA certifications. Pick a cert, work through its lessons in order, and track your progress. It covers every exam objective of A+ Core 1 (220-1201) and A+ Core 2 (220-1202), 79 lessons in total.

Each lesson has three parts: watch or read, a quiz (80% to pass), and a short hands-on task.

Not affiliated with CompTIA or Professor Messer.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

That's all. Without an account setup, the site runs in guest mode and saves progress in the browser.

| Command | What it does |
|---|---|
| `npm run check` | Lint, type check, tests and build, one after another |
| `npm test` | Tests only |
| `npm run build` then `npm start` | Runs the production version |

## Set up accounts (Supabase)

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor**, paste in `supabase/migrations/20261228000000_progress.sql`, and run it. This makes the tables and their Row Level Security rules.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never use a secret or `service_role` key here.
4. Under **Authentication > URL Configuration**, add `http://localhost:3000/auth/callback` to the redirect URLs.
5. Restart `npm run dev`. "Sign in" now shows in the header.

**Google sign-in**

1. In the [Google Auth Platform console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application**.
2. Add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` as an authorized redirect URI.
3. In Supabase, open **Authentication > Sign In / Providers > Google**, turn it on, and paste in the client ID and secret.

**Email sign-in** sends a link instead of asking for a password. Supabase's built-in email only sends to members of your Supabase team, about 2 messages an hour. For real users, [connect an email service](https://supabase.com/docs/guides/auth/auth-smtp).

## Deploy (Vercel)

1. Import the repo at [vercel.com/new](https://vercel.com/new). The default settings work.
2. Add the two variables from `.env.example` under **Environment Variables**, then deploy. They're built into the site, so redeploy after changing them.
3. In Supabase, set **Site URL** to your Vercel address, and add `https://YOUR-SITE/auth/callback` to the redirect URLs.

## Add content

No code changes needed. The site finds content by looking at folders, and the build stops with a clear message if a file is wrong.

**A lesson** is a folder in `content/<cert>/`. The folder name becomes the URL.

- `lesson.mdx`: details at the top, then the written lesson. Set `order` to place it in the list, and list one or more `videos`. Use `<Note title="...">` for a callout.
- `quiz.json`: 5 to 8 questions. Every option needs an explanation.
- `task.json`: one of `match`, `order`, `fill-in` or `checklist`.

**A cert** is a folder in `content/` with a `cert.json` that lists its exam domains and weights. A lesson joins a domain through its objective number, so `"2.1"` goes in domain 2.

**Lesson status**

| Status | Meaning |
|---|---|
| `planned` | Listed as "Coming soon". Has no page, quiz or task yet |
| `needs-review` | Live, with a notice that nobody has checked it |
| `reviewed` | You checked it. The notice goes away |

**Rules**

- Write everything yourself, based on the official CompTIA objectives. Don't copy from Professor Messer or use real exam questions.
- Only use a YouTube ID you've confirmed on the official channel. Otherwise set `youtubeId: "TODO"`.
- Don't rename a lesson folder or change question ids after people have used them. Saved progress refers to both.

## How it works

- `src/app/`: pages. All of them are built ahead of time, so they load fast. `src/app/quizzes/` serves question text to the dashboard only when someone opens it.
- `src/lib/content/`: finds and checks the content files with Zod.
- `src/lib/progress/`: progress rules, merging, and saving in the browser.
- `src/lib/account/`: sign-in, and syncing with Supabase.
- `supabase/migrations/`: tables and security rules.

Progress is always saved in the browser first. When you sign in, guest progress moves into your account and the two are merged. Finished work is never undone, and the earliest completion date wins. The database enforces that too.
