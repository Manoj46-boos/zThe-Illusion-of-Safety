import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "The Illusion of Safety — Video Studio",
  description:
    "Renders the Catastrophe Bonds documentary frame by frame — the Storm Register design, the Underwriter presenter, a neural voiceover and an original score. Outputs a YouTube-ready MP4.",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
