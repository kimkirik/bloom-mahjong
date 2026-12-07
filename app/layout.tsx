import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "라스트가든(키릭의 짝 맞추기 사천성게임)",
  description: "큰 화면으로 즐기는 라스트가든(키릭의 짝 맞추기 사천성게임). 9탄 라스트 가든 도전, 생생한 효과음, 점수 기록.",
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
