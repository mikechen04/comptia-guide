import { expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { loadCerts, loadExams, loadRoadmap } from "@/lib/content/load";
import { site } from "@/lib/site";

it("lists every written lesson, mock exam and lab once, at the main address", () => {
  const urls = sitemap().map((page) => page.url);
  expect(new Set(urls).size).toBe(urls.length);
  expect(urls.every((url) => url.startsWith(`${site.url}/`))).toBe(true);
  for (const cert of loadCerts()) {
    for (const lesson of cert.lessons) {
      expect(urls.includes(`${site.url}/certs/${cert.slug}/${lesson.slug}`)).toBe(lesson.status !== "planned");
    }
    for (const exam of loadExams(cert)) expect(urls).toContain(`${site.url}/mock-exams/${cert.slug}/${exam.slug}`);
  }
  for (const stage of loadRoadmap(loadCerts())) {
    for (const lab of stage.labs) expect(urls).toContain(`${site.url}/roadmap/${lab.slug}`);
  }
});
