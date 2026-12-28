import {
  admin,
  authenticated,
  failure,
  HttpError,
  json,
  sameOrigin,
} from "@/lib/server/supabase";
import { settingsSchema } from "@/lib/validation";
import { deviceQr } from "@/lib/server/qr";
import {
  DISPLAY_SETTINGS_FIELDS,
  resolvePlaylistId,
  resolvePlaylistMetadata,
} from "@/lib/server/playlist";
import { normalizeCustomPlaylistCover } from "@/lib/server/playlist-cover";
import {
  isPlainPlaylistShareLink,
  PLAYLIST_INVITE_QR_MODULE_LIMIT,
} from "@/lib/playlist-assets";

function checkInvitationSize(url: string, maxModulesWithMargin?: number) {
  if (!url) return;
  try {
    deviceQr(url, maxModulesWithMargin);
  } catch {
    throw new HttpError(
      400,
      "This link is too long for the LCD. Copy Spotify's shorter invitation link.",
    );
  }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { user } = await authenticated();
    const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return json(
        { error: parsed.error.issues[0]?.message || "Check the settings." },
        400,
      );

    const {
      playlist_url: playlistUrl,
      playlist_title: playlistTitle,
      playlist_code_mode: requestedCodeMode,
      playlist_invite_url: requestedInvite,
      playlist_custom_cover: requestedCover,
      ...other
    } = parsed.data;
    checkInvitationSize(other.jam_url);

    const db = admin();
    const { data: current, error: currentError } = await db
      .from("display_settings")
      .select("version,playlist_url,playlist_id,playlist_artwork_url,playlist_code_mode,playlist_invite_url")
      .eq("user_id", user.id)
      .single();
    if (currentError || !current)
      throw new HttpError(503, "Settings are temporarily unavailable.");

    const codeMode = requestedCodeMode ?? current.playlist_code_mode;
    const selection =
      playlistUrl ||
      (other.mode === "playlist" && codeMode === "collaborate" ? requestedInvite || "" : "");
    let id = selection ? current.playlist_id : "";
    let artwork = selection ? current.playlist_artwork_url : null;
    let title = selection ? playlistTitle : "";
    let warning: string | undefined;
    if (selection && (selection !== current.playlist_url || (other.mode === "playlist" && !id))) {
      const playlist = await resolvePlaylistMetadata(user.id, selection, title);
      id = playlist.id;
      artwork = playlist.artwork_url;
      title ||= playlist.title;
      warning = playlist.warning;
    }

    const selectionChanged = current.playlist_id
      ? id !== current.playlist_id
      : current.playlist_url !== selection;

    // Replacing a playlist drops the previous playlist's invitation and cover.
    let invite = "";
    if (selection) {
      if (requestedInvite !== undefined) {
        if (!selectionChanged || requestedInvite !== current.playlist_invite_url)
          invite = requestedInvite;
      } else if (!selectionChanged) {
        invite = current.playlist_invite_url;
      }
    }
    if (invite && (selectionChanged || invite !== current.playlist_invite_url)) {
      if (isPlainPlaylistShareLink(invite)) {
        throw new HttpError(
          400,
          "That link opens the playlist. Choose Invite collaborators in Spotify and paste that link instead.",
        );
      }
      checkInvitationSize(invite, PLAYLIST_INVITE_QR_MODULE_LIMIT);
      const invitePlaylist = invite === selection && id ? id : await resolvePlaylistId(invite);
      if (invitePlaylist !== id) {
        throw new HttpError(400, "Paste a collaborator invitation for the selected playlist.");
      }
    }

    const cover = requestedCover && selection
      ? await normalizeCustomPlaylistCover(requestedCover)
      : requestedCover === null || selectionChanged || !selection ? null : undefined;

    const { data, error } = await db
      .from("display_settings")
      .update({
        ...other,
        playlist_url: playlistUrl || (id ? "https://open.spotify.com/playlist/" + id : ""),
        playlist_title: title,
        playlist_id: id,
        playlist_artwork_url: artwork,
        playlist_code_mode: selection ? codeMode : "share",
        playlist_invite_url: invite,
        ...(cover === undefined ? {} : { playlist_cover_jpeg: cover }),
      })
      .eq("user_id", user.id)
      .eq("version", current.version)
      .select(DISPLAY_SETTINGS_FIELDS)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      throw new HttpError(409, "Your display settings changed. Try saving again.");
    }
    return json({ settings: data, ...(warning && !data.playlist_has_custom_cover ? { warning } : {}) });
  } catch (error) {
    return failure(error);
  }
}
