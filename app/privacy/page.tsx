import Link from "next/link";
export default function Page() {
  return (
    <section className="narrow-page prose">
      <h1 className="page-title">Privacy</h1>
      <p>
        Charmix stores your application name, Spotify identity, selected display
        settings, saved invitations, and the latest playback snapshot so your
        keychain can update while the browser is closed.
      </p>
      <p>
        Spotify handles your password. Authorization tokens are encrypted and
        kept server-side. Your Wi-Fi password stays on the ESP32. Playback
        snapshots are replaced, not collected as listening history.
      </p>
      <p>
        Signing out closes your browser session. Disconnecting Spotify in
        Account removes our stored Spotify authorization, playback snapshot, and
        saved invitation links and stops future Spotify requests. Your account
        profile remains available if you reconnect.
      </p>
      <p>
        Device keys let your single keychain read its configuration. Replacing
        the key in Keychain settings revokes the old device key.
      </p>
      <Link className="button primary" href="/account">
        Manage your connection
      </Link>
    </section>
  );
}
