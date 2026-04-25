import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk"
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-ibm-plex-mono"
});

export const metadata: Metadata = {
  metadataBase: new URL("https://shopify-variant-optimizer.com"),
  title: {
    default: "Shopify Variant Optimizer",
    template: "%s | Shopify Variant Optimizer"
  },
  description:
    "Auto-optimize product variants based on real Shopify sales performance. Identify variants to discontinue, promote, or reorder before inventory mistakes compound.",
  applicationName: "Shopify Variant Optimizer",
  keywords: [
    "shopify inventory optimization",
    "variant profitability",
    "ecommerce operations",
    "shopify analytics",
    "dead stock reduction"
  ],
  openGraph: {
    type: "website",
    title: "Shopify Variant Optimizer",
    description:
      "Analyze Shopify variant performance and get action-ready recommendations to discontinue dead stock, promote winners, and reorder at the right time.",
    url: "https://shopify-variant-optimizer.com",
    siteName: "Shopify Variant Optimizer"
  },
  twitter: {
    card: "summary_large_image",
    title: "Shopify Variant Optimizer",
    description:
      "Auto-optimize product variants based on sales data with recommendation-driven inventory actions."
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
