import QRCode from "qrcode";
export function deviceQr(value: string, maxModulesWithMargin = 108) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  if (size + 8 > maxModulesWithMargin)
    throw new Error(
      "This invitation is too long for the LCD. Use Spotify's shorter share link.",
    );
  const rows = Array.from({ length: size }, (_, y) => {
    let hex = "";
    for (let x = 0; x < size; x += 4) {
      let n = 0;
      for (let bit = 0; bit < 4; bit++)
        n =
          (n << 1) |
          (x + bit < size && qr.modules.data[y * size + x + bit] ? 1 : 0);
      hex += n.toString(16);
    }
    return hex;
  });
  return { size, rows };
}
