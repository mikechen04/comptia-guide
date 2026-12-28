import { getCerts, loadLessonContent } from "@/lib/content/load";

// Each lesson's quiz as a static JSON file, so the dashboard can fetch only the ones it needs.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().flatMap((cert) =>
    cert.lessons.filter((lesson) => lesson.status !== "planned").map((lesson) => ({ cert: cert.slug, lesson: lesson.slug })),
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ cert: string; lesson: string }> }) {
  const { cert, lesson } = await params;
  return Response.json(loadLessonContent(cert, lesson).quiz.questions);
}
