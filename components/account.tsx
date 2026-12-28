"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, KeyRound, LogOut } from "lucide-react";
import { useApp, post } from "./app-provider";
import { SpotifyIcon } from "./icons";
import { DisplayColors } from "./display-colors";

export function Account() {
  const { state, reload, loading } = useApp();
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState<
    "save" | "signout" | "disconnect" | null
  >(null);
  const [confirm, setConfirm] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const busy = pending !== null;

  useEffect(() => {
    if (!confirm || !dialogRef.current) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [confirm]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending("save");
    setError(false);
    setMessage("");
    try {
      await post("/api/profile", {
        display_name: name ?? state.profile?.display_name,
      });
      await reload();
      setMessage("Your name is saved.");
    } catch (error) {
      setError(true);
      setMessage((error as Error).message);
    } finally {
      setPending(null);
    }
  }
  async function leave(disconnect = false) {
    setPending(disconnect ? "disconnect" : "signout");
    setError(false);
    setMessage("");
    try {
      await post(disconnect ? "/api/auth/disconnect" : "/api/auth/signout");
      await reload();
      router.replace("/");
      router.refresh();
    } catch (error) {
      setError(true);
      setMessage((error as Error).message);
      setPending(null);
    }
  }
  if (!state.profile)
    return (
      <section className="account-page account-loading" role="status">
        <p>{loading ? "Opening your account…" : "Returning to your music…"}</p>
      </section>
    );
  return (
    <section className="account-page">
      <header className="account-heading">
        <h1 className="page-title">Account</h1>
        <p>Manage your Spotify connection and display settings.</p>
      </header>
      <div className="account-ledger">
        <form
          className="account-profile"
          onSubmit={submit}
          aria-busy={pending === "save"}
        >
          <label htmlFor="display-name">Display name</label>
          <input
            id="display-name"
            name="display_name"
            value={name ?? state.profile.display_name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            disabled={busy}
            autoComplete="nickname"
            aria-describedby="display-name-help"
            required
          />
          <p id="display-name-help" className="account-field-help">
            Your Charmix display name is separate from your Spotify name.
          </p>
          <div className="account-connection">
            <SpotifyIcon size={70} />
            <div>
              <strong>{state.profile.spotify_name}</strong>
              <span className="account-connection-status">
                <i
                  className={state.connected ? "connected" : ""}
                  aria-hidden="true"
                />
                {state.connected
                  ? "Spotify connected"
                  : "Spotify needs reconnecting"}
              </span>
            </div>
            <a href="/auth/login?intent=login" className="account-reconnect">
              Reconnect
            </a>
          </div>
          <button className="button primary account-save" disabled={busy}>
            <Check size={28} strokeWidth={2} />
            {pending === "save" ? "Saving…" : "Save changes"}
          </button>
          <p
            className="account-message"
            data-error={error}
            role={error ? "alert" : "status"}
          >
            {message}
          </p>
        </form>
        <div className="account-actions" aria-label="Account settings">
          <Link href="/keychain" className="account-action">
            <KeyRound size={46} strokeWidth={1.4} />
            <span>Set up your keychain</span>
            <ArrowRight size={30} strokeWidth={1.5} />
          </Link>
          <button
            className="account-action"
            onClick={() => leave()}
            disabled={busy}
          >
            <LogOut size={46} strokeWidth={1.4} />
            <span>{pending === "signout" ? "Signing out…" : "Sign out"}</span>
            <ArrowRight size={30} strokeWidth={1.5} />
          </button>
          <button
            className="account-action account-action-disconnect"
            onClick={() => {
              setMessage("");
              setError(false);
              setConfirm(true);
            }}
            disabled={busy}
          >
            <SpotifyIcon size={50} />
            <span>Disconnect Spotify</span>
            <ArrowRight size={30} strokeWidth={1.5} />
          </button>
        </div>
      </div>
      <DisplayColors />
      <p className="account-fine-print">
        Signing out closes this browser session. Your keychain can keep updating
        until you disconnect Spotify.
      </p>
      {confirm && (
        <dialog
          ref={dialogRef}
          className="account-confirm-dialog"
          aria-labelledby="disconnect-title"
          aria-describedby="disconnect-description"
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) setConfirm(false);
          }}
          onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              !busy &&
              (event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom)
            )
              setConfirm(false);
          }}
        >
          <h2 id="disconnect-title">Disconnect Spotify?</h2>
          <p id="disconnect-description">
            This stops playback updates and clears saved invitations. You can
            reconnect later.
          </p>
          {error && (
            <p className="account-dialog-error" role="alert">
              {message}
            </p>
          )}
          <button
            className="button account-confirm-disconnect"
            onClick={() => leave(true)}
            disabled={busy}
          >
            {pending === "disconnect" ? "Disconnecting…" : "Disconnect"}
          </button>
          <button
            ref={cancelRef}
            className="button account-confirm-cancel"
            onClick={() => setConfirm(false)}
            disabled={busy}
          >
            Keep connected
          </button>
        </dialog>
      )}
    </section>
  );
}
