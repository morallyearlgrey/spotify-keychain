# Production deployment

- Website and ESP32 backend origin: https://spotify-keychain.vercel.app
- Vercel project: kais-projects-288a47c2/spotify-keychain
- Deployment: dpl_31kr69J28Mzx3NLAfXH8m68viBz9
- Deployment state: READY, Production
- Runtime: Node.js 26.x
- Source: local /Users/kaisprunger/spotify-keychain working tree, deployed through the CLI. GitHub was not changed.

## Environment

These keys are configured in Vercel Production. Actual values belong in the gitignored local environment and Vercel settings:

- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_PUBLISHABLE_KEY
- SUPABASE_SECRET_KEY
- SPOTIFY_CLIENT_ID
- SPOTIFY_CLIENT_SECRET
- SPOTIFY_TOKEN_ENCRYPTION_KEY

POSTGRES_URL is needed only for migration/database scripts. Keep the token-encryption key stable while retaining encrypted Spotify tokens in this database.

.vercelignore excludes local environment files, dependencies, build caches, Arduino caches and development-only files from source uploads. The canonical firmware remains included for the website's download endpoint.

## Redirects

Spotify application's redirect URI:

https://fttdcfbfkofbzyrpcjlu.supabase.co/auth/v1/callback

Supabase Site URL:

https://spotify-keychain.vercel.app

Supabase allowed website callback:

https://spotify-keychain.vercel.app/auth/callback

Local callback to keep for development:

http://localhost:3000/auth/callback

The production Site URL and allowed callback were confirmed saved by the user.

## Verified

- Local and Vercel production builds, TypeScript, ESLint and all four unit tests passed.
- Production HTTP API checks passed using TEST_BASE_URL=https://spotify-keychain.vercel.app node scripts/check-api.mjs.
- Live OAuth initiation matched Spotify client ID, provider callback, application callback and scopes. The PKCE cookie was secure and HTTP-only.
- The deployed website rendered correctly in the browser.

A real production Spotify account login has now passed, including the callback, profile creation and stored authorization. A physical ESP32 update is the next end-to-end check: generate a device key under Keychain and enter it and the backend origin above in the ESP32's local setup portal.

## Spotify Personal tier compatibility

The first login attempts failed in Supabase with "Error getting user email from external provider." Spotify Personal apps do not receive email addresses. The Spotify provider's **Allow users without an email** setting was enabled and saved with the user's approval. A fresh sign-in then completed successfully. This configuration fix applies immediately and does not require a new Vercel deployment.

Accounts remain authenticated through Spotify OAuth and identified by Spotify account ID and the Supabase user ID. No extra Spotify scopes or global email-authentication changes were needed.
