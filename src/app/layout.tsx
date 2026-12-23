import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PREFERENCE_BOOT_SCRIPT } from "@/lib/boot-script";
import { SITE_URL, person } from "@/content/site";
import { SOCIAL_IMAGE } from "@/content/social";
import "./globals.css";

/* Inter (SIL OFL 1.1), self-hosted. Latin is preloaded; the peso sign comes
   from a 1 KB subset that loads only when ₱ is on the page. */
const inter = localFont({
  src: "../fonts/InterVariable-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: "Arial",
});
const interPeso = localFont({
  src: "../fonts/InterVariable-peso.woff2",
  variable: "--font-inter-peso",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B1" }],
});

const title = `${person.displayName} — ${person.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s · ${person.displayName}` },
  description: person.description,
  applicationName: person.displayName,
  authors: [{ name: person.fullName, url: SITE_URL }],
  creator: person.fullName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    title,
    description: person.description,
    url: "/",
    siteName: person.displayName,
    firstName: person.givenName,
    lastName: person.familyName,
    images: [SOCIAL_IMAGE],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: person.description,
    images: [SOCIAL_IMAGE],
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f2e9" },
    { media: "(prefers-color-scheme: dark)", color: "#171815" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${interPeso.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCE_BOOT_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
