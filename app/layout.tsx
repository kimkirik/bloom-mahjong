import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "BLOOM · 꽃과 과일 마작",
  description: "큰 화면으로 즐기는 꽃과 과일 마작. 20단계 도전, 생생한 효과음, 점수 기록.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/bloom-icon.png",
    shortcut: "/bloom-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head><link rel="preload" href="/fonts/Jua-Regular.ttf" as="font" type="font/ttf" crossOrigin="anonymous" /></head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
