import type { Metadata } from "next";
import Link from "next/link";
import { normalizeStructuredData } from "@/lib/structured-data-identity";
import { isConsolidatedPage } from "@/lib/consolidated-pages";
import { answerPages } from "@/lib/llm-search-pages";
import { ogDefaults, site } from "@/lib/site-data";
import styles from "./page.module.css";

const pagePath = "/blog/";
const pageUrl = `${site.baseUrl}${pagePath}`;
const pageTitle = "Window Treatment Blog | Ventura County | 805 Shutters";
const pageDescription =
  "Guides and articles from 805 Shutters on choosing shutters, blinds, shades, and drapery for Ventura County homes and businesses.";

const comparisonGuide = {
  path: "/window-treatment-comparison-guide/",
  title: "Window Treatment Comparison Guide",
  description:
    "Compare shutters, shades, blinds, exterior shades, commercial roller shades, and motorized options for Ventura County homes and businesses.",
  image: "/images/portfolio-enhanced/uploaded-stacked-arch-shutters-wide.jpg",
  imageAlt: "Custom plantation shutters installed on tall Ventura County windows",
  eyebrow: "Comparison guide",
  updated: undefined as string | undefined
};

function cleanTitle(title: string) {
  return title.replace(/\s*\|\s*805 Shutters$/, "");
}

const blogPosts = [
  ...answerPages
    .filter((page) => !isConsolidatedPage(page.path))
    .map((page) => ({
      path: page.path,
      title: cleanTitle(page.h1 || page.title),
      description: page.description,
      image: page.image,
      imageAlt: page.imageAlt,
      eyebrow: page.eyebrow,
      updated: page.updated as string | undefined
    }))
    .sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? "")),
  comparisonGuide
];

function formatDate(value?: string) {
  if (!value) return null;
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  });
}

const blogJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Blog",
      "@id": `${pageUrl}#blog`,
      url: pageUrl,
      name: pageTitle,
      description: pageDescription,
      publisher: { "@id": `${site.baseUrl}#local-business` },
      blogPost: blogPosts.map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        url: `${site.baseUrl}${post.path}`,
        image: `${site.baseUrl}${post.image}`,
        ...(post.updated ? { dateModified: post.updated } : {})
      }))
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.baseUrl },
        { "@type": "ListItem", position: 2, name: "Blog", item: pageUrl }
      ]
    }
  ]
};

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: pagePath
  },
  openGraph: {
    ...ogDefaults,
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    images: [
      {
        url: "/images/805-hero-window-treatments.jpg",
        alt: "Custom window treatments installed in a Ventura County home"
      }
    ]
  }
};

export default function BlogPage() {
  return (
    <main className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(normalizeStructuredData(blogJsonLd)) }}
      />

      <section className={styles.hero}>
        <p className={styles.eyebrow}>805 Shutters blog</p>
        <h1>Window treatment guides for Ventura County homes.</h1>
        <p>
          Practical articles on choosing shutters, blinds, shades, and drapery: what fits each room, what it costs,
          and how measuring and installation work.
        </p>
        <div className={styles.actions}>
          <Link className="button primary" href="/book-consultation/">
            Book a Free Consultation
          </Link>
        </div>
      </section>

      <section className={styles.listSection} aria-label="Blog articles">
        <div className={styles.grid}>
          {blogPosts.map((post) => (
            <article className={styles.card} key={post.path}>
              <Link href={post.path} className={styles.cardMedia} tabIndex={-1} aria-hidden="true">
                <img src={post.image} alt="" loading="lazy" />
              </Link>
              <div className={styles.cardBody}>
                <p className={styles.cardMeta}>
                  {post.eyebrow}
                  {formatDate(post.updated) ? <span> · {formatDate(post.updated)}</span> : null}
                </p>
                <h2>
                  <Link href={post.path}>{post.title}</Link>
                </h2>
                <p>{post.description}</p>
                <Link className={styles.readMore} href={post.path} aria-label={`Read ${post.title}`}>
                  Read article
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
