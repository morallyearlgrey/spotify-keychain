"use client";
import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Radio } from "lucide-react";
import { Mode, isPlaybackMode } from "@/lib/types";
import { useApp, post } from "./app-provider";
import { getDisplayColors } from "@/lib/display-theme";
import { LcdPreview } from "./lcd-preview";

const modes: {
  id: Mode;
  name: string;
  description: string;
  color: string;
  format: string;
}[] = [
  {
    id: "now_playing",
    name: "Now playing",
    description: "Artwork, artist & a little moment in time.",
    color: "#dfa05d",
    format: "LIVE PLAYER",
  },
  {
    id: "cassette",
    name: "Cassette mix",
    description: "Your song, on a little mixtape.",
    color: "#34332f",
    format: "A LITTLE MIXTAPE",
  },
  {
    id: "playlist",
    name: "Shared playlist",
    description: "Pass around the soundtrack.",
    color: "#658761",
    format: "COLLABORATIVE PLAYLIST",
  },
  {
    id: "jam",
    name: "Join a Jam",
    description: "Good company. Great music.",
    color: "#ac5045",
    format: "JAM INVITATION",
  },
];

function TapeReel() {
  return (
    <span className="tape-reel">
      <span className="tape-reel-hub">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} style={{ transform: `rotate(${i * 60}deg)` }} />
        ))}
      </span>
    </span>
  );
}
function ShelfCassette() {
  return (
    <div className="shelf-cassette" aria-hidden="true">
      <span className="cassette-screw screw-a" />
      <span className="cassette-screw screw-b" />
      <span className="cassette-screw screw-c" />
      <span className="cassette-screw screw-d" />
      <div className="cassette-label-paper">
        <span className="cassette-brand">pocket.</span>
        <div className="cassette-color-stripes">
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="cassette-reel-window">
        <TapeReel />
        <div className="cassette-tape-window" />
        <TapeReel />
      </div>
      <span className="cassette-side-label">SIDE A · STEREO</span>
    </div>
  );
}
export function Displays() {
  const { state, save, loading } = useApp();
  const router = useRouter();
  const [choice, setChoice] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selected = choice ?? state.settings.mode;
  const current = modes.find((m) => m.id === selected) ?? modes[0];
  const opened = choice !== null;
  async function apply() {
    if (!isPlaybackMode(selected)) {
      router.push("/displays/" + selected);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await save({ ...state.settings, mode: selected });
      setMessage("Saved—waiting for your keychain to sync.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not save. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="display-page">
      <div className="page-heading">
        <h1>Pick your display.</h1>
        <p>Pick a tape. Make it yours.</p>
      </div>
      <div
        className={
          "display-workspace " + (opened ? "shelf-open" : "shelf-closed")
        }
      >
        <div className="tape-library" aria-label="Display options">
          {modes.map((mode, i) => (
            <button
              key={mode.id}
              className={
                "tape-spine " + (choice === mode.id ? "is-pulled" : "")
              }
              onClick={() => {
                setChoice(mode.id);
                setMessage("");
              }}
              style={{ "--tape-color": mode.color } as CSSProperties}
              aria-expanded={choice === mode.id}
              aria-controls="opened-tape"
              aria-label={"Open " + mode.name}
            >
              <span className="spine-number">0{i + 1}</span>
              <span className="spine-name">{mode.name}</span>
              <span className="spine-stripes" />
              <span className="spine-foot">pocket.</span>
            </button>
          ))}
        </div>
        {opened ? (
          <>
            <div
              id="opened-tape"
              className="opened-tape"
              key={selected}
              style={{ "--tape-color": current.color } as CSSProperties}
            >
              <div className="case-lid">
                <div className="case-lid-inside">
                  <div className="polaroid">
                    <span className="paper-tape tape-left" />
                    <span className="paper-tape tape-right" />
                    <LcdPreview
                      mode={selected}
                      playback={state.playback}
                      sample={!state.playback && isPlaybackMode(selected)}
                      link={
                        selected === "playlist"
                          ? state.settings.playlist_url
                          : state.settings.jam_url
                      }
                      title={state.settings.playlist_title}
                      spotifyName={state.profile?.spotify_name || "Your"}
                      colors={getDisplayColors(state.settings, selected)}
                      playlistId={state.settings.playlist_id || ""}
                      playlistArtwork={
                        state.settings.playlist_artwork_url || ""
                      }
                    />
                    <span className="polaroid-caption">
                      {selected === "now_playing"
                        ? "your little now playing"
                        : selected === "cassette"
                          ? "a little mixtape"
                          : selected === "playlist"
                            ? "our shared soundtrack"
                            : "come on over"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="case-tape-half">
                <ShelfCassette />
              </div>
            </div>
            <div className="tape-details" key={selected + "-details"}>
              <h2>{current.name}</h2>
              <p>{current.description}</p>
              <span className="tape-format">{current.format}</span>
              <button
                className="button primary"
                disabled={busy || loading}
                onClick={apply}
              >
                {busy ? "Saving…" : "Use this display"}
                <ArrowRight size={21} />
              </button>
              <p className="shelf-message" role="status">
                {message ||
                  (state.settings.mode === selected
                    ? "Your current display."
                    : "")}
              </p>
              <button
                className="text-button"
                onClick={() => {
                  setChoice(null);
                  setMessage("");
                }}
              >
                <ArrowLeft size={14} /> Return to shelf
              </button>
            </div>
          </>
        ) : (
          <div className="shelf-instruction">
            <span className="hand-drawn-arrow" aria-hidden="true">
              ↙
            </span>
            <p>
              Your next little
              <br />
              soundtrack lives here.
            </p>
            <span>CHOOSE A TAPE TO OPEN IT</span>
          </div>
        )}
        <div className="wooden-shelf" aria-hidden="true" />
      </div>
      <div className="shelf-footer">
        <span>PULL A TAPE FROM THE SHELF</span>
        {opened && (
          <span>
            {!state.playback && isPlaybackMode(selected)
              ? "SAMPLE LCD PREVIEW"
              : isPlaybackMode(selected)
                ? "YOUR LCD PREVIEW"
                : selected === "playlist"
                  ? "SCAN THE CODE INSIDE SPOTIFY"
                  : "SCAN YOUR INVITATION TO TEST"}
          </span>
        )}
      </div>
    </section>
  );
}

export function DisplayForm({ mode }: { mode: "playlist" | "jam" }) {
  const { state, save } = useApp(),
    router = useRouter();
  const isPlaylist = mode === "playlist";
  const [playlistMetadata, setPlaylistMetadata] = useState<{
    url: string;
    id: string;
    artwork_url: string;
  } | null>(null);
  const [draftLink, setLink] = useState<string | null>(null),
    [draftTitle, setTitle] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [saved, setSaved] = useState(false);
  const link =
      draftLink ??
      (isPlaylist ? state.settings.playlist_url : state.settings.jam_url),
    title = draftTitle ?? state.settings.playlist_title;
  const savedPlaylist = link === state.settings.playlist_url;
  const previewMetadata =
    playlistMetadata?.url === link ? playlistMetadata : null;
  const previewPlaylistId =
    previewMetadata?.id ||
    (savedPlaylist ? state.settings.playlist_id : "") ||
    link.match(
      /open\.spotify\.com\/(?:intl-[a-z]+\/)?playlist\/([a-zA-Z0-9]{22})/,
    )?.[1] ||
    "";
  const previewArtwork =
    previewMetadata?.artwork_url ||
    (savedPlaylist ? state.settings.playlist_artwork_url : "") ||
    "";
  async function clearInvitation() {
    setLink("");
    setPlaylistMetadata(null);
    setSaved(false);
    if (!state.profile) return;
    setBusy(true);
    try {
      await save({
        ...state.settings,
        mode:
          state.settings.mode === mode ? "now_playing" : state.settings.mode,
        playlist_url: isPlaylist ? "" : state.settings.playlist_url,
        playlist_title: isPlaylist ? "" : state.settings.playlist_title,
        jam_url: isPlaylist ? state.settings.jam_url : "",
      });
      setMessage("Invitation cleared. Your keychain will update when online.");
      setSaved(true);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function lookup() {
    if (!link) {
      setMessage("Add your playlist invitation first.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const data = await post("/api/playlist", { url: link });
      setTitle(data.title);
      setPlaylistMetadata({
        url: link,
        id: data.id,
        artwork_url: data.artwork_url || "",
      });
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not find your playlist.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!state.profile) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setSaved(false);
    try {
      await save({
        ...state.settings,
        mode,
        playlist_url: isPlaylist ? link : state.settings.playlist_url,
        playlist_title: isPlaylist ? title : state.settings.playlist_title,
        jam_url: isPlaylist ? state.settings.jam_url : link,
      });
      setMessage("Saved—waiting for keychain.");
      setSaved(true);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="content-page">
      <Link href="/displays" className="back-link">
        <ArrowLeft size={17} />
        All displays
      </Link>
      <div className="page-heading">
        <h1>
          {isPlaylist ? "A playlist, together." : "Good company. Great music."}
        </h1>
        <p>
          {isPlaylist
            ? "An invitation to add to the soundtrack."
            : "Bring your current Jam along."}
        </p>
      </div>
      <div className="editor-grid">
        <form className="glass form-panel" onSubmit={submit}>
          <h2>{isPlaylist ? "Playlist invitation" : "Jam invitation"}</h2>
          <p className="muted">
            {isPlaylist
              ? "In Spotify, open your playlist → Invite collaborators → Copy link."
              : "In Spotify, start a Jam → Invite → Share link."}
          </p>
          <label htmlFor="invite">Invitation link</label>
          <input
            id="invite"
            type="url"
            required
            maxLength={1000}
            value={link}
            disabled={busy}
            onChange={(e) => {
              setLink(e.target.value);
              setSaved(false);
            }}
            placeholder="https://spotify.link/…"
            autoComplete="off"
          />
          {isPlaylist && (
            <>
              <div className="field-label">
                <label htmlFor="playlist-name">Playlist name</label>
                <button
                  className="text-button"
                  type="button"
                  onClick={lookup}
                  disabled={busy || !state.profile}
                >
                  Find name &amp; cover
                </button>
              </div>
              <input
                id="playlist-name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Our shared soundtrack"
                maxLength={100}
              />
              <p className="field-help">
                Spotify Codes open the playlist. Use the collaborator invitation
                to join. Keep the complete invitation link, including its
                parameters.
              </p>
            </>
          )}
          {!isPlaylist && (
            <p className="field-help">
              Your app creates the QR, not the Jam. Replace the invitation when
              you start a new session.
            </p>
          )}
          <button className="button primary full" disabled={busy}>
            {saved ? <Check size={18} /> : <Radio size={18} />}{" "}
            {busy
              ? "Saving…"
              : state.profile
                ? "Apply to keychain"
                : "Connect Spotify to apply"}
          </button>
          <button
            type="button"
            className="text-button"
            onClick={clearInvitation}
            disabled={busy}
          >
            Clear saved invitation
          </button>
          <p
            className={saved ? "success-message" : "form-message"}
            role="status"
          >
            {message}
          </p>
        </form>
        <div className="editor-preview">
          <LcdPreview
            mode={mode}
            link={link}
            title={title}
            spotifyName={state.profile?.spotify_name || "Your"}
            colors={getDisplayColors(state.settings, mode)}
            playlistId={previewPlaylistId}
            playlistArtwork={previewArtwork}
          />
          <p className="sample-label">
            {link
              ? isPlaylist
                ? "Spotify Code · scan inside Spotify"
                : "QR preview · scan to test"
              : "Add a link to preview your invitation"}
          </p>
          {link && (
            <a
              className="text-link"
              href={
                /^https:\/\/(open\.spotify\.com|spotify\.link)\//.test(link)
                  ? link
                  : undefined
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              {isPlaylist
                ? "Open collaborator invitation"
                : "Test invitation in Spotify"}{" "}
              <ArrowRight size={15} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
