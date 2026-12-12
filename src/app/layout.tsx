import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Catalog & Book Storefront",
    template: "%s | Author Catalog",
  },
  description:
    "Editorial book catalog and reading hub offering instant digital PDFs and Nigerian hard copies via Selar, and international hard copies via Amazon KDP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${lora.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] font-sans antialiased selection:bg-[#F3EDE2] selection:text-[#1C1917]">
        <header className="border-b border-[#E7E0D5] bg-[#FAF7F2]/95 backdrop-blur-xs sticky top-0 z-30">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] hover:text-[#9A3412] transition-colors"
            >
              EkeneTalks Books
            </Link>

          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[#E7E0D5] bg-[#F3EDE2]/60 mt-20">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-5 text-sm text-[#78716C]">
              <p>© {new Date().getFullYear()} EkeneTalks Books. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}