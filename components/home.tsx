"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./app-provider";
import { CassettePlaceholder } from "./cassette-placeholder";

const CassetteScene = dynamic(
  () => import("./cassette-scene").then((module) => module.CassetteScene),
  {
    ssr: false,
    loading: () => (
      <div
        className="vintage-cassette-loading"
        role="img"
        aria-label="Charmix cassette"
      >
        <CassettePlaceholder />
      </div>
    ),
  },
);

export function Home() {
  const router = useRouter();
  const { state, loading } = useApp();
  const [spinning, setSpinning] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const destination = state.profile ? "/displays" : "/start";
  useEffect(() => {
    if (!loading) router.prefetch(destination);
  }, [destination, loading, router]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function enter() {
    if (exploded || loading) return;
    setSpinning(false);
    setExploded(true);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    timer.current = setTimeout(
      () => router.push(destination),
      reducedMotion ? 0 : 1050,
    );
  }
  return (
    <section className="vintage-home" aria-labelledby="home-title">
      <div className="vintage-home__hero">
        <div className="vintage-home__intro">
          <h1 id="home-title" className="page-title">Charmix</h1>
          <p>See what’s playing and share playlists or Jams from your keychain.</p>
          <button
            className="vintage-home__start"
            onClick={enter}
            disabled={exploded || loading}
            aria-busy={exploded || loading}
          >
            <span>
              {exploded || loading
                ? "Opening…"
                : state.profile ? "Go to displays" : "Get started"}
            </span>
            <ArrowRight size={27} strokeWidth={1.6} />
          </button>
        </div>
        <div className="vintage-home__object">
          <CassetteScene
            spinning={spinning}
            exploded={exploded}
            onToggle={() => setSpinning((value) => !value)}
            onReady={setSupported}
          />
          <div className="vintage-home__caption">
            {supported === false ? (
              <span>3D preview unavailable</span>
            ) : (
              <>
                <span>Drag to turn</span>
                <span aria-hidden="true"> · </span>
                <button
                  onClick={() => setSpinning((value) => !value)}
                  disabled={exploded}
                  aria-pressed={spinning}
                >
                  {spinning ? "Stop spinning" : "Spin cassette"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
