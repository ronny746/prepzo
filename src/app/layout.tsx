import type { Metadata, Viewport } from "next";
import { Anek_Latin, Onest } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// Both are variable fonts, so one small file each covers every weight.
// latin-ext holds the rupee sign.
const displayFont = Anek_Latin({ variable: "--font-display", subsets: ["latin", "latin-ext"] });
const sansFont = Onest({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Prepzo | Smart prep, learn anytime anywhere",
  description: "Prepzo helps learners prepare with live classes, study material, practice tests and personalised academic support.",
  verification: {
    google: "yU5LCWdoOQePc6YveoB50XzWjn3r-_pK_f_gRh0LnJc",
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      className={`${sansFont.variable} ${displayFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground overflow-x-hidden w-full max-w-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
