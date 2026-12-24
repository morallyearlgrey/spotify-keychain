# Vintage cassette frontend concepts

All four concept PNGs were generated with the built-in Image Gen tool. They are implementation references, not page backgrounds or substitute UI. The adjacent `*-prompt.txt` files contain the full generation prompts. All selected PNGs are saved in this project; default generated originals remain untouched.

## Shared system

- Paper canvas: `#F2EADB`, subtly textured without a gradient or translucent wash.
- Ink: `#191919`.
- Primary/mustard: `#DFA05D`.
- Brick: `#AC5045`.
- Sage: `#658761`.
- Headings/brand: editorial bold serif, Georgia or a close Cormorant-style face.
- Body: readable restrained sans; use the app's existing local face if suitable.
- Navigation, buttons, utility labels: compact mono, with consistent scale and spacing.
- Cassette spines/Polaroid captions: existing Kalam handwritten face.
- Geometry: thin ink rules, rectangular tactile buttons, minimal corner rounding. No glass, gradient or generic card system.
- Native concept image dimensions: **1488 × 1056** pixels for all four files.

## Home

`home-concept.png`: quiet shared header; two-column hero with headline left and one large Three.js cassette right. Exact main copy: “Your music. On the flip side.” and “A little player for the music you take with you.” Main CTA “Get started”. Model label pocket./SIDE A, charcoal shell, cream label, mustard/brick/sage stripes, silver toothed hubs and screws. Small caption “DRAG TO TURN · CLICK TO SPIN”. Bottom “GET STARTED” cue and down arrow. No eyebrow or filler sections.

Home interactions come from the user request: drag rotates, click toggles spin, Get started separates model parts upward/downward before navigation. Guests continue to the auth flow; authenticated listeners continue to Displays. No music or sound is required.

## Displays

`displays-concept.png`: large “Pick your display.” heading and “Pick a tape. Make it yours.” Four upright spines on one ledge: **Now playing**, **Cassette mix**, **Shared playlist**, **Join a Jam**. There is no vinyl mode. Each has a vertical handwritten title and a restrained color end-label.

Selected jacket opens/folds left. Its left inside cover has a taped portrait Polaroid with the native LCD preview; its right side contains a portrait cassette with spinning reels. Right-side open text/control area contains selected title and the mustard “Use this display” button. The reference state uses “Now playing”, “Artwork, artist & a little moment in time.” and “LIVE PLAYER”. The small shelf instruction is “PULL A TAPE FROM THE SHELF”. Configuration forms for playlist/Jam should use the same native paper form system without altering existing backend modes or URL semantics.

The Polaroid's sample “Your song”/“Your artist” text and abstract image are fallback preview data, not a claim that a real track is playing. Prefer actual connected playback when available.

## Account

`account-concept.png`: title “Your corner.” and subtitle “A few things that make it yours.” Open two-column ledger with a thin vertical separator. Left: Display name field, existing explanatory text, Spotify connection row/Reconnect, Save changes button. Right: Set up your keychain, Sign out, Disconnect Spotify as three ruled rows. Fine print and existing footer remain. “Kai” is a dynamic example, not a hardcoded profile value.

No cassette illustration or extra account fields. Keep existing confirmation and error states accessible within this typography/color system.

## Authentication

`auth-concept.png`: quiet guest header and centered provider-only auth sheet with a tricolor rule. Title “Your music, anywhere.”, supporting “Sign in to your pocket account.”, mustard “Continue with Spotify” button, “New here? Create an account”, and “No Spotify account? Create one at Spotify”. No email/password fields. Signup/onboarding uses this same component family with actual flow-specific copy; no additional identity provider is implied.

## Shared header/footer and responsive intent

Header brand “pocket.”, 64px desktop gutters in the briefs, thin rule. Guests see Home and Sign in; authenticated users see Home, Displays, Keychain and Account. Current route uses a simple ink underline. Footer: “A little music. A little closer.” and Privacy link.

On mobile, preserve the exact palette and type hierarchy, stack the home text/model, allow the physical tape row to scroll or scale without clipped labels, and place the selected cover/control area below it. Paper forms stack cleanly. Keep semantic buttons/links and keyboard focus. Respect reduced motion while keeping all navigation usable. Do not use the concept screenshots as production raster UI.
