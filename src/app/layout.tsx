import type { Metadata, Viewport } from "next";
import { guardScript } from "@/lib/homeGuard";
import "./globals.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "Live Tourist Map",
  manifest: `${BASE}/manifest.webmanifest`,
  icons: { icon: `${BASE}/icon-192.png`, apple: `${BASE}/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: "Live Tourist Map", statusBarStyle: "default" },
  description: "Korea in 3D: places, food, day plans and street walks for Seoul, Busan, the Gangwon coast and Jeju, in Korean, English, Chinese and Japanese.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#bfe4f7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: guardScript() }} />
        {children}
      </body>
    </html>
  );
}
