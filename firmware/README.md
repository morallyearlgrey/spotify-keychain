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
JPEG: server delivers a 184x184 baseline image. QR: server sends packed module rows; firmware draws integer-sized modules with a four-module quiet zone.
The stock Adafruit font supports ASCII. Non-ASCII names currently display fallback question marks; Unicode font support is a future enhancement.
The Cassette mix mode uses an embedded Kalam handwriting font for the song-by-artist paper label, animated reels, and an album-cover-derived background. Its font is included in the single sketch. See ../design/CASSETTE-DISPLAY.md for the required display-mode migration and setup steps.
Sketch is compilation-tested, not uploaded or physically fit-tested. Existing BAT solder bridges must be repaired and checked before powering the battery circuit.
