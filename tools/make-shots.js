/* Прави демо-скринови од Шаро со вистински Chrome.
   Употреба: node tools/make-shots.js [http://localhost:4380]
   Излез:    docs/shots/*.png                                              */

const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");

const BASE = process.argv[2] || "http://localhost:4380";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = path.join(__dirname, "..", "docs", "shots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* корисник ниво 0 — штотуку влезен */
const NOV = {
  v: 1,
  me: { ime: "Ана Т.", kvart: "Капиштец", uloga: "obete",
        telefon: false, foto: false, dokument: false, od: "август 2026" },
  kuchinja: [], oglasi: [], sredbi: [], ocenki: [],
  dela: { sredbi: 0, kuchinja: [], minuti: 0, luge: [] },
  temno: false, pravilaOK: true, gotov: true,
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new", args: ["--hide-scrollbars"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, name) });
    console.log("  " + name);
  };
  const seed = async (state) => {
    await page.goto(BASE + "/?reset", { waitUntil: "networkidle2" });
    if (state) await page.evaluate((s) => localStorage.setItem("sharo.v1", JSON.stringify(s)), state);
  };

  /* 1 — онбординг */
  await seed(null);
  await sleep(400);
  await shot("01-onboard.png");

  /* 2 — правилата во онбордингот */
  await page.evaluate(() => { obStep = 3; crtajOb(); });
  await sleep(300);
  await shot("02-pravila.png");

  /* 3 — дома, нов корисник (ниво 0, напредок кон ниво 1) */
  await seed(NOV);
  await page.goto(BASE + "/", { waitUntil: "networkidle2" });
  await sleep(400);
  await shot("03-doma-nov.png");

  /* 4 — огласи */
  await page.evaluate(() => odiNa("oglasi"));
  await sleep(300);
  await shot("04-oglasi.png");

  /* 5 — заклучен оглас: гејтингот во акција */
  await page.evaluate(() => {
    const o = S.oglasi.find((x) => x.tip === "proshetka");
    detalOglas(o.id);
  });
  await sleep(350);
  await shot("05-zaklucheno.png");

  /* 6 — пасош на куче */
  await page.evaluate(() => { zatvori(); pasos("d_rej"); });
  await sleep(350);
  await shot("06-pasos.png");

  /* 7 — скалата на доверба */
  await page.evaluate(() => { zatvori(); odiNa("jas"); window.scrollTo(0, 99999); });
  await sleep(350);
  await shot("07-nivoa.png");

  /* 8 — искусен корисник: добри дела */
  await page.goto(BASE + "/?demo", { waitUntil: "networkidle2" });
  await sleep(700);
  await page.evaluate(() => { zatvori(); odiNa("jas"); window.scrollTo(0, 0); });
  await sleep(350);
  await shot("08-dela.png");

  /* 9 — прошетка во тек, чеклиста пред тргнување */
  await page.evaluate(() => {
    const o = S.oglasi.find((x) => x.tip === "proshetka" && x.avtor === "u_marko");
    prijaviSe(o.id);
    const s = S.sredbi[S.sredbi.length - 1];
    s.status = "potvrdena";
    pocni(s.id);
  });
  await sleep(500);
  await shot("09-proshetka.png");

  /* 10 — прошетката тече */
  await page.evaluate(() => {
    aktivna.cek.pred = [0, 1, 2, 3];
    aktivna.cek.fotoPred = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
    crtajWalk();
  });
  await sleep(350);
  await shot("10-vo-tek.png");

  await browser.close();
  console.log("Готово: docs/shots/");
})();
