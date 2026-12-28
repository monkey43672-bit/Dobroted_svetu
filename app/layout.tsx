import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import LanguageSwitcher from "../components/LanguageSwitcher";

export const metadata: Metadata = {
  title: "DOBROKRUCH",
  description: "Protože nikdo by na své problémy neměl být sám. ❤️",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs">
      <body>
        <LanguageSwitcher />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
