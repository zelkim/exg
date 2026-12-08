import type { Metadata, Viewport } from "next";
import { Young_Serif } from "next/font/google";
import { MotionProvider } from "@/components/shell/motion-provider";
import "./globals.css";

const display = Young_Serif({
  variable: "--font-young-serif",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Monitoa", template: "%s · Monitoa" },
  applicationName: "Monitoa",
  appleWebApp: { title: "Monitoa" },
  description: "Draw names, share wishlists, and count down to opening day.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={display.variable} data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        <MotionProvider>
          <div
            id="app-root"
            className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col pr-[max(20px,var(--safe-right))] pl-[max(20px,var(--safe-left))]"
          >
            {children}
          </div>
        </MotionProvider>
      </body>
    </html>
  );
}
