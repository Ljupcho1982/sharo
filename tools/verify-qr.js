/* Контролна проверка: го декодира генерираниот QR назад во URL.
   Употреба: node tools/verify-qr.js [очекуван-URL]                          */

const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");
const jsQR = require("jsqr");

const expected = process.argv[2] || "https://ljupcho1982.github.io/sharo/";

for (const file of ["qr.png"]) {
  const p = path.join(__dirname, "..", "docs", file);
  if (!fs.existsSync(p)) {
    console.log(`${file}: нема таков фајл, се прескокнува`);
    continue;
  }
  const png = PNG.sync.read(fs.readFileSync(p));
  const res = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  if (!res) {
    console.error(`${file}: QR НЕ СЕ ЧИТА`);
    process.exitCode = 1;
  } else if (res.data !== expected) {
    console.error(`${file}: погрешен URL -> ${res.data}`);
    process.exitCode = 1;
  } else {
    console.log(`${file}: OK -> ${res.data}`);
  }
}
