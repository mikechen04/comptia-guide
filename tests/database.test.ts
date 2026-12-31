import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { xpOf } from "@/lib/level";
import { emptyProgress } from "@/lib/progress/progress";

// Runs the real migration in an in-memory Postgres, with stand-ins for the parts Supabase provides.
const ann = "00000000-0000-0000-0000-00000000000a";
const bob = "00000000-0000-0000-0000-00000000000b";
let db: PGlite;

async function as(user: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<Record<string, unknown>>(sql)).rows;
  });
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    insert into auth.users values ('${ann}'), ('${bob}');
  `);
  for (const file of fs.readdirSync("supabase/migrations").sort()) {
    await db.exec(fs.readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await as(ann, "insert into lesson_progress (lesson_id, quiz_passed_at, task_done_at, completed_at) values ('c/one', '2026-01-01', '2026-01-02', '2026-01-02')");
  await as(ann, `insert into quiz_attempts (id, lesson_id, attempted_at, score, total, answers) values ('${ann}', 'c/one', now(), 5, 5, '{}')`);
  await as(ann, "insert into user_state (learn_mode, learn_mode_at) values ('read', now())");
}, 30_000);

describe.each(["lesson_progress", "quiz_attempts", "user_state"])("Row Level Security on %s", (table) => {
  it("shows users their own rows only", async () => {
    expect(await as(ann, `select * from ${table}`)).toHaveLength(1);
    expect(await as(bob, `select * from ${table}`)).toHaveLength(0);
  });

  it("gives signed-out visitors nothing", async () => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  it("doesn't allow deleting", async () => {
    await expect(as(ann, `delete from ${table}`)).rejects.toThrow(/permission denied/);
  });
});

describe("writing", () => {
  it("can't add rows for someone else", async () => {
    await expect(as(bob, `insert into lesson_progress (user_id, lesson_id) values ('${ann}', 'c/two')`)).rejects.toThrow(/row-level security/);
    await expect(as(bob, `insert into user_state (user_id) values ('${ann}')`)).rejects.toThrow(/row-level security/);
  });

  it("can't change someone else's rows, or hand rows to someone else", async () => {
    expect(await as(bob, "update lesson_progress set completed_at = null returning *")).toHaveLength(0);
    await expect(as(ann, `update lesson_progress set user_id = '${bob}'`)).rejects.toThrow(/row-level security/);
  });

  it("can't rewrite a past attempt", async () => {
    await expect(as(ann, "update quiz_attempts set score = 0")).rejects.toThrow(/permission denied/);
  });

  it("never loses finished work, even if a device sends blanks or later dates", async () => {
    const [row] = await as(ann, "update lesson_progress set quiz_passed_at = null, task_done_at = '2026-05-05', completed_at = null returning quiz_passed_at, task_done_at, completed_at");
    expect(Object.values(row!).map((date) => (date as Date).toISOString().slice(0, 10))).toEqual(["2026-01-01", "2026-01-02", "2026-01-02"]);
  });

  it("completes a lesson when two devices each did half", async () => {
    await as(ann, "insert into lesson_progress (lesson_id, quiz_passed_at) values ('c/half', '2026-01-01')");
    const [row] = await as(ann, "update lesson_progress set quiz_passed_at = null, task_done_at = '2026-01-03' where lesson_id = 'c/half' returning completed_at");
    expect((row!.completed_at as Date).toISOString().slice(0, 10)).toBe("2026-01-03");
  });
});

describe("profiles", () => {
  const board = (user: string | null) => as(user, "select * from leaderboard()");
  const picture = "data:image/jpeg;base64,/9j/4AAQ";

  it("starts private, even to signed-in people", async () => {
    await as(ann, `insert into profiles (display_name, avatar) values ('Ann', '${picture}')`);
    expect(await as(bob, "select display_name from profiles")).toHaveLength(0);
    expect(await board(bob)).toEqual([]);
    await expect(as(null, "select display_name from profiles")).rejects.toThrow(/permission denied/);
  });

  it("lists people who opt in, with the same XP the site shows and nothing else about them", async () => {
    await as(ann, "update profiles set show_on_leaderboard = true");
    // Ann's rows from the tests above, as the site would hold them.
    const rows = await as(ann, "select * from lesson_progress");
    const lessons = Object.fromEntries(
      rows.map((row) => [
        row.lesson_id as string,
        {
          quizPassedAt: row.quiz_passed_at as string | null,
          taskDoneAt: row.task_done_at as string | null,
          completedAt: row.completed_at as string | null,
          checked: [],
        },
      ]),
    );
    const xp = xpOf({ ...emptyProgress, lessons });
    expect(xp).toBeGreaterThan(0);
    const row = { place: 1, display_name: "Ann", avatar: picture, xp };
    expect(await board(null)).toEqual([{ ...row, is_you: false }]);
    expect(await board(ann)).toEqual([{ ...row, is_you: true }]);
  });

  it("counts half-finished lessons, and people with no XP", async () => {
    await as(bob, "insert into profiles (display_name, show_on_leaderboard) values ('Bob', true)");
    expect((await board(bob))[1]).toMatchObject({ place: 2, display_name: "Bob", xp: 0, is_you: true });
    await as(bob, "insert into lesson_progress (lesson_id, quiz_passed_at) values ('c/half', now())");
    expect((await board(bob))[1]).toMatchObject({ xp: 50 });
  });

  it("gives no XP for labs", async () => {
    await as(bob, "insert into lesson_progress (lesson_id, checked) values ('labs/one', '{a,b}')");
    expect((await board(bob))[1]).toMatchObject({ xp: 50 });
  });

  it("can't touch someone else's profile", async () => {
    expect(await as(bob, `update profiles set display_name = 'Hacked' where user_id = '${ann}' returning display_name`)).toHaveLength(0);
    await expect(as(bob, `update profiles set user_id = '${ann}'`)).rejects.toThrow(/row-level security|duplicate key/);
  });

  it.each(["ann", "x", " Bob", "Bo\u200Bb", "a".repeat(21)])("refuses the name %j", async (name) => {
    await expect(as(bob, `update profiles set display_name = '${name}'`)).rejects.toThrow(/unique|check constraint/);
  });

  it.each(["https://example.com/a.jpg", "data:image/svg+xml;base64,AAAA", `${picture}${"A".repeat(30_000)}`])(
    "refuses a picture that isn't a small JPEG: %.40s",
    async (avatar) => {
      await expect(as(bob, `update profiles set avatar = '${avatar}'`)).rejects.toThrow(/check constraint/);
    },
  );

  it("lets the site owner hide someone, who can't undo it", async () => {
    await db.exec(`update profiles set blocked = true where user_id = '${bob}'`);
    expect(await board(bob)).toHaveLength(1);
    await expect(as(bob, "update profiles set blocked = false")).rejects.toThrow(/permission denied/);
  });

  it("shows the top 50, plus your own place when it's lower", async () => {
    await db.exec(`
      update profiles set blocked = false;
      delete from lesson_progress where user_id = '${bob}';
      insert into auth.users select gen_random_uuid() from generate_series(1, 60);
      insert into profiles (user_id, display_name, show_on_leaderboard)
        select id, 'user ' || row_number() over (), true from auth.users where id not in ('${ann}', '${bob}');
      insert into lesson_progress (user_id, lesson_id, quiz_passed_at)
        select user_id, 'c/one', now() from profiles where display_name like 'user %';
    `);
    expect(await board(null)).toHaveLength(50);
    const mine = await board(bob);
    expect(mine).toHaveLength(51);
    expect(mine[50]).toMatchObject({ place: 62, display_name: "Bob", is_you: true });
  });
});

describe("erasing and deleting", () => {
  const cat = "00000000-0000-0000-0000-00000000000c";
  const dan = "00000000-0000-0000-0000-00000000000d";
  const tables = ["lesson_progress", "quiz_attempts", "user_state", "profiles"];
  const attempt = (id: string, time: string) =>
    `insert into quiz_attempts (id, lesson_id, attempted_at, score, total, answers) values ('${id}', 'c/one', ${time}, 5, 5, '{}')`;
  const count = async (user: string, table: string) =>
    (await db.query(`select 1 from ${table} where user_id = '${user}'`)).rows.length;

  beforeAll(async () => {
    await db.exec(`insert into auth.users values ('${cat}'), ('${dan}')`);
    for (const user of [cat, dan]) {
      await as(user, "insert into lesson_progress (lesson_id, quiz_passed_at, task_done_at) values ('c/one', '2026-01-01', '2026-01-02')");
      await as(user, attempt(user, "'2026-01-01'"));
      await as(user, "insert into user_state (last_lesson_id, last_lesson_at, learn_mode, learn_mode_at) values ('c/one', '2026-01-01', 'read', '2026-01-01')");
      await as(user, `insert into profiles (display_name, show_on_leaderboard) values ('${user === cat ? "Cat" : "Dan"}', true)`);
    }
  });

  it("needs a signed-in user", async () => {
    await expect(as(null, "select erase_progress(now())")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select delete_account()")).rejects.toThrow(/permission denied/);
  });

  it("erases the caller's progress only, and keeps their profile and settings", async () => {
    await as(cat, "select erase_progress('2026-02-01')");
    expect(await count(cat, "lesson_progress")).toBe(0);
    expect(await count(cat, "quiz_attempts")).toBe(0);
    expect(await count(cat, "profiles")).toBe(1);
    expect(await as(cat, "select last_lesson_id, learn_mode from user_state")).toEqual([{ last_lesson_id: null, learn_mode: "read" }]);
    for (const table of tables) expect(await count(dan, table)).toBe(1);
  });

  it("drops old work that another device sends later, and takes new work", async () => {
    await as(cat, attempt(ann, "'2026-01-15'"));
    await as(cat, attempt(bob, "'2026-02-02'"));
    expect(await count(cat, "quiz_attempts")).toBe(1);
    const [row] = await as(cat, `insert into lesson_progress (lesson_id, quiz_passed_at, task_done_at, completed_at, checked)
      values ('c/one', '2026-02-02', '2026-01-02', '2026-02-02', '{a}') returning quiz_passed_at, task_done_at, completed_at, checked`);
    expect(row).toMatchObject({ task_done_at: null, completed_at: null, checked: [] });
    expect(row!.quiz_passed_at).not.toBeNull();
    const [state] = await as(cat, `insert into user_state (last_lesson_id, last_lesson_at) values ('c/one', '2026-01-03')
      on conflict (user_id) do update set last_lesson_id = excluded.last_lesson_id, last_lesson_at = excluded.last_lesson_at returning last_lesson_id, erased_at`);
    expect(state!.last_lesson_id).toBeNull();
    expect(state!.erased_at).not.toBeNull();
  });

  it("can't be set by hand, moved back, or set in the future", async () => {
    await expect(as(cat, "update user_state set erased_at = null")).rejects.toThrow(/permission denied/);
    const erase = async (time: string) => (await as(cat, `select erase_progress('${time}') as at`))[0]!.at as Date;
    expect((await erase("2025-01-01")).toISOString().slice(0, 10)).toBe("2026-02-01");
    expect((await erase("2999-01-01")).getTime()).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it("deletes the caller's account and everything in it, and nobody else's", async () => {
    await as(cat, "select delete_account()");
    for (const table of tables) {
      expect(await count(cat, table)).toBe(0);
      expect(await count(dan, table)).toBe(1);
    }
    expect((await db.query(`select id from auth.users where id in ('${cat}', '${dan}')`)).rows).toEqual([{ id: dan }]);
  });
});

describe("feedback", () => {
  const send = (user: string | null, args = "'mistake', 'The port is wrong', '/certs/c/one', 'q-1'") =>
    as(user, `select send_feedback(${args})`);
  const all = async () => (await db.query<Record<string, unknown>>("select * from feedback order by id")).rows;
  const clear = () => db.exec("delete from feedback");

  it("takes messages from guests and signed-in people, and records who sent them", async () => {
    await send(null);
    await send(ann, "'suggestion', '  Add flashcards  ', '/suggestions'");
    expect(await all()).toMatchObject([
      { kind: "mistake", question_id: "q-1", user_id: null, done: false },
      { kind: "suggestion", message: "Add flashcards", question_id: null, user_id: ann },
    ]);
  });

  it("lets nobody read, change or add to the table directly", async () => {
    for (const user of [null, ann]) {
      for (const sql of ["select * from feedback", "update feedback set done = true", "delete from feedback", "insert into feedback (kind, message, page) values ('mistake', 'hello', '/')"]) {
        await expect(as(user, sql)).rejects.toThrow(/permission denied/);
      }
    }
  });

  it.each(["'spam', 'hello', '/'", "'mistake', '   a   ', '/'", "'mistake', repeat('a', 2001), '/'", "'mistake', 'hello', 'https://example.com'", "'mistake', 'hello', '/', 'Not an id'"])(
    "refuses %s",
    async (args) => {
      await expect(send(null, args)).rejects.toThrow(/check constraint/);
    },
  );

  it("stops one account after 10 an hour, without stopping others", async () => {
    await clear();
    for (let i = 0; i < 10; i++) await send(ann);
    await expect(send(ann)).rejects.toMatchObject({ code: "PT429" });
    await send(bob);
    await send(null);
    await db.exec("update feedback set sent_at = now() - interval '61 minutes'");
    await send(ann);
  });

  it("stops everyone after 50 an hour or 200 a day", async () => {
    const fill = (count: number, age: string) =>
      db.exec(`delete from feedback; insert into feedback (kind, message, page, sent_at)
        select 'mistake', 'hello', '/', now() - interval '${age}' from generate_series(1, ${count})`);
    await fill(50, "1 minute");
    await expect(send(null)).rejects.toMatchObject({ code: "PT429" });
    await fill(200, "2 hours");
    await expect(send(null)).rejects.toMatchObject({ code: "PT429" });
    await fill(200, "25 hours");
    await send(null);
  });

  it("deletes a person's messages with their account, and keeps the rest", async () => {
    await clear();
    const eve = "00000000-0000-0000-0000-00000000000e";
    await db.exec(`insert into auth.users values ('${eve}')`);
    await send(eve);
    await send(null);
    await db.exec(`delete from auth.users where id = '${eve}'`);
    expect(await all()).toMatchObject([{ user_id: null }]);
  });
});
