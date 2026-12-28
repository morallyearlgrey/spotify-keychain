"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SpotifyIcon } from "./icons";
import { useApp } from "./app-provider";

function ColorRule() {
  return (
    <div className="auth-color-rule" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}
function SpotifySignupLink() {
  return (
    <p className="spotify-signup-note">
      No Spotify account?{" "}
      <a
        href="https://www.spotify.com/signup/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Create one at Spotify <ArrowUpRight size={14} />
      </a>
    </p>
  );
}
export function AuthChoice() {
  const { state } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (state.profile) router.replace("/displays");
  }, [state.profile, router]);
  return (
    <section className="auth-page auth-choice">
      <ColorRule />
      <h1 className="page-title">Get started</h1>
      <p className="auth-subtitle">Connect your Spotify account to set up Charmix.</p>
      <div className="auth-panel">
        <Link className="button primary full" href="/login">
          Sign in
          <ArrowRight size={23} />
        </Link>
        <Link className="button subtle full" href="/signup">
          Create an account
          <ArrowRight size={23} />
        </Link>
        <SpotifySignupLink />
      </div>
    </section>
  );
}
export function AuthPage({ signup = false }: { signup?: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const { state } = useApp();
  const error = params.get("error");
  const finish = signup && params.get("finish") === "1" && state.connected;
  useEffect(() => {
    if (state.profile) router.replace("/displays");
  }, [state.profile, router]);
  return (
    <section className="auth-page">
      <ColorRule />
      <h1 className="page-title">
        {finish ? "Finish setup" : signup ? "Create an account" : "Sign in"}
      </h1>
      <p className="auth-subtitle">
        {finish
          ? "Spotify is connected. Choose your Charmix display name."
          : signup
            ? "Create your Charmix account with Spotify."
            : "Use Spotify to sign in to Charmix."}
      </p>
      <div className="auth-panel">
        {finish ? (
          <form action="/auth/complete" method="post">
            <label htmlFor="account-name">What should we call you?</label>
            <input
              id="account-name"
              name="display_name"
              maxLength={60}
              placeholder="Your display name (optional)"
              autoComplete="nickname"
            />
            <button className="button primary full" type="submit">
              Create my account
              <ArrowRight size={23} />
            </button>
          </form>
        ) : (
          <a
            className="button primary full"
            href={"/auth/login?intent=" + (signup ? "signup" : "login")}
          >
            <SpotifyIcon size={28} />
            {signup ? "Create account with Spotify" : "Continue with Spotify"}
            <ArrowRight size={23} />
          </a>
        )}
        {error && (
          <p className="form-message" role="alert">
            {error}
          </p>
        )}
        <p className="auth-switch">
          {signup ? "Already here? " : "New here? "}
          <Link href={signup ? "/login" : "/signup"}>
            {signup ? "Sign in" : "Create an account"}
          </Link>
        </p>
        <SpotifySignupLink />
      </div>
      <p className="auth-note">Your Spotify password stays with Spotify.</p>
    </section>
  );
}
