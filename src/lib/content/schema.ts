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
  /** One or more videos that cover this lesson, in viewing order. */
  videos: z
    .array(
      z.strictObject({
        /** Use "TODO" until the ID is confirmed on the official channel. */
        youtubeId: z.union([z.literal("TODO"), z.string().regex(/^[\w-]{11}$/, "must be an 11-character YouTube ID")]),
        title: z.string().min(1),
      }),
    )
    .min(1),
});

export type LessonMeta = z.infer<typeof lessonSchema> & { slug: string };
export type Domain = z.infer<typeof certSchema>["domains"][number] & { lessons: LessonMeta[] };
export type Cert = Omit<z.infer<typeof certSchema>, "domains"> & {
  slug: string;
  domains: Domain[];
  /** Every lesson, in study order. */
  lessons: LessonMeta[];
};

const uniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length;
const id = z.string().regex(/^[a-z0-9-]+$/, "use lowercase letters, numbers and dashes");

const quizQuestion = z.strictObject({
  /** Saved with each attempt, so don't change it once the quiz is live. */
  id,
  prompt: z.string().min(1),
  options: z
    .array(z.strictObject({ id, text: z.string().min(1), explanation: z.string().min(1) }))
    .min(3)
    .max(5)
    .refine(uniqueIds, "option ids must be unique"),
  /** The id of the right option. */
  answer: id,
});
const hasAnswer = (q: z.infer<typeof quizQuestion>) => q.options.some((option) => option.id === q.answer);
const noAnswer = "answer must be one of the option ids";

export const quizSchema = z.strictObject({
  questions: z
    .array(quizQuestion.refine(hasAnswer, noAnswer))
    .min(5)
    .max(8)
    .refine(uniqueIds, "question ids must be unique"),
});

/** The bigger quiz at the end of a section, which is one exam domain. */
export const sectionQuizSchema = z.strictObject({
  status: z.enum(["needs-review", "reviewed"]),
  questions: z
    .array(
      quizQuestion
        .extend({
          /** The folder name of the lesson that teaches this. Shown as "review this" after a miss. */
          lesson: id,
        })
        .refine(hasAnswer, noAnswer),
    )
    .min(10)
    .max(25)
    .refine(uniqueIds, "question ids must be unique"),
});

const taskBase = { title: z.string().min(1), instructions: z.string().min(1) };
const textItem = z.strictObject({ id, text: z.string().min(1) });

export const taskSchema = z.discriminatedUnion("type", [
  /** Pick the right-hand answer for each left-hand item. */
  z.strictObject({
    type: z.literal("match"),
    ...taskBase,
    pairs: z
      .array(z.strictObject({ id, left: z.string().min(1), right: z.string().min(1) }))
      .min(3)
      .refine(uniqueIds, "pair ids must be unique")
      .refine((pairs) => new Set(pairs.map((p) => p.right)).size === pairs.length, "right sides must be unique"),
  }),
  /** Put steps in order. The file lists them in the right order. */
  z.strictObject({
    type: z.literal("order"),
    ...taskBase,
    steps: z.array(textItem).min(3).refine(uniqueIds, "step ids must be unique"),
  }),
  /** Type short answers, such as a subnet mask. Capitals and outer spaces don't matter. */
  z.strictObject({
    type: z.literal("fill-in"),
    ...taskBase,
    questions: z
      .array(z.strictObject({ id, prompt: z.string().min(1), answers: z.array(z.string().min(1)).min(1), hint: z.string().min(1) }))
      .min(1)
      .refine(uniqueIds, "question ids must be unique"),
  }),
  /** Tick off a real task as you do it. */
  z.strictObject({
    type: z.literal("checklist"),
    ...taskBase,
    items: z.array(textItem).min(2).refine(uniqueIds, "item ids must be unique"),
  }),
]);

const examBase = {
  /** Saved with each attempt, so don't change it once the exam is live. */
  id,
  /** Official exam objective, such as "1.2". The part before the dot is the domain. */
  objective: z.string().regex(/^\d+\.\d+$/, 'must look like "1.2", in quotes'),
  prompt: z.string().min(1),
  /** Shown afterwards. Says why the answer is right, and why the tempting wrong ones aren't. */
  explanation: z.string().min(1),
};

export const examQuestionSchema = z.discriminatedUnion("type", [
  /** Pick one option, or more when there are several answers. */
  z
    .strictObject({
      type: z.literal("choice"),
      ...examBase,
      options: z.array(textItem).min(4).max(6).refine(uniqueIds, "option ids must be unique"),
      /** The ids of the right options. */
      answers: z.array(id).min(1).max(3),
    })
    .refine((q) => q.answers.every((answer) => q.options.some((option) => option.id === answer)), "answers must be option ids"),
  /** Pick the right-hand answer for each left-hand item. Several items may share one. */
  z.strictObject({
    type: z.literal("match"),
    ...examBase,
    pairs: z
      .array(z.strictObject({ id, left: z.string().min(1), right: z.string().min(1) }))
      .min(3)
      .refine(uniqueIds, "pair ids must be unique"),
  }),
  /** Put steps in order. The file lists them in the right order. */
  z.strictObject({
    type: z.literal("order"),
    ...examBase,
    steps: z.array(textItem).min(3).refine(uniqueIds, "step ids must be unique"),
  }),
]);

export const examSchema = z.strictObject({
  title: z.string().min(1),
  status: z.enum(["needs-review", "reviewed"]),
  minutes: z.number().int().positive(),
  /** On CompTIA's scale of 100 to 900. */
  passingScore: z.number().int().min(100).max(900),
  /** At most 100, which is also the limit in the database. */
  questions: z.array(examQuestionSchema).min(1).max(100).refine(uniqueIds, "question ids must be unique"),
});

export type Exam = z.infer<typeof examSchema> & { slug: string };
export type ExamQuestion = z.infer<typeof examQuestionSchema>;
export type ExamQuestionOf<T extends ExamQuestion["type"]> = Extract<ExamQuestion, { type: T }>;

export type Quiz = z.infer<typeof quizSchema>;
export type SectionQuiz = z.infer<typeof sectionQuizSchema> & { slug: string };
/** A section quiz's questions also name the lesson they come from. */
export type Question = Quiz["questions"][number] & { lesson?: string };
export type Task = z.infer<typeof taskSchema>;
export type TaskOf<T extends Task["type"]> = Extract<Task, { type: T }>;
