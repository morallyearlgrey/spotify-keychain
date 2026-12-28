// charmix. — XIAO ESP32-S3 + 240x320 ST7789 LCD
// Install: Adafruit GFX Library, Adafruit ST7735 and ST7789 Library,
// ArduinoJson (7.x), TJpg_Decoder. Select board XIAO_ESP32S3.
// On first start, join the password-protected network shown on the LCD.
// No Spotify credentials or Supabase server keys belong in this sketch.
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7789.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TJpg_Decoder.h>
#include <time.h>
#include <sys/time.h>
#include <math.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include <freertos/task.h>

const char ROOT_CA[] PROGMEM = R"PEM(
-----BEGIN CERTIFICATE-----
MIIFazCCA1OgAwIBAgIRAIIQz7DSQONZRGPgu2OCiwAwDQYJKoZIhvcNAQELBQAwTzELMAkG
A1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2VhcmNoIEdyb3VwMRUw
EwYDVQQDEwxJU1JHIFJvb3QgWDEwHhcNMTUwNjA0MTEwNDM4WhcNMzUwNjA0MTEwNDM4WjBP
MQswCQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJuZXQgU2VjdXJpdHkgUmVzZWFyY2ggR3Jv
dXAxFTATBgNVBAMTDElTUkcgUm9vdCBYMTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoC
ggIBAK3oJHP0FDfzm54rVygch77ct984kIxuPOZXoHj3dcKi/vVqbvYATyjb3miGbESTtrFj
/RQSa78f0uoxmyF+0TM8ukj13Xnfs7j/EvEhmkvBioZxaUpmZmyPfjxwv60pIgbz5MDmgK7i
S4+3mX6UA5/TR5d8mUgjU+g4rk8Kb4Mu0UlXjIB0ttov0DiNewNwIRt18jA8+o+u3dpjq+sW
T8KOEUt+zwvo/7V3LvSye0rgTBIlDHCNAymg4VMk7BPZ7hm/ELNKjD+Jo2FR3qyHB5T0Y3Hs
LuJvW5iB4YlcNHlsdu87kGJ55tukmi8mxdAQ4Q7e2RCOFvu396j3x+UCB5iPNgiV5+I3lg02
dZ77DnKxHZu8A/lJBdiB3QW0KtZB6awBdpUKD9jf1b0SHzUvKBds0pjBqAlkd25HN7rOrFle
aJ1/ctaJxQZBKT5ZPt0m9STJEadao0xAH0ahmbWnOlFuhjuefXKnEgV4We0+UXgVCwOPjdAv
BbI+e0ocS3MFEvzG6uBQE3xDk3SzynTnjh8BCNAw1FtxNrQHusEwMFxIt4I7mKZ9YIqioymC
zLq9gwQbooMDQaHWBfEbwrbwqHyGO0aoSCqI3Haadr8faqU9GY/rOPNk3sgrDQoo//fb4hVC
1CLQJ13hef4Y53CIrU7m2Ys6xt0nUW7/vGT1M0NPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIB
BjAPBgNVHRMBAf8EBTADAQH/MB0GA1UdDgQWBBR5tFnme7bl5AFzgAiIyBpY9umbbjANBgkq
hkiG9w0BAQsFAAOCAgEAVR9YqbyyqFDQDLHYGmkgJykIrGF1XIpu+ILlaS/V9lZLubhzEFnT
IZd+50xx+7LSYK05qAvqFyFWhfFQDlnrzuBZ6brJFe+GnY+EgPbk6ZGQ3BebYhtF8GaV0nxv
wuo77x/Py9auJ/GpsMiu/X1+mvoiBOv/2X/qkSsisRcOj/KKNFtY2PwByVS5uCbMiogziUwt
hDyC3+6WVwW6LLv3xLfHTjuCvjHIInNzktHCgKQ5ORAzI4JMPJ+GslWYHb4phowim57iaztX
OoJwTdwJx4nLCgdNbOhdjsnvzqvHu7UrTkXWStAmzOVyyghqpZXjFaH3pO3JLF+l+/+sKAIu
vtd7u+Nxe5AW0wdeRlN8NwdCjNPElpzVmbUq4JUagEiuTDkHzsxHpFKVK7q4+63SM1N95R1N
bdWhscdCb+ZAJzVcoyi3B43njTOQ5yOf+1CceWxG1bQVs5ZufpsMljq4Ui0/1lvh+wjChP4k
qKOJ2qxq4RgqsahDYVvTH9w7jXbyLeiNdd8XM2w9U/t7y0Ff/9yi0GE44Za4rF2LN9d11TPA
mRGunUHBcnWEvgJBQl9nJEiU0Zsnvgc/ubhPgXRR4Xq37Z0j4r7g1SgEEzwxA57demyPxgcY
xn/eR44/KJ4EBs+lVDR3veyJm+kXQ99b21/+jh5Xos1AnX5iItreGCc=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIFVzCCAz+gAwIBAgINAgPlk28xsBNJiGuiFzANBgkqhkiG9w0BAQwFADBHMQswCQYDVQQG
EwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RT
IFJvb3QgUjEwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAwMDAwWjBHMQswCQYDVQQGEwJV
UzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RTIFJv
b3QgUjEwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoICAQC2EQKLHuOhd5s73L+UPreV
p0A8of2C+X0yBoJx9vaMf/vo27xqLpeXo4xL+Sv2sfnOhB2x+cWX3u+58qPpvBKJXqeqUqv4
IyfLpLGcY9vXmX7wCl7raKb0xlpHDU0QM+NOsROjyBhsS+z8CZDfnWQpJSMHobTSPS5g4M/S
CYe7zUjwTcLCeoiKu7rPWRnWr4+wB7CeMfGCwcDfLqZtbBkOtdh+JhpFAz2weaSUKK0Pfybl
qAj+lug8aJRT7oM6iCsVlgmy4HqMLnXWnOunVmSPlk9orj2XwoSPwLxAwAtcvfaHszVsrBhQ
f4TgTM2S0yDpM7xSma8ytSmzJSq0SPly4cpk9+aCEI3oncKKiPo4Zor8Y/kB+Xj9e1x3+naH
+uzfsQ55lVe0vSbv1gHR6xYKu44LtcXFilWr06zqkUspzBmkMiVOKvFlRNACzqrOSbTqn3yD
sEB750Orp2yjj32JgfpMpf/VjsPOS+C12LOORc92wO1AK/1TD7Cn1TsNsYqiA94xrcx36m97
PtbfkSIS5r762DL8EGMUUXLeXdYWk70paDPvOmbsB4om3xPXV2V4J95eSRQAogB/mqghtqmx
lbCluQ0WEdrHbEg8QOB+DVrNVjzRlwW5y0vtOUucxD/SVRNuJLDWcfr0wbrM7Rv1/oFB2ACY
PTrIrnqYNxgFlQIDAQABo0IwQDAOBgNVHQ8BAf8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAd
BgNVHQ4EFgQU5K8rJnEaK0gnhS9SZizv8IkTcT4wDQYJKoZIhvcNAQEMBQADggIBAJ+qQibb
C5u+/x6Wki4+omVKapi6Ist9wTrYggoGxval3sBOh2Z5ofmmWJyq+bXmYOfg6LEeQkEzCzc9
zolwFcq1JKjPa7XSQCGYzyI0zzvFIoTgxQ6KfF2I5DUkzps+GlQebtuyh6f88/qBVRRiClmp
IgUxPoLW7ttXNLwzldMXG+gnoot7TiYaelpkttGsN/H9oPM47HLwEXWdyzRSjeZ2axfG34ar
J45JK3VmgRAhpuo+9K4l/3wV3s6MJT/KYnAK9y8JZgfIPxz88NtFMN9iiMG1D53Dn0reWVlH
xYciNuaCp+0KueIHoI17eko8cdLiA6EfMgfdG+RCzgwARWGAtQsgWSl4vflVy2PFPEz0tv/b
al8xa5meLMFrUKTX5hgUvYU/Z6tGn6D/Qqc6f1zLXbBwHSs09dR2CQzreExZBfMzQsNhFRAb
d03OIozUhfJFfbdT6u9AWpQKXCBfTkBdYiJ23//OYb2MI3jSNwLgjt7RETeJ9r/tSQdirpLs
QBqvFAnZ0E6yove+7u7Y/9waLd64NnHi/Hm3lCXRSHNboTXns5lndcEZOitHTtNCjv0xyBZm
2tIMPNuzjsmhDYAPexZ3FL//2wmUspO8IFgV6dtxQ/PeEMMA3KgqlbbC1j+Qa3bbbP6MvPJw
NQzcmRk13NfIRmPVNnGuV/u3gm3c
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIICCTCCAY6gAwIBAgINAgPlwGjvYxqccpBQUjAKBggqhkjOPQQDAzBHMQswCQYDVQQGEwJV
UzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RTIFJv
b3QgUjQwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAwMDAwWjBHMQswCQYDVQQGEwJVUzEi
MCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3Qg
UjQwdjAQBgcqhkjOPQIBBgUrgQQAIgNiAATzdHOnaItgrkO4NcWBMHtLSZ37wWHO5t5GvWvV
YRg1rkDdc/eJkTBa6zzuhXyiQHY7qca4R9gq55KRanPpsXI5nymfopjTX15YhmUPoYRlBtHc
i8nHc8iMai/lxKvRHYqjQjBAMA4GA1UdDwEB/wQEAwIBhjAPBgNVHRMBAf8EBTADAQH/MB0G
A1UdDgQWBBSATNbrdP9JNqPV2Py1PsVq8JQdjDAKBggqhkjOPQQDAwNpADBmAjEA6ED/g94D
9J+uHXqnLrmvT/aDHQ4thQEd0dlq7A/Cr8deVl5c1RxYIigL9zC2L7F8AjEA8GE8p/SgguMh
1YQdc4acLa/KNJvxn7kjNuK8YAOdgLOaVsjh4rsUecrNIdSUtUlD
-----END CERTIFICATE-----
)PEM";


// Handwriting glyphs derived from Kalam Regular using Adafruit fontconvert.
/*
Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

*/
const uint8_t PocketHand8ptBitmaps[] PROGMEM = {
  0x00, 0x23, 0x32, 0x22, 0x26, 0x40, 0xC4, 0x99, 0x99, 0x90, 0x11, 0x06,
  0x41, 0x7D, 0xEC, 0x32, 0x0C, 0x82, 0x61, 0xFE, 0xE4, 0x11, 0x04, 0x40,
  0x02, 0x02, 0x0F, 0x3C, 0x24, 0x34, 0x18, 0x0E, 0x0B, 0x93, 0x56, 0x3C,
  0x20, 0x00, 0xCE, 0x7B, 0x7E, 0x48, 0x89, 0x31, 0x6C, 0x39, 0x30, 0x49,
  0x1B, 0x22, 0x4C, 0x8D, 0x30, 0xC0, 0x0E, 0x06, 0xC1, 0x30, 0x58, 0x1C,
  0x06, 0x33, 0x99, 0x9C, 0xDF, 0x1C, 0x70, 0xF8, 0x02, 0x07, 0x0C, 0x18,
  0x30, 0x20, 0x60, 0x40, 0xC0, 0xC0, 0xC0, 0xC0, 0x40, 0x60, 0x30, 0x0C,
  0x0C, 0x0E, 0x02, 0x03, 0x03, 0x03, 0x03, 0x02, 0x02, 0x06, 0x0C, 0x08,
  0x10, 0x20, 0xC0, 0xB6, 0xF4, 0x08, 0x04, 0x02, 0x1F, 0xF1, 0x80, 0x80,
  0x40, 0x20, 0x4D, 0xA8, 0x0F, 0xC0, 0xB0, 0x04, 0x0C, 0x30, 0x60, 0x83,
  0x04, 0x18, 0x30, 0xC1, 0x82, 0x0C, 0x10, 0x00, 0x1C, 0x69, 0x93, 0x3C,
  0x58, 0xA1, 0x46, 0x89, 0xB1, 0xC0, 0x24, 0xB6, 0xD2, 0xDA, 0x00, 0x1C,
  0xCC, 0x08, 0x30, 0x61, 0x86, 0x18, 0x61, 0x3F, 0xC0, 0x1E, 0x32, 0x03,
  0x06, 0x0C, 0x38, 0x0E, 0x02, 0x06, 0x1C, 0xF0, 0x18, 0x20, 0xC3, 0x14,
  0x38, 0x71, 0xBE, 0x04, 0x08, 0x20, 0x0F, 0x8C, 0x04, 0x06, 0x01, 0x80,
  0x60, 0x18, 0x04, 0x82, 0x26, 0x0E, 0x00, 0x04, 0x18, 0x61, 0x86, 0x0F,
  0x31, 0xC3, 0x87, 0x19, 0xC0, 0xFA, 0x30, 0x86, 0x10, 0xC6, 0x10, 0xC2,
  0x08, 0x00, 0x1F, 0x1C, 0xF0, 0x6C, 0x63, 0x60, 0xE0, 0xF0, 0xCC, 0x46,
  0x66, 0x1E, 0x00, 0x1C, 0x49, 0x16, 0x38, 0xD1, 0x9E, 0x04, 0x08, 0x10,
  0x40, 0x4C, 0x81, 0x24, 0x23, 0x10, 0x00, 0x06, 0x64, 0xC0, 0x07, 0x1C,
  0x70, 0xC0, 0x60, 0x38, 0x0E, 0xFF, 0xA0, 0x00, 0x1F, 0xE0, 0x60, 0x30,
  0x18, 0x30, 0xC6, 0x30, 0x00, 0x39, 0x34, 0x43, 0x18, 0xC2, 0x10, 0x00,
  0x0C, 0x10, 0x03, 0xE0, 0x38, 0xC1, 0x80, 0x8C, 0xE2, 0x66, 0xCD, 0x31,
  0x3C, 0x8C, 0xA6, 0x26, 0x99, 0xB2, 0x3B, 0x08, 0x00, 0x30, 0x00, 0x61,
  0x80, 0xF8, 0x00, 0x0C, 0x1C, 0x14, 0x34, 0x24, 0x27, 0x7E, 0xC6, 0xC6,
  0x82, 0x82, 0x3F, 0x08, 0xC4, 0x22, 0x31, 0x71, 0xF0, 0xC6, 0x41, 0x21,
  0xD3, 0x9F, 0x00, 0x06, 0x1F, 0x38, 0x30, 0x60, 0x40, 0xC0, 0xC0, 0xC1,
  0x46, 0x38, 0x70, 0x1E, 0x09, 0x84, 0x62, 0x1B, 0x0D, 0x06, 0x86, 0xCE,
  0x7C, 0x18, 0x00, 0x3F, 0x90, 0x08, 0x04, 0x06, 0x03, 0xF1, 0x01, 0x80,
  0xC0, 0x43, 0x3E, 0x00, 0x3F, 0x20, 0x20, 0x60, 0x60, 0x7E, 0x40, 0xC0,
  0xC0, 0x80, 0x80, 0x07, 0x18, 0x30, 0x60, 0x40, 0xC0, 0xCE, 0x82, 0x86,
  0xCA, 0x72, 0x04, 0x04, 0x20, 0x90, 0x48, 0x64, 0x36, 0x13, 0xFF, 0xCC,
  0x86, 0xC2, 0x61, 0x20, 0x80, 0x24, 0xB6, 0xD2, 0xDA, 0x00, 0x0F, 0x3B,
  0x02, 0x02, 0x06, 0x04, 0x04, 0x0C, 0x88, 0xC8, 0x30, 0x21, 0x23, 0x26,
  0x6C, 0x78, 0x70, 0x60, 0xF0, 0xD8, 0x8C, 0x87, 0x20, 0x60, 0x81, 0x06,
  0x08, 0x10, 0x60, 0xC1, 0x1F, 0xE0, 0x20, 0x23, 0x07, 0x30, 0xE7, 0x1A,
  0x79, 0x64, 0xB4, 0x4E, 0x4C, 0x44, 0xC0, 0xC8, 0x08, 0x80, 0x80, 0x20,
  0x90, 0x4C, 0x2E, 0x17, 0x8A, 0x4D, 0x27, 0x9A, 0x85, 0x43, 0xA0, 0x80,
  0x0E, 0x1B, 0x31, 0x61, 0x41, 0xC1, 0x83, 0x82, 0x86, 0xCC, 0x70, 0x3E,
  0x63, 0x21, 0x63, 0x66, 0x4C, 0x70, 0xC0, 0xC0, 0x80, 0x80, 0x0E, 0x0D,
  0x8E, 0x4F, 0x35, 0x9E, 0xCE, 0x25, 0x16, 0x8E, 0x66, 0x1F, 0x00, 0xC0,
  0x20, 0x3E, 0x63, 0x23, 0x63, 0x6E, 0x58, 0x70, 0xD0, 0xD8, 0x8E, 0x83,
  0x07, 0x1C, 0x10, 0x30, 0x18, 0x0C, 0x06, 0x02, 0x82, 0xC6, 0x7C, 0xFF,
  0x84, 0x06, 0x03, 0x01, 0x00, 0x80, 0xC0, 0x60, 0x20, 0x10, 0x08, 0x00,
  0x23, 0x21, 0x61, 0x61, 0x43, 0x43, 0xC2, 0xC6, 0xC4, 0x4C, 0x38, 0x81,
  0xC3, 0xC3, 0x46, 0x44, 0x4C, 0x48, 0x78, 0x30, 0x30, 0x20, 0x43, 0x8C,
  0x19, 0x01, 0x20, 0x34, 0x06, 0x98, 0xF7, 0x1E, 0xA2, 0xF4, 0x5C, 0xD3,
  0x0E, 0x00, 0x20, 0xCC, 0x63, 0x10, 0x4C, 0x1E, 0x03, 0x00, 0xC0, 0x58,
  0x32, 0x18, 0xCC, 0x18, 0x41, 0xE0, 0x90, 0xC8, 0x46, 0x61, 0xE0, 0x20,
  0x30, 0x10, 0x18, 0x08, 0x00, 0x7E, 0x03, 0x03, 0x06, 0x0E, 0x1C, 0x38,
  0x60, 0xC0, 0xC7, 0x7C, 0x1F, 0x18, 0x18, 0x10, 0x30, 0x30, 0x20, 0x60,
  0x60, 0x40, 0x40, 0xC0, 0xF8, 0x83, 0x0C, 0x18, 0x60, 0xC3, 0x04, 0x18,
  0x20, 0xC3, 0x04, 0x3E, 0x0C, 0x10, 0x20, 0xC1, 0x83, 0x04, 0x08, 0x30,
  0x67, 0xC7, 0x00, 0x23, 0x95, 0xB8, 0x80, 0xFF, 0xCC, 0x80, 0x1C, 0x6D,
  0x9A, 0x2C, 0x59, 0xB7, 0x3A, 0x20, 0x30, 0x30, 0x20, 0x26, 0x29, 0x31,
  0x61, 0x63, 0x42, 0xE4, 0x78, 0x39, 0x94, 0x30, 0x82, 0x08, 0x9C, 0x01,
  0x01, 0x01, 0x01, 0x1F, 0x37, 0x62, 0x42, 0x46, 0xCC, 0xDC, 0x74, 0x1C,
  0x69, 0x8A, 0x3F, 0xD8, 0x11, 0x3C, 0x0E, 0x34, 0x48, 0x81, 0x1F, 0x98,
  0x10, 0x20, 0xC1, 0x02, 0x00, 0x1C, 0x68, 0x8B, 0x14, 0x78, 0xB3, 0x3C,
  0x09, 0x12, 0x43, 0x80, 0x20, 0x30, 0x30, 0x20, 0x26, 0x2F, 0x69, 0x73,
  0x72, 0x62, 0xC2, 0x44, 0x11, 0x02, 0x22, 0x66, 0x44, 0xC0, 0x01, 0x00,
  0xC0, 0x00, 0x40, 0x20, 0x10, 0x18, 0x0C, 0x04, 0x02, 0x03, 0x01, 0x80,
  0x86, 0x41, 0xC0, 0x10, 0x10, 0x30, 0x30, 0x23, 0x26, 0x2C, 0x68, 0x58,
  0x68, 0x6C, 0xC6, 0x23, 0x32, 0x22, 0x26, 0x44, 0x4C, 0x26, 0x36, 0xF7,
  0x6B, 0x97, 0x29, 0x53, 0x36, 0x32, 0xC6, 0x24, 0x42, 0x26, 0x2F, 0x69,
  0x73, 0x72, 0x62, 0xC6, 0x44, 0x39, 0xAC, 0xE3, 0x8A, 0x69, 0x38, 0x37,
  0x3D, 0x39, 0x31, 0x23, 0x22, 0x6C, 0x78, 0x40, 0x40, 0xC0, 0x80, 0x0C,
  0x64, 0x83, 0x14, 0x79, 0xB7, 0x3E, 0x08, 0x34, 0x70, 0xC0, 0x9F, 0xB9,
  0x8C, 0x42, 0x10, 0x0C, 0x64, 0x81, 0x81, 0x81, 0xA3, 0x3C, 0x10, 0x41,
  0xFC, 0x20, 0x86, 0x10, 0x49, 0xC0, 0x22, 0xC5, 0x9A, 0x3C, 0xD9, 0xB5,
  0x32, 0x86, 0x38, 0xB6, 0xD1, 0xC6, 0x18, 0x8C, 0x63, 0x39, 0xCA, 0x52,
  0x95, 0xA9, 0x4E, 0x61, 0x18, 0x46, 0xC8, 0xB1, 0xC3, 0x0F, 0x12, 0x42,
  0x32, 0x23, 0x62, 0x46, 0x46, 0xCC, 0x5C, 0x78, 0x08, 0x18, 0x90, 0x70,
  0x7C, 0x08, 0x30, 0xC3, 0x0C, 0x30, 0xBE, 0x1C, 0x64, 0x89, 0x02, 0x06,
  0x04, 0x78, 0x40, 0x83, 0x04, 0x08, 0x10, 0x1C, 0x00, 0x11, 0x13, 0x32,
  0x26, 0x64, 0x44, 0xC8, 0x80, 0x1C, 0x44, 0x08, 0x30, 0x41, 0x04, 0x0C,
  0x0C, 0x10, 0x20, 0xC1, 0x92, 0x1C, 0x00, 0x31, 0x5A, 0x8E };

const GFXglyph PocketHand8ptGlyphs[] PROGMEM = {
  {     0,   1,   1,   6,    0,    0 },   // 0x20 ' '
  {     1,   4,  12,   6,    1,  -11 },   // 0x21 '!'
  {     7,   4,   5,   5,    1,  -13 },   // 0x22 '"'
  {    10,  10,  11,  11,    1,  -10 },   // 0x23 '#'
  {    24,   8,  13,   9,    0,  -11 },   // 0x24 '$'
  {    37,  11,  12,  14,    2,  -11 },   // 0x25 '%'
  {    54,  10,  10,  11,    0,   -9 },   // 0x26 '&'
  {    67,   1,   5,   2,    1,  -13 },   // 0x27 '''
  {    68,   8,  16,   8,    1,  -13 },   // 0x28 '('
  {    84,   8,  15,   8,   -1,  -13 },   // 0x29 ')'
  {    99,   4,   4,   6,    2,  -11 },   // 0x2A '*'
  {   101,   9,   8,  10,    1,   -8 },   // 0x2B '+'
  {   110,   3,   5,   4,    0,   -1 },   // 0x2C ','
  {   112,   6,   2,   7,    1,   -5 },   // 0x2D '-'
  {   114,   2,   2,   4,    1,   -1 },   // 0x2E '.'
  {   115,   7,  14,   6,    0,  -12 },   // 0x2F '/'
  {   128,   7,  11,   8,    1,  -10 },   // 0x30 '0'
  {   138,   3,  11,   5,    1,  -10 },   // 0x31 '1'
  {   143,   7,  11,   9,    1,  -10 },   // 0x32 '2'
  {   153,   8,  11,   9,    1,  -10 },   // 0x33 '3'
  {   164,   7,  11,   9,    1,  -10 },   // 0x34 '4'
  {   174,   9,  11,   9,    0,  -10 },   // 0x35 '5'
  {   187,   7,  11,   9,    1,  -10 },   // 0x36 '6'
  {   197,   6,  11,   7,    2,  -10 },   // 0x37 '7'
  {   206,   9,  11,  10,    1,  -10 },   // 0x38 '8'
  {   219,   7,  11,   8,    1,  -10 },   // 0x39 '9'
  {   229,   3,   8,   4,    1,   -7 },   // 0x3A ':'
  {   232,   4,  11,   5,    0,   -7 },   // 0x3B ';'
  {   238,   8,   7,   9,    1,   -8 },   // 0x3C '<'
  {   245,   9,   4,  10,    1,   -7 },   // 0x3D '='
  {   250,   7,   7,   9,    1,   -8 },   // 0x3E '>'
  {   257,   6,  12,   8,    2,  -11 },   // 0x3F '?'
  {   266,  14,  14,  15,    1,  -10 },   // 0x40 '@'
  {   291,   8,  11,  10,    1,  -10 },   // 0x41 'A'
  {   302,   9,  11,  10,    0,  -10 },   // 0x42 'B'
  {   315,   8,  11,  10,    1,  -10 },   // 0x43 'C'
  {   326,   9,  11,  10,    1,  -10 },   // 0x44 'D'
  {   339,   9,  11,   9,    1,  -10 },   // 0x45 'E'
  {   352,   8,  11,   8,    1,  -10 },   // 0x46 'F'
  {   363,   8,  13,  10,    1,  -10 },   // 0x47 'G'
  {   376,   9,  11,  11,    1,  -10 },   // 0x48 'H'
  {   389,   3,  11,   5,    1,  -10 },   // 0x49 'I'
  {   394,   8,  11,   7,    0,  -10 },   // 0x4A 'J'
  {   405,   8,  11,   9,    1,  -10 },   // 0x4B 'K'
  {   416,   7,  11,   9,    1,  -10 },   // 0x4C 'L'
  {   426,  12,  11,  13,    1,  -10 },   // 0x4D 'M'
  {   443,   9,  11,  11,    1,  -10 },   // 0x4E 'N'
  {   456,   8,  11,  10,    1,  -10 },   // 0x4F 'O'
  {   467,   8,  11,   9,    1,  -10 },   // 0x50 'P'
  {   478,   9,  13,  10,    1,  -10 },   // 0x51 'Q'
  {   493,   8,  11,   9,    1,  -10 },   // 0x52 'R'
  {   504,   8,  11,   9,    0,  -10 },   // 0x53 'S'
  {   515,   9,  11,   9,    1,  -10 },   // 0x54 'T'
  {   528,   8,  11,  10,    1,  -10 },   // 0x55 'U'
  {   539,   8,  11,   9,    1,  -10 },   // 0x56 'V'
  {   550,  11,  11,  13,    1,  -10 },   // 0x57 'W'
  {   566,  10,  11,  10,    0,  -10 },   // 0x58 'X'
  {   580,   9,  11,   9,    1,  -10 },   // 0x59 'Y'
  {   593,   8,  11,  10,    1,  -10 },   // 0x5A 'Z'
  {   604,   8,  13,   7,    1,  -11 },   // 0x5B '['
  {   617,   6,  13,  10,    2,  -11 },   // 0x5C '\'
  {   627,   7,  13,   7,    0,  -11 },   // 0x5D ']'
  {   639,   5,   5,   7,    1,  -13 },   // 0x5E '^'
  {   643,   8,   1,  10,    1,    0 },   // 0x5F '_'
  {   644,   3,   3,   3,    0,  -12 },   // 0x60 '`'
  {   646,   7,   8,   8,    0,   -7 },   // 0x61 'a'
  {   653,   8,  12,   8,    0,  -11 },   // 0x62 'b'
  {   665,   6,   8,   7,    1,   -7 },   // 0x63 'c'
  {   671,   8,  12,   8,    0,  -11 },   // 0x64 'd'
  {   683,   7,   8,   7,    0,   -7 },   // 0x65 'e'
  {   690,   7,  12,   6,    0,  -11 },   // 0x66 'f'
  {   701,   7,  12,   8,    0,   -7 },   // 0x67 'g'
  {   712,   8,  12,   9,    0,  -11 },   // 0x68 'h'
  {   724,   4,  11,   4,    0,  -10 },   // 0x69 'i'
  {   730,   9,  15,   4,   -4,  -10 },   // 0x6A 'j'
  {   747,   8,  12,   8,    0,  -11 },   // 0x6B 'k'
  {   759,   4,  12,   4,    0,  -11 },   // 0x6C 'l'
  {   765,  12,   8,  13,    0,   -7 },   // 0x6D 'm'
  {   777,   8,   8,   9,    0,   -7 },   // 0x6E 'n'
  {   785,   6,   8,   7,    1,   -7 },   // 0x6F 'o'
  {   791,   8,  12,   8,   -1,   -7 },   // 0x70 'p'
  {   803,   7,  12,   8,    0,   -7 },   // 0x71 'q'
  {   814,   5,   8,   5,    1,   -7 },   // 0x72 'r'
  {   819,   7,   8,   7,    0,   -7 },   // 0x73 's'
  {   826,   6,  10,   6,    0,   -9 },   // 0x74 't'
  {   834,   7,   8,   8,    0,   -7 },   // 0x75 'u'
  {   841,   6,   8,   7,    1,   -7 },   // 0x76 'v'
  {   847,  10,   8,  11,    1,   -7 },   // 0x77 'w'
  {   857,   7,   8,   7,    0,   -7 },   // 0x78 'x'
  {   864,   8,  12,   8,    0,   -7 },   // 0x79 'y'
  {   876,   7,   8,   7,    0,   -7 },   // 0x7A 'z'
  {   883,   7,  15,   7,    1,  -13 },   // 0x7B '{'
  {   897,   4,  15,   6,    1,  -12 },   // 0x7C '|'
  {   905,   7,  15,   9,    1,  -13 },   // 0x7D '}'
  {   919,   8,   3,  10,    1,   -6 } }; // 0x7E '~'

const GFXfont PocketHand8pt PROGMEM = {
  (uint8_t  *)PocketHand8ptBitmaps,
  (GFXglyph *)PocketHand8ptGlyphs,
  0x20, 0x7E, 25 };

// Approx. 1594 bytes

Adafruit_ST7789 lcd(2, 4, 1); // CS D1/GPIO2, DC D3/GPIO4, RST D0/GPIO1
WebServer portal(80);
Preferences prefs;
String ssid, password, backend, deviceKey;
bool setupMode=false, screenOn=true, wasConnected=false, playing=false, hasFrame=false;
unsigned long restartAt=0,lastPoll=0,lastRetry=0,lastTick=0,progressAt=0,pressedAt=0,lastGoodState=0;
bool wasPressed=false,longHandled=false;
int appliedVersion=-1,frameVersion=-1,ackPendingVersion=-1,brightness=200;
unsigned long lastAckAttempt=0,pollDelay=2500;
bool frameComplete=false,playbackStale=false,lastAssetsFinished=false;
uint32_t progressBudget=45000;
uint8_t lastAssetMask=0;
String lastTrack="",lastMode="",lastTitle="";
String lastCassettePalette="",lastPrimary="",lastSecondary="",lastAssetPaths="",lastSongTitle="",lastArtist="";
uint32_t baseProgress=0,totalDuration=0;
const uint16_t BG=0x10C2, GREEN=0x6D51, WHITE=0xFFFF, MUTED=0xAD95;
uint16_t displayBg=BG,displayAccent=0x1EE7,displayFg=WHITE,displayMuted=MUTED,textBg=BG;
const int BL=43, BUTTON=5, BOOT_BUTTON=0;
constexpr uint8_t PORTRAIT = 0, LANDSCAPE = 1;
constexpr time_t EARLIEST_CLOCK = 1700000000;
constexpr uint32_t CLOCK_RETRY_INITIAL_MS = 15000;
constexpr uint32_t CLOCK_RETRY_MAX_MS = 60000;
constexpr const char* CLOCK_SERVERS[] = {
  "time.cloudflare.com", "pool.ntp.org", "time.google.com"
};
uint8_t clockServer = 0;
uint32_t lastClockAttempt = 0, clockRetryDelay = CLOCK_RETRY_INITIAL_MS;
bool clockReady = false;
const char* connectionTitle = nullptr;
const char* connectionDetail = nullptr;
// Reuse one small sprite rather than buffering the whole LCD.
GFXcanvas16 cassetteReel(60,60);
uint16_t cassetteBg = 0xB678, cassetteFg = 0x29A5;
uint16_t cassettePanel, cassetteEdge, cassetteWindow, cassetteTape, cassetteRim, cassettePaperColor;
int cassetteBarWidth = -1;
uint32_t cassetteElapsedSecond = UINT32_MAX, cassetteLastDuration = 0;
String cassetteLines[40],cassetteStatus="";
int cassetteLineCount=0,cassettePage=-1;
uint32_t cassetteStarted=0,cassetteAnimatedAt=0;
float cassetteAngle=0;
// Network tasks pass owned buffers through queues; only loop() touches the LCD.
enum NetworkCommandType : uint8_t { POLL_STATE=1, ACK_FRAME=2, CHECK_TIME_DNS=3 };
struct NetworkCommand { uint8_t type; int version; bool forceAssets; bool renderAssets; };
struct NetworkReply {
 uint8_t type; int status; int version; String* body; String* cover; String* code;
 bool finished; bool assetsIncluded; bool coverExpected; bool codeExpected;
 unsigned long retryAfterMs;
};
QueueHandle_t networkCommands=nullptr,networkReplies=nullptr;
TaskHandle_t networkTask=nullptr;
bool statePollPending=false;
const char FORM[] PROGMEM = R"HTML(<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>charmix. setup</title><style>body{font:16px system-ui;background:#e8f1ec;color:#243c2d;max-width:440px;margin:40px auto;padding:20px}h1{font-size:42px;letter-spacing:-2px}label{display:block;margin:20px 0 7px}input,button{box-sizing:border-box;width:100%;padding:14px;border:1px solid white;border-radius:12px;font:inherit}button{background:#264d35;color:white;margin-top:24px}p{line-height:1.6;font-size:14px}</style><h1>A small connection.</h1><p>Enter the hotspot your keychain should join, your private device key, and your public website address.</p><form action="/save" method="post"><label>Hotspot name</label><input name="ssid" maxlength="32" required><label>Hotspot password</label><input name="password" type="password" minlength="8" maxlength="63" required><label>Website address (HTTPS)</label><input name="backend" type="url" placeholder="https://your-project.vercel.app" maxlength="200" required><label>Device key</label><input name="key" type="password" minlength="64" maxlength="64" required><button>Save and connect</button></form><p>Your hotspot password stays on the ESP32. After saving, return to your usual network and enable your hotspot.</p></html>)HTML";

String asciiText(String s){
 String out="";for(size_t i=0;i<s.length();i++){uint8_t c=s[i];if(c<128)out+=(char)c;else if((c&0xC0)!=0x80)out+='?';}return out;
}
void line(String value,int x,int y,int size=2,uint16_t color=WHITE,int maxChars=18){
 lcd.setFont(nullptr);
 lcd.setTextWrap(false);lcd.setTextSize(size);lcd.setTextColor(color,textBg);lcd.setCursor(x,y);
 value=asciiText(value);if(value.length()>(size_t)maxChars)value=value.substring(0,maxChars-1)+".";lcd.print(value);
}
void cassetteSmall(const String& value, int x, int y, uint16_t color) {
  lcd.setFont(nullptr);
  lcd.setTextSize(1);
  lcd.setTextWrap(false);
  lcd.setTextColor(color);
  lcd.setCursor(x, y);
  lcd.print(value);
}

String timeLabel(uint32_t ms);
uint16_t displayColor(String value, const char* fallback);
float displayLuminance(uint16_t color);

uint32_t currentProgress() {
  uint32_t elapsed = playing ? min(millis() - progressAt, progressBudget) : 0;
  return min(totalDuration, baseProgress + elapsed);
}

uint16_t mixCassetteColor(uint16_t from, uint16_t to, int toPercent) {
  int fromPercent = 100 - toPercent;
  int red = (((from >> 11) & 31) * fromPercent + ((to >> 11) & 31) * toPercent) / 100;
  int green = (((from >> 5) & 63) * fromPercent + ((to >> 5) & 63) * toPercent) / 100;
  int blue = ((from & 31) * fromPercent + (to & 31) * toPercent) / 100;
  return (red << 11) | (green << 5) | blue;
}

String cassettePaletteKey(JsonDocument& doc) {
  if (String(doc["mode"] | "") != "cassette") return "";
  JsonVariant playback = doc["playback"];
  String key = playback["background_color"] | "";
  for (int i = 0; i < 3; i++) {
    key += '|';
    key += playback["cassette_stripes"][i] | "";
  }
  return key;
}

void prepareCassetteLabel(String caption) {
  caption = asciiText(caption);
  caption.replace('\n', ' ');
  caption.replace('\r', ' ');
  caption.replace('\t', ' ');
  while (caption.indexOf("  ") >= 0) caption.replace("  ", " ");
  caption.trim();
  if (caption.length() > 384) caption = caption.substring(0, 384);
  for (size_t i = 0; i < caption.length(); i++) {
    if (caption[i] < ' ' || caption[i] > '~') caption.setCharAt(i, '?');
  }

  cassetteLineCount = 0;
  int start = 0;
  while (start < (int)caption.length() && cassetteLineCount < 40) {
    int end = start;
    int width = 0;
    int space = -1;
    while (end < (int)caption.length()) {
      int advance = pgm_read_byte(&PocketHand8ptGlyphs[caption[end] - 32].xAdvance);
      if (width + advance > 248 && end > start) break;
      width += advance;
      if (caption[end] == ' ') space = end;
      end++;
    }
    if (end < (int)caption.length() && space > start) end = space;
    cassetteLines[cassetteLineCount++] = caption.substring(start, end);
    start = end;
    while (start < (int)caption.length() && caption[start] == ' ') start++;
  }

  if (!cassetteLineCount) cassetteLines[cassetteLineCount++] = "Open Spotify and play a song";
  cassetteStarted = millis();
  cassettePage = -1;
}

void cassettePaper() {
  int pages = (cassetteLineCount + 1) / 2;
  int page = ((millis() - cassetteStarted) / 4000) % max(1, pages);
  if (page == cassettePage) return;
  cassettePage = page;

  lcd.fillRoundRect(24, 119, 272, 62, 3, cassettePaperColor);
  lcd.drawRoundRect(24, 119, 272, 62, 3, cassetteEdge);
  for (int y = 145; y <= 166; y += 21) {
    lcd.drawFastHLine(32, y, 256, mixCassetteColor(cassettePaperColor, cassetteEdge, 34));
  }
  lcd.setFont(&PocketHand8pt);
  lcd.setTextSize(1);
  lcd.setTextColor(0x2144);
  lcd.setTextWrap(false);
  for (int i = 0; i < 2 && page * 2 + i < cassetteLineCount; i++) {
    lcd.setCursor(34, 143 + i * 21);
    lcd.print(cassetteLines[page * 2 + i]);
  }
  lcd.setFont(nullptr);
  if (pages > 1) {
    String pagination = String(page + 1) + "/" + String(pages);
    cassetteSmall(pagination, 289 - pagination.length() * 6, 171, 0x4A69);
  }
}

void cassetteWheel(int x, int radius) {
  if (!cassetteReel.getBuffer()) return;
  cassetteReel.fillScreen(cassetteWindow);
  cassetteReel.fillCircle(30, 30, radius, cassetteTape);
  cassetteReel.drawCircle(30, 30, radius, cassetteRim);
  cassetteReel.drawCircle(30, 30, radius - 3, cassetteRim);
  cassetteReel.fillCircle(30, 30, 21, cassetteRim);
  cassetteReel.fillCircle(30, 30, 17, cassettePaperColor);
  cassetteReel.fillCircle(30, 30, 12, cassetteWindow);

  for (int i = 0; i < 6; i++) {
    float angle = cassetteAngle + i * PI / 3;
    float dx = cosf(angle);
    float dy = sinf(angle);
    int x1 = roundf(30 + dx * 9 - dy * 2);
    int y1 = roundf(30 + dy * 9 + dx * 2);
    int x2 = roundf(30 + dx * 9 + dy * 2);
    int y2 = roundf(30 + dy * 9 - dx * 2);
    int x3 = roundf(30 + dx * 14 + dy * 2);
    int y3 = roundf(30 + dy * 14 - dx * 2);
    int x4 = roundf(30 + dx * 14 - dy * 2);
    int y4 = roundf(30 + dy * 14 + dx * 2);
    cassetteReel.fillTriangle(x1, y1, x2, y2, x3, y3, cassettePaperColor);
    cassetteReel.fillTriangle(x1, y1, x3, y3, x4, y4, cassettePaperColor);
  }
  lcd.drawRGBBitmap(x - 30, 46, cassetteReel.getBuffer(), 60, 60);
}

void cassetteTick(bool force = false) {
  if (!screenOn || lastMode != "cassette" || !hasFrame) return;
  uint32_t now = millis();
  if (!force && now - cassetteAnimatedAt < 125) return;
  uint32_t elapsed = cassetteAnimatedAt ? min(now - cassetteAnimatedAt, 250UL) : 0;
  cassetteAnimatedAt = now;

  bool fresh = now - lastGoodState < 45000;
  bool spinning = playing && fresh;
  if (spinning) cassetteAngle = fmodf(cassetteAngle + elapsed * (2 * PI / 2400), 2 * PI);
  if (force || spinning) {
    float ratio = totalDuration ? (float)currentProgress() / totalDuration : 0;
    cassetteWheel(82, 28 - (int)(ratio * 5));
    cassetteWheel(238, 23 + (int)(ratio * 5));
  }
  cassettePaper();
}

void cassetteProgress() {
  constexpr int barWidth = 272;
  uint32_t value = currentProgress();
  int fillWidth = totalDuration ? (uint64_t)value * barWidth / totalDuration : 0;
  if (fillWidth != cassetteBarWidth) {
    lcd.fillRect(24, 194, barWidth, 4, cassetteEdge);
    if (fillWidth) lcd.fillRect(24, 194, fillWidth, 4, cassetteFg);
    cassetteBarWidth = fillWidth;
  }

  String status = "READY";
  if (millis() - lastGoodState >= 45000) status = "OFFLINE";
  else if (lastTrack.length()) status = playing ? "PLAYING" : "PAUSED";

  if (value / 1000 == cassetteElapsedSecond && totalDuration == cassetteLastDuration && status == cassetteStatus) return;
  cassetteElapsedSecond = value / 1000;
  cassetteLastDuration = totalDuration;
  cassetteStatus = status;
  lcd.fillRect(24, 204, barWidth, 10, cassettePanel);
  cassetteSmall(timeLabel(value), 24, 205, cassetteFg);
  cassetteSmall(status, 160 - status.length() * 3, 205, cassetteFg);
  String duration = timeLabel(totalDuration);
  cassetteSmall(duration, 296 - duration.length() * 6, 205, cassetteFg);
}

void renderCassette(JsonDocument& doc) {
  JsonVariant playback = doc["playback"];
  cassetteBg = displayColor(playback["background_color"] | "", "#b8cfc0");
  cassettePanel = mixCassetteColor(cassetteBg, 0x0000, 25);
  cassetteFg = displayLuminance(cassettePanel) > 0.179f ? 0x0000 : WHITE;
  cassetteEdge = mixCassetteColor(cassetteBg, 0x0000, 53);
  cassetteWindow = mixCassetteColor(cassetteBg, 0x0000, 86);
  cassetteTape = mixCassetteColor(cassetteBg, 0x5246, 61);
  cassetteRim = mixCassetteColor(cassetteBg, 0xEF3B, 48);
  cassettePaperColor = mixCassetteColor(cassetteBg, 0xFFDD, 82);

  const char* fallbacks[] = {"#dfa05d", "#ac5045", "#658761"};
  uint16_t stripeColors[3];
  for (int i = 0; i < 3; i++) {
    stripeColors[i] = displayColor(playback["cassette_stripes"][i] | "", fallbacks[i]);
  }

  // The entire landscape canvas is the cassette shell.
  lcd.fillScreen(cassetteBg);
  lcd.startWrite();
  for (int y = 0; y < 240; y++) {
    for (int stripe = 0; stripe < 3; stripe++) {
      int x = 215 + (102 - y) / 2 + stripe * 15;
      if (x < 320) lcd.writeFastHLine(x, y, min(15, 320 - x), stripeColors[stripe]);
    }
  }
  lcd.endWrite();
  lcd.drawRoundRect(2, 2, 316, 236, 9, cassetteEdge);
  lcd.drawRoundRect(6, 6, 308, 228, 7, cassetteRim);
  for (int y = 18; y <= 32; y += 4) {
    lcd.drawFastHLine(29, y, 166, cassetteEdge);
  }
  for (int x : {13, 307}) {
    for (int y : {13, 226}) {
      lcd.fillCircle(x, y, 4, cassetteEdge);
      lcd.drawCircle(x, y, 4, cassetteRim);
      lcd.drawFastHLine(x - 2, y, 5, cassetteRim);
      lcd.drawFastVLine(x, y - 2, 5, cassetteRim);
    }
  }

  lcd.fillRoundRect(34, 42, 252, 68, 16, cassetteWindow);
  lcd.drawRoundRect(34, 42, 252, 68, 16, cassetteEdge);
  lcd.drawRoundRect(37, 45, 246, 62, 15, cassetteRim);
  lcd.fillRoundRect(115, 54, 90, 44, 3, cassetteTape);
  lcd.drawRoundRect(115, 54, 90, 44, 3, cassetteEdge);
  for (int x = 120; x < 202; x += 3) {
    lcd.drawFastVLine(x, 59, 34, cassetteEdge);
  }
  lcd.drawFastHLine(124, 76, 72, cassetteRim);

  lcd.fillRoundRect(18, 187, 284, 31, 4, cassettePanel);
  lcd.fillTriangle(84, 239, 96, 220, 224, 220, cassetteEdge);
  lcd.fillTriangle(84, 239, 224, 220, 236, 239, cassetteEdge);
  lcd.drawFastHLine(96, 220, 128, cassetteRim);
  for (int x : {111, 139, 181, 209}) {
    lcd.fillCircle(x, 231, 3, cassetteWindow);
  }

  String title = playback["title"] | "";
  String artist = playback["artist"] | "";
  prepareCassetteLabel(title.length() && artist.length() ? title + " by " + artist : title);
  cassetteBarWidth = -1;
  cassetteElapsedSecond = UINT32_MAX;
  cassetteStatus = "";
}
uint16_t displayColor(String value,const char* fallback){
 if(value.length()!=7||value[0]!='#')value=fallback;
 for(int i=1;i<7;i++)if(!isxdigit((unsigned char)value[i])){value=fallback;break;}
 uint32_t rgb=strtoul(value.c_str()+1,nullptr,16);
 return lcd.color565((rgb>>16)&255,(rgb>>8)&255,rgb&255);
}
float displayLuminance(uint16_t color){
 float r=((color>>11)&31)/31.0f,g=((color>>5)&63)/63.0f,b=(color&31)/31.0f;
 r=r<=0.04045f?r/12.92f:powf((r+0.055f)/1.055f,2.4f);
 g=g<=0.04045f?g/12.92f:powf((g+0.055f)/1.055f,2.4f);
 b=b<=0.04045f?b/12.92f:powf((b+0.055f)/1.055f,2.4f);
 return r*0.2126f+g*0.7152f+b*0.0722f;
}
void displayColors(JsonDocument& doc){
 String value=doc["primary_color"]|"#101714";
 displayBg=displayColor(value,"#101714");displayAccent=displayColor(doc["secondary_color"]|"#1ed760","#1ed760");
 float background=displayLuminance(displayBg);
 displayFg=background>0.179f?0x0000:WHITE;
 displayMuted=displayFg==WHITE?lcd.color565(210,214,210):lcd.color565(48,52,48);
 float muted=displayLuminance(displayMuted);
 if((max(background,muted)+0.05f)/(min(background,muted)+0.05f)<4.5f)displayMuted=displayFg;
 textBg=displayBg;
}
void spotifyMark(int x,int y,uint16_t fg,uint16_t bg){
 lcd.fillCircle(x+8,y+8,8,fg);
 for(int wave=0;wave<3;wave++){
  float half=5.7f-wave*.9f;int previousX=0,previousY=0;
  for(int step=0;step<=12;step++){
   float t=-1.0f+step/6.0f;int px=x+8+(int)roundf(t*half),py=y+6+wave*3-(int)roundf((1-t*t)*1.3f);
   if(step){lcd.drawLine(previousX,previousY,px,py,bg);lcd.drawLine(previousX,previousY+1,px,py+1,bg);}
   previousX=px;previousY=py;
  }
 }
}
void wrappedTitle(String value,int x,int y,int width,int maxLines=3,int preferredSize=2){
 value=asciiText(value);value.replace('\n',' ');value.replace('\r',' ');value.trim();
 int size=preferredSize;if(size==2&&value.length()>(size_t)(width/12*2))size=1;
 int columns=width/(6*size),lines=size==2?min(maxLines,2):maxLines;
 for(int row=0;row<lines&&value.length();row++){
  int count=min((int)value.length(),columns),split=count;
  if(count<(int)value.length()){
   int space=value.lastIndexOf(' ',count);if(space>columns/2)split=space;
  }
  String part=value.substring(0,split);value=value.substring(split);value.trim();
  if(row==lines-1&&value.length()){part=part.substring(0,max(0,columns-1))+".";}
  line(part,x,y+row*(8*size+3),size,displayFg,columns);
 }
}
void drawConnectionNotice() {
  if (!screenOn || !connectionTitle) return;
  if (lcd.getRotation() != PORTRAIT) lcd.setRotation(PORTRAIT);
  textBg = BG;
  lcd.fillScreen(BG);
  line("charmix.", 16, 18, 3, GREEN);
  line(connectionTitle, 16, 100, 2, WHITE, 18);
  lcd.setTextWrap(true);
  lcd.setTextSize(1);
  lcd.setTextColor(MUTED);
  lcd.setCursor(16, 142);
  lcd.print(connectionDetail);
}

void notice(const char* title, const char* detail) {
  connectionTitle = title;
  connectionDetail = detail;
  drawConnectionNotice();
}
bool jpegOutput(int16_t x,int16_t y,uint16_t w,uint16_t h,uint16_t* bitmap){
 if(y>=lcd.height())return false;lcd.drawRGBBitmap(x,y,bitmap,w,h);return true;
}
String timeLabel(uint32_t ms){
 char text[16];unsigned long s=ms/1000;snprintf(text,sizeof(text),"%lu:%02lu",s/60,s%60);return String(text);
}
void progress(){
 if(!screenOn||!hasFrame)return;
 if(lastMode=="cassette"){cassetteProgress();return;}
 if(lastMode!="now_playing")return;
 uint32_t value=currentProgress();
 lcd.fillRect(14,281,212,4,displayMuted);
 if(totalDuration)lcd.fillRect(14,281,(uint64_t)value*212/totalDuration,4,displayAccent);
 lcd.fillRect(12,293,216,13,displayBg);line(timeLabel(value),14,294,1,displayMuted,10);
 line(timeLabel(totalDuration),190,294,1,displayMuted,8);
 lcd.fillRect(12,307,216,11,displayBg);if(playbackStale||millis()-lastGoodState>=45000)line("Updates paused",14,309,1,displayMuted,30);
}
void headers(HTTPClient& http){http.addHeader("Authorization","Bearer "+deviceKey);}
bool beginRequest(HTTPClient& http,WiFiClientSecure& client,String route){
 client.setCACert(ROOT_CA);
 client.setHandshakeTimeout(8);
 http.setTimeout(6000);
 http.setConnectTimeout(5000);
 return http.begin(client,backend+route);
}
bool drawAsset(const String* bytes,int x,int y,int maxWidth,int maxHeight,uint8_t scale=1){
 if(!bytes||!bytes->length())return false;
 uint16_t width=0,height=0;
 const uint8_t* data=(const uint8_t*)bytes->c_str();
 if(TJpgDec.getJpgSize(&width,&height,data,bytes->length())!=JDR_OK||!width||!height||width>maxWidth||height>maxHeight)return false;
 if (scale != 1) TJpgDec.setJpgScale(scale);
 const bool drawn = TJpgDec.drawJpg(x,y,data,bytes->length()) == JDR_OK;
 if (scale != 1) TJpgDec.setJpgScale(1);
 return drawn;
}
int qrNibble(char character) {
  if (character >= '0' && character <= '9') return character - '0';
  if (character >= 'a' && character <= 'f') return character - 'a' + 10;
  return -1;
}
bool drawPackedQr(JsonVariantConst qr, int areaY, int areaSize, int border, int minScale) {
  constexpr int quietZone = 4;
  const int size = qr["size"] | 0;
  if (size <= 0 || size > 100) return false;
  const int paddedSize = size + 2 * quietZone;
  const int scale = areaSize / paddedSize;
  if (scale < minScale) return false;
  JsonArrayConst rows = qr["rows"].as<JsonArrayConst>();
  const size_t rowLength = (size + 3) / 4;
  if (rows.size() != size) return false;
  for (int row = 0; row < size; row++) {
    const char* packed = rows[row].as<const char*>();
    if (!packed || strlen(packed) != rowLength) return false;
    for (size_t index = 0; index < rowLength; index++) {
      if (qrNibble(packed[index]) < 0) return false;
    }
  }

  const int side = paddedSize * scale;
  const int x = (lcd.width() - side) / 2;
  const int y = areaY + (areaSize - side) / 2;
  lcd.fillRect(x - border, y - border, side + 2 * border, side + 2 * border, displayAccent);
  lcd.fillRect(x, y, side, side, WHITE);
  lcd.startWrite();
  for (int row = 0; row < size; row++) {
    const char* packed = rows[row].as<const char*>();
    for (int column = 0; column < size; column++) {
      const int nibble = qrNibble(packed[column / 4]);
      if (nibble & (1 << (3 - column % 4))) {
        lcd.writeFillRect(x + (column + quietZone) * scale,
          y + (row + quietZone) * scale, scale, scale, 0);
      }
    }
  }
  lcd.endWrite();
  return true;
}
bool renderPlaylistInvite(JsonDocument& doc, const String* cover, bool coverExpected, bool assetsFinished) {
  constexpr int coverSize = 184;
  constexpr int thumbSize = coverSize / 2;
  constexpr int thumbX = (240 - thumbSize) / 2;
  constexpr int thumbY = 39;
  wrappedTitle(doc["title"] | "add songs to your playlist!", 12, 7, 216, 3, 1);
  lcd.drawRect(thumbX - 1, thumbY - 1, thumbSize + 2, thumbSize + 2, displayAccent);

  bool coverReady = true;
  if (coverExpected) {
    coverReady = drawAsset(cover, thumbX, thumbY, coverSize, coverSize, 2);
    if (!coverReady) {
      line(assetsFinished ? "Unavailable" : "Loading cover", assetsFinished ? 84 : 81,
        83, 1, displayMuted);
    }
  } else {
    line("Playlist cover", 78, 83, 1, displayMuted);
  }

  const bool qrReady = drawPackedQr(doc["qr"], 133, 174, 2, 2);
  if (qrReady) {
    line("Scan with your camera", 12, 310, 1, displayMuted);
  } else {
    line("Invitation unavailable", 12, 204, 1, displayMuted);
    line("Update the link online.", 12, 218, 1, displayMuted);
  }
  return coverReady && qrReady;
}
bool renderFrame(JsonDocument& doc,const String* cover,const String* code,bool coverExpected,bool codeExpected,bool assetsFinished){
 uint8_t rotation = lastMode == "cassette" ? LANDSCAPE : PORTRAIT;
 if (lcd.getRotation() != rotation) lcd.setRotation(rotation);
 if(lastMode=="cassette"){
  renderCassette(doc);hasFrame=true;cassetteTick(true);progress();return true;
 }
 displayColors(doc);lcd.fillScreen(displayBg);
 bool complete=true;
 if(lastMode=="now_playing"){
  spotifyMark(12,8,displayFg,displayBg);line("Now playing on Spotify",34,12,1,displayFg,34);
  JsonVariant p=doc["playback"];
  if(p.isNull()){
   line(String(doc["message"]|"").length()?"Updates paused":doc["connected"].as<bool>()?"Nothing playing":"Connect Spotify",14,125,2,displayFg,18);
   line("Open Spotify and play a song.",14,160,1,displayMuted,35);
  }else{
   lcd.drawRect(28,34,184,184,displayAccent);line("charmix.",70,112,2,displayFg);
   if(coverExpected&&!drawAsset(cover,28,34,184,184))complete=false;
   line(p["title"].as<String>(),14,232,2,displayFg,17);
   line(p["artist"].as<String>(),14,258,1,displayMuted,34);
  }
 } else if (lastMode == "playlist" && strcmp(doc["playlist_code_mode"] | "share", "collaborate") == 0) {
  complete = renderPlaylistInvite(doc, cover, coverExpected, assetsFinished);
 } else if (lastMode == "playlist") {
  constexpr int coverSize = 184;
  constexpr int coverX = (240 - coverSize) / 2;
  constexpr int coverY = 48;
  constexpr int codeY = 256;

  wrappedTitle(doc["title"] | "add songs to your playlist!", 12, 7, 216, 3, 1);
  // Draw the server-rendered square with its frame outside the image.
  lcd.drawRect(coverX - 1, coverY - 1, coverSize + 2, coverSize + 2, displayAccent);
  if (coverExpected) {
    if (!drawAsset(cover, coverX, coverY, coverSize, coverSize)) {
      line(assetsFinished ? "Cover unavailable" : "Loading playlist cover", 47, 134, 1, displayMuted, 28);
      complete = false;
    }
  } else {
    line("Playlist cover", 78, 134, 1, displayMuted, 24);
  }
  line("Scan in Spotify", 12, 239, 1, displayMuted, 35);
  // The full-width band and the Code image share the selected primary color.
  lcd.fillRect(0, 250, lcd.width(), lcd.height() - 250, displayBg);
  lcd.drawFastHLine(0, 250, lcd.width(), displayAccent);
  if (codeExpected) {
    if (!drawAsset(code, 4, codeY, 232, 58)) {
      line(assetsFinished ? "Spotify Code unavailable" : "Loading Spotify Code", 12, 280, 1, displayFg, 35);
      complete = false;
    }
  } else {
    line("Spotify Code unavailable", 12, 276, 1, displayFg, 35);
    line("Update the playlist link online.", 12, 295, 1, displayMuted, 36);
  }
 }else{
  wrappedTitle(doc["title"]|"join your jam!",12,32,216,3,2);
  int n=doc["qr"]["size"]|0;
  if(n>0&&n<=100){
   complete = drawPackedQr(doc["qr"], 78, 216, 4, 1);
   line("Scan to join in Spotify",48,306,1,displayMuted,30);
  }else{line("Add an invitation",14,130,2,displayFg,18);line("Choose a link on your website.",14,166,1,displayMuted,35);}
 }
 hasFrame=true;progress();return complete;
}
void headers(HTTPClient& http);
bool ensureNetwork();
bool queueAck(int version){
 if (WiFi.status() != WL_CONNECTED || time(nullptr) <= EARLIEST_CLOCK) return false;
 if(!ensureNetwork()||ackPendingVersion>=0||millis()-lastAckAttempt<2500)return false;
 NetworkCommand command={ACK_FRAME,version,false,false};
 if(xQueueSendToFront(networkCommands,&command,0)!=pdTRUE)return false;
 ackPendingVersion=version;lastAckAttempt=millis();return true;
}
void applyState(NetworkReply& reply){
 int status=reply.status;
 if(status!=200){
  pollDelay=reply.retryAfterMs?reply.retryAfterMs:min(60000UL,max(5000UL,pollDelay*2));
  Serial.printf("[sync] Display request failed (%d).\n", status);
  if (status == 401) {
    hasFrame = false;
    frameComplete = false;
    notice("Device key expired", "Hold the screen or BOOT button for 4 seconds to enter a new key.");
  } else if (!hasFrame) {
    if (status < 0) {
      notice("Can't reach site", "Check that your hotspot has internet access and that the saved website address is correct. Retrying automatically.");
    } else if (status == 429 || status >= 500) {
      notice("Site unavailable", "Charmix could not load the display right now. Retrying automatically.");
    } else {
      notice("Check site address", "Use your public HTTPS website address in setup. Hold the screen or BOOT button to check it.");
    }
  }
  return;
 }
 if(!reply.body||reply.body->length()>24000)return;
 JsonDocument doc;if(deserializeJson(doc,*reply.body))return;
 int version=doc["version"]|0;
 String mode=String(doc["mode"]|""),track=String(doc["playback"]["track_id"]|"");
 if(mode!="now_playing"&&mode!="cassette"&&mode!="playlist"&&mode!="jam")return;
 pollDelay=constrain(doc["poll_after_ms"]|2500UL,1000UL,120000UL);
 String palette = cassettePaletteKey(doc);
 String primary=doc["primary_color"]|"#101714",secondary=doc["secondary_color"]|"#1ed760";
 String song=String(doc["playback"]["title"]|""),artist=String(doc["playback"]["artist"]|"");
 String paths=String(doc["artwork_path"]|"")+"|"+String(doc["playlist_artwork_path"]|"")+"|"+String(doc["spotify_code_path"]|"")+"|"+String(doc["playback"]["artwork"]|"")+"|"+String(doc["playlist_code_mode"]|"share");
 bool changed=version!=frameVersion||track!=lastTrack||mode!=lastMode||String(doc["title"]|"")!=lastTitle||palette!=lastCassettePalette||primary!=lastPrimary||secondary!=lastSecondary||paths!=lastAssetPaths||song!=lastSongTitle||artist!=lastArtist;
 uint8_t mask=(reply.cover&&reply.cover->length()?1:0)|(reply.code&&reply.code->length()?2:0);
 bool redraw=!hasFrame||changed||(reply.assetsIncluded&&(mask!=lastAssetMask||(!frameComplete&&reply.finished!=lastAssetsFinished)));
 brightness=constrain(doc["brightness"]|200,0,255);if(screenOn)analogWrite(BL,brightness);
 playing=doc["playback"]["is_playing"]|false;baseProgress=doc["playback"]["progress_ms"]|0;
 totalDuration=doc["playback"]["duration_ms"]|0;progressAt=millis();progressBudget=45000;
 playbackStale=doc["stale"]|false;lastGoodState=playbackStale?millis()-45001:millis();
 if(playing){
  struct timeval tv;gettimeofday(&tv,nullptr);int64_t nowMs=(int64_t)tv.tv_sec*1000+tv.tv_usec/1000;
  int64_t fetched=doc["playback"]["fetched_at"]|nowMs;
  uint32_t age=(uint32_t)max((int64_t)0,min((int64_t)45000,nowMs-fetched));
  baseProgress=min(totalDuration,baseProgress+age);progressBudget=45000-age;
 }
 lastTrack=track;lastMode=mode;lastTitle=String(doc["title"]|"");lastCassettePalette=palette;
 lastPrimary=primary;lastSecondary=secondary;lastAssetPaths=paths;lastSongTitle=song;lastArtist=artist;
 if(screenOn&&redraw){
  frameComplete=renderFrame(doc,reply.cover,reply.code,reply.coverExpected,reply.codeExpected,reply.finished);
  frameVersion=version;lastAssetMask=mask;lastAssetsFinished=reply.finished;
  connectionTitle = nullptr;
  connectionDetail = nullptr;
 }
 if(screenOn&&hasFrame&&frameComplete&&version!=appliedVersion)queueAck(version);
}
void releaseReply(NetworkReply& reply){delete reply.body;delete reply.cover;delete reply.code;}
bool validAssetPath(const String& path){return path.startsWith("/api/device/")&&path.length()<1200&&path.indexOf("..")<0&&path.indexOf('\r')<0&&path.indexOf('\n')<0;}
// HTTPClient handles chunked transfer framing, while this sink caps allocation.
class BoundedResponse : public Stream {
 String& bytes;size_t maximum;
 public:
 BoundedResponse(String& target,size_t limit):bytes(target),maximum(limit){}
 int available(){return 0;}int read(){return -1;}int peek(){return -1;}void flush(){}
 size_t write(uint8_t value){return write(&value,1);}
 size_t write(const uint8_t* data,size_t length){
  if(length>maximum-bytes.length())return 0;
  return bytes.concat((const char*)data,(unsigned int)length)?length:0;
 }
};
bool readResponse(HTTPClient& http,String& bytes,size_t maximum){
 bytes="";int length=http.getSize();if(length==0||length>(int)maximum)return false;
 bytes.reserve(length>0?length:min((size_t)4096,maximum));
 BoundedResponse target(bytes,maximum);int received=http.writeToStream(&target);
 if(received<0||!bytes.length()||bytes.length()>maximum){bytes="";return false;}
 return true;
}
bool fetchAsset(const String& route,String& bytes,size_t maximum){
 bytes="";if(!validAssetPath(route))return false;
 WiFiClientSecure client;HTTPClient http;
 if(!beginRequest(http,client,route))return false;headers(http);
 bool ok=http.GET()==200&&readResponse(http,bytes,maximum);http.end();return ok;
}
void sendStateReply(int status,const String& body,bool finished,bool included,bool coverExpected,bool codeExpected,const String& cover,const String& code,unsigned long retry=0){
 NetworkReply reply={POLL_STATE,status,-1,status==200?new String(body):nullptr,
  included&&cover.length()?new String(cover):nullptr,included&&code.length()?new String(code):nullptr,
  finished,included,coverExpected,codeExpected,retry};
 if(xQueueSend(networkReplies,&reply,portMAX_DELAY)!=pdTRUE)releaseReply(reply);
}
#if ARDUINO_USB_CDC_ON_BOOT
// Recovery for networks that block NTP. Serial is USB CDC in this build.
// Accept one complete TIME line while the boot clock is still invalid.
void readUsbClock() {
  constexpr char prefix[] = "TIME ";
  constexpr size_t prefixLength = sizeof(prefix) - 1;
  constexpr size_t lineLength = prefixLength + 10;
  constexpr uint64_t year2100 = 4102444800ULL;
  static size_t position = 0;
  static uint64_t seconds = 0;
  static bool reject = false;

  for (int count = 0; count < 32 && Serial.available() > 0; count++) {
    const int byte = Serial.read();
    if (byte < 0) return;
    if (byte == '\n') {
      if (!reject && position == lineLength && seconds > EARLIEST_CLOCK &&
          seconds < year2100 && time(nullptr) <= EARLIEST_CLOCK) {
        const timeval stamp = {static_cast<time_t>(seconds), 0};
        if (settimeofday(&stamp, nullptr) == 0) {
          Serial.println("[sync] USB time accepted.");
          return;
        }
      }
      position = 0;
      seconds = 0;
      reject = false;
      continue;
    }
    if (reject) continue;
    if (position < prefixLength) {
      reject = byte != prefix[position];
    } else if (position < lineLength && byte >= '0' && byte <= '9') {
      seconds = seconds * 10 + (byte - '0');
    } else {
      reject = true;
    }
    position++;
  }
}
#endif

String savedBackendHost() {
  String host;
  if (backend.startsWith("https://")) {
    const int path = backend.indexOf('/', 8);
    host = path < 0 ? backend.substring(8) : backend.substring(8, path);
    if (host.startsWith("[")) {
      const int bracket = host.indexOf(']');
      host = bracket > 1 ? host.substring(1, bracket) : "";
    } else {
      const int port = host.indexOf(':');
      if (port >= 0) host = host.substring(0, port);
    }
  }
  return host;
}

bool resolvesOnWiFi(const String& host) {
  IPAddress address;
  return host.length() && WiFi.hostByName(host.c_str(), address) == 1;
}

void addDnsFallbackIfMissing() {
  if (WiFi.status() != WL_CONNECTED || WiFi.getMode() != WIFI_STA) return;
  const IPAddress unset(0, 0, 0, 0);
  if (WiFi.STA.dnsIP(ESP_NETIF_DNS_FALLBACK) != unset) return;
  // Appends a runtime resolver only after an existing DNS lookup fails.
  // Leave both DHCP DNS servers and the saved network settings intact.
  if (WiFi.STA.dnsIP(ESP_NETIF_DNS_FALLBACK, IPAddress(1, 1, 1, 1))) {
    Serial.println("[sync] Added backup DNS resolver after a lookup failed.");
  }
}

void logStateTransportFailure(int status, int tlsError) {
  const String host = savedBackendHost();
  const bool dnsOk = resolvesOnWiFi(host);
  if (host.length() && !dnsOk) addDnsFallbackIfMissing();
  Serial.printf("[sync] transport status=%d epoch=%lld production=%d dns=%d tls=%d rssi=%ld heap=%u\n",
    status, static_cast<long long>(time(nullptr)),
    backend == "https://spotify-keychain.vercel.app", dnsOk, tlsError,
    static_cast<long>(WiFi.RSSI()), ESP.getFreeHeap());
}

void networkWorker(void*){
 String coverKey="",codeKey="",coverBytes="",codeBytes="",lastFrameKey="";
 unsigned long coverRetryAt=0,codeRetryAt=0;
 unsigned long lastTransportLog=0;
#if ARDUINO_USB_CDC_ON_BOOT
 bool usbClockOpen = time(nullptr) <= EARLIEST_CLOCK;
#endif
 for(;;){
  TickType_t wait = portMAX_DELAY;
#if ARDUINO_USB_CDC_ON_BOOT
  if (usbClockOpen) {
    usbClockOpen = time(nullptr) <= EARLIEST_CLOCK;
    if (usbClockOpen) {
      readUsbClock();
      usbClockOpen = time(nullptr) <= EARLIEST_CLOCK;
      if (usbClockOpen) wait = pdMS_TO_TICKS(50);
    }
  }
#endif
  NetworkCommand command;if(xQueueReceive(networkCommands,&command,wait)!=pdTRUE)continue;
  if (command.type == CHECK_TIME_DNS) {
    if (time(nullptr) <= EARLIEST_CLOCK && !resolvesOnWiFi(CLOCK_SERVERS[0])) {
      addDnsFallbackIfMissing();
    }
    continue;
  }
  if(command.type==ACK_FRAME){
   int status=-1;WiFiClientSecure client;HTTPClient http;
   if(beginRequest(http,client,"/api/device/ack")){
    headers(http);http.addHeader("Content-Type","application/json");
    status=http.POST(String("{\"version\":")+command.version+",\"firmware\":\"charmix-1.4-playlist\"}");http.end();
   }
   NetworkReply reply={ACK_FRAME,status,command.version,nullptr,nullptr,nullptr,true,false,false,false,0};
   xQueueSend(networkReplies,&reply,portMAX_DELAY);continue;
  }
  int status=-1,tlsError=0;String body="";unsigned long retry=0;
  {
   WiFiClientSecure client;HTTPClient http;
   if(beginRequest(http,client,"/api/device/state")){
    const char* watched[]={"Retry-After"};http.collectHeaders(watched,1);headers(http);status=http.GET();
    if (status < 0) {
      char unused[128];
      tlsError = client.lastError(unused, sizeof(unused));
    }
    if(status==200&&!readResponse(http,body,24000))status=502;
    if(status==429){long seconds=http.header("Retry-After").toInt();retry=constrain(seconds>0?seconds*1000UL:15000UL,2500UL,120000UL);}
    http.end();
   }
  }
  if (status != 200) {
    sendStateReply(status, body, true, false, false, false, "", "", retry);
    const unsigned long now = millis();
    // DNS can take several seconds, so run this only occasionally after notifying the LCD.
    if (status < 0 && (!lastTransportLog || now - lastTransportLog >= 30000UL)) {
      lastTransportLog = now;
      logStateTransportFailure(status, tlsError);
    }
    continue;
  }
  JsonDocument doc;if(deserializeJson(doc,body)){sendStateReply(502,"",true,false,false,false,"","");continue;}
  String mode=String(doc["mode"]|"");int version=doc["version"]|0;
  if (mode != "now_playing" && mode != "cassette" && mode != "playlist" && mode != "jam") {
    sendStateReply(502, "", true, false, false, false, "", "");
    continue;
  }
  String coverPath=mode=="playlist"?String(doc["playlist_artwork_path"]|""):mode=="now_playing"?String(doc["artwork_path"]|""):"";
  const String playlistCodeMode = doc["playlist_code_mode"] | "share";
  String codePath=mode=="playlist"&&playlistCodeMode!="collaborate"?String(doc["spotify_code_path"]|""):"";
  bool coverExpected=coverPath.length(),codeExpected=codePath.length();
  String identity=String(version)+"|"+mode+"|"+playlistCodeMode+"|"+String(doc["playback"]["track_id"]|"")+"|"+String(doc["title"]|"")+"|"+cassettePaletteKey(doc)+"|"+String(doc["playback"]["title"]|"")+"|"+String(doc["playback"]["artist"]|"")+"|"+String(doc["playback"]["artwork"]|"");
  bool include=command.renderAssets&&(command.forceAssets||identity!=lastFrameKey);
  if(!include){sendStateReply(200,body,true,false,coverExpected,codeExpected,"","");continue;}
  String nextCoverKey=coverPath+(mode=="playlist"?"|"+String(version):"|"+String(doc["playback"]["artwork"]|"")),nextCodeKey=codePath+"|"+String(version);
  if(nextCoverKey!=coverKey){coverKey=nextCoverKey;coverBytes="";coverRetryAt=0;}
  if(nextCodeKey!=codeKey){codeKey=nextCodeKey;codeBytes="";codeRetryAt=0;}
  bool fetchCover=coverExpected&&!coverBytes.length()&&(coverRetryAt==0||(int32_t)(millis()-coverRetryAt)>=0);
  bool fetchCode=codeExpected&&!codeBytes.length()&&(codeRetryAt==0||(int32_t)(millis()-codeRetryAt)>=0);
  // Publish metadata immediately; a slow image request must not hold up the title/timer.
  if(fetchCover||fetchCode)sendStateReply(200,body,false,true,coverExpected,codeExpected,coverBytes,codeBytes);
  if(fetchCover&&!fetchAsset(coverPath,coverBytes,70000))coverRetryAt=millis()+10000;
  if(fetchCode&&!fetchAsset(codePath,codeBytes,30000))codeRetryAt=millis()+10000;
  sendStateReply(200,body,true,true,coverExpected,codeExpected,coverBytes,codeBytes);lastFrameKey=identity;
 }
}
bool ensureNetwork(){
 if(networkTask)return true;
 networkCommands=xQueueCreate(3,sizeof(NetworkCommand));networkReplies=xQueueCreate(2,sizeof(NetworkReply));
 if(!networkCommands||!networkReplies){if(networkCommands)vQueueDelete(networkCommands);if(networkReplies)vQueueDelete(networkReplies);networkCommands=nullptr;networkReplies=nullptr;return false;}
 if(xTaskCreatePinnedToCore(networkWorker,"charmix-http",12288,nullptr,1,&networkTask,0)!=pdPASS){
  vQueueDelete(networkCommands);vQueueDelete(networkReplies);networkCommands=nullptr;networkReplies=nullptr;networkTask=nullptr;return false;
 }
 return true;
}
void pollState(){
 if(statePollPending)return;
 if(!ensureNetwork()){if(!hasFrame)notice("Low memory","Restart the keychain and try again.");return;}
 NetworkCommand command={POLL_STATE,-1,!hasFrame||!frameComplete,screenOn};
 if(xQueueSend(networkCommands,&command,0)==pdTRUE)statePollPending=true;
}
void receiveNetwork(){
 if(!networkReplies)return;NetworkReply reply;
 while(xQueueReceive(networkReplies,&reply,0)==pdTRUE){
  if(reply.type==ACK_FRAME){
   if(reply.status==200)appliedVersion=reply.version;
   if(ackPendingVersion==reply.version)ackPendingVersion=-1;
  }else{
   if(reply.finished)statePollPending=false;
   if(!setupMode)applyState(reply);
  }
  releaseReply(reply);
 }
 if(!setupMode&&screenOn&&hasFrame&&frameComplete&&frameVersion!=appliedVersion)queueAck(frameVersion);
}
void startPortal(){
 setupMode=true;screenOn=true;textBg=BG;lcd.enableDisplay(true);analogWrite(BL,200);
 if (lcd.getRotation() != PORTRAIT) lcd.setRotation(PORTRAIT);
 WiFi.disconnect();WiFi.mode(WIFI_AP);
 char suffix[7];snprintf(suffix,sizeof(suffix),"%06X",(uint32_t)(ESP.getEfuseMac()&0xFFFFFF));
 String apName="Keychain-Setup-"+String(suffix);
 uint8_t randomPass[8];esp_fill_random(randomPass,sizeof(randomPass));
 char secret[17];for(int i=0;i<8;i++)snprintf(secret+i*2,3,"%02x",randomPass[i]);
 WiFi.softAP(apName.c_str(),secret);
 portal.on("/",HTTP_GET,[]{portal.send(200,"text/html",FORM);});
 portal.on("/save",HTTP_POST,[]{
  String nextSsid=portal.arg("ssid"),nextPass=portal.arg("password"),nextUrl=portal.arg("backend"),nextKey=portal.arg("key");
  while(nextUrl.endsWith("/"))nextUrl.remove(nextUrl.length()-1);
  bool validKey=nextKey.length()==64;for(size_t i=0;i<nextKey.length();i++)if(!isxdigit((unsigned char)nextKey[i]))validKey=false;
  nextKey.toLowerCase();
  if(!nextSsid.length()||nextSsid.length()>32||nextPass.length()<8||nextPass.length()>63||!nextUrl.startsWith("https://")||nextUrl.length()>200||nextUrl.indexOf('@')>=0||nextUrl.indexOf('?')>=0||nextUrl.indexOf('#')>=0||!validKey){
   portal.send(400,"text/plain","Check the hotspot, password, HTTPS website address, and 64-character device key.");return;
  }
  prefs.begin("pocket",false);
  bool ok=prefs.putString("ssid",nextSsid)>0 && prefs.putString("password",nextPass)>0 && prefs.putString("backend",nextUrl)>0 && prefs.putString("key",nextKey)>0;
  prefs.end();
  if(!ok){portal.send(500,"text/plain","Settings could not be saved. Please retry.");return;}
  portal.send(200,"text/html","<meta name='viewport' content='width=device-width,initial-scale=1'><h1>Saved.</h1><p>Return to your usual network and enable your hotspot. Your keychain is restarting.</p>");
  restartAt=millis()+1500;
 });
 portal.begin();
 lcd.fillScreen(BG);line("charmix. setup",12,15,2,GREEN);
 line("Join this Wi-Fi:",12,63,1,MUTED,30);line(apName,12,85,1,WHITE,36);
 line("Password:",12,120,1,MUTED);line(secret,12,142,2,WHITE,18);
 line("Then open:",12,184,1,MUTED);line("192.168.4.1",12,207,2,WHITE);
 line("Your password stays here.",12,266,1,MUTED,35);
}
void buttons(){
 bool down=digitalRead(BUTTON)==LOW||digitalRead(BOOT_BUTTON)==LOW;
 if(down&&!wasPressed){pressedAt=millis();longHandled=false;}
 if(down&&!longHandled&&millis()-pressedAt>=4000){longHandled=true;if(!setupMode)startPortal();}
 if(!down&&wasPressed&&!longHandled&&millis()-pressedAt>=50&&!setupMode){
  screenOn=!screenOn;lcd.enableDisplay(screenOn);analogWrite(BL,screenOn?brightness:0);
  if (screenOn) {
    hasFrame = false;
    frameComplete = false;
    lastPoll = 0;
    drawConnectionNotice();
  }
 }
 wasPressed=down;
}
void setup(){
 Serial.begin(115200);
 pinMode(21,OUTPUT);digitalWrite(21,LOW);pinMode(BL,OUTPUT);analogWrite(BL,200);
 pinMode(BUTTON,INPUT_PULLUP);pinMode(BOOT_BUTTON,INPUT_PULLUP);
 SPI.begin(7,-1,9,2);lcd.init(240,320);lcd.setSPISpeed(4000000);lcd.setRotation(PORTRAIT);
 TJpgDec.setJpgScale(1);TJpgDec.setSwapBytes(false);TJpgDec.setCallback(jpegOutput);
 prefs.begin("pocket",true);ssid=prefs.getString("ssid","");password=prefs.getString("password","");backend=prefs.getString("backend","");deviceKey=prefs.getString("key","");prefs.end();
 if(!ssid.length()||!backend.length()||!deviceKey.length()){startPortal();return;}
 notice("Joining Wi-Fi", "Hold the screen or BOOT button for 4 seconds to reopen setup.");
 WiFi.mode(WIFI_STA);WiFi.setAutoReconnect(true);WiFi.begin(ssid.c_str(),password.c_str());
}
void startClockSync(uint32_t now) {
  // Rotate the first server when restarting so a failing primary is not retried first.
  configTime(0, 0, CLOCK_SERVERS[clockServer], CLOCK_SERVERS[(clockServer + 1) % 3],
    CLOCK_SERVERS[(clockServer + 2) % 3]);
  clockServer = (clockServer + 1) % 3;
  lastClockAttempt = now;
  Serial.println("[sync] Requesting network time.");
  // Start the worker before HTTPS so a clock or DNS check can run independently.
  ensureNetwork();
}

void updateConnection(uint32_t now) {
  const bool connected = WiFi.status() == WL_CONNECTED;
  const bool justConnected = connected && !wasConnected;
  const bool justDisconnected = !connected && wasConnected;
  wasConnected = connected;

  if (!connected) {
    if (justDisconnected) {
      Serial.println("[sync] Wi-Fi disconnected.");
      hasFrame = false;
      frameComplete = false;
      notice("Wi-Fi disconnected", "Reconnecting to your saved hotspot. Hold the screen or BOOT button for setup.");
    }
    if (now - lastRetry >= 15000) {
      lastRetry = now;
      WiFi.reconnect();
    }
    return;
  }

  if (justConnected) {
    Serial.println("[sync] Wi-Fi connected.");
    clockReady = false;
    clockRetryDelay = CLOCK_RETRY_INITIAL_MS;
    startClockSync(now);
  }

  // The real clock is required for certificate validity checks. Stay offline
  // until network time arrives, and retry without blocking display controls.
  if (time(nullptr) <= EARLIEST_CLOCK) {
    if (justConnected || clockReady) {
      if (clockReady) {
        clockReady = false;
        clockRetryDelay = CLOCK_RETRY_INITIAL_MS;
        startClockSync(now);
      }
      if (!hasFrame) notice("Syncing clock", "Wi-Fi is connected. Waiting for network time before opening Charmix.");
    }
    if (now - lastClockAttempt >= clockRetryDelay) {
      if (clockRetryDelay == CLOCK_RETRY_INITIAL_MS) {
        if (!hasFrame) {
          notice("Clock sync delayed", "Wi-Fi is connected. Check hotspot internet access or try another Wi-Fi network. Retrying automatically.");
        }
        if (networkCommands) {
          const NetworkCommand check = {CHECK_TIME_DNS, -1, false, false};
          xQueueSend(networkCommands, &check, 0);
        }
      }
      clockRetryDelay = min(CLOCK_RETRY_MAX_MS, clockRetryDelay * 2);
      startClockSync(now);
    }
    return;
  }

  if (!clockReady) {
    clockReady = true;
    lastPoll = 0;
    Serial.println("[sync] Clock ready. Connecting to Charmix.");
    if (!hasFrame) notice("Connecting site", "Wi-Fi and clock are ready. Opening Charmix to load your display.");
  }
  if (!statePollPending && (lastPoll == 0 || now - lastPoll >= pollDelay)) {
    lastPoll = now;
    pollState();
  }
}

void loop() {
  buttons();
  receiveNetwork();
  if (setupMode) {
    portal.handleClient();
    if (restartAt && (int32_t)(millis() - restartAt) >= 0) ESP.restart();
    delay(2);
    return;
  }
  const uint32_t now = millis();
  updateConnection(now);
  cassetteTick();
  if (now - lastTick >= 200) {
    lastTick = now;
    progress();
  }
  delay(5);
}
