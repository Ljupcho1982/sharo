/* Прави demo GIF: puppeteer ја вози апликацијата низ приказна, кадрите се
   снимаат на 2× па се смалуваат на 1× (затоа текстот е остар), и сите делат
   една заедничка палета за да нема треперење меѓу кадрите.

   Употреба: node tools/make-gif.js [http://localhost:4380]
   Излез:    docs/demo.gif                                                   */

const puppeteer = require("puppeteer-core");
const { PNG } = require("pngjs");
const { GIFEncoder, quantize, applyPalette } = require("gifenc");
const fs = require("fs");
const path = require("path");

const BASE = process.argv[2] || "http://localhost:4380";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = path.join(__dirname, "..", "docs", "demo.gif");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* корисник ниво 0 — штотуку влезен */
const NOV = {
  v: 1,
  me: { ime: "Ана Т.", kvart: "Капиштец", uloga: "obete",
        telefon: true, foto: true, dokument: false, od: "август 2026" },
  kuchinja: [], oglasi: [], sredbi: [], ocenki: [],
  dela: { sredbi: 0, kuchinja: [], minuti: 0, luge: [] },
  temno: false, pravilaOK: true, gotov: true,
};

/* ---------- смалување 2× со просек од 4 пиксели ---------- */
function half(rgba, w, h) {
  const W = w >> 1, H = h >> 1;
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = ((y * 2) * w + x * 2) * 4;
      const b = a + 4, c = a + w * 4, d = c + 4;
      const o = (y * W + x) * 4;
      for (let k = 0; k < 4; k++) {
        out[o + k] = (rgba[a + k] + rgba[b + k] + rgba[c + k] + rgba[d + k] + 2) >> 2;
      }
    }
  }
  return { data: out, width: W, height: H };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new", args: ["--hide-scrollbars"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  const frames = [];
  /* еден кадар со свое времетраење — наместо да се дуплираат исти слики */
  const shot = async (delay = 900) => {
    frames.push({ png: await page.screenshot(), delay });
    process.stdout.write(".");
  };
  /* мазно движење: повеќе кратки кадри */
  const move = async (fn, n = 5, delay = 110) => {
    for (let i = 0; i < n; i++) { await fn(i); await sleep(60); await shot(delay); }
  };

  /* ---------- 1. онбординг ---------- */
  await page.goto(BASE + "/?reset", { waitUntil: "networkidle2" });
  await sleep(500);
  await shot(2200);

  await page.evaluate(() => { obStep = 2; crtajOb(); });
  await sleep(250);
  await shot(1500);

  await page.evaluate(() => { obStep = 3; crtajOb(); });
  await sleep(250);
  await shot(2400);

  /* ---------- 2. дома, ниво 0 ---------- */
  await page.evaluate((s) => localStorage.setItem("sharo.v1", JSON.stringify(s)), NOV);
  await page.goto(BASE + "/", { waitUntil: "networkidle2" });
  await sleep(450);
  await shot(2400);

  /* ---------- 3. огласи ---------- */
  await page.evaluate(() => odiNa("oglasi"));
  await sleep(300);
  await shot(1600);
  await move((i) => page.evaluate((y) => window.scrollTo(0, y), (i + 1) * 150), 5, 130);
  await shot(1200);

  /* ---------- 4. заклучен оглас — поентата ---------- */
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    detalOglas(S.oglasi.find((o) => o.tip === "proshetka").id);
  });
  await sleep(400);
  await shot(1400);
  await move((i) => page.evaluate((y) => { $("#sheet-body").scrollTop = y; }, (i + 1) * 190), 5, 120);
  await shot(3000);

  /* ---------- 5. приклучување на групна прошетка ---------- */
  await page.evaluate(() => {
    zatvori();
    detalOglas(S.oglasi.find((o) => o.tip === "grupna").id);
  });
  await sleep(400);
  await shot(2400);

  await page.evaluate(() => prijaviSe(S.oglasi.find((o) => o.tip === "grupna").id));
  await sleep(400);
  await page.evaluate(() => odiNa("sredbi"));
  await sleep(300);
  await shot(2200);

  /* ---------- 6. средбата тече ---------- */
  await page.evaluate(() => pocni(S.sredbi[0].id));
  await sleep(600);
  await shot(900); await sleep(900);
  await shot(900); await sleep(900);
  await shot(900); await sleep(900);
  await shot(900);

  /* ---------- 7. оцена ---------- */
  await page.evaluate(() => zavrsiSredba());
  await sleep(500);
  await shot(1600);
  await page.evaluate(() => $("#stars").children[4].click());
  await sleep(250);
  await shot(1400);

  /* ---------- 8. ново ниво ---------- */
  await page.evaluate(() => $("[data-ocena]").click());
  await sleep(700);
  await shot(3200);

  /* ---------- 9. ниво 3: чеклиста пред самостојна прошетка ---------- */
  await page.evaluate(() => { zatvori(); napolniDemo(); });
  await sleep(700);
  await page.evaluate(() => {
    zatvori();
    const o = S.oglasi.find((x) => x.tip === "proshetka" && seZnaeme(x.avtor));
    prijaviSe(o.id);
    const s = S.sredbi[S.sredbi.length - 1];
    s.status = "potvrdena";
    pocni(s.id);
  });
  await sleep(600);
  await shot(2000);

  /* чекирање една по една точка */
  for (let i = 0; i < 4; i++) {
    await page.evaluate((n) => $$("[data-cek]")[n].click(), i);
    await sleep(220);
    await shot(i === 3 ? 1400 : 620);
  }

  /* ---------- 10. профил: добри дела и скалата ---------- */
  await page.evaluate(() => {
    aktivna.cek.fotoPred = null;
    clearInterval(tajmer); aktivna = null;
    $("#walk").classList.add("hidden");
    odiNa("jas"); window.scrollTo(0, 0);
  });
  await sleep(400);
  await shot(2600);
  await move((i) => page.evaluate((y) => window.scrollTo(0, y), 700 + (i + 1) * 190), 5, 130);
  await shot(2800);

  /* ---------- 11. пасош на куче ---------- */
  await page.evaluate(() => { window.scrollTo(0, 0); pasos("d_rej"); });
  await sleep(450);
  await shot(3400);

  await browser.close();
  console.log("\n" + frames.length + " кадри снимени, се спојуваат…");

  /* ---------- декодирање и смалување ---------- */
  const small = frames.map((f) => {
    const p = PNG.sync.read(f.png);
    return { ...half(p.data, p.width, p.height), delay: f.delay };
  });
  const W = small[0].width, H = small[0].height;

  /* заедничка палета од секој трет кадар, секој 3-ти пиксел */
  const parts = [];
  small.forEach((f, i) => {
    if (i % 3) return;
    const step = 3 * 4;
    const buf = new Uint8Array(Math.floor(f.data.length / step) * 4);
    for (let s = 0, d = 0; d < buf.length; s += step, d += 4) {
      buf[d] = f.data[s]; buf[d + 1] = f.data[s + 1];
      buf[d + 2] = f.data[s + 2]; buf[d + 3] = 255;
    }
    parts.push(buf);
  });
  const sample = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  parts.reduce((off, b) => (sample.set(b, off), off + b.length), 0);
  const palette = quantize(sample, 256, { format: "rgb565" });

  const gif = GIFEncoder();
  small.forEach((f) => {
    gif.writeFrame(applyPalette(f.data, palette, "rgb565"), W, H,
      { palette, delay: f.delay });
  });
  gif.finish();

  fs.writeFileSync(OUT, Buffer.from(gif.bytes()));
  const kb = fs.statSync(OUT).size / 1024;
  const sek = small.reduce((n, f) => n + f.delay, 0) / 1000;
  console.log(`docs/demo.gif — ${W}×${H}, ${small.length} кадри, ` +
              `${sek.toFixed(1)} s, ${(kb / 1024).toFixed(2)} MB`);
})();
