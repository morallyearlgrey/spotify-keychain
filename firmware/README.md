# XIAO setup

Open spotify_keychain/spotify_keychain.ino in Arduino IDE. The entire sketch is copyable into one matching .ino file.
Select XIAO_ESP32S3 in esp32 by Espressif Systems. Tested compile: core 3.3.5.

Install in Library Manager:

- Adafruit GFX Library (and Adafruit BusIO dependency)
- Adafruit ST7735 and ST7789 Library
- ArduinoJson 7.x
- TJpg_Decoder

## Confirmed wiring

XIAO 3V3 -> LCD VDD/VCC
XIAO GND -> LCD GND
D10 / GPIO9 -> LCD SDA (SPI MOSI)
D8 / GPIO7 -> LCD SCL (SPI clock)
D1 / GPIO2 -> LCD CS
D3 / GPIO4 -> LCD DC
D0 / GPIO1 -> LCD RST
D6 / GPIO43 -> LCD BL
Optional normally-open momentary button: D4 / GPIO5 to GND. Firmware uses INPUT_PULLUP, so an external 10k pullup is not required.
Onboard BOOT button can also reopen setup by holding it AFTER the sketch has started. Holding BOOT during reset instead enters the ESP32 bootloader.

## First connection

1. Upload by USB with correctly checked hardware. The XIAO's external antenna must be connected for Wi-Fi.
2. LCD shows a Keychain-Setup-XXXXXX network, random setup password and address 192.168.4.1.
3. Join that network from phone/computer and open http://192.168.4.1. The setup page works offline and uses no external assets.
4. Enter hotspot name/password, PUBLIC HTTPS website address and your generated 64-character device key.
5. Save; return to normal Wi-Fi/cellular and enable the hotspot. On iPhone, enable Allow Others to Join and, if needed, Maximize Compatibility.
6. Firmware saves settings in Preferences, connects to Wi-Fi, synchronizes its clock for TLS, and fetches /api/device/state.
7. Short press toggles screen/backlight; ESP32 stays online. Hold screen button or onboard BOOT for 4 seconds to reopen setup. A missing hotspot preserves existing credentials and retries.

## TLS and rendering

The sketch embeds ISRG Root X1, GTS Root R1 and GTS Root R4 from Node's trusted CA collection. It never calls setInsecure.
Time synchronization and a valid public certificate chain are required. If a future host uses another root, update the trusted root bundle; never bypass certificate validation.
The device state endpoint supplies the selected mode, formatted title, primary/secondary hex colors, brightness, and playback snapshot. Account credentials and Spotify tokens stay on the server; the device uses its own bearer key.

- Now playing uses the primary background, a readable black/white text color, Spotify header, 184×184 album cover, and secondary-color progress bar.
- Jam uses the formatted “join …'s jam!” title and a secondary-color border around the black/white QR. The four-module white quiet zone is preserved.
- Playlist uses the formatted “add songs to …!” title, a 184×184 cover above an official Spotify Code, and the primary background. The code JPEG is 232×58 at (4, 258), with a two-pixel secondary-color outline outside the image. It retains the official logo and complete quiet zones. If the official code is unavailable, the LCD shows a status instead of a made-up barcode. A Spotify Code opens the playlist; collaboration permissions still depend on the Spotify invitation.

The backend provides baseline JPEGs through authenticated `/api/device/artwork`, `/api/device/playlist-artwork`, and `/api/device/playlist-code` paths. The firmware downloads asset bytes in its network worker, then decodes/draws on the main loop. No album artwork or music audio is stored in the sketch.
The stock Adafruit font supports ASCII. Non-ASCII names currently display fallback question marks; Unicode font support is a future enhancement.
The Cassette mix mode uses an embedded Kalam handwriting font for the song-by-artist paper label, animated reels, and an album-cover-derived background. Its font is included in the single sketch. See ../design/CASSETTE-DISPLAY.md for the required display-mode migration and setup steps.
## Updates and acknowledgments

A worker task handles state requests, image downloads, and acknowledgments for every display mode. The main loop owns the LCD and buttons, so slow HTTPS requests do not freeze screen toggling, cassette reels, or the timer. Metadata arrives before any new image download; covers and codes are cached until their asset identity changes. The timer advances locally every 200 ms between snapshots, accounts for the snapshot timestamp, and stops extrapolating after 45 seconds without fresh playback. Stale playback is marked “Updates paused” (or “OFFLINE” on the cassette).

State requests default to every 2.5 seconds and respect `poll_after_ms`. Failed requests back off, and HTTP 429 uses the server's numeric `Retry-After`. Requests have bounded timeouts; response bodies are capped at 24 KB, covers at 70 KB, and codes at 30 KB. These are response limits, not static RAM reservations. A failed asset is retried after ten seconds. A version is acknowledged only after its required images and frame have been drawn; turning the screen off does not mark an unseen frame as applied.

Upload this updated sketch by USB to enable these LCD changes. Website changes alone cannot replace the firmware. Saved hotspot/device settings remain in Preferences, so a normal sketch upload does not require setup again.

The sketch is compilation-tested for XIAO_ESP32S3 with ESP32 core 3.3.5. Hardware upload, hotspot recovery, screen appearance, physical QR/Spotify Code scans, and runtime heap usage still need to be checked on the actual device.
