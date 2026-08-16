/* Прави QR код за јавната страница за преземање.
   Употреба: node tools/make-qr.js [URL]
   Излез:    docs/qr.svg, docs/qr.png                                        */

const QR = require("qrcode");
const fs = require("fs");
const path = require("path");

const URL = process.argv[2] || "https://ljupcho1982.github.io/sharo/";
const OUT = path.join(__dirname, "..", "docs");
fs.mkdirSync(OUT, { recursive: true });

/* Ниво H — QR-от останува читлив и испечатен мал или скениран под агол. */
const opts = {
  errorCorrectionLevel: "H",
  margin: 2,
  color: { dark: "#3a220e", light: "#ffffff" },
};

(async () => {
  const svg = await QR.toString(URL, { ...opts, type: "svg", width: 512 });
  fs.writeFileSync(path.join(OUT, "qr.svg"), svg);

  await QR.toFile(path.join(OUT, "qr.png"), URL, { ...opts, width: 720 });

  console.log("URL:  " + URL);
  console.log("PNG:  docs/qr.png (" + fs.statSync(path.join(OUT, "qr.png")).size + " B)");
})();
