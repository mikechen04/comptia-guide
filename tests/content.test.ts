import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadCert, loadCerts, loadExams, loadLessonContent, loadSectionQuiz, loadSectionQuizzes } from "@/lib/content/load";
import { domainOf } from "@/lib/exam";

const cert = {
  title: "Test Cert",
  examCode: "T-1",
  order: 1,
  summary: "A test.",
  domains: [
    { number: 1, title: "One", weight: 40 },
    { number: 2, title: "Two", weight: 60 },
  ],
};

let dir: string;

function addCert(slug: string, data: object = cert) {
  fs.mkdirSync(path.join(dir, slug), { recursive: true });
  fs.writeFileSync(path.join(dir, slug, "cert.json"), JSON.stringify(data));
}

function addLesson(slug: string, fields: { objective?: string; order?: number; youtubeId?: string; status?: string } = {}) {
  const { objective = "1.1", order = 1, youtubeId = "TODO", status = "planned" } = fields;
  fs.mkdirSync(path.join(dir, "test", slug), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "test", slug, "lesson.mdx"),
    `---\ntitle: ${slug}\nobjective: "${objective}"\norder: ${order}\nsummary: x\nstatus: ${status}\nvideos:\n  - youtubeId: "${youtubeId}"\n    title: v\n---\n`,
  );
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "content-"));
  addCert("test");
});
afterEach(() => fs.rmSync(dir, { recursive: true }));

describe("loadCert", () => {
  it("finds lessons from folders, sorts them, and groups them by domain", () => {
    addLesson("c", { objective: "2.1", order: 3 });
    addLesson("a", { objective: "1.2", order: 2 });
    addLesson("b", { objective: "1.1", order: 1 });
    const loaded = loadCert("test", dir);
    expect(loaded.lessons.map((l) => l.slug)).toEqual(["b", "a", "c"]);
    expect(loaded.domains.map((d) => d.lessons.map((l) => l.slug))).toEqual([["b", "a"], ["c"]]);
  });

  it("rejects an objective whose domain doesn't exist", () => {
    addLesson("a", { objective: "9.1" });
    expect(() => loadCert("test", dir)).toThrow(/objective 9.1/);
  });

  it("rejects two lessons with the same order", () => {
    addLesson("a", { order: 1 });
    addLesson("b", { order: 1 });
    expect(() => loadCert("test", dir)).toThrow(/already used by a/);
  });

  it.each([{ youtubeId: "not-an-id" }, { status: "done" }, { objective: "1" }])(
    "rejects bad lesson details and names the file: %o",
    (fields) => {
      addLesson("bad", fields);
      expect(() => loadCert("test", dir)).toThrow(/bad.lesson\.mdx/);
    },
  );
});

describe("loadLessonContent", () => {
  const question = (id: string, answer = "a") => ({
    id,
    prompt: "p",
    options: ["a", "b", "c"].map((option) => ({ id: option, text: option, explanation: "e" })),
    answer,
  });
  const task = { type: "checklist", title: "t", instructions: "i", items: [{ id: "a", text: "a" }, { id: "b", text: "b" }] };

  function write(questions: object[], taskData: object = task) {
    addLesson("a");
    const lesson = path.join(dir, "test", "a");
    fs.appendFileSync(path.join(lesson, "lesson.mdx"), "Hello");
    fs.writeFileSync(path.join(lesson, "quiz.json"), JSON.stringify({ questions }));
    fs.writeFileSync(path.join(lesson, "task.json"), JSON.stringify(taskData));
  }
  const five = ["q1", "q2", "q3", "q4", "q5"].map((id) => question(id));

  it("reads a valid lesson", () => {
    write(five);
    expect(loadLessonContent("test", "a", dir).body).toBe("Hello");
  });

  it.each([
    ["fewer than 5 questions", five.slice(1), task, /quiz\.json/],
    ["a repeated question id", [...five, question("q1")], task, /question ids must be unique/],
    ["an answer that isn't an option", [...five, question("q6", "z")], task, /answer must be one of/],
    ["an unknown task type", five, { ...task, type: "drag" }, /task\.json/],
  ])("rejects %s", (_, questions, taskData, message) => {
    write(questions, taskData);
    expect(() => loadLessonContent("test", "a", dir)).toThrow(message);
  });
});

describe("loadExams", () => {
  const question = { id: "q", type: "choice", objective: "1.1", prompt: "p", explanation: "e", answers: ["a"] };
  const options = ["a", "b", "c", "d"].map((id) => ({ id, text: id }));
  const write = (name: string, change: object = {}) =>
    fs.writeFileSync(
      path.join(dir, "test", name),
      JSON.stringify({ title: name, status: "needs-review", minutes: 90, passingScore: 700, questions: [{ ...question, options, ...change }] }),
    );

  it("finds exams by file name, in number order", () => {
    write("mock-exam-10.json");
    write("mock-exam-2.json");
    expect(loadExams(loadCert("test", dir), dir).map((exam) => exam.slug)).toEqual(["mock-exam-2", "mock-exam-10"]);
  });

  it.each([
    ["an answer that isn't an option", { answers: ["z"] }, /answers must be option ids/],
    ["an objective whose domain doesn't exist", { objective: "9.1" }, /objective 9.1/],
  ])("rejects %s", (_, change, message) => {
    write("mock-exam-1.json", change);
    expect(() => loadExams(loadCert("test", dir), dir)).toThrow(message);
  });
});

describe("loadSectionQuiz", () => {
  const questions = Array.from({ length: 10 }, (_, i) => ({
    id: `q${i}`,
    lesson: "a",
    prompt: "p",
    options: ["a", "b", "c", "d"].map((id) => ({ id, text: id, explanation: "e" })),
    answer: "a",
  }));
  const write = (list: object[]) =>
    fs.writeFileSync(path.join(dir, "test", "section-quiz-1.json"), JSON.stringify({ status: "needs-review", questions: list }));

  beforeEach(() => {
    addLesson("a", { objective: "1.1", order: 1 });
    addLesson("b", { objective: "2.1", order: 2 });
  });

  it("finds the quiz by its section number, and gives null when there is none", () => {
    write(questions);
    const loaded = loadCert("test", dir);
    expect(loadSectionQuiz(loaded, 1, dir)?.slug).toBe("section-quiz-1");
    expect(loadSectionQuiz(loaded, 2, dir)).toBeNull();
  });

  it.each([
    ["a question from another section's lesson", [...questions, { ...questions[0], id: "x", lesson: "b" }], /isn't in this section/],
    ["an answer that isn't an option", [...questions, { ...questions[0], id: "x", answer: "z" }], /answer must be one of/],
    ["more than 25 questions", Array.from({ length: 26 }, (_, i) => ({ ...questions[0], id: `n${i}` })), /section-quiz-1\.json/],
  ])("rejects %s", (_, list, message) => {
    write(list);
    expect(() => loadSectionQuiz(loadCert("test", dir), 1, dir)).toThrow(message);
  });
});

describe("loadCerts", () => {
  it("picks up a new cert folder and sorts by order", () => {
    addCert("earlier", { ...cert, order: 0 });
    expect(loadCerts(dir).map((c) => c.slug)).toEqual(["earlier", "test"]);
  });
});

/** Every objective number on each exam, as "domain: how many objectives it has". */
const examObjectives = {
  "a-plus-core-1": { 1: 3, 2: 8, 3: 8, 4: 2, 5: 6 },
  "a-plus-core-2": { 1: 11, 2: 11, 3: 4, 4: 10 },
};

describe("the real content", () => {
  it.each(Object.entries(examObjectives))("%s has a lesson for every exam objective, in order", (slug, domains) => {
    const objectives = Object.entries(domains).flatMap(([domain, count]) =>
      Array.from({ length: count }, (_, i) => `${domain}.${i + 1}`),
    );
    const lessons = loadCert(slug).lessons;
    expect([...new Set(lessons.map((l) => l.objective))]).toEqual(objectives);
  });

  it.each(Object.keys(examObjectives))("%s domain weights add up to 100%%", (slug) => {
    expect(loadCert(slug).domains.reduce((sum, d) => sum + d.weight, 0)).toBe(100);
  });

  const written = loadCerts().flatMap((c) => c.lessons.filter((l) => l.status !== "planned").map((l) => [c.slug, l.slug] as const));
  it.each(written)("%s/%s has a valid lesson, quiz and task", (certSlug, lessonSlug) => {
    expect(() => loadLessonContent(certSlug, lessonSlug)).not.toThrow();
  });

  const sections = loadCerts().flatMap((cert) => cert.domains.map((domain) => ({ cert, domain })));
  it.each(sections)("$cert.slug section $domain.number ends with a quiz of 20 to 25 questions on every lesson", ({ cert, domain }) => {
    const questions = loadSectionQuiz(cert, domain.number)?.questions ?? [];
    expect(questions.length).toBeGreaterThanOrEqual(20);
    expect(questions.length).toBeLessThanOrEqual(25);
    expect(new Set(questions.map((q) => q.lesson))).toEqual(new Set(domain.lessons.map((lesson) => lesson.slug)));
  });

  it("doesn't repeat a lesson quiz or mock exam question in a section quiz", () => {
    for (const cert of loadCerts()) {
      const used = new Set([
        ...cert.lessons.filter((l) => l.status !== "planned").flatMap((l) => loadLessonContent(cert.slug, l.slug).quiz.questions),
        ...loadExams(cert).flatMap((exam) => exam.questions),
      ].map((q) => q.prompt));
      const repeats = loadSectionQuizzes(cert).flatMap(({ quiz }) => quiz.questions.filter((q) => used.has(q.prompt)));
      expect(repeats).toEqual([]);
    }
  });

  const exams = loadCerts().flatMap((cert) => loadExams(cert).map((exam) => ({ cert, exam })));

  it("has a mock exam for each cert", () => {
    expect(new Set(exams.map(({ cert }) => cert.slug)).size).toBe(loadCerts().length);
  });

  it.each(exams)("$cert.slug/$exam.slug is full length and follows the domain weights", ({ cert, exam }) => {
    expect(exam.questions).toHaveLength(90);
    for (const domain of cert.domains) {
      const count = exam.questions.filter((q) => domainOf(q.objective) === domain.number).length;
      expect(Math.abs(count - (domain.weight / 100) * 90)).toBeLessThan(1);
    }
  });

  it.each(exams)("$cert.slug/$exam.slug says how many answers to choose", ({ exam }) => {
    for (const q of exam.questions) {
      if (q.type !== "choice") continue;
      const hint = /Choose (two|three)\./.exec(q.prompt)?.[1];
      expect([q.id, hint]).toEqual([q.id, [undefined, "two", "three"][q.answers.length - 1]]);
    }
  });
});
