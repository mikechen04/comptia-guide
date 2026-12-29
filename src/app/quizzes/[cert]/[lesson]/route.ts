import { getCerts, loadLessonContent, loadSectionQuizzes } from "@/lib/content/load";

// Each lesson's quiz and each section quiz as a static JSON file, so the dashboard can fetch only the ones it needs.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().flatMap((cert) =>
    [
      ...cert.lessons.filter((lesson) => lesson.status !== "planned"),
      ...loadSectionQuizzes(cert).map(({ quiz }) => quiz),
    ].map(({ slug }) => ({ cert: cert.slug, lesson: slug })),
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ cert: string; lesson: string }> }) {
  const { cert, lesson } = await params;
  const sections = getCerts().filter(({ slug }) => slug === cert).flatMap((found) => loadSectionQuizzes(found));
  const section = sections.find(({ quiz }) => quiz.slug === lesson);
  return Response.json((section ?? loadLessonContent(cert, lesson)).quiz.questions);
}
