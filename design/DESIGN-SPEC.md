# Current direction

The active interface is the vintage cassette redesign described in [vintage-cassette/design-system.md](vintage-cassette/design-system.md). The following specification is retained as the previous design history.

# pocket. implementation design

The user's approved direction combines sage liquid glass, music-selection depth, and raised-circle navigation.
References: supplied bottom-nav screenshots; music carousel; player cards; vinyl and metallic record inspiration.
Concepts: displays-desktop.png and mobile-flows.png, made with built-in Image Gen.
Tokens: background #e8f1ec, text #202a26, secondary #5c6b62, primary #264d35; translucent white surfaces, 30-40px radii, thin white highlights.
Typography: locally bundled variable Geist Sans (Arial/Helvetica fallback) with tightly tracked large headings and deliberately sized controls. No proprietary Spotify typeface.
Assets: turntable.png and sample-cover.png generated separately with built-in Image Gen; real Spotify artwork remains square, with no overlays or circular crop.
Components: shared shell/nav, reusable LCD preview, three-position carousel, invitation form, account panel, numbered setup steps.
Motion: carousel transforms, active circular nav, needle glow, transition from welcome; all respect prefers-reduced-motion.
Intentional corrections to concept: all LCD previews use the real 240:320 portrait aspect, not the desktop concept's landscape preview. The welcome page includes the required hello! even where the concept prioritizes the record. Account connection status is real, never seeded as connected. QR codes are actual encodings, not generated illustrative patterns. Account and setup pages use the same form tokens.
V1 is metadata display and invitations; the UI does not include inert playback transport controls.
