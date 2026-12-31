import type { MetadataRoute } from "next";
import { getCerts, getRoadmap, loadExams } from "@/lib/content/load";
import { site } from "@/lib/site";

/** Lists the study pages for search engines. New content joins by itself. */
export default function sitemap(): MetadataRoute.Sitemap {
  const certs = getCerts();
  const paths = [
    "/",
    "/mock-exams",
    "/roadmap",
    ...getRoadmap().flatMap((stage) => stage.labs.map((lab) => `/roadmap/${lab.slug}`)),
    ...certs.flatMap((cert) => [
      `/certs/${cert.slug}`,
      // Planned lessons have no page yet.
      ...cert.lessons.filter((lesson) => lesson.status !== "planned").map((lesson) => `/certs/${cert.slug}/${lesson.slug}`),
      ...loadExams(cert).map((exam) => `/mock-exams/${cert.slug}/${exam.slug}`),
    ]),
  ];
  return paths.map((path) => ({ url: site.url + path }));
}
