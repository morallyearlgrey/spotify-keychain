"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { CassetteTape, KeyRound, LogIn, Monitor, UserRound } from "lucide-react";
import { isProtectedPage } from "@/lib/auth-flow";
import { useApp } from "./app-provider";

const home = { href: "/", label: "charmix", icon: CassetteTape };
const accountItems = [
  home,
  { href: "/displays", label: "Displays", icon: Monitor },
  { href: "/keychain", label: "Keychain", icon: KeyRound },
  { href: "/account", label: "Account", icon: UserRound },
];
const guestItems = [home, { href: "/login", label: "Sign in", icon: LogIn }];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { state, loading } = useApp();
  const router = useRouter();
  const links = state.profile ? accountItems : guestItems;

  useEffect(() => {
    if (!loading && !state.profile && isProtectedPage(path)) router.replace("/");
  }, [loading, state.profile, path, router]);

  return (
    <>
      <header className="charmix-header">
        <nav className="charmix-nav" aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => {
            const active = path === href || (href !== "/" && path.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                className="charmix-nav__link"
                data-home={href === "/" ? "true" : undefined}
                aria-label={href === "/" ? "charmix home" : label}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={21} strokeWidth={2} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </header>
      <main id="main-content" className="charmix-main">
        {state.profile && (state.error || state.playback_error) && (
          <div className="service-message" role="status">
            {state.error || state.playback_error}
          </div>
        )}
        {children}
      </main>
    </>
  );
}
