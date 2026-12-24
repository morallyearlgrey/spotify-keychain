# pocket.

A responsive Next.js controller and Arduino firmware for a single Spotify LCD keychain.

## Implemented

- Vintage paper UI in mustard, brick and sage; an interactive Three.js cassette home, left-folding display cases with taped LCD polaroids, invitation editors, ledger-style account and keychain setup.
- Server-verified private pages. Spotify signup reuses existing identities; a first-time login finishes account creation before entering the app.
- Supabase Auth OAuth callback; encrypted server-side Spotify provider tokens; independent refresh and database refresh leases.
- RLS-protected profiles, latest settings/snapshot, singleton device state; authenticated device requests and explicit applied-version acknowledgements.
- Now-playing data with a smooth local progress timer, per-display primary/secondary colors, genuine playlist Spotify Codes with covers, and Jam QR invitations. Original collaborator invitation links remain intact on the website.
- Copyable XIAO sketch: password-protected setup AP, Preferences storage, verified HTTPS, NTP, JPEG decoding, packed QR rendering, reconnects, screen toggle and setup long press.

## Run locally

Use Node 22.x (also pinned in package.json):

1. npm install
2. Copy .env.example to .env only for a NEW checkout. The original project's .env has been preserved and already has Supabase configuration.
3. npm run dev
4. Open http://localhost:3000

Development and build use webpack because Turbopack's FSEvent watcher could not start in the current sandbox.
Next.js instructions live in AGENTS.md and node_modules/next/dist/docs. If restricted file watching reports EMFILE, use WATCHPACK_POLLING=1000 npm run dev.

## Supabase

All four migrations in supabase/migrations have been applied to the configured project.
To provision another project, run npm run db:migrate using that project's POSTGRES_URL.
The migration runner records applied files in pocket_private.migrations.
All public application tables use RLS. Spotify/device credentials have no anon/authenticated read policies.
The service key is used only by server modules after session/device authentication.

## Spotify configuration

The configured Spotify credentials validate successfully, and Spotify sign-in is enabled in Supabase. A real production account sign-in completed successfully, including the final callback, application profile and saved Spotify authorization. Live playback and physical keychain updates are separate checks.

For Spotify's Personal tier, enable **Allow users without an email** in the Spotify provider settings. Personal apps do not receive Spotify email addresses; requiring one causes Supabase to reject the callback with "Error getting user email from external provider." Pocket identifies the account using the Supabase user ID and Spotify account ID. This provider-specific setting is enabled in the configured project.

For another environment, use these setup steps:

1. Create/select a Spotify Developer application for your own Personal-tier project.
2. Register https://YOUR_SUPABASE_PROJECT.supabase.co/auth/v1/callback as its redirect URI.
3. Enable the Spotify provider in Supabase Authentication with that app's Client ID and Client Secret. Enable **Allow users without an email** for this provider, then save.
4. Add the SAME SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to the local .env and Vercel server environment.
5. In Supabase Auth URL configuration, allow http://localhost:3000/auth/callback and your deployed HTTPS /auth/callback. Set the production Site URL to the deployed site.
6. Keep SPOTIFY_TOKEN_ENCRYPTION_KEY identical between environments sharing the database. A server-only random key was generated in the existing gitignored .env. Do not publish it or put it in browser/firmware code.
7. Complete an actual Spotify login to verify the callback and refresh-token capture. Some Supabase configurations may also require account/email confirmation.
   Spotify secrets are not requested in chat. They belong in local/server configuration and the provider dashboard.
   Supabase maintains the application session; it does NOT refresh Spotify provider tokens. Our server handles that separately.

## Vercel

Production is deployed at https://spotify-keychain.vercel.app in the existing kais-projects-288a47c2/spotify-keychain project. The refreshed CLI login was verified and all six runtime variables below were configured for Production. This frontend revision pins Node.js 22.x for deployment and local verification.

The user confirmed the production Site URL and https://spotify-keychain.vercel.app/auth/callback were saved in Supabase. The local http://localhost:3000/auth/callback remains available for development.

For a new Vercel environment, configure:

- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_PUBLISHABLE_KEY (or existing SUPABASE_ANON_KEY)
- SUPABASE_SECRET_KEY (or existing SUPABASE_SERVICE_ROLE_KEY)
- SPOTIFY_CLIENT_ID
- SPOTIFY_CLIENT_SECRET
- SPOTIFY_TOKEN_ENCRYPTION_KEY
  POSTGRES_URL is used by the migration/check scripts, not by normal runtime API routes.
  Do not expose server-only variables through NEXT_PUBLIC_.
  Run npm run build before deploying. The device needs a public HTTPS deployment; localhost is not a usable phone-hotspot backend.
  The live API checks, OAuth initiation and a complete production account login passed. Physical keychain sync remains a separate check.

Earlier deployments used the Vercel CLI. Source changes now use lowercase commits pushed to the linked GitHub repository after each completed change group; check Vercel deployment status separately. See DEPLOYMENT.md for the earlier production record.

## Firmware

Open firmware/spotify_keychain/spotify_keychain.ino in Arduino IDE, or use Download Arduino sketch on /keychain.
See firmware/README.md for libraries, wiring and provisioning.
Firmware does not contain Spotify or Supabase secrets. Generate a device key in the signed-in site's Keychain page and enter it into the ESP32 local portal.
One keychain can be claimed by one account. Other accounts cannot replace its credential.
Replacing the key invalidates the previous key. No fleet management or Bluetooth app is needed.

## Display behavior

- Browser and device request the latest configuration; Spotify polling is deduplicated by a database lease.
- Spotify playback uses a shared 2.5-second cache while playing and 5 seconds while paused. The browser polls every 3 seconds, with immediate refresh on focus. Retry-After pauses requests after throttling; album color extraction runs after the metadata response.
- The updated device polls every 2.5 seconds using a background network task. The LCD timer is interpolated every 200ms; image downloads do not block buttons or drawing. Network latency and Spotify throttling can delay new song metadata.
- A version is Applied only after the device POSTs an acknowledgement after drawing.
- Artwork is fetched only when a frame needs refreshing, re-encoded to 184px baseline JPEG and fitted without cropping.
- Jam invitations are pasted manually. There is no active-Jam discovery/verification through the public Web API.
- Playlist metadata lookup supports full open.spotify.com links and validated spotify.link redirects. If Spotify cannot provide metadata, enter a title manually; the cover shows an unavailable state. Never remove invite query parameters.
- Jam invitations are direct QR payloads with a white scanning quiet zone and a secondary-color frame. Playlist displays use a genuine Spotify-generated Code below the cover, on the primary-color background. Codes open the playlist in Spotify; use the separately preserved collaborator invitation on the website to grant editing rights.
- Primary and secondary colors can be saved independently for Now playing, Playlist and Jam from Account settings. The cassette mode retains its existing album-derived palette. Upload the updated Arduino sketch before expecting these changes on the physical LCD.
- Sign out closes the browser session. Disconnect Spotify deletes stored authorization, snapshot and invite links and stops subsequent Spotify fetches.
- The home stays public and never skips itself. Guests see Home, sign-in and account creation; /displays, /keychain and /account are checked on the server.
- Get started separates the cassette before navigation. Drag rotates the model; clicking the cassette or its keyboard control toggles spinning. Reduced-motion preferences skip the transition.
- Login and signup both use Spotify. Existing identities always reuse their profile; new login identities finish on /signup?finish=1. Someone without Spotify can follow the Spotify registration link.

## Verification

npm run lint
npm test
npm run test:database # real transaction, fixtures rolled back
npm run test:api # local server must be running
npm run build

The sketch compiled with ESP32 core 3.3.5, Adafruit GFX 2.0.0, Adafruit ST7735/ST7789 1.12.0, BusIO 1.17.4, ArduinoJson 7.4.3, TJpg_Decoder 1.1.0.
Compilation is not a physical hardware test; the board has not been flashed by this implementation pass.
The current design system and four Image Gen concepts/prompts are in design/vintage-cassette/. Earlier design references are retained as history.

Device protocol integration: npm run test:device exercises the real HTTP API against a temporary generated database fixture, then deletes only that fixture. It refuses to run if a real keychain is already registered. It does not call Spotify or flash hardware.
