import type { Metadata } from "next";
import { Archivo, Bodoni_Moda } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { ConditionalChrome } from "@/components/ConditionalChrome";
import { PublicActivityTracking } from "@/components/PublicActivityTracking";
import { GoogleTagManagerHead, GoogleTagManagerBody } from "@/components/GoogleTagManager";
import { CrmAuthRedirect } from "@/components/crm/CrmAuthRedirect";
import { absoluteUrl, machineReadableFeeds } from "@/lib/ai-search-data";
import { site } from "@/lib/site-data";
import { BusinessStructuredData } from "@/components/BusinessStructuredData";
import { normalizeStructuredData } from "@/lib/structured-data-identity";
import { buildSitemapEntries } from "@/lib/sitemap-xml";
import { localBusinessJsonLd } from "@/lib/structured-data";

const bodoniModa = Bodoni_Moda({
  preload: false,
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-bodoni-moda"
});

const theanoDidot = localFont({
  src: "../fonts/theano-didot-latin.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-theano-didot"
});

// Industrial grotesque used only for the "805 Commercial" wordmark
// (commercial mode). Variable font — weights set in CSS. Residential
// keeps the Theano Didot serif.
const archivo = Archivo({
  preload: false,
  subsets: ["latin"],
  display: "swap",
  variable: "--font-archivo"
});

const defaultTitle = "805 Shutters | Ventura County Window Treatments";
const defaultDescription =
  "Custom shutters, shades, blinds, and commercial window coverings across Ventura County.";

export const metadata: Metadata = {
  metadataBase: new URL(site.baseUrl),
  title: {
    default: defaultTitle,
    template: "%s"
  },
  description: defaultDescription,
  alternates: {
    canonical: "/"
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" }
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }]
  },
  openGraph: {
    type: "website",
    siteName: "805 Shutters",
    locale: "en_US",
    title: defaultTitle,
    description: defaultDescription,
    url: site.baseUrl,
    images: [
      {
        url: "/images/805-hero-window-treatments.jpg",
        width: 1774,
        height: 887,
        alt: "Custom window treatments installed in a Ventura County home"
      }
    ]
  },
  // Only declare the card type here. X/Twitter falls back to each page's
  // og:title / og:description / og:image, so per-page shares stay specific
  // instead of being overridden by a generic site-wide twitter:title.
  twitter: {
    card: "summary_large_image"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bodoniModa.variable} ${theanoDidot.variable} ${archivo.variable}`}>
      <head>
        <meta name="color-scheme" content="only light" />
        <GoogleTagManagerHead />
        <meta name="google-site-verification" content="0osZlIomEHhR-GFHzdCGTyivi1s9UtccMHBe2E-LuSM" />
        {machineReadableFeeds.map((feed) => (
          <link
            key={feed.href}
            rel="alternate"
            type={feed.contentType}
            title={feed.label}
            href={absoluteUrl(feed.href)}
          />
        ))}
        <meta name="ai-search-feeds" content={machineReadableFeeds.map((feed) => absoluteUrl(feed.href)).join(",")} />
      </head>
      <body>
        <GoogleTagManagerBody />
        <PublicActivityTracking />
        <CrmAuthRedirect />
        <BusinessStructuredData
          original={JSON.stringify(localBusinessJsonLd())}
          corrected={JSON.stringify(normalizeStructuredData(localBusinessJsonLd()))}
          paths={buildSitemapEntries().map((entry) => new URL(entry.url).pathname)}
        />
        <ConditionalChrome>{children}</ConditionalChrome>
      </body>
    </html>
  );
}
