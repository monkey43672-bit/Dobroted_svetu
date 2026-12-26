import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DOBROTEĎ SVĚTU",
  description: "Protože nikdo by na své problémy neměl být sám. ❤️",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs">
      <body>{children}</body>
    </html>
  );
}
