"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Disc3, ListMusic, Radio } from "lucide-react";
import { getDisplayColors } from "@/lib/display-theme";
import { playlistIdFromUrl, spotifyPlaylistLink } from "@/lib/playlist-assets";
import { post, useApp } from "./app-provider";
import { LcdPreview, savedPlaylistPreview } from "./lcd-preview";
import "@/app/shared-playlist.css";

type PlaylistChoice = {
  id: string;
  title: string;
  artwork_url: string | null;
  url: string;
};

type LibraryPage = {
  items: PlaylistChoice[];
  next_offset: number | null;
};

type CodeMode = "share" | "collaborate";

async function libraryPage(offset: number, signal?: AbortSignal): Promise<LibraryPage> {
  const response = await fetch("/api/playlist/library?offset=" + offset, {
    cache: "no-store",
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not load your Spotify playlists.");
  return result;
}

function PlaylistThumbnail({ playlist }: { playlist: PlaylistChoice }) {
  return (
    <span className="playlist-picker-cover" aria-hidden="true">
      {playlist.artwork_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- Spotify supplies temporary artwork URLs.
        <img src={playlist.artwork_url} alt="" width={42} height={42} loading="lazy" />
      ) : (
        <Disc3 size={22} />
      )}
    </span>
  );
}

function PlaylistLibrary({
  selectedId,
  disabled,
  onSelect,
}: {
  selectedId?: string;
  disabled: boolean;
  onSelect: (playlist: PlaylistChoice) => void;
}) {
  const [page, setPage] = useState<LibraryPage | null>(null);
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const moreRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void libraryPage(0, controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setPage(result);
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Could not load your Spotify playlists.");
        }
      },
    );
    return () => {
      controller.abort();
      moreRequest.current?.abort();
    };
  }, [retry]);

  async function loadMore() {
    if (!page || page.next_offset === null || moreRequest.current) return;
    const controller = new AbortController();
    moreRequest.current = controller;
    setLoadingMore(true);
    setError("");
    try {
      const next = await libraryPage(page.next_offset, controller.signal);
      if (controller.signal.aborted) return;
      setPage({
        items: Array.from(new Map([...page.items, ...next.items].map((item) => [item.id, item])).values()),
        next_offset: next.next_offset,
      });
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : "Could not load more playlists.");
      }
    } finally {
      moreRequest.current = null;
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  }

  return (
    <div className="playlist-library">
      {!page && !error && <p className="field-help" role="status">Loading your Spotify playlists…</p>}
      {error && <p className="form-message" role="alert">{error}</p>}
      {!page && error && (
        <button
          className="button subtle"
          type="button"
          onClick={() => {
            setError("");
            setRetry((attempt) => attempt + 1);
          }}
        >
          Retry
        </button>
      )}
      {!!page && !page.items.length && (
        <p className="field-help" role="status">
          Spotify hasn’t returned any playlists. You can paste a playlist link below.
        </p>
      )}
      {!!page?.items.length && (
        <ul aria-label="Your Spotify playlists" className="playlist-library-list">
          {page.items.map((playlist) => (
            <li key={playlist.id}>
              <button
                type="button"
                className="playlist-library-item"
                aria-pressed={selectedId === playlist.id}
                disabled={disabled}
                onClick={() => onSelect(playlist)}
              >
                <PlaylistThumbnail playlist={playlist} />
                <span className="playlist-library-name">{playlist.title}</span>
                {selectedId === playlist.id ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {page && page.next_offset !== null && (
        <button className="button subtle playlist-more" type="button" disabled={disabled || loadingMore} onClick={loadMore}>
          {loadingMore ? "Loading…" : "Load more playlists"}
        </button>
      )}
    </div>
  );
}

async function squareCover(file: File, background: string): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG or WebP image.");
  }
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
  const image = await createImageBitmap(file);
  try {
    if (!image.width || !image.height || image.width * image.height > 25_000_000) {
      throw new Error("Choose an image under 25 megapixels.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 184;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the cover.");
    const side = Math.min(image.width, image.height);
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      image,
      (image.width - side) / 2, (image.height - side) / 2, side, side,
      0, 0, canvas.width, canvas.height,
    );
    return canvas.toDataURL("image/jpeg", 0.9);
  } finally {
    image.close();
  }
}

export function SharedPlaylistForm() {
  const { state, save, loading } = useApp();
  const { settings } = state;
  const colors = getDisplayColors(settings, "playlist");
  const savedPreview = savedPlaylistPreview(settings);
  const savedPlaylistId = savedPreview.playlistId || playlistIdFromUrl(settings.playlist_url);
  const [chosen, setChosen] = useState<PlaylistChoice | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [playlistLink, setPlaylistLink] = useState("");
  const [draftTitle, setTitle] = useState<string | null>(null);
  const [draftMode, setMode] = useState<CodeMode | null>(null);
  const [draftInvite, setInvite] = useState<string | null>(null);
  const [draftCover, setCover] = useState<string | null | undefined>();
  const coverRequest = useRef(0);
  const [coverLoading, setCoverLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  const playlist = chosen ?? (settings.playlist_url ? {
    id: savedPlaylistId || "",
    url: settings.playlist_url,
    title: settings.playlist_title,
    artwork_url: settings.playlist_artwork_url || null,
  } : null);
  const samePlaylist = !chosen || (
    Boolean(chosen.id && chosen.id === savedPlaylistId) || chosen.url === settings.playlist_url
  );
  const codeMode = draftMode ?? settings.playlist_code_mode ?? "share";
  const invite = draftInvite ?? (samePlaylist ? (settings.playlist_invite_url || "") : "");
  const inviteTarget = codeMode === "collaborate" ? invite.trim() : "";
  const collaborate = Boolean(inviteTarget);
  const title = draftTitle ?? playlist?.title ?? "";
  const selectedUrl = playlist?.url || "";
  const savedCover = samePlaylist && settings.playlist_has_custom_cover;
  const customCover = typeof draftCover === "string" || (draftCover === undefined && savedCover);
  const artwork = typeof draftCover === "string"
    ? draftCover
    : draftCover === undefined && savedCover
      ? savedPreview.playlistArtwork
      : playlist?.artwork_url || "";
  const shareDestination = playlist?.id ? "https://open.spotify.com/playlist/" + playlist.id : selectedUrl;
  const scanDestination = inviteTarget || shareDestination;
  const editing = busy || coverLoading;

  function choosePlaylist(choice: PlaylistChoice, keepInvite = false) {
    if (!keepInvite && (choice.id !== playlist?.id || !playlist?.id)) {
      setInvite("");
      coverRequest.current += 1;
      setCoverLoading(false);
      setCover(undefined);
    }
    setChosen(choice);
    setTitle(null);
    setFeedback(null);
    setShowLibrary(false);
  }

  async function findPlaylist(value: string, keepInvite = false) {
    const link = value.trim();
    if (!spotifyPlaylistLink(link)) {
      setFeedback({ text: "Enter a Spotify playlist link.", error: true });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const metadata: Omit<PlaylistChoice, "url"> = await post("/api/playlist", { url: link });
      choosePlaylist({
        ...metadata,
        url: "https://open.spotify.com/playlist/" + metadata.id,
      }, keepInvite);
    } catch (reason) {
      setFeedback({ text: reason instanceof Error ? reason.message : "Could not find your playlist.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function chooseCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const request = ++coverRequest.current;
    setCoverLoading(true);
    setFeedback(null);
    try {
      const cropped = await squareCover(file, colors.primary);
      if (request === coverRequest.current) setCover(cropped);
    } catch (reason) {
      if (request === coverRequest.current) {
        setFeedback({ text: reason instanceof Error ? reason.message : "Could not open that cover.", error: true });
      }
    } finally {
      if (request === coverRequest.current) setCoverLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing || !state.profile || !(selectedUrl || inviteTarget)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const response = {
        ...settings,
        mode: "playlist" as const,
        playlist_url: selectedUrl,
        playlist_title: title,
        playlist_code_mode: codeMode,
        playlist_invite_url: invite.trim(),
        ...(draftCover !== undefined ? { playlist_custom_cover: draftCover } : {}),
      };
      await save(response);
      setChosen(null);
      setTitle(null);
      setInvite(null);
      setMode(null);
      setCover(undefined);
      setFeedback({ text: "Saved. Waiting for your keychain to sync." });
    } catch (reason) {
      setFeedback({ text: reason instanceof Error ? reason.message : "Could not save your display.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-page">
      <Link href="/displays" className="back-link"><ArrowLeft size={17} />All displays</Link>
      <div className="page-heading"><h1 className="page-title">Shared playlist</h1></div>
      <div className="editor-grid shared-playlist-editor">
        <form className="glass form-panel shared-playlist-panel" onSubmit={submit}>
          <div className="playlist-section">
            <h2>Playlist</h2>
            {playlist && (
              <div className="playlist-current">
                <PlaylistThumbnail playlist={playlist} />
                <strong>{playlist.title || "Selected playlist"}</strong>
              </div>
            )}
            {state.connected ? (
              <button
                type="button"
                className="button subtle playlist-browse"
                aria-expanded={showLibrary}
                aria-controls="spotify-playlist-library"
                disabled={editing || loading}
                onClick={() => setShowLibrary((open) => !open)}
              >
                <ListMusic size={18} aria-hidden="true" />
                {showLibrary ? "Close Spotify playlists" : playlist ? "Change Spotify playlist" : "Choose a Spotify playlist"}
              </button>
            ) : (
              <p className="field-help"><Link className="text-link" href="/auth/login?intent=login">Connect Spotify</Link> to browse your playlists.</p>
            )}
            <div id="spotify-playlist-library" hidden={!showLibrary}>
              {showLibrary && <PlaylistLibrary key={state.profile?.id} selectedId={playlist?.id} onSelect={choosePlaylist} disabled={editing} />}
            </div>
            <details className="playlist-link-fallback">
              <summary>Paste a playlist link</summary>
              <label htmlFor="manual-playlist-url">Spotify playlist link</label>
              <div className="playlist-input-action">
                <input
                  id="manual-playlist-url"
                  value={playlistLink}
                  disabled={editing || loading}
                  onChange={(event) => setPlaylistLink(event.target.value)}
                  inputMode="url"
                  placeholder="https://open.spotify.com/playlist/…"
                  maxLength={1000}
                  autoComplete="off"
                />
                <button className="text-button" type="button" disabled={editing || !playlistLink.trim() || !state.profile} onClick={() => findPlaylist(playlistLink)}>
                  Load playlist
                </button>
              </div>
            </details>
            {playlist && (
              <>
                <label htmlFor="playlist-name">Display name</label>
                <input id="playlist-name" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={playlist.title || "Shared playlist"} maxLength={100} disabled={editing} />
              </>
            )}
          </div>

          <fieldset className="playlist-section playlist-code-options" disabled={editing || loading}>
            <legend>What people scan</legend>
            <label>
              <input type="radio" name="playlist-code-mode" checked={codeMode === "share"} onChange={() => setMode("share")} />
              <span><strong>Spotify Code</strong><span>Opens the playlist in Spotify.</span></span>
            </label>
            <label>
              <input type="radio" name="playlist-code-mode" checked={codeMode === "collaborate"} onChange={() => setMode("collaborate")} />
              <span><strong>Collaborator invite</strong><span>Shows a QR code guests can scan with their camera.</span></span>
            </label>
            {codeMode === "collaborate" && (
              <div className="playlist-invite-field">
                <label htmlFor="playlist-invite">Spotify collaborator invitation</label>
                <input
                  id="playlist-invite"
                  type="url"
                  value={invite}
                  onChange={(event) => {
                    setInvite(event.target.value);
                    setFeedback(null);
                  }}
                  placeholder="https://spotify.link/…"
                  maxLength={1000}
                  autoComplete="off"
                />
                <p className="field-help">
                  In Spotify, choose Invite collaborators and copy the whole link. Leave this blank to show the playlist’s Spotify Code.
                </p>
                {!playlist && invite.trim() && (
                  <button className="text-button" type="button" onClick={() => findPlaylist(invite, true)}>
                    Load playlist from invite
                  </button>
                )}
              </div>
            )}
          </fieldset>

          <details className="playlist-section playlist-custom-cover">
            <summary>Use your own square cover</summary>
            <label htmlFor="playlist-cover-upload">Upload cover image</label>
            <input
              id="playlist-cover-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={chooseCover}
              disabled={editing || loading || !(selectedUrl || inviteTarget)}
            />
            <p className="field-help">
              Charmix crops your uploaded image from the center to fill the square. The original cover in Spotify stays in place.
            </p>
            {coverLoading && <p role="status">Preparing your cover…</p>}
            {customCover && (
              <button className="text-button" type="button" disabled={editing} onClick={() => setCover(null)}>
                Use Spotify’s cover
              </button>
            )}
          </details>

          <button className="button primary full" disabled={editing || loading || !state.profile || !(selectedUrl || inviteTarget)}>
            {feedback && !feedback.error ? <Check size={18} /> : <Radio size={18} />}
            {busy ? "Working…" : "Apply to keychain"}
          </button>
          <p className={feedback?.error ? "form-message" : "success-message"} role={feedback?.error ? "alert" : "status"}>
            {feedback?.text}
          </p>
        </form>
        <div className="editor-preview">
          <LcdPreview
            mode="playlist"
            link={selectedUrl}
            title={title}
            connected={state.connected}
            colors={colors}
            playlistId={playlist?.id ?? ""}
            playlistArtwork={artwork}
            playlistCodeMode={codeMode}
            playlistInvite={invite}
          />
          <p className="sample-label">
            {collaborate ? "Invite QR · scan with your camera" : playlist ? "Spotify Code · scan inside Spotify" : "Choose a Spotify playlist to preview"}
          </p>
          {spotifyPlaylistLink(scanDestination) && (
            <a className="text-link" href={scanDestination} target="_blank" rel="noopener noreferrer">
              {collaborate ? "Open collaborator invitation" : "Open playlist in Spotify"} <ArrowRight size={15} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
