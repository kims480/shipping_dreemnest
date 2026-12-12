import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { ThemeRegistry } from "@/components/ui/theme-registry";
import { AuthProvider } from "@/lib/auth";
import { LocaleProvider } from "@/lib/locale";
import { Sidebar } from "@/components/ui/nav";
import { JSON_LD, OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "دريم نست", "Dreem Nest", "توصيل الرياض", "الميل الأخير", "تتبع الشحنات", "خدمات التنفيذ",
    "last-mile delivery Riyadh", "fulfillment Saudi Arabia", "shipment tracking", "COD",
  ],
  // Home-page hreflang lives in sitemap.xml: Next 14 drops the ?lang= query from
  // root-path alternates in <head>, which would point every language at "/".
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "ar_SA",
    alternateLocale: ["en_US", "ur_PK"],
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
  category: "business",
};

export const viewport: Viewport = {
  themeColor: "#4b2e6f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${inter.variable} ${plexArabic.variable} h-full antialiased`}>
      <body className="min-h-full">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <AppRouterCacheProvider>
          <LocaleProvider>
            <ThemeRegistry>
              <AuthProvider>
                <Sidebar />
                <main className="lg:ps-60 min-h-screen bg-[#f7f5fb]">
                  {children}
                </main>
              </AuthProvider>
            </ThemeRegistry>
          </LocaleProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
