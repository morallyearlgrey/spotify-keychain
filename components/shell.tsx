"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { isProtectedPage } from "@/lib/auth-flow";
import { ArrowUpRight } from "lucide-react";
import { useApp } from "./app-provider";
const items = [
  { href: "/", label: "Home" },
  { href: "/displays", label: "Displays" },
  { href: "/keychain", label: "Keychain" },
  { href: "/account", label: "Account" },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { state, loading } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !state.profile && isProtectedPage(path))
      router.replace("/");
  }, [loading, state.profile, path, router]);
  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand" aria-label="pocket home">
          pocket.
        </Link>
        <nav className="navigation" aria-label="Main navigation">
          {items
            .filter((item) => item.href === "/" || !!state.profile)
            .map(({ href, label }) => {
              const active =
                href === "/" ? path === "/" : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={active ? "nav-item active" : "nav-item"}
                  aria-current={active ? "page" : undefined}
                >
                  {label}
                </Link>
              );
            })}
          {!state.profile && (
            <Link className="nav-signin" href="/login">
              Sign in <ArrowUpRight size={15} />
            </Link>
          )}
        </nav>
      </header>
      <main id="main-content">
        {state.profile && (state.error || state.playback_error) && (
          <div className="service-message" role="status">
            {state.error || state.playback_error}
          </div>
        )}
        {children}
      </main>
      <footer className="site-footer">
        <span>A little music. A little closer.</span>
        <Link href="/privacy">Privacy</Link>
      </footer>
    </>
  );
}
