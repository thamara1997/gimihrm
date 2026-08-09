import type { Metadata } from "next";
import { Lato, Geist_Mono } from "next/font/google";
import "./globals.css";

const lato = Lato({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["100", "300", "400", "700", "900"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { TooltipProvider } from "@/components/ui/tooltip";
import { getOrganizationSettings } from '@/actions/settings';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getOrganizationSettings();
  return {
    title: settings.companyName,
    description: `HRM System for ${settings.companyName}`,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getOrganizationSettings();
  
  let primaryColor = settings.primaryColor;
  // Fix the default DB value which was just the coordinates
  if (primaryColor === '0.205 0 0' || (!primaryColor.startsWith('#') && !primaryColor.startsWith('oklch') && !primaryColor.startsWith('hsl'))) {
    primaryColor = `oklch(${primaryColor})`;
  }

  return (
    <html
      lang="en"
      className={`${lato.variable} ${geistMono.variable} h-full antialiased`}
      style={{ '--primary': primaryColor } as React.CSSProperties}
    >
      <head>
        {settings.faviconBase64 && (
          <link rel="icon" href={settings.faviconBase64} />
        )}
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground">
        <TooltipProvider delay={0}>{children}</TooltipProvider>
      </body>
    </html>
  );
}
