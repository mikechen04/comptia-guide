import { z } from "zod";

export const certSchema = z.strictObject({
  title: z.string().min(1),
  examCode: z.string().min(1),
  /** Position on the landing page, lowest first. */
  order: z.number().int(),
  summary: z.string().min(1),
  domains: z
    .array(
      z.strictObject({
        number: z.number().int().positive(),
        title: z.string().min(1),
        /** Percent of the exam. */
        weight: z.number().min(0).max(100),
      }),
    )
    .min(1),
});

export const lessonSchema = z.strictObject({
  title: z.string().min(1),
  /** Official exam objective, such as "1.2". The part before the dot is the domain. */
  objective: z.string().regex(/^\d+\.\d+$/, 'must look like "1.2", in quotes'),
  /** Position within the cert, lowest first. */
  order: z.number().int(),
  summary: z.string().min(1),
  /**
   * planned: listed, but not written yet, so it has no page.
   * needs-review: written, but not checked by a person.
   * reviewed: checked by a person.
   */
  status: z.enum(["planned", "needs-review", "reviewed"]),
  video: z.strictObject({
    /** Use "TODO" until the ID is confirmed on the official channel. */
    youtubeId: z.union([z.literal("TODO"), z.string().regex(/^[\w-]{11}$/, "must be an 11-character YouTube ID")]),
    title: z.string().min(1),
  }),
});

export type LessonMeta = z.infer<typeof lessonSchema> & { slug: string };
export type Domain = z.infer<typeof certSchema>["domains"][number] & { lessons: LessonMeta[] };
export type Cert = Omit<z.infer<typeof certSchema>, "domains"> & {
  slug: string;
  domains: Domain[];
  /** Every lesson, in study order. */
  lessons: LessonMeta[];
};
