import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Virtual Try-On Canvas",
  description: "Interactive workspace for virtual try-on, powered by tldraw",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased h-full w-full overflow-hidden`}
    >
      <body className="h-full w-full overflow-hidden m-0 p-0">
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
