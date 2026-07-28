import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { SiteFaviconSync } from "@/components/layout/SiteFaviconSync";
import {
  fetchPublicSiteSettings,
  siteBrandWordmark,
  siteFaviconIcons,
} from "@/lib/api/site-settings";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const siteSettings = await fetchPublicSiteSettings();
  const brand = siteBrandWordmark(siteSettings);

  return {
    title: `${brand} Barber | Premium Barbershop`,
    description:
      "Premium barbershop experience in the Netherlands. Expert barbers, luxury atmosphere, and results that speak for themselves. Locations in Maarssen, Dordrecht, and Breukelen.",
    keywords: "barber, barbershop, haircut, Netherlands, luxury, premium",
    icons: siteFaviconIcons(siteSettings),
    openGraph: {
      type: "website",
      locale: "en_US",
      title: `${brand} Barber | Premium Barbershop`,
      description: "Premium barbershop experience in the Netherlands.",
      siteName: `${brand} Barber`,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await fetchPublicSiteSettings();

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        lang="en"
        dir="ltr"
        className={`${inter.variable} ${playfairDisplay.variable} min-h-screen bg-primary-dark antialiased`}
        suppressHydrationWarning
      >
        <SiteFaviconSync initialSettings={siteSettings} />
        {children}
      </body>
    </html>
  );
}
