import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Portfolio Assistant · Antonio Pavic",
  description:
    "Ask about Antonio Pavic’s projects, engineering experience and skills using your own AI Wallet.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
