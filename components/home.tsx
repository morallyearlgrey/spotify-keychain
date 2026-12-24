"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./app-provider";

const CassetteScene = dynamic(
  () => import("./cassette-scene").then((module) => module.CassetteScene),
  {
    ssr: false,
    loading: () => (
      <div
        className="vintage-cassette-loading"
        aria-label="Opening the cassette preview"
      />
    ),
  },
);

export function Home() {
  const router = useRouter();
  const { state } = useApp();
  const [spinning, setSpinning] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const destination = state.profile ? "/displays" : "/start";
  useEffect(() => {
    router.prefetch(destination);
  }, [destination, router]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function enter() {
    if (exploded) return;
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
    <section className="vintage-home" aria-label="Welcome to pocket">
      <div className="vintage-home__hero">
        <div className="vintage-home__intro">
          <h1>
            <span>Your music.</span>
            <span>On the flip side.</span>
          </h1>
          <p>A little player for the music you take with you.</p>
          <button
            className="vintage-home__start"
            onClick={enter}
            disabled={exploded}
            aria-busy={exploded}
          >
            <span>{exploded ? "Opening…" : "Get started"}</span>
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
              <span>3D PREVIEW UNAVAILABLE</span>
            ) : (
              <>
                <span>DRAG TO TURN</span>
                <span aria-hidden="true"> · </span>
                <button
                  onClick={() => setSpinning((value) => !value)}
                  disabled={exploded}
                  aria-pressed={spinning}
                >
                  {spinning ? "CLICK TO STOP" : "CLICK TO SPIN"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <button
        className="vintage-home__bottom-start"
        onClick={enter}
        disabled={exploded}
        aria-label="Get started with pocket"
      >
        <span>GET STARTED</span>
        <ArrowDown size={24} strokeWidth={1.4} />
      </button>
    </section>
  );
}
