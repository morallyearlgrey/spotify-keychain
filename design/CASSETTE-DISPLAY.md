# Cassette mix display

The display picker now includes **Cassette mix**, alongside Now playing, Playlist QR, and Jam QR. It uses the existing Spotify playback connection and LCD wiring.

- A charcoal cassette with turning reels sits above a cream, lined paper label.
- The label reads **Song name by Artist** in Kalam handwriting. Long labels advance through three-line pages every four seconds.
- A softened dominant color from the current album cover fills the screen background. Sage is the fallback when artwork is unavailable.
- Reels rotate while playback is active, stop when paused, and stop after 45 seconds without a successful device update.
- The progress bar and elapsed time update locally between server polls. Cassette-mode HTTPS polling runs in a background task to keep reel drawing responsive.

The website preview and firmware share the same 240 × 320 layout and font spacing. The embedded LCD font currently supports printable ASCII; unsupported characters appear as question marks.

## Put it on the keychain

1. Apply `supabase/migrations/202612230003_cassette_display.sql` to the project's Supabase database. It extends the existing display-mode constraint to permit `cassette`.
2. Deploy the updated Next.js app to Vercel. No extra environment variables or Spotify scopes are required.
3. Open `firmware/spotify_keychain/spotify_keychain.ino` in Arduino IDE, select **XIAO_ESP32S3**, and upload over USB. The sketch remains self-contained; no separate font header is needed.
4. Open the website's **Displays** page, choose **Cassette mix**, and press **Use this display**. With the hotspot connected, the keychain receives the selection on its next poll.

Existing saved hotspot credentials and device key remain in Preferences when normally uploading the sketch. Avoid choosing an erase-all-flash upload option if you want to retain them.

No additional components or wiring are needed. The installed Arduino libraries listed in `firmware/README.md` remain the same. Firmware reports version `pocket-1.1-cassette`.

## Local verification

The Next.js production build, ESLint, and eight unit checks pass. Checks cover mode validation, album-derived color handling, long-label wrapping, and compatibility with the embedded LCD font. The browser preview was checked for layout and rotating reels. See `cassette-display-preview.jpg`.

The updated sketch compiles for `esp32:esp32:XIAO_ESP32S3` with Espressif core 3.3.5: 1,127,171 bytes of flash (33%) and 51,624 bytes of static RAM (15%). Physical rendering and battery runtime have not been tested.

Cloud migration, production deployment, and physical firmware upload are separate steps; they were not performed for this local feature change.

## Font attribution

Kalam Regular, Copyright 2014 Indian Type Foundry, is distributed under the SIL Open Font License 1.1. Its license is included at `public/fonts/Kalam-OFL.txt`, and the complete license is embedded with the bitmap font in the Arduino sketch. The font source is the official Google Fonts repository, `ofl/kalam`.
