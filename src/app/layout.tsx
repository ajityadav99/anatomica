import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anatomica — Biodigital Human Anatomy Platform",
  description: "Interactive 3D human anatomy viewer for NEET exam preparation. Explore every organ system with photorealistic detail.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full overflow-hidden bg-[#0a0e1a] font-sans">{children}</body>
    </html>
  );
}
