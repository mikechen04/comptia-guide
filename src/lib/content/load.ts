import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { z } from "zod";
import {
  certSchema,
  examSchema,
  labHeadings,
  labSchema,
  lessonSchema,
  quizSchema,
  roadmapSchema,
  sectionQuizSchema,
  taskSchema,
  type Cert,
  type Exam,
  type LabMeta,
  type LabSections,
  type LessonMeta,
  type Quiz,
  type SectionQuiz,
  type Stage,
  type Task,
} from "./schema";
import { domainOf, pointsOf } from "../exam";

const CONTENT_DIR = path.join(process.cwd(), "content");
/** The one folder in content/ that isn't a cert. */
const LABS = "labs";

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

/** Reads a cert's mock exams: every mock-exam-*.json and pbq-exam-*.json file beside its cert.json. */
export function loadExams(cert: Cert, contentDir = CONTENT_DIR): Exam[] {
  const certDir = path.join(/* turbopackIgnore: true */ contentDir, cert.slug);
  const domainNumbers = new Set(cert.domains.map((domain) => domain.number));
  return fs
    .readdirSync(/* turbopackIgnore: true */ certDir)
    .filter((name) => /^(mock|pbq)-exam-[a-z0-9-]+\.json$/.test(name))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((name) => {
      const file = path.join(/* turbopackIgnore: true */ certDir, name);
      const exam = validate(examSchema, JSON.parse(fs.readFileSync(file, "utf8")), file);
      const stray = exam.questions.find((question) => !domainNumbers.has(domainOf(question.objective)));
      if (stray) throw new Error(`${file}: objective ${stray.objective} has no matching domain in cert.json`);
      const points = exam.questions.reduce((sum, question) => sum + pointsOf(question), 0);
      if (points > 100) throw new Error(`${file}: ${points} points in all. The database takes at most 100`);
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
    .filter((slug) => slug !== LABS)
    .map((slug) => loadCert(slug, contentDir))
    .sort((a, b) => a.order - b.order);
}

/** Same as loadCerts, but reads the files only once per page render. */
export const getCerts = cache(() => loadCerts());

/** Reads roadmap.json and every lab folder. Each stage gets its cert, if it has one, and its labs in order. */
export function loadRoadmap(certs: Cert[], contentDir = CONTENT_DIR): Stage[] {
  const file = path.join(/* turbopackIgnore: true */ contentDir, "roadmap.json");
  const { stages } = validate(roadmapSchema, JSON.parse(fs.readFileSync(file, "utf8")), file);
  const lessonIds = new Set(certs.flatMap((cert) => cert.lessons.map((lesson) => `${cert.slug}/${lesson.slug}`)));
  const usedOrders = new Map<string, string>();

  const labs: LabMeta[] = folders(path.join(/* turbopackIgnore: true */ contentDir, LABS))
    .map((slug) => {
      const labFile = path.join(/* turbopackIgnore: true */ contentDir, LABS, slug, "lab.mdx");
      const lab = validate(labSchema, matter(fs.readFileSync(labFile, "utf8")).data, labFile);
      if (!stages.some((stage) => stage.id === lab.stage)) throw new Error(`${labFile}: roadmap.json has no stage ${lab.stage}`);
      const stray = lab.lessons.find((lessonId) => !lessonIds.has(lessonId));
      if (stray) throw new Error(`${labFile}: there is no lesson ${stray}`);
      const spot = `${lab.stage} ${lab.order}`;
      const clash = usedOrders.get(spot);
      if (clash) throw new Error(`${labFile}: order ${lab.order} is already used by ${clash}`);
      usedOrders.set(spot, slug);
      return { ...lab, slug };
    })
    .sort((a, b) => a.order - b.order);

  return stages.map(({ cert: certSlug, ...stage }) => {
    const cert = certs.find(({ slug }) => slug === certSlug);
    if (certSlug && !cert) throw new Error(`${file}: there is no cert ${certSlug}`);
    return { ...stage, cert, labs: labs.filter((lab) => lab.stage === stage.id) };
  });
}

export const getRoadmap = cache(() => loadRoadmap(getCerts()));

export type LabContent = { sections: LabSections; writeUp: string };

/** Reads the written parts of a lab: the sections of lab.mdx, and the template in write-up.md. */
export function loadLabContent(slug: string, contentDir = CONTENT_DIR): LabContent {
  const dir = path.join(/* turbopackIgnore: true */ contentDir, LABS, slug);
  const file = path.join(/* turbopackIgnore: true */ dir, "lab.mdx");
  const [intro, ...parts] = matter(fs.readFileSync(file, "utf8")).content.split(/^## /m);
  const sections = parts.map((part) => {
    const end = part.indexOf("\n");
    return [part.slice(0, end).trim(), part.slice(end).trim()] as const;
  });
  const fits =
    !intro?.trim() &&
    sections.length === labHeadings.length &&
    sections.every(([heading, text], index) => heading === labHeadings[index] && text);
  if (!fits) throw new Error(`${file}: needs these headings, in order, each with text: ${labHeadings.join(", ")}`);
  const writeUpFile = path.join(/* turbopackIgnore: true */ dir, "write-up.md");
  const writeUp = fs.readFileSync(writeUpFile, "utf8").trim();
  if (!writeUp) throw new Error(`${writeUpFile}: the template is empty`);
  return { sections: Object.fromEntries(sections) as LabSections, writeUp };
}
