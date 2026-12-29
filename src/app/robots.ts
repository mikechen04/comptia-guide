import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // /quizzes/ is raw data for the dashboard, not pages. Pages that shouldn't be listed say so
    // themselves, because search engines can't see that on a page they're blocked from.
    rules: { userAgent: "*", allow: "/", disallow: "/quizzes/" },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
