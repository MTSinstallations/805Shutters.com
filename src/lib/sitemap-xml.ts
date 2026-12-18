import { isConsolidatedPage } from "@/lib/consolidated-pages";
import type { MetadataRoute } from "next";
import { answerPages } from "@/lib/llm-search-pages";
import { allPages, site } from "@/lib/site-data";

// Omit lastmod where no verified per-page content date is available.
const COMPARISON_GUIDE_PATH = "/window-treatment-comparison-guide/";

function absoluteImageUrl(image: string) {
  if (/^https?:\/\//i.test(image)) return image;
  return `${site.baseUrl}${image.startsWith("/") ? image : `/${image}`}`;
}

function imageUrls(images: Array<string | undefined>) {
  return Array.from(new Set(images.filter((image): image is string => Boolean(image)).map(absoluteImageUrl)));
}

export function buildSitemapEntries(): MetadataRoute.Sitemap {
  const pageEntries: MetadataRoute.Sitemap = allPages.filter((page) => !page.noIndex).map((page) => {
    const isCommercialFocusPage = page.path === "/commercial-window-coverings/";
    const isCommercialPage = page.path.includes("commercial");

    return {
      url: `${site.baseUrl}${page.path}`,
      changeFrequency: page.path === "/" || isCommercialPage ? "weekly" : "monthly",
      priority: page.path === "/" ? 1 : isCommercialFocusPage ? 0.9 : isCommercialPage ? 0.8 : 0.7,
      images: imageUrls([page.image, ...(page.gallery ?? []).map((item) => item.image)])
    };
  });

  const bookingEntry: MetadataRoute.Sitemap[number] = {
    url: `${site.baseUrl}/book-consultation/`,
    changeFrequency: "weekly",
    priority: 0.9,
    images: imageUrls(["/images/805-hero-window-treatments.jpg"])
  };

  const officialIdentityEntry: MetadataRoute.Sitemap[number] = {
    url: `${site.baseUrl}${site.officialPath}`,
    changeFrequency: "monthly",
    priority: 0.8,
    images: imageUrls(["/brand/805-shutters-logo-exact-transparent.png"])
  };

  const comparisonGuideEntry: MetadataRoute.Sitemap[number] = {
    url: `${site.baseUrl}${COMPARISON_GUIDE_PATH}`,
    changeFrequency: "monthly",
    priority: 0.86,
    images: imageUrls(["/images/805-hero-window-treatments.jpg"])
  };

  const answerEntries: MetadataRoute.Sitemap = answerPages.map((page) => ({
    url: `${site.baseUrl}${page.path}`,
    lastModified: new Date(page.updated),
    changeFrequency: "monthly",
    priority: 0.82,
    images: imageUrls([page.image])
  }));

  const editorialEntries = ["/window-guide/", "/bay-window-project/"].map(path => ({
    url: site.baseUrl + path,
    lastModified: new Date("2026-11-18")
  }));

  const blogEntry: MetadataRoute.Sitemap[number] = {
    url: `${site.baseUrl}/blog/`,
    changeFrequency: "weekly",
    priority: 0.8
  };

  return [...pageEntries, ...editorialEntries, ...answerEntries, comparisonGuideEntry, blogEntry, bookingEntry, officialIdentityEntry]
    .filter((entry) => !isConsolidatedPage(new URL(entry.url).pathname));
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function formatDate(value: Date | string | undefined): string | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

export function renderSitemapUrlset(entries: MetadataRoute.Sitemap): string {
  const urls = entries
    .map((entry) => {
      const lastModified = formatDate(entry.lastModified);
      const lastModifiedTag = lastModified ? `\n    <lastmod>${lastModified}</lastmod>` : "";
      const changeFrequencyTag = entry.changeFrequency
        ? `\n    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`
        : "";
      const priorityTag = typeof entry.priority === "number" ? `\n    <priority>${entry.priority}</priority>` : "";
      const imageTags = (entry.images ?? [])
        .map((image) => `\n    <image:image><image:loc>${escapeXml(image)}</image:loc></image:image>`)
        .join("");

      return `  <url>
    <loc>${escapeXml(entry.url)}</loc>${lastModifiedTag}${changeFrequencyTag}${priorityTag}${imageTags}
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
}

export function renderSitemapIndex(entries: Array<{ lastModified?: Date | string; url: string }>): string {
  const sitemaps = entries
    .map((entry) => {
      const lastModified = formatDate(entry.lastModified);
      const lastModifiedTag = lastModified ? `\n    <lastmod>${lastModified}</lastmod>` : "";

      return `  <sitemap>
    <loc>${escapeXml(entry.url)}</loc>${lastModifiedTag}
  </sitemap>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps}
</sitemapindex>
`;
}
