import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { cookies } from "next/headers";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "FocusFlow", template: "%s · FocusFlow" },
  description: "Study smarter. Stay focused. Get things done. One workspace for assignments, study time and habits.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1226" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Saved by Settings. Read on the server, so the page never flashes the wrong colors.
  const theme = (await cookies()).get("theme")?.value;
  return (
    <html lang="en" className={geist.variable} data-theme={theme === "light" || theme === "dark" ? theme : undefined}>
      <body>
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
