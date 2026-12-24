import type { Metadata } from "next";
import { AppProvider } from "@/components/app-provider";
import { Shell } from "@/components/shell";
import "./globals.css";
import "./vintage-home.css";
import "./vintage-account.css";
import localFont from "next/font/local";
const geist = localFont({
  src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-pocket",
  display: "swap",
  weight: "100 900",
});
export const metadata: Metadata = {
  title: "pocket. — Your music, on the flip side",
  description:
    "Your music, your shared playlist, your Jam. A little closer on your personal keychain.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={geist.variable}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <AppProvider>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
