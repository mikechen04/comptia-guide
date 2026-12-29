import { domainOf } from "../exam";
import { lessonIdOf } from "../progress/progress";
import { rightAnswer, type AnswerKey, type PracticeQuestion } from "../review";
import { loadExams, loadLessonContent, loadSectionQuizzes } from "./load";
import type { Cert, LessonMeta, Question } from "./schema";

export type PracticeSet = { slug: string; title: string; questions: PracticeQuestion[] };

/** Puts a quiz question in the format that mock exams use. */
function fromQuiz({ id, prompt, options, answer }: Question, lesson: LessonMeta, page: string, certSlug: string): PracticeQuestion {
  const notes = Object.fromEntries(options.map((option) => [option.id, option.explanation]));
  return {
    question: {
      type: "choice",
      id,
      objective: lesson.objective,
      prompt,
      options: options.map((option) => ({ id: option.id, text: option.text })),
      answers: [answer],
      explanation: notes[answer]!,
    },
    notes,
    page,
    lessons: [linkTo(certSlug, lesson)],
  };
}

const linkTo = (certSlug: string, { slug, title }: LessonMeta) => ({ title, href: `/certs/${certSlug}/${slug}` });

/** Every lesson quiz, section quiz and mock exam of a cert, with all questions in one format. */
export function loadPracticeSets(cert: Cert): PracticeSet[] {
  const written = cert.lessons.filter((lesson) => lesson.status !== "planned");

  const quizzes = written.map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
    questions: loadLessonContent(cert.slug, lesson.slug).quiz.questions.map((question) =>
      fromQuiz(question, lesson, `/certs/${cert.slug}/${lesson.slug}`, cert.slug),
    ),
  }));

  const sections = loadSectionQuizzes(cert).map(({ domain, quiz }) => ({
    slug: quiz.slug,
    title: `${domain.title} section quiz`,
    questions: quiz.questions.map((question) => {
      // Loading the quiz already checked that the lesson is in this section.
      const lesson = domain.lessons.find(({ slug }) => slug === question.lesson)!;
      return fromQuiz(question, lesson, `/section-quizzes/${cert.slug}/${quiz.slug}`, cert.slug);
    }),
  }));

  const exams = loadExams(cert).map(({ slug, title, questions }) => ({
    slug,
    title,
    questions: questions.map((question): PracticeQuestion => ({
      question,
      page: `/mock-exams/${cert.slug}/${slug}`,
      lessons: written
        .filter((lesson) => lesson.objective === question.objective)
        .map((lesson) => linkTo(cert.slug, lesson)),
    })),
  }));

  return [...quizzes, ...sections, ...exams];
}

/** Just the answers, for finding mistakes in the browser. Full questions load only when they're practiced. */
export function loadAnswerKeys(cert: Cert): AnswerKey[] {
  return loadPracticeSets(cert).map(({ slug, title, questions }) => ({
    id: lessonIdOf(cert.slug, slug),
    title,
    questions: questions.map(({ question }) => ({
      id: question.id,
      domain: domainOf(question.objective),
      answer: rightAnswer(question),
    })),
  }));
}
