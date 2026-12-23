import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";
import { publishedProjects } from "@/content/projects";
import { getProducts } from "@/content/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-21");
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/work`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    ...getProducts().map((p) => ({
      url: `${SITE_URL}/work/${p.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...publishedProjects().map((p) => ({
      url: `${SITE_URL}/work/${p.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: p.featured ? 0.8 : 0.6,
    })),
    { url: `${SITE_URL}/lab`, lastModified, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/resume`, lastModified, changeFrequency: "yearly", priority: 0.7 },
  ];
}
