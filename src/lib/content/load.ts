import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { z } from "zod";
import {
  certSchema,
  examSchema,
  lessonSchema,
  quizSchema,
  sectionQuizSchema,
  taskSchema,
  type Cert,
  type Exam,
  type LessonMeta,
  type Quiz,
  type SectionQuiz,
  type Task,
} from "./schema";
import { domainOf } from "../exam";

const CONTENT_DIR = path.join(process.cwd(), "content");

function folders(dir: string): string[] {
  return fs
    .readdirSync(/* turbopackIgnore: true */ dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** Checks data against a schema and names the bad file if it doesn't fit. */
function validate<T extends z.ZodType>(schema: T, data: unknown, file: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`Invalid content in ${file}\n${z.prettifyError(result.error)}`);
  return result.data;
}

/** Reads one cert folder: its cert.json, plus one lesson per subfolder. */
export function loadCert(slug: string, contentDir = CONTENT_DIR): Cert {
  const certDir = path.join(/* turbopackIgnore: true */ contentDir, slug);
  const certFile = path.join(/* turbopackIgnore: true */ certDir, "cert.json");
  const cert = validate(certSchema, JSON.parse(fs.readFileSync(certFile, "utf8")), certFile);
  const domainNumbers = new Set(cert.domains.map((domain) => domain.number));
  const usedOrders = new Map<number, string>();

  const lessons: LessonMeta[] = folders(certDir)
    .map((lessonSlug) => {
      const file = path.join(/* turbopackIgnore: true */ certDir, lessonSlug, "lesson.mdx");
      const lesson = validate(lessonSchema, matter(fs.readFileSync(file, "utf8")).data, file);
      if (!domainNumbers.has(domainOf(lesson.objective))) {
        throw new Error(`${file}: objective ${lesson.objective} has no matching domain in cert.json`);
      }
      const clash = usedOrders.get(lesson.order);
      if (clash) throw new Error(`${file}: order ${lesson.order} is already used by ${clash}`);
      usedOrders.set(lesson.order, lessonSlug);
      return { ...lesson, slug: lessonSlug };
    })
    .sort((a, b) => a.order - b.order);

  return {
    ...cert,
    slug,
    lessons,
    domains: cert.domains.map((domain) => ({
      ...domain,
      lessons: lessons.filter((lesson) => domainOf(lesson.objective) === domain.number),
    })),
  };
}

export type LessonContent = { body: string; quiz: Quiz; task: Task };

/** Reads the text, quiz and task of a lesson that has been written. */
export function loadLessonContent(certSlug: string, lessonSlug: string, contentDir = CONTENT_DIR): LessonContent {
  const dir = path.join(/* turbopackIgnore: true */ contentDir, certSlug, lessonSlug);
  const readJson = <T extends z.ZodType>(schema: T, name: string) => {
    const file = path.join(/* turbopackIgnore: true */ dir, name);
    return validate(schema, JSON.parse(fs.readFileSync(file, "utf8")), file);
  };
  const lessonFile = path.join(/* turbopackIgnore: true */ dir, "lesson.mdx");
  const body = matter(fs.readFileSync(lessonFile, "utf8")).content.trim();
  if (!body) throw new Error(`${lessonFile}: the lesson has no text. Write it, or set status to planned`);
  return { body, quiz: readJson(quizSchema, "quiz.json"), task: readJson(taskSchema, "task.json") };
}

/** Reads a cert's mock exams: every mock-exam-*.json file beside its cert.json. */
export function loadExams(cert: Cert, contentDir = CONTENT_DIR): Exam[] {
  const certDir = path.join(/* turbopackIgnore: true */ contentDir, cert.slug);
  const domainNumbers = new Set(cert.domains.map((domain) => domain.number));
  return fs
    .readdirSync(/* turbopackIgnore: true */ certDir)
    .filter((name) => /^mock-exam-[a-z0-9-]+\.json$/.test(name))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((name) => {
      const file = path.join(/* turbopackIgnore: true */ certDir, name);
      const exam = validate(examSchema, JSON.parse(fs.readFileSync(file, "utf8")), file);
      const stray = exam.questions.find((question) => !domainNumbers.has(domainOf(question.objective)));
      if (stray) throw new Error(`${file}: objective ${stray.objective} has no matching domain in cert.json`);
      return { ...exam, slug: name.replace(/\.json$/, "") };
    });
}

/** Reads the quiz at the end of a section, from section-quiz-<domain number>.json. Null if there isn't one. */
export function loadSectionQuiz(cert: Cert, domainNumber: number, contentDir = CONTENT_DIR): SectionQuiz | null {
  const slug = `section-quiz-${domainNumber}`;
  const file = path.join(/* turbopackIgnore: true */ contentDir, cert.slug, `${slug}.json`);
  if (!fs.existsSync(/* turbopackIgnore: true */ file)) return null;
  const quiz = validate(sectionQuizSchema, JSON.parse(fs.readFileSync(file, "utf8")), file);
  const lessons = cert.domains.find((domain) => domain.number === domainNumber)?.lessons ?? [];
  const stray = quiz.questions.find((question) => !lessons.some((lesson) => lesson.slug === question.lesson));
  if (stray) throw new Error(`${file}: question ${stray.id} names the lesson ${stray.lesson}, which isn't in this section`);
  return { ...quiz, slug };
}

/** Every section quiz in a cert, with the section it belongs to. */
export function loadSectionQuizzes(cert: Cert, contentDir = CONTENT_DIR) {
  return cert.domains.flatMap((domain) => {
    const quiz = loadSectionQuiz(cert, domain.number, contentDir);
    return quiz ? [{ domain, quiz }] : [];
  });
}

export function loadCerts(contentDir = CONTENT_DIR): Cert[] {
  return folders(contentDir)
    .map((slug) => loadCert(slug, contentDir))
    .sort((a, b) => a.order - b.order);
}

/** Same as loadCerts, but reads the files only once per page render. */
export const getCerts = cache(() => loadCerts());
