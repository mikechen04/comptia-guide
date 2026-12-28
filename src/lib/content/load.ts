import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { z } from "zod";
import { certSchema, lessonSchema, type Cert, type LessonMeta } from "./schema";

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

export function loadCerts(contentDir = CONTENT_DIR): Cert[] {
  return folders(contentDir)
    .map((slug) => loadCert(slug, contentDir))
    .sort((a, b) => a.order - b.order);
}

/** Same as loadCerts, but reads the files only once per page render. */
export const getCerts = cache(() => loadCerts());

function domainOf(objective: string): number {
  return Number(objective.split(".")[0]);
}
