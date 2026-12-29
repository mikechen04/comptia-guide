import { getCerts } from "@/lib/content/load";
import { loadPracticeSets } from "@/lib/content/practice";

// Each quiz and mock exam as a static JSON file, so practice can fetch only the ones it needs.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().flatMap((cert) => loadPracticeSets(cert).map((set) => ({ cert: cert.slug, quiz: set.slug })));
}

export async function GET(_request: Request, { params }: { params: Promise<{ cert: string; quiz: string }> }) {
  const slugs = await params;
  const cert = getCerts().find((c) => c.slug === slugs.cert);
  const set = cert && loadPracticeSets(cert).find((s) => s.slug === slugs.quiz);
  return set ? Response.json(set.questions) : new Response(null, { status: 404 });
}
