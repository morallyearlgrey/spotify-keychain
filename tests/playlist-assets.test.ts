import test from "node:test";
import assert from "node:assert/strict";
import {
  PLAYLIST_INVITE_QR_MODULE_LIMIT,
  codeBackground,
  codeBarColor,
  isPlainPlaylistShareLink,
  playlistCodeMode,
  playlistCodeUrl,
  playlistDisplayTitle,
  playlistIdFromUrl,
  spotifyArtworkUrl,
  spotifyPlaylistLink,
} from "../lib/playlist-assets";

import { deviceQr } from "../lib/server/qr";
import { settingsSchema } from "../lib/validation";

const id = "37i9dQZF1DXcBWIGoYBM5M";

test("playlist ID extraction accepts invitations without discarding their original token", () => {
  const invitation = `https://open.spotify.com/playlist/${id}?si=share&pt=private-invite`;
  assert.equal(playlistIdFromUrl(invitation), id);
  assert.equal(spotifyPlaylistLink(invitation)?.href, invitation);
  assert.equal(
    playlistIdFromUrl(`https://open.spotify.com/intl-de/playlist/${id}/`),
    id,
  );
  assert.equal(
    spotifyPlaylistLink("https://spotify.link/short-code")?.hostname,
    "spotify.link",
  );
  assert.equal(playlistIdFromUrl("https://spotify.link/short-code"), null);
  assert.equal(playlistIdFromUrl(`https://open.spotify.com/track/${id}`), null);
  assert.equal(
    playlistIdFromUrl(`https://open.spotify.com/playlist/${id}extra`),
    null,
  );
});

test("playlist and cover URL validators reject lookalike hosts, HTTP, credentials and ports", () => {
  for (const value of [
    `http://open.spotify.com/playlist/${id}`,
    `https://open.spotify.com.evil.test/playlist/${id}`,
    `https://open.spotify.com@evil.test/playlist/${id}`,
    `https://user:password@open.spotify.com/playlist/${id}`,
    `https://open.spotify.com:444/playlist/${id}`,
    "https://localhost/playlist/example",
  ]) {
    assert.equal(spotifyPlaylistLink(value), null, value);
    assert.equal(playlistIdFromUrl(value), null, value);
  }
  for (const value of [
    "http://i.scdn.co/image/example",
    "https://i.scdn.co.evil.test/image/example",
    "https://user@i.scdn.co/image/example",
    "https://i.scdn.co:444/image/example",
    "https://localhost/image/example",
    null,
  ])
    assert.equal(spotifyArtworkUrl(value), null, String(value));
  assert.equal(
    spotifyArtworkUrl("https://i.scdn.co/image/example"),
    "https://i.scdn.co/image/example",
  );
  assert.equal(
    spotifyArtworkUrl("https://image-cdn-ak.spotifycdn.com/image/example"),
    "https://image-cdn-ak.spotifycdn.com/image/example",
  );
});

test("official Code URLs use a supported source size and contrasting bars for custom backgrounds", () => {
  assert.equal(codeBackground("DFA05D"), "#dfa05d");
  for (const value of [undefined, "red", "#fff", "#12345678", "url(example)"])
    assert.equal(codeBackground(value), "#101714");
  assert.equal(codeBarColor("#000000"), "white");
  assert.equal(codeBarColor("#ffffff"), "black");
  assert.equal(codeBarColor("#dfa05d"), "black");
  assert.equal(
    playlistCodeUrl(id, "#101714"),
    `https://scannables.scdn.co/uri/plain/jpeg/101714/white/640/spotify:playlist:${id}`,
  );
  assert.equal(
    playlistCodeUrl(id, "#DFA05D"),
    `https://scannables.scdn.co/uri/plain/jpeg/dfa05d/black/640/spotify:playlist:${id}`,
  );
  for (const value of ["", "../other", id + "/extra", "spotify:playlist:" + id])
    assert.equal(playlistCodeUrl(value, "#101714"), null);
});


test("collaboration falls back to the playlist share Code until there is an invitation", () => {
  const invite = "https://open.spotify.com/playlist/" + id + "?pt=private-invite";
  assert.equal(playlistCodeMode(undefined, invite), "share");
  assert.equal(playlistCodeMode("share", invite), "share");
  assert.equal(playlistCodeMode("collaborate", ""), "share");
  assert.equal(playlistCodeMode("collaborate", invite), "collaborate");
  assert.equal(playlistDisplayTitle("Road Trip", "share"), "open Road Trip on Spotify");
  assert.equal(playlistDisplayTitle("Road Trip", "collaborate"), "add songs to Road Trip!");
});

test("saved collaborator URLs retain the full token, with space left for readable QR modules", () => {
  const invite = "https://open.spotify.com/playlist/" + id + "?si=share&pt=a%2Bb%2Fc%3D";
  const result = settingsSchema.parse({
    mode: "playlist",
    playlist_url: "",
    playlist_title: "",
    playlist_code_mode: "collaborate",
    playlist_invite_url: invite,
    jam_url: "",
    brightness: 200,
  });
  assert.equal(result.playlist_invite_url, invite);
  const packed = deviceQr(invite, PLAYLIST_INVITE_QR_MODULE_LIMIT);
  assert.ok(Math.floor(174 / (packed.size + 8)) >= 2);
  assert.throws(
    () => deviceQr(invite + "abcdefg".repeat(85), PLAYLIST_INVITE_QR_MODULE_LIMIT),
    /too long/,
  );
});


test("ordinary direct share links are recognized without rejecting new invite token formats", () => {
  const url = "https://open.spotify.com/playlist/" + id;
  assert.equal(isPlainPlaylistShareLink(url), true);
  assert.equal(isPlainPlaylistShareLink(url + "?si=share&utm_source=app"), true);
  assert.equal(isPlainPlaylistShareLink(url + "?pt=invitation"), false);
  assert.equal(isPlainPlaylistShareLink(url + "?invite_token=another-format"), false);
  assert.equal(isPlainPlaylistShareLink("https://spotify.link/opaque"), false);
});
