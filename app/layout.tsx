import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/components/app-provider";
import { Shell } from "@/components/shell";
import "./globals.css";
import "./vintage-home.css";
import "./vintage-account.css";
import "./charmix.css";
import localFont from "next/font/local";
const geist = localFont({
  src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-pocket",
  display: "swap",
  weight: "100 900",
});
export const metadata: Metadata = {
  title: "Charmix",
  description:
    "Choose what your Spotify keychain displays and share playlists and Jams from its screen.",
};
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f2eadb",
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
