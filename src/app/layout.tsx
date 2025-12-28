import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from '@clerk/nextjs';
import { ServiceWorkerProvider } from '@/components/offline/ServiceWorkerProvider';
import { OfflineIndicator } from '@/components/offline/OfflineIndicator';
import { NativeAppWrapper } from '@/components/native/NativeAppWrapper';
import { SkipLink } from '@/components/ui/SkipLink';
import { PerformanceProvider } from '@/hooks/usePerformanceMonitoring';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "The Farsan Hunter",
  description: "Discover authentic Gujarati street food with AI-powered recommendations",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Farsan Hunter",
  },
  icons: {
    icon: "/icon-192x192.png",
    apple: "/icon-192x192.png",
  },
  keywords: ["gujarati food", "street food", "food discovery", "AI recommendations", "PWA"],
  authors: [{ name: "Farsan Hunter Team" }],
  creator: "Farsan Hunter",
  publisher: "Farsan Hunter",
  robots: "index, follow",
  openGraph: {
    title: "The Farsan Hunter",
    description: "Discover authentic Gujarati street food with AI-powered recommendations",
    type: "website",
    locale: "en_US",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1e293b",
  viewportFit: "cover", // For safe area support
};

// Check if Clerk is configured
const isClerkConfigured = () => {
  return (
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY !== 'your_clerk_publishable_key_here'
  );
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* Skip Links for Accessibility */}
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <SkipLink href="#navigation">Skip to navigation</SkipLink>
        
        <PerformanceProvider>
          <ServiceWorkerProvider>
            <NativeAppWrapper>
              <OfflineIndicator />
              {children}
            </NativeAppWrapper>
          </ServiceWorkerProvider>
        </PerformanceProvider>
        
        {/* Live region for screen reader announcements */}
        <div 
          id="accessibility-announcements" 
          aria-live="polite" 
          aria-atomic="true" 
          className="sr-only"
        />
      </body>
    </html>
  );

  // Only wrap with ClerkProvider if configured
  if (isClerkConfigured()) {
    return (
      <ClerkProvider>
        {content}
      </ClerkProvider>
    );
  }

  return content;
}
