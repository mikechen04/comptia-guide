import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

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
