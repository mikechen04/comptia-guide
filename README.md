# ITFastPass

**Study for the CompTIA A+ one short lesson at a time.** Pick an exam, follow the lessons in order, and see how far you've come.

### [Start studying at itfastpass.vercel.app](https://itfastpass.vercel.app/)

It's free, and you don't need an account.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/roadmap-dark.png">
  <img src="docs/roadmap-light.png" alt="The A+ Core 1 page, with lessons grouped by exam domain and one of them checked off">
</picture>

## What's covered

| Exam | Code | Lessons | Topics |
|---|---|---|---|
| **A+ Core 1** | 220-1201 | 36 | Mobile devices, networking, hardware, cloud, troubleshooting |
| **A+ Core 2** | 220-1202 | 43 | Operating systems, security, software troubleshooting, operational procedures |

Every exam objective has at least one lesson, tagged with its objective number. To earn the A+, you need to pass both exams.

## How a lesson works

1. **Learn.** Read a short lesson in plain English, or watch Professor Messer's videos on the topic.
2. **Take the quiz.** You need 80% to pass, and you can retry as often as you like. Every answer explains why it's right or wrong.
3. **Try it.** Finish a quick hands-on task, such as matching ports or putting repair steps in order.

Finish the quiz and the task, and the lesson checks itself off.

## Finish a section with a bigger quiz

Each section ends with a **section quiz**: 20 to 25 new questions that cover every lesson in it. You need 80% to pass. Afterward, you see which lessons to go back to. It's optional, so you can move on without it.

## Take a mock exam

When you're ready, try a full practice exam under **Mock Exams**. There are four for Core 1 and four for Core 2, each with 90 questions and a 90-minute timer. The fourth is harder than the others.

- **Built like the real thing.** The topic mix and passing score match CompTIA's, with multiple choice, "choose two", matching and ordering questions.
- **Skip, flag and come back.** Check every question before you finish.
- **See what to study next.** You get a score for each exam domain, an explanation for every question, and links to the lessons behind the ones you missed.

The score out of 900 is an estimate, because CompTIA doesn't publish how it works out the real one.

## Follow the roadmap to a job

The **Roadmap** goes from zero to ready for an entry-level IT job, in six stages: Core 1, Core 2, Active Directory, Microsoft 365, ticketing, and a portfolio project. Nothing is locked, so start anywhere.

It adds 16 **hands-on labs** that you do on your own computer. You build a small company network in virtual machines, fix it when it breaks, and publish your work on GitHub.

- **Free to do.** No lab needs a credit card. Each one says how much memory, disk space and time it takes.
- **Safe for your home network.** The company network runs on a private one of its own.
- **Tick off steps as you go.** A lab is complete when every step is ticked. Labs don't earn XP.

The biggest labs need a PC with 16 GB of memory. The Windows ones don't run on Apple silicon Macs.

## Keep track of your progress

- **Pick up where you left off.** The dashboard shows your next lesson.
- **Practice your mistakes.** Questions you missed in any quiz or mock exam become a practice quiz. Each one comes back until you get it right.
- **Find your weak spots.** The dashboard shows your score in each exam domain and which one to study next.
- **Level up.** Lesson quizzes, section quizzes and tasks earn XP, which raises your level, title and picture frame. Levels are just for fun and never lock a lesson.
- **Join the leaderboard.** With an account, you can add a name and picture and choose to be listed. You're not on it unless you turn it on.
- **Speak up.** Report a mistake from any lesson or quiz question, or send an idea from the Suggestions page. No account needed.
- **Study anywhere.** It works on phones, and in light or dark mode.
- **Start over any time.** Erase your progress from the dashboard, or delete your account from the account page.

Your progress is saved in your browser, so clearing your browser data erases it. To keep it on all your devices, create an account with an email and password. If you forget the password, you can reset it by email.

## Good to know

- **Lessons and labs marked "Needs review"** haven't been checked by a person yet, so they may have mistakes. Compare them with the videos and the official CompTIA exam objectives.
- **The quiz and mock exam questions are original.** They're for practice and aren't real exam questions.

---

## For developers

Built with Next.js, TypeScript, Tailwind and Supabase. You need Node 22 or newer.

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

<details>
<summary><strong>Set up accounts (Supabase)</strong></summary>

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor**, and run each file in `supabase/migrations/`, oldest first. This makes the tables and their Row Level Security rules.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never use a secret or `service_role` key here.
4. Under **Authentication > Sign In / Providers > Email**, turn off **Confirm email**. New accounts then work right away. See below for what that means.
5. Restart `npm run dev`. "Sign in" now shows in the header.

**Why turn off "Confirm email"?** Supabase's built-in email only sends to members of your Supabase team, so other people would never get the confirmation link. With it off, nobody proves that they own the email they typed. Once password reset emails work, you can turn it back on.

**Password reset.** This needs an email service. Without your own domain, a Gmail account made just for the site is the simplest one, and it sends up to 500 emails a day.

1. On the new Gmail account, turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification), then make an [app password](https://myaccount.google.com/apppasswords).
2. In Supabase, open **Authentication > Emails > SMTP Settings** and turn on custom SMTP. Use host `smtp.gmail.com`, port `465`, the Gmail address as both sender and username, and the app password as the password.
3. Under **Authentication > Emails > Templates > Reset password**, replace the body with `supabase/templates/reset-password.html`. The default link only works in the browser that asked for it, and this one works on any device.
4. Check that **Site URL** under **Authentication > URL Configuration** is your site's address, because the link starts with it.

**Google sign-in.** The button appears by itself once this is done.

1. Under **Authentication > URL Configuration**, add `http://localhost:3000/auth/callback` to the redirect URLs.
2. In the [Google Auth Platform console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application**.
3. Add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` as an authorized redirect URI.
4. In Supabase, open **Authentication > Sign In / Providers > Google**, turn it on, and paste in the client ID and secret.

</details>

<details>
<summary><strong>Deploy (Vercel)</strong></summary>

1. Import the repo at [vercel.com/new](https://vercel.com/new). The default settings work.
2. Add the two variables from `.env.example` under **Environment Variables**, then deploy. They're built into the site, so redeploy after changing them.
3. In Supabase, set **Site URL** to your Vercel address, and add `https://YOUR-SITE/auth/callback` to the redirect URLs.

</details>

<details>
<summary><strong>Add a lesson, mock exam or cert</strong></summary>

No code changes needed. The site finds content by looking at folders, and the build stops with a clear message if a file is wrong.

**A lesson** is a folder in `content/<cert>/`. The folder name becomes the URL.

- `lesson.mdx`: details at the top, then the written lesson. Set `order` to place it in the list, and list one or more `videos`. Use `<Note title="...">` for a callout.
- `quiz.json`: 5 to 8 questions. Every option needs an explanation.
- `task.json`: one of `match`, `order`, `fill-in` or `checklist`.

**A cert** is a folder in `content/` with a `cert.json` that lists its exam domains and weights. A lesson joins a domain through its objective number, so `"2.1"` goes in domain 2.

**A section quiz** is a file in `content/<cert>/` named `section-quiz-<domain number>.json`, with 20 to 25 questions. Each question's `lesson` is the folder name of the lesson it comes from. When you add a lesson, add at least one question about it here too.

**A mock exam** is a file in `content/<cert>/` named `mock-exam-<number>.json`. Copy an existing one. Questions are `choice` (list two or three `answers` for a "Choose two"), `match` or `order`. Keep the number of questions per domain in line with the weights in `cert.json`.

**A lab** is a folder in `content/labs/`. The folder name becomes the URL, under `/roadmap/`.

- `lab.mdx`: details and `steps` at the top, then four headings in this order: Goal, What you need, Check your work, If it breaks. `stage` is an id from `content/roadmap.json`. `lessons` lists related lessons, and each of them links back to the lab.
- `write-up.md`: the template that people copy into GitHub.
- Mark anything you couldn't confirm in official docs with `<Note title="TODO: not confirmed">`. Search for `TODO` to find what's left to check.

**A roadmap stage** is an entry in `content/roadmap.json`. Give it a `cert` to include that cert's lessons.

**Lesson status**

| Status | Meaning |
|---|---|
| `planned` | Listed as "Coming soon". Has no page, quiz or task yet |
| `needs-review` | Live, with a notice that nobody has checked it |
| `reviewed` | You checked it. The notice goes away |

**Rules**

- Write everything yourself, based on the official CompTIA objectives. Don't copy from Professor Messer or use real exam questions.
- Only use a YouTube ID you've confirmed on the official channel. Otherwise set `youtubeId: "TODO"`.
- Don't rename a lesson or lab folder, or change question or step ids, after people have used them. Saved progress refers to them.

</details>

<details>
<summary><strong>How the code works</strong></summary>

- `src/app/`: pages. All of them are built ahead of time, so they load fast. `src/app/quizzes/` serves question text to the practice page only when someone needs it.
- `src/app/sitemap.ts` and `src/app/robots.ts`: help search engines find the pages. New lessons, exams and certs join the sitemap by themselves. The main address is `url` in `src/lib/site.ts`, so change it there if the site moves.
- `src/lib/content/`: finds and checks the content files with Zod.
- `src/lib/progress/`: progress rules, merging, and saving in the browser.
- **Lab progress** is saved with the lessons, under `labs/<folder name>`, so it needs no table of its own. Only the ticked steps are saved, with no dates. XP is counted from dates, both in `level.ts` and in the leaderboard's SQL, so labs earn none. Saving a date for a lab would give it XP.
- `src/lib/review.ts`: missed questions, practice and domain scores, all worked out from saved attempts. A practice answer is saved as an attempt under `practice:<quiz id>`, so it syncs and erases like the rest. It gives no XP and doesn't change domain scores.
- `src/lib/exam.ts` and `src/lib/exam-draft.ts`: mock exam scoring, and the exam in progress. Results are saved as quiz attempts, so they sync the same way.
- `src/lib/account/`: sign-in, and syncing with Supabase.
- `src/lib/level.ts`: XP amounts, levels and titles. The leaderboard adds up XP in SQL, so change both together.
- `supabase/migrations/`: tables and security rules.

Progress is always saved in the browser first. When you sign in, guest progress moves into your account and the two are merged. Finished work is never undone by a merge, and the earliest completion date wins. The database enforces that too.

**Erasing** is the one exception. The account remembers when it was erased (`erased_at`), and every device and the database drop work from before that time, so an old copy can't bring it back. Erasing and deleting an account go through two database functions, `erase_progress()` and `delete_account()`, which only ever touch the caller's own data.

**Reports and suggestions** land in the `feedback` table in Supabase. Open it in the **Table Editor**, and tick `done` on the ones you've dealt with. Visitors can send messages but never read them. To slow down spam, the database accepts 10 an hour per account, and 50 an hour and 200 a day in total. The limits are in `send_feedback` in the migrations. To add the report link to a new kind of question, use `<ReportMistake questionId={question.id} />`.

**The leaderboard** shows only people who turned it on. To hide someone, tick `blocked` on their row in the `profiles` table in Supabase. Quizzes are graded in the browser, so someone technical could fake their XP. That's fine for fun, but don't give prizes based on it.

</details>

---

Not affiliated with CompTIA or Professor Messer.
