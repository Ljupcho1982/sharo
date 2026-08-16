/* =============================================================
   ШАРО — логика
   Јадрото е `mojNivo()` + `mozamNaOglas()`: што смееш да
   направиш зависи од тоа што веќе си направил.
   ============================================================= */

const KLUC = "sharo.v1";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let S = null;
let tajmer = null;
let aktivna = null;   /* средбата што е отворена на екранот „прошетка“ */

/* -------------------------------------------------------------
   СОСТОЈБА
   ------------------------------------------------------------- */
function nova() {
  return {
    v: 1,
    me: {
      ime: "", kvart: "Аеродром", uloga: "obete",
      telefon: false, foto: false, dokument: false,
      od: mesecGodina(new Date()),
    },
    kuchinja: [],
    oglasi: seedOglasi(),
    sredbi: [],
    ocenki: [],
    dela: { sredbi: 0, kuchinja: [], minuti: 0, luge: [] },
    temno: false,
    pravilaOK: false,
    gotov: false,
  };
}

function zacuvaj() { try { localStorage.setItem(KLUC, JSON.stringify(S)); } catch (e) {} }

function vcitaj() {
  try {
    const r = localStorage.getItem(KLUC);
    if (!r) return null;
    const s = JSON.parse(r);
    if (!s || s.v !== 1) return null;
    /* освежи ги демо-огласите што поминале, задржи ги моите */
    const moi = s.oglasi.filter((o) => !o.seed);
    s.oglasi = seedOglasi().concat(moi);
    return s;
  } catch (e) { return null; }
}

/* -------------------------------------------------------------
   НИВО НА ДОВЕРБА — јадрото
   ------------------------------------------------------------- */
function zavrseni() { return S.sredbi.filter((s) => s.status === "zavrsena"); }
function zavrseniTip(t) { return zavrseni().filter((s) => s.tip === t).length; }

function prosek() {
  if (!S.ocenki.length) return 5;
  return S.ocenki.reduce((a, b) => a + b, 0) / S.ocenki.length;
}

function mojNivo() {
  const z = zavrseni().length;
  const oc = prosek();
  let n = 0;
  if (S.me.telefon && S.me.foto && zavrseniTip("grupna") >= 1) n = 1;
  if (n === 1 && S.me.dokument && z >= 3 && oc >= 4.0) n = 2;
  if (n === 2 && z >= 10 && oc >= 4.5) n = 3;
  return n;
}

/* Што ми фали до следното ниво — листа од {t, ok} */
function doSledno() {
  const n = mojNivo();
  if (n >= 3) return null;
  const z = zavrseni().length;
  const oc = prosek();
  if (n === 0) return {
    cel: NIVOA[1],
    stavki: [
      { t: "Потврди телефонски број", ok: S.me.telefon },
      { t: "Стави профилна фотографија", ok: S.me.foto },
      { t: `Оди на групна прошетка (${Math.min(1, zavrseniTip("grupna"))}/1)`, ok: zavrseniTip("grupna") >= 1 },
    ],
  };
  if (n === 1) return {
    cel: NIVOA[2],
    stavki: [
      { t: "Потврди документ за идентитет", ok: S.me.dokument },
      { t: `Заврши 3 средби (${Math.min(3, z)}/3)`, ok: z >= 3 },
      { t: `Задржи оцена 4.0+ (сега ${oc.toFixed(1)})`, ok: oc >= 4.0 },
    ],
  };
  return {
    cel: NIVOA[3],
    stavki: [
      { t: `Заврши 10 средби (${Math.min(10, z)}/10)`, ok: z >= 10 },
      { t: `Задржи оцена 4.5+ (сега ${oc.toFixed(1)})`, ok: oc >= 4.5 },
    ],
  };
}

/* Дали сум имал завршена средба со тој сопственик */
function seZnaeme(avtorId) {
  return zavrseni().some((s) => s.avtor === avtorId);
}

/* Може ли да се приклучам на овој оглас — и ако не, зошто */
function mozamNaOglas(o) {
  const t = TIPOVI[o.tip];
  if (o.avtor === "me") return { ok: false, moe: true, zosto: "Ова е твој оглас." };
  if (S.sredbi.some((s) => s.oglas === o.id && s.status !== "otkazana" && s.status !== "odbiena"))
    return { ok: false, veke: true, zosto: "Веќе си пријавен." };
  if (t.minNivo > mojNivo())
    return { ok: false, zosto: `Бара ниво ${t.minNivo} — ${NIVOA[t.minNivo].ime}.`,
             sovet: doSledno() ? `Ти си ниво ${mojNivo()} — ${NIVOA[mojNivo()].ime}.` : "" };
  if (t.baraZapoznavanje && !seZnaeme(o.avtor)) {
    const soj = lugeById(o.avtor);
    return { ok: false, zapoznaj: o.avtor,
             zosto: `Прво мора да имате завршено запознавање со ${soj ? soj.ime : "сопственикот"}.`,
             sovet: "Никој не предава куче на човек што не го видел во живо. Тоа е правило, не препорака." };
  }
  if (o.mesta && o.prijaveni.length >= o.mesta)
    return { ok: false, zosto: "Пополнето." };
  return { ok: true };
}

/* -------------------------------------------------------------
   ДОБРИ ДЕЛА
   ------------------------------------------------------------- */
function delaObnovi(s) {
  S.dela.sredbi++;
  S.dela.minuti += s.minuti || TIPOVI[s.tip].traenje;
  if (s.kuche && S.dela.kuchinja.indexOf(s.kuche) < 0) S.dela.kuchinja.push(s.kuche);
  const luge = [s.avtor].concat(s.prijaveni || []);
  luge.forEach((l) => { if (l && l !== "me" && S.dela.luge.indexOf(l) < 0) S.dela.luge.push(l); });
}

function km() { return (S.dela.minuti / 60) * 4.2; }
function casovi() { return S.dela.minuti / 60; }

/* -------------------------------------------------------------
   ПОМОШНИ
   ------------------------------------------------------------- */
const MESECI = ["јануари", "февруари", "март", "април", "мај", "јуни",
  "јули", "август", "септември", "октомври", "ноември", "декември"];
const DENOVI = ["недела", "понеделник", "вторник", "среда", "четврток", "петок", "сабота"];
const DENOVI_K = ["нед", "пон", "вто", "сре", "чет", "пет", "саб"];

function mesecGodina(d) { return MESECI[d.getMonth()] + " " + d.getFullYear(); }
function dve(n) { return n < 10 ? "0" + n : "" + n; }

function fmtVreme(ts) {
  const d = new Date(ts), sega = new Date();
  const den = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dnes = new Date(sega.getFullYear(), sega.getMonth(), sega.getDate());
  const raz = Math.round((den - dnes) / 86400000);
  const cas = dve(d.getHours()) + ":" + dve(d.getMinutes());
  if (raz === 0) return "Денес " + cas;
  if (raz === 1) return "Утре " + cas;
  if (raz === -1) return "Вчера " + cas;
  if (raz > 1 && raz < 7) return DENOVI[d.getDay()] + " " + cas;
  return d.getDate() + " " + MESECI[d.getMonth()].slice(0, 3) + " " + cas;
}

function fmtTraenje(m) {
  if (m >= 1440) { const d = Math.round(m / 1440); return d + (d === 1 ? " ден" : " дена"); }
  if (m >= 60 && m % 60 === 0) return (m / 60) + (m / 60 === 1 ? " час" : " часа");
  if (m > 60) return Math.floor(m / 60) + "ч " + (m % 60) + "м";
  return m + " мин";
}

function inicijali(ime) {
  return (ime || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), ms);
}

function avatarKuche(k, cls = "") {
  return `<div class="avatar ${cls}">${dogHead(k, cls === "sm" ? 34 : cls === "lg" ? 70 : 46)}</div>`;
}
function avatarCovek(ime, cls = "") {
  return `<div class="avatar person ${cls}">${esc(inicijali(ime))}</div>`;
}

/* сите кучиња — демо + мои */
function siteKuchinja() { return KUCHINJA.concat(S.kuchinja); }
function najdiKuche(id) { return siteKuchinja().find((k) => k.id === id); }
function imeLice(id) { return id === "me" ? (S.me.ime || "Јас") : (lugeById(id) || {}).ime || "—"; }

/* -------------------------------------------------------------
   ФОТО — вистинска камера преку <input capture>, смалена
   ------------------------------------------------------------- */
function citajFoto(file, cb) {
  if (!file) return cb(null);
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 240;
      const r = Math.min(max / img.width, max / img.height, 1);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      try { cb(c.toDataURL("image/jpeg", 0.6)); } catch (e) { cb(null); }
    };
    img.onerror = () => cb(null);
    img.src = fr.result;
  };
  fr.onerror = () => cb(null);
  fr.readAsDataURL(file);
}

/* =============================================================
   ОНБОРДИНГ
   ============================================================= */
let obStep = 0;
const obData = { ime: "", kvart: "Аеродром", uloga: "obete" };

function onboard() {
  $("#onboard").classList.remove("hidden");
  $("#app").classList.add("hidden");
  crtajOb();
}

function crtajOb() {
  const steps = 4;
  const bar = `<div class="steps">${Array.from({ length: steps }, (_, i) =>
    `<i class="${i <= obStep ? "on" : ""}"></i>`).join("")}</div>`;
  let telo = "";

  if (obStep === 0) {
    telo = `
      <div class="grow"></div>
      ${heroSvg()}
      <h2>Некои имаат куче, но немаат време.</h2>
      <p>Други имаат време и љубов кон кучињата, но немаат куче.<br>Шаро ги поврзува.</p>
      <div class="grow"></div>
      <button class="btn btn-primary btn-block btn-lg" data-ob="next">Ајде</button>
      <p class="hint center">Бесплатно. Меѓу корисниците не се разменуваат пари.</p>`;
  }

  if (obStep === 1) {
    telo = `
      <h2>Како да те викаме?</h2>
      <p class="hint">Име и презиме — луѓето треба да знаат со кого се среќаваат.</p>
      <div class="field">
        <label>Име</label>
        <input class="inp" id="ob-ime" placeholder="на пр. Ана Т." value="${esc(obData.ime)}" autocomplete="name">
      </div>
      <div class="field">
        <label>Кварт</label>
        <select class="sel" id="ob-kvart">${KVARTOVI.map((k) =>
          `<option ${k === obData.kvart ? "selected" : ""}>${k}</option>`).join("")}</select>
        <p class="hint">Средбите се блиску до тебе. Точна адреса никогаш не се прикажува.</p>
      </div>
      <div class="grow"></div>
      <button class="btn btn-primary btn-block btn-lg" data-ob="next">Продолжи</button>`;
  }

  if (obStep === 2) {
    const u = (id, emo, n, p) => `
      <button class="check-item ${obData.uloga === id ? "on" : ""}" data-uloga="${id}">
        <span class="box">${obData.uloga === id ? "✓" : ""}</span>
        <span><b>${emo} ${n}</b><br><span class="hint" style="margin:2px 0 0">${p}</span></span>
      </button>`;
    telo = `
      <h2>Што те носи тука?</h2>
      <p class="hint">Може и двете. Најголем дел од луѓето се и едното и другото.</p>
      ${u("sopstvenik", "🦴", "Имам куче", "Барам некој да го прошета или да му прави друштво.")}
      ${u("druzhba", "❤️", "Немам куче", "Сакам да поминувам време со куче.")}
      ${u("obete", "🐾", "И двете", "Имам куче, а сакам и да им помагам на другите.")}
      <div class="grow"></div>
      <button class="btn btn-primary btn-block btn-lg" data-ob="next">Продолжи</button>`;
  }

  if (obStep === 3) {
    telo = `
      <h2>Осум правила</h2>
      <p class="hint">Ова не е ситниот текст. Ова е апликацијата.</p>
      <div style="margin:2px 0 12px">
        ${PRAVILA.map((p) => `
          <div class="msg"><span style="font-size:17px">${p.emo}</span>
            <span><b>${p.n}</b><br><span class="hint" style="margin:2px 0 0">${p.t}</span></span></div>`).join("")}
      </div>
      <div class="grow"></div>
      <button class="btn btn-primary btn-block btn-lg" data-ob="finish">Ги разбирам, почни</button>`;
  }

  $("#onboard").innerHTML = `<div class="fs-inner">${bar}${telo}</div>`;
}

$("#onboard").addEventListener("click", (e) => {
  const ul = e.target.closest("[data-uloga]");
  if (ul) { obData.uloga = ul.dataset.uloga; crtajOb(); return; }
  const b = e.target.closest("[data-ob]");
  if (!b) return;

  if (obStep === 1) {
    const v = $("#ob-ime").value.trim();
    if (v.length < 2) { toast("Внеси име."); return; }
    obData.ime = v;
    obData.kvart = $("#ob-kvart").value;
  }

  if (b.dataset.ob === "finish") {
    S.me.ime = obData.ime;
    S.me.kvart = obData.kvart;
    S.me.uloga = obData.uloga;
    S.pravilaOK = true;
    S.gotov = true;
    zacuvaj();
    $("#onboard").classList.add("hidden");
    $("#app").classList.remove("hidden");
    crtajSè();
    if (obData.uloga !== "druzhba") setTimeout(() => formaKuche(null), 450);
    return;
  }
  obStep++;
  crtajOb();
});

/* =============================================================
   ЛИСТ (bottom sheet)
   ============================================================= */
function otvori(naslov, html) {
  $("#sheet-title").textContent = naslov;
  $("#sheet-body").innerHTML = html;
  $("#sheet-wrap").classList.remove("hidden");
  $("#sheet-body").scrollTop = 0;
}
function zatvori() { $("#sheet-wrap").classList.add("hidden"); }
$("#sheet-close").addEventListener("click", zatvori);
$("#sheet-bg").addEventListener("click", zatvori);

/* =============================================================
   ЦРТАЊЕ — ДОМА
   ============================================================= */
function pozdrav() {
  const h = new Date().getHours();
  if (h < 11) return "Добро утро";
  if (h < 18) return "Добар ден";
  return "Добра вечер";
}

function crtajDoma() {
  const ime = (S.me.ime || "").split(" ")[0];
  $("#doma-hi").innerHTML = `
    <h2 style="margin:2px 0 2px;font-size:22px">${pozdrav()}, ${esc(ime)}.</h2>
    <p class="hint">${esc(S.me.kvart)} · ниво ${mojNivo()} — ${NIVOA[mojNivo()].ime}</p>`;

  /* следна средба */
  const idni = S.sredbi
    .filter((s) => s.status === "potvrdena" || s.status === "pobarana")
    .sort((a, b) => a.kogaTS - b.kogaTS);
  const n = idni[0];
  $("#doma-next").innerHTML = n ? kartaSredba(n, true) : `
    <div class="card" style="text-align:center">
      ${waitSvg()}
      <p class="hint" style="margin:8px 0 10px">Немаш закажана средба. Некое куче те чека.</p>
      <button class="btn btn-primary btn-block" data-go="oglasi">Види огласи</button>
    </div>`;

  /* напредок кон следно ниво */
  const d = doSledno();
  if (d) {
    const gotovi = d.stavki.filter((s) => s.ok).length;
    const proc = Math.round((gotovi / d.stavki.length) * 100);
    $("#doma-level").innerHTML = `
      <div class="level-card">
        <h3>${d.cel.emo} До ниво ${d.cel.n} — ${d.cel.ime}</h3>
        <p>${esc(d.cel.opis)}</p>
        <div class="bar"><i style="width:${proc}%"></i></div>
        <ul class="level-todo">
          ${d.stavki.map((s) => `<li class="${s.ok ? "done" : ""}">${s.ok ? "✓" : "○"} ${esc(s.t)}</li>`).join("")}
        </ul>
      </div>`;
  } else {
    $("#doma-level").innerHTML = `
      <div class="level-card">
        <h3>⭐ Доверлив</h3>
        <p>Го достигна највисокото ниво. Луѓето ти го оставаат кучето кога патуваат — тоа не се дава лесно.</p>
      </div>`;
  }

  $("#doma-quick").innerHTML = `
    <div class="btn-row" style="margin-bottom:8px">
      <button class="btn" data-go="oglasi">🐾 Најди куче</button>
      <button class="btn" data-act="newoglas">＋ Побарај помош</button>
    </div>`;

  /* блиску до тебе */
  const bliski = S.oglasi
    .filter((o) => o.kogaTS > Date.now() - 36e5 && o.avtor !== "me")
    .filter((o) => (mestoById(o.mesto) || {}).kvart === S.me.kvart)
    .slice(0, 3);
  const lista = bliski.length ? bliski : S.oglasi.filter((o) => o.kogaTS > Date.now() - 36e5 && o.avtor !== "me").slice(0, 3);
  $("#doma-near").innerHTML = `
    <h2 class="sect-title">${bliski.length ? "Во " + esc(S.me.kvart) : "Наскоро"}</h2>
    ${lista.map(kartaOglas).join("") || `<p class="empty">Нема огласи.</p>`}`;
}

/* =============================================================
   ЦРТАЊЕ — ОГЛАСИ
   ============================================================= */
let fTip = "site", fKvart = "site", fMozam = false;

function crtajFiltri() {
  $("#f-tip").innerHTML =
    `<button class="chip ${fTip === "site" ? "on" : ""}" data-tip="site">Сите</button>` +
    TIP_LISTA.map((t) => `<button class="chip ${fTip === t ? "on" : ""}" data-tip="${t}">
      ${TIPOVI[t].emo} ${TIPOVI[t].ime}</button>`).join("");
  if (!$("#f-kvart").options.length) {
    $("#f-kvart").innerHTML = `<option value="site">Сите квартови</option>` +
      KVARTOVI.map((k) => `<option value="${k}">${k}</option>`).join("");
  }
}

function crtajOglasi() {
  crtajFiltri();
  let l = S.oglasi.filter((o) => o.kogaTS > Date.now() - 36e5);
  if (fTip !== "site") l = l.filter((o) => o.tip === fTip);
  if (fKvart !== "site") l = l.filter((o) => (mestoById(o.mesto) || {}).kvart === fKvart);
  if (fMozam) l = l.filter((o) => mozamNaOglas(o).ok);
  l.sort((a, b) => a.kogaTS - b.kogaTS);

  $("#oglasi-count").textContent = l.length
    ? `${l.length} ${l.length === 1 ? "оглас" : "огласи"}`
    : "";
  $("#oglasi-list").innerHTML = l.length ? l.map(kartaOglas).join("") : `
    <div class="empty">${waitSvg()}
      <p>Нема ништо со овие филтри.<br>Пробај друг тип или друг кварт.</p></div>`;
}

function kartaOglas(o) {
  const t = TIPOVI[o.tip];
  const m = mestoById(o.mesto) || {};
  const k = o.kuche ? najdiKuche(o.kuche) : null;
  const moz = mozamNaOglas(o);
  const av = k ? avatarKuche(k) : avatarCovek(imeLice(o.avtor));
  const slob = o.mesta ? o.mesta - o.prijaveni.length : null;

  let akcija = "";
  if (moz.moe) akcija = `<span class="tag brand">твој оглас</span>`;
  else if (moz.veke) akcija = `<span class="tag good">✓ пријавен</span>`;
  else if (moz.ok) akcija = `<button class="btn btn-primary" data-join="${o.id}" style="padding:8px 14px;font-size:13.5px">
      ${t.sopstvenik ? "Приклучи се" : "Побарај"}</button>`;
  else akcija = `<span class="tag warn">🔒 ${t.minNivo > mojNivo() ? "ниво " + t.minNivo : "заклучено"}</span>`;

  return `
  <div class="card" data-oglas="${o.id}">
    <div class="card-top">
      ${av}
      <div class="grow">
        <h3>${t.emo} ${t.ime}${k ? " · " + esc(k.ime) : ""}</h3>
        <p class="hint" style="margin:0">${esc(imeLice(o.avtor))} · ${esc(m.ime || "")}</p>
        <div class="row-meta">
          <span><b>${fmtVreme(o.kogaTS)}</b></span>
          <span>${fmtTraenje(o.traenje)}</span>
          ${slob !== null ? `<span>${slob > 0 ? slob + " слободн" + (slob === 1 ? "о место" : "и места") : "пополнето"}</span>` : ""}
        </div>
      </div>
    </div>
    <p class="hint" style="margin:9px 0 0">${esc(o.tekst.length > 105 ? o.tekst.slice(0, 105) + "…" : o.tekst)}</p>
    <div style="display:flex;align-items:center;gap:8px;margin-top:11px">
      <span class="tag ${t.sopstvenik ? "accent" : "brand"}">${t.sopstvenik ? "сопственикот е присутен" : "самостојно"}</span>
      <span style="margin-left:auto">${akcija}</span>
    </div>
  </div>`;
}

/* ---------------- детал на оглас ---------------- */
function detalOglas(id) {
  const o = S.oglasi.find((x) => x.id === id);
  if (!o) return;
  const t = TIPOVI[o.tip];
  const m = mestoById(o.mesto) || {};
  const k = o.kuche ? najdiKuche(o.kuche) : null;
  const moz = mozamNaOglas(o);
  const avtor = o.avtor === "me" ? null : lugeById(o.avtor);

  let dole = "";
  if (moz.moe) {
    dole = `<button class="btn btn-ghost btn-block" data-brisi="${o.id}">Избриши го огласот</button>`;
  } else if (moz.veke) {
    dole = `<p class="hint center">Веќе си пријавен. Види во „Средби“.</p>`;
  } else if (moz.ok) {
    dole = `<button class="btn btn-primary btn-block btn-lg" data-join="${o.id}">
      ${t.sopstvenik ? "Приклучи се" : "Побарај ја средбата"}</button>`;
  } else {
    dole = `
      <div class="lock-note"><span>🔒</span><span><b>${esc(moz.zosto)}</b>${
        moz.sovet ? "<br>" + esc(moz.sovet) : ""}</span></div>
      ${moz.zapoznaj ? `<button class="btn btn-accent btn-block" style="margin-top:10px"
        data-najdizap="${moz.zapoznaj}">Најди запознавање со ${esc(imeLice(moz.zapoznaj))}</button>` : ""}`;
  }

  otvori(t.ime, `
    ${k ? `<div class="pass-hero">${dogBody(k, 190)}
      <h3>${esc(k.ime)}</h3>
      <p class="hint" style="margin:0">${esc(k.rasa)} · ${k.vozrast} год. · ${k.pol === "м" ? "машко" : "женско"}</p>
      <button class="btn btn-ghost" style="margin-top:10px" data-pasos="${k.id}">Види го пасошот</button>
    </div>` : ""}

    <div class="card tight">
      <div class="kv"><b>Кога</b><span>${fmtVreme(o.kogaTS)} · ${fmtTraenje(o.traenje)}</span></div>
      <div class="kv"><b>Каде</b><span>${esc(m.ime || "")} <span class="hint">(${esc(m.kvart || "")})</span></span></div>
      <div class="kv"><b>Кој</b><span>${esc(imeLice(o.avtor))}${avtor ? ` · ниво ${avtor.nivo} · ⭐ ${avtor.ocena} · ${avtor.sredbi} средби` : ""}</span></div>
      ${o.mesta ? `<div class="kv"><b>Места</b><span>${o.prijaveni.length}/${o.mesta}</span></div>` : ""}
    </div>

    <p style="font-size:14px;margin:2px 0 12px">${esc(o.tekst)}</p>

    ${o.prijaveni.length ? `<p class="hint" style="margin-bottom:3px">Пријавени</p>
      <div class="people-row">${o.prijaveni.map((p) =>
        `<span class="person-pill"><span class="dot">${esc(inicijali(imeLice(p)))}</span>${esc(imeLice(p))}</span>`).join("")}
      </div>` : ""}

    <div class="card tight" style="margin-top:14px">
      <p style="font-size:13px;margin:0"><b>${t.emo} ${esc(t.ime)}</b><br>
      <span class="hint" style="margin:3px 0 0;display:block">${esc(t.opis)}</span></p>
    </div>

    <div style="margin-top:14px">${dole}</div>`);
}

/* =============================================================
   СРЕДБИ
   ============================================================= */
function kartaSredba(s, istaknata) {
  const t = TIPOVI[s.tip];
  const m = mestoById(s.mesto) || {};
  const k = s.kuche ? najdiKuche(s.kuche) : null;
  const av = k ? avatarKuche(k) : avatarCovek(imeLice(s.avtor));

  let znak = "", akcii = "";
  if (s.status === "pobarana") {
    znak = `<span class="tag warn">чека одговор</span>`;
    akcii = `<button class="btn btn-ghost" data-otkazi="${s.id}">Откажи</button>`;
  } else if (s.status === "potvrdena") {
    znak = `<span class="tag good">потврдено</span>`;
    akcii = `<button class="btn btn-primary" data-pocni="${s.id}">Почни ја средбата</button>
             <button class="btn btn-ghost" data-otkazi="${s.id}">Откажи</button>`;
  } else if (s.status === "vo_tek") {
    znak = `<span class="tag brand">во тек</span>`;
    akcii = `<button class="btn btn-primary" data-pocni="${s.id}">Врати се на средбата</button>`;
  } else if (s.status === "zavrsena") {
    znak = s.ocenaDadena
      ? `<span class="tag good">✓ завршена</span>`
      : `<span class="tag brand">за оценување</span>`;
    if (!s.ocenaDadena) akcii = `<button class="btn btn-primary" data-oceni="${s.id}">Оцени</button>`;
  } else if (s.status === "odbiena") {
    znak = `<span class="tag danger">одбиена</span>`;
  } else if (s.status === "otkazana") {
    znak = `<span class="tag">откажана</span>`;
  }

  return `
  <div class="card ${istaknata ? "" : ""}">
    <div class="card-top">
      ${av}
      <div class="grow">
        <h3>${t.emo} ${t.ime}${k ? " · " + esc(k.ime) : ""}</h3>
        <p class="hint" style="margin:0">${esc(imeLice(s.avtor))} · ${esc(m.ime || "")}</p>
        <div class="row-meta"><span><b>${fmtVreme(s.kogaTS)}</b></span><span>${fmtTraenje(s.traenje)}</span></div>
      </div>
      ${znak}
    </div>
    ${s.poraka ? `<div class="msg" style="margin-top:10px"><span>💬</span>
      <span><span class="who">${esc(imeLice(s.avtor))}:</span> ${esc(s.poraka)}</span></div>` : ""}
    ${akcii ? `<div class="btn-row" style="margin-top:11px">${akcii}</div>` : ""}
  </div>`;
}

let segSredbi = "idni";
function crtajSredbi() {
  const idni = S.sredbi.filter((s) => ["pobarana", "potvrdena", "vo_tek"].indexOf(s.status) >= 0)
    .sort((a, b) => a.kogaTS - b.kogaTS);
  const minati = S.sredbi.filter((s) => ["zavrsena", "odbiena", "otkazana"].indexOf(s.status) >= 0)
    .sort((a, b) => b.kogaTS - a.kogaTS);
  const l = segSredbi === "idni" ? idni : minati;

  const zaOcena = S.sredbi.filter((s) => s.status === "zavrsena" && !s.ocenaDadena).length;
  const b = $("#tab-badge");
  if (zaOcena) { b.textContent = zaOcena; b.classList.remove("hidden"); }
  else b.classList.add("hidden");

  $("#sredbi-list").innerHTML = l.length ? l.map((s) => kartaSredba(s)).join("") : `
    <div class="empty">${waitSvg()}
      <p>${segSredbi === "idni"
        ? "Нема закажани средби.<br>Погледни ги огласите."
        : "Сè уште нема историја.<br>Првата прошетка е најтешка."}</p></div>`;
}

/* ---------------- пријавување ---------------- */
function prijaviSe(id) {
  const o = S.oglasi.find((x) => x.id === id);
  if (!o) return;
  const moz = mozamNaOglas(o);
  if (!moz.ok) { toast(moz.zosto); return; }
  const t = TIPOVI[o.tip];

  const s = {
    id: "s" + Date.now(),
    oglas: o.id, tip: o.tip, avtor: o.avtor, kuche: o.kuche, mesto: o.mesto,
    kogaTS: o.kogaTS, traenje: o.traenje,
    prijaveni: o.prijaveni.slice(),
    status: t.sopstvenik ? "potvrdena" : "pobarana",
    poraka: "",
  };
  o.prijaveni.push("me");
  S.sredbi.push(s);
  zacuvaj();
  zatvori();
  crtajSè();

  if (t.sopstvenik) {
    toast("Пријавен си. Се гледаме таму.");
  } else {
    toast("Барањето е испратено.");
    /* демо: сопственикот одговара по кратко време */
    setTimeout(() => {
      const zivo = S.sredbi.find((x) => x.id === s.id);
      if (!zivo || zivo.status !== "pobarana") return;
      const ne = Math.random() < 0.12;
      zivo.status = ne ? "odbiena" : "potvrdena";
      zivo.poraka = ne
        ? ODGOVORI_NE[Math.floor(Math.random() * ODGOVORI_NE.length)]
        : ODGOVORI_DA[Math.floor(Math.random() * ODGOVORI_DA.length)];
      if (ne) { const oo = S.oglasi.find((x) => x.id === zivo.oglas);
                if (oo) oo.prijaveni = oo.prijaveni.filter((p) => p !== "me"); }
      zacuvaj();
      crtajSè();
      toast(`${imeLice(zivo.avtor)} ${ne ? "не може овојпат." : "прифати!"}`);
    }, 2600 + Math.random() * 2200);
  }
}

/* =============================================================
   ПРОШЕТКА ВО ТЕК
   ============================================================= */
const PRED = [
  "Го видов сопственикот и кучето во живо",
  "Го знам бројот на ветеринарот",
  "Носам кајш, вреќички и вода",
  "Прочитав што смее и што не смее кучето",
];
const PO = [
  "Кучето е вратено кај сопственикот",
  "Пиеше вода",
  "Нема повреди ниту куцање",
  "Кажав како помина",
];

function pocni(sid) {
  const s = S.sredbi.find((x) => x.id === sid);
  if (!s) return;
  if (s.status === "potvrdena") {
    s.status = "vo_tek";
    s.pocnaTS = Date.now();
    s.cek = { pred: [], po: [], fotoPred: null, fotoPo: null };
    zacuvaj();
  }
  aktivna = s;
  $("#walk").classList.remove("hidden");
  crtajWalk();
  clearInterval(tajmer);
  tajmer = setInterval(() => {
    const el = $("#walk-clock");
    if (el && aktivna) el.textContent = casovnik(aktivna);
  }, 1000);
}

function casovnik(s) {
  const sek = Math.max(0, Math.floor((Date.now() - (s.pocnaTS || Date.now())) / 1000));
  const h = Math.floor(sek / 3600), m = Math.floor((sek % 3600) / 60), x = sek % 60;
  return (h ? h + ":" : "") + dve(m) + ":" + dve(x);
}

function crtajWalk() {
  const s = aktivna;
  if (!s) return;
  const t = TIPOVI[s.tip];
  const k = s.kuche ? najdiKuche(s.kuche) : null;
  const c = s.cek || (s.cek = { pred: [], po: [], fotoPred: null, fotoPo: null });
  const predOK = !t.sopstvenik ? (c.pred.length === PRED.length && c.fotoPred) : true;

  const cek = (lista, koj) => lista.map((txt, i) => {
    const on = c[koj].indexOf(i) >= 0;
    return `<button class="check-item ${on ? "on" : ""}" data-cek="${koj}:${i}">
      <span class="box">${on ? "✓" : ""}</span><span>${txt}</span></button>`;
  }).join("");

  const foto = (koj, txt) => `
    <label class="photo-slot ${c[koj] ? "on" : ""}">
      ${c[koj] ? `<img src="${c[koj]}" alt="" style="max-height:120px;border-radius:10px;margin-bottom:6px">
        <br>Сликано ✓ — допри за нова` : `<span class="big">📷</span>${txt}`}
      <input type="file" accept="image/*" capture="environment" class="hidden" data-foto="${koj}">
    </label>`;

  let telo;
  if (!t.sopstvenik && !predOK) {
    telo = `
      <h3 style="margin:0 0 3px;font-size:17px">Пред да тргнете</h3>
      <p class="hint">Овие четири работи не се формалност. Тие се разликата помеѓу пријатна прошетка и лош ден.</p>
      ${cek(PRED, "pred")}
      <p class="hint" style="margin-top:14px">Сликај го кучето сега — тоа те штити и тебе и сопственикот.</p>
      ${foto("fotoPred", "Слика на кучето пред прошетката")}
      <button class="sos" data-sos="1">🆘 SOS — итна помош</button>`;
  } else {
    telo = `
      <h3 style="margin:0 0 3px;font-size:17px">${t.sopstvenik ? "Средбата тече" : "Прошетката тече"}</h3>
      <p class="hint">${t.sopstvenik
        ? "Уживај. Кога ќе завршите, притисни долу."
        : "Кајшот не се пушта. Ако нешто тргне наопаку — SOS."}</p>
      ${!t.sopstvenik ? `
        <h3 style="margin:16px 0 3px;font-size:15px">Кога ќе се вратите</h3>
        ${cek(PO, "po")}
        ${foto("fotoPo", "Слика на кучето по прошетката")}` : ""}
      <button class="btn btn-primary btn-block btn-lg" style="margin-top:16px" data-zavrsi="1">Заврши ја средбата</button>
      <button class="sos" data-sos="1">🆘 SOS — итна помош</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-nazad="1">Назад во апликацијата</button>`;
  }

  $("#walk").innerHTML = `
    <div class="walk-top">
      ${k ? dogBody(k, 170) : `<div style="font-size:44px">${t.emo}</div>`}
      <div class="walk-clock" id="walk-clock">${casovnik(s)}</div>
      <div class="walk-sub">${t.ime}${k ? " со " + esc(k.ime) : ""} · ${esc((mestoById(s.mesto) || {}).ime || "")}</div>
    </div>
    <div class="walk-body">${telo}</div>`;
}

function zavrsiSredba() {
  const s = aktivna;
  if (!s) return;
  const t = TIPOVI[s.tip];
  if (!t.sopstvenik) {
    if (s.cek.po.length < PO.length) { toast("Прочекирај ги сите точки при враќањето."); return; }
    if (!s.cek.fotoPo) { toast("Фали сликата по прошетката."); return; }
  }
  const preNivo = mojNivo();               /* пред да се смета оваа средба */
  s.minuti = Math.max(1, Math.round((Date.now() - s.pocnaTS) / 60000));
  s.status = "zavrsena";
  s.zavrsiTS = Date.now();
  delaObnovi(s);
  clearInterval(tajmer);
  aktivna = null;
  $("#walk").classList.add("hidden");

  zacuvaj();
  crtajSè();
  formaOcena(s.id, preNivo);
}

/* ---------------- SOS ---------------- */
function sos() {
  const s = aktivna;
  const k = s && s.kuche ? najdiKuche(s.kuche) : null;
  const soj = s ? lugeById(s.avtor) : null;
  otvori("🆘 Итна помош", `
    <p style="font-size:14px;margin:0 0 12px">Не размислувај долго. Прво јави се, потоа објаснувај.</p>
    <div class="card tight">
      <div class="kv"><b>Сопственик</b><span>${esc(soj ? soj.ime : "—")}</span></div>
      <div class="kv"><b>Ветеринар</b><span>${esc(k ? k.vet : "—")}</span></div>
      <div class="kv"><b>Итна помош</b><span>194 · Полиција 192</span></div>
      ${k ? `<div class="kv"><b>Чип</b><span>${esc(k.chip)}</span></div>` : ""}
      ${k && k.alergii && k.alergii !== "Нема" ? `<div class="kv"><b>Алергии</b><span>${esc(k.alergii)}</span></div>` : ""}
      ${k && k.lekovi && k.lekovi !== "Нема" ? `<div class="kv"><b>Лекови</b><span>${esc(k.lekovi)}</span></div>` : ""}
    </div>
    <div class="lock-note" style="margin-top:12px"><span>ℹ️</span>
      <span>Во оваа верзија броевите се демонстрациски. Во вистинската апликација ова копче
      директно ги повикува сопственикот и ветеринарот запишани во пасошот на кучето.</span></div>`);
}

/* =============================================================
   ОЦЕНУВАЊЕ
   ============================================================= */
function formaOcena(sid, preNivo) {
  const s = S.sredbi.find((x) => x.id === sid);
  if (!s) return;
  const k = s.kuche ? najdiKuche(s.kuche) : null;
  otvori("Како помина?", `
    <div style="text-align:center">
      ${k ? dogBody(k, 170) : ""}
      <p style="font-size:14.5px;margin:6px 0 0">Оцени ${k ? "ја средбата со " + esc(k.ime) : "ја средбата"}.</p>
      <div class="stars" id="stars">${[1, 2, 3, 4, 5].map((i) =>
        `<button class="star" data-star="${i}">⭐</button>`).join("")}</div>
      <p class="hint" id="star-txt">Допри ѕвезда</p>
    </div>
    <div class="field"><label>Кратка забелешка (не е задолжително)</label>
      <textarea class="ta" id="oc-txt" placeholder="Што беше добро, што да знае следниот?"></textarea></div>
    <button class="btn btn-primary btn-block btn-lg" data-ocena="${s.id}" data-pre="${preNivo == null ? "" : preNivo}">Испрати оцена</button>`);
}

const STAR_TXT = ["", "Лошо", "Можеше подобро", "Во ред", "Многу добро", "Одлично"];
let izbranaOcena = 0;

/* =============================================================
   КУЧИЊА
   ============================================================= */
function crtajKuchinja() {
  $("#moi-kuchinja").innerHTML = S.kuchinja.length
    ? S.kuchinja.map((k) => `
      <div class="card" data-mydog="${k.id}">
        <div class="card-top">
          ${avatarKuche(k)}
          <div class="grow">
            <h3>${esc(k.ime)}</h3>
            <p class="hint" style="margin:0">${esc(k.rasa)} · ${k.vozrast} год.</p>
            <div class="row-meta">
              <span>${["мало", "средно", "големо"][k.golemina - 1]}</span>
              <span>${["мирно", "нормална енергија", "многу енергија"][k.energija - 1]}</span>
            </div>
          </div>
        </div>
      </div>`).join("")
    : `<p class="hint">Немаш внесено куче. Ако имаш — внеси го, тоа е тоа што другите ќе го видат.</p>`;

  $("#site-kuchinja").innerHTML = KUCHINJA.map((k) => {
    const znam = seZnaeme(k.sopstvenik);
    return `
    <div class="card tight" data-dog="${k.id}">
      <div class="card-top">
        ${avatarKuche(k, "sm")}
        <div class="grow">
          <h3 style="font-size:14.5px">${esc(k.ime)} ${znam ? '<span class="tag good">се знаете</span>' : ""}</h3>
          <p class="hint" style="margin:0">${esc(k.rasa)} · ${esc((lugeById(k.sopstvenik) || {}).kvart || "")}</p>
        </div>
      </div>
    </div>`;
  }).join("");
}

function pasos(id) {
  const k = najdiKuche(id);
  if (!k) return;
  const moe = S.kuchinja.some((x) => x.id === id);
  const s = lugeById(k.sopstvenik);
  const tag = (v, t) => v === "одличен" ? `<span class="tag good">${t}: одличен</span>`
    : v === "добар" ? `<span class="tag accent">${t}: добар</span>`
    : `<span class="tag warn">${t}: внимателно</span>`;

  otvori("Пасош", `
    <div class="pass-hero">
      ${dogBody(k, 220)}
      <h3>${esc(k.ime)}</h3>
      <p class="hint" style="margin:0">${esc(k.rasa)} · ${k.vozrast} год. · ${k.pol === "м" ? "машко" : "женско"} ·
        ${["мало", "средно", "големо"][k.golemina - 1]}</p>
      <div class="tags" style="justify-content:center">
        ${tag(k.deca, "деца")}${tag(k.kuchinja, "кучиња")}
        ${k.vleche ? '<span class="tag warn">влече на кајш</span>' : '<span class="tag good">не влече</span>'}
        ${k.izdrzhliv ? '<span class="tag accent">издржливо</span>' : ""}
        ${k.sterilizirano ? '<span class="tag">стерилизирано</span>' : ""}
      </div>
    </div>

    ${k.beleshka ? `<div class="card tight" style="border-color:var(--brand)">
      <p style="font-size:13.5px;margin:0"><b>Што мора да знаеш</b><br>${esc(k.beleshka)}</p></div>` : ""}

    <div class="card tight">
      ${s ? `<div class="kv"><b>Сопственик</b><span>${esc(s.ime)} · ${esc(s.kvart)}</span></div>` : ""}
      <div class="kv"><b>Чип</b><span>${esc(k.chip || "—")}</span></div>
      <div class="kv"><b>Вакцини</b><span>${esc(k.vakcini || "—")}</span></div>
      <div class="kv"><b>Алергии</b><span>${esc(k.alergii || "Нема")}</span></div>
      <div class="kv"><b>Лекови</b><span>${esc(k.lekovi || "Нема")}</span></div>
      <div class="kv"><b>Храна</b><span>${esc(k.hrana || "—")}</span></div>
      <div class="kv"><b>Ветеринар</b><span>${esc(k.vet || "—")}</span></div>
    </div>

    ${moe ? `<div class="btn-row" style="margin-top:14px">
      <button class="btn" data-editdog="${k.id}">Измени</button>
      <button class="btn btn-ghost" data-deldog="${k.id}">Избриши</button></div>` : ""}`);
}

/* ---------------- форма за куче ---------------- */
const BOI = [
  ["#e0b878", "#c99a58"], ["#d9a566", "#a87840"], ["#8f7a6a", "#6f5c4e"],
  ["#f4f0e8", "#ddd6c8"], ["#5f5348", "#3b332c"], ["#c58a5a", "#9d6a41"],
  ["#2f2b28", "#1c1917"], ["#cfc3b0", "#a89880"],
];
let formaK = null;

function formaKuche(id) {
  const k = id ? S.kuchinja.find((x) => x.id === id) : null;
  formaK = k ? JSON.parse(JSON.stringify(k)) : {
    id: "my" + Date.now(), sopstvenik: "me", ime: "", rasa: "", vozrast: 2, pol: "м",
    golemina: 2, energija: 2, uvo: "visi", opash: "prav", boja: BOI[1][0], boja2: BOI[1][1],
    chip: "", vakcini: "", sterilizirano: false, alergii: "Нема", lekovi: "Нема", vet: "",
    deca: "добар", kuchinja: "добар", vleche: false, izdrzhliv: false, hrana: "", beleshka: "",
  };
  crtajFormaKuche(!!k);
}

function crtajFormaKuche(izmena) {
  const f = formaK;
  const pick = (polje, vred, txt) =>
    `<button class="pick ${f[polje] === vred ? "on" : ""}" data-fk="${polje}:${vred}">${txt}</button>`;

  otvori(izmena ? "Измени куче" : "Ново куче", `
    <div style="text-align:center;margin-bottom:6px">${dogBody(f, 200)}</div>

    <div class="two">
      <div class="field"><label>Име</label>
        <input class="inp" data-fkv="ime" value="${esc(f.ime)}" placeholder="Реј"></div>
      <div class="field"><label>Раса</label>
        <input class="inp" data-fkv="rasa" value="${esc(f.rasa)}" placeholder="Мешанец"></div>
    </div>
    <div class="two">
      <div class="field"><label>Возраст (год.)</label>
        <input class="inp" type="number" min="0" max="25" data-fkv="vozrast" value="${f.vozrast}"></div>
      <div class="field"><label>Пол</label>
        <div class="pickers">${pick("pol", "м", "Машко")}${pick("pol", "ж", "Женско")}</div></div>
    </div>

    <div class="field"><label>Големина</label>
      <div class="pickers">${pick("golemina", 1, "Мало")}${pick("golemina", 2, "Средно")}${pick("golemina", 3, "Големо")}</div></div>
    <div class="field"><label>Енергија</label>
      <div class="pickers">${pick("energija", 1, "Мирно")}${pick("energija", 2, "Нормално")}${pick("energija", 3, "Многу")}</div></div>
    <div class="field"><label>Уши</label>
      <div class="pickers">${pick("uvo", "visi", "Висечки")}${pick("uvo", "polu", "Полу")}${pick("uvo", "spic", "Шпицасти")}</div></div>
    <div class="field"><label>Опаш</label>
      <div class="pickers">${pick("opash", "prav", "Права")}${pick("opash", "krivo", "Свиткана")}${pick("opash", "pufki", "Пуфкава")}</div></div>
    <div class="field"><label>Боја</label>
      <div class="swatches">${BOI.map((b, i) =>
        `<button class="swatch ${f.boja === b[0] ? "on" : ""}" data-boja="${i}"
          style="background:linear-gradient(135deg,${b[0]},${b[1]})"></button>`).join("")}</div></div>

    <h3 style="font-size:15px;margin:20px 0 4px">Однесување</h3>
    <p class="hint">Ова е најважниот дел од пасошот. Не разубавувај — некој ќе го држи кајшот врз основа на ова.</p>
    <div class="field"><label>Кон деца</label>
      <div class="pickers">${pick("deca", "одличен", "Одличен")}${pick("deca", "добар", "Добар")}${pick("deca", "внимателно", "Внимателно")}</div></div>
    <div class="field"><label>Кон други кучиња</label>
      <div class="pickers">${pick("kuchinja", "одличен", "Одличен")}${pick("kuchinja", "добар", "Добар")}${pick("kuchinja", "внимателно", "Внимателно")}</div></div>
    <div class="field"><label>Друго</label>
      <div class="pickers">
        <button class="pick ${f.vleche ? "on" : ""}" data-fkt="vleche">Влече на кајш</button>
        <button class="pick ${f.izdrzhliv ? "on" : ""}" data-fkt="izdrzhliv">Издржливо за трчање</button>
        <button class="pick ${f.sterilizirano ? "on" : ""}" data-fkt="sterilizirano">Стерилизирано</button>
      </div></div>

    <h3 style="font-size:15px;margin:20px 0 4px">Здравје</h3>
    <div class="field"><label>Број на чип</label>
      <input class="inp" data-fkv="chip" value="${esc(f.chip)}" placeholder="МК-118 000 000"></div>
    <div class="field"><label>Вакцини</label>
      <input class="inp" data-fkv="vakcini" value="${esc(f.vakcini)}" placeholder="Бесност — 03.2026"></div>
    <div class="two">
      <div class="field"><label>Алергии</label>
        <input class="inp" data-fkv="alergii" value="${esc(f.alergii)}"></div>
      <div class="field"><label>Лекови</label>
        <input class="inp" data-fkv="lekovi" value="${esc(f.lekovi)}"></div>
    </div>
    <div class="field"><label>Храна</label>
      <input class="inp" data-fkv="hrana" value="${esc(f.hrana)}" placeholder="Само сува храна, двапати дневно"></div>
    <div class="field"><label>Ветеринар и телефон</label>
      <input class="inp" data-fkv="vet" value="${esc(f.vet)}" placeholder="Вет. Аеродром · 02 000 0000"></div>
    <div class="field"><label>Што мора да знае оној што го шета</label>
      <textarea class="ta" data-fkv="beleshka" placeholder="На пр.: ако види вода влегува; не поднесува бучава">${esc(f.beleshka)}</textarea></div>

    <button class="btn btn-primary btn-block btn-lg" data-savedog="1">Зачувај</button>`);
}

/* =============================================================
   ЈАС
   ============================================================= */
function crtajJas() {
  const n = mojNivo();
  const N = NIVOA[n];
  const z = zavrseni().length;

  $("#jas-card").innerHTML = `
    <div class="card">
      <div class="card-top">
        ${avatarCovek(S.me.ime, "lg")}
        <div class="grow">
          <h3 style="font-size:18px">${esc(S.me.ime || "—")}</h3>
          <p class="hint" style="margin:0">${esc(S.me.kvart)} · член од ${esc(S.me.od)}</p>
          <div class="tags">
            <span class="tag brand">${N.emo} ниво ${n} — ${N.ime}</span>
            ${S.ocenki.length ? `<span class="tag good">⭐ ${prosek().toFixed(1)}</span>` : ""}
            <span class="tag">${z} ${z === 1 ? "средба" : "средби"}</span>
          </div>
        </div>
      </div>
    </div>`;

  const kucNo = S.dela.kuchinja.length;
  $("#jas-dela").innerHTML = `
    <h2 class="sect-title">Добри дела</h2>
    <div class="deeds">
      <div class="deed"><b>${S.dela.sredbi}</b><span>средби</span></div>
      <div class="deed"><b>${kucNo}</b><span>кучиња</span></div>
      <div class="deed"><b>${S.dela.luge.length}</b><span>луѓе</span></div>
      <div class="deed"><b>${casovi().toFixed(1)}</b><span>часа надвор</span></div>
      <div class="deed"><b>${km().toFixed(1)}</b><span>километри</span></div>
      <div class="deed"><b>${S.ocenki.length ? prosek().toFixed(1) : "—"}</b><span>оцена</span></div>
    </div>
    <p class="deed-line">${kucNo
      ? `„Направи ${kucNo} ${kucNo === 1 ? "куче посреќно" : "кучиња посреќни"}.“`
      : "„Сè уште ниту едно куче. Првото те чека некаде.“"}</p>`;

  const red = (id, emo, ime, opis, on) => `
    <div class="verif-row">
      <span style="font-size:19px">${emo}</span>
      <div class="grow"><h4>${ime}</h4><p>${opis}</p></div>
      ${on ? `<span class="check on">✓</span>`
           : `<button class="btn" style="padding:7px 12px;font-size:13px" data-verify="${id}">Потврди</button>`}
    </div>`;

  $("#jas-verif").innerHTML = `
    <h2 class="sect-title">Верификација</h2>
    <p class="hint">Секој чекор отклучува повеќе. Луѓето гледаат што си потврдил.</p>
    <div class="card">
      ${red("telefon", "📱", "Телефонски број", "SMS код на твојот број", S.me.telefon)}
      ${red("foto", "🙂", "Профилна фотографија", "Лице, не пејзаж и не куче", S.me.foto)}
      ${red("dokument", "🪪", "Документ за идентитет", "Лична карта или пасош", S.me.dokument)}
    </div>`;

  $("#jas-nivoa").innerHTML = `
    <h2 class="sect-title">Скалата на доверба</h2>
    <div class="card"><div class="ladder">
      ${NIVOA.map((L) => `
        <div class="rung ${L.n < n ? "reached" : ""} ${L.n === n ? "here" : ""}">
          <div class="num">${L.emo}</div>
          <div class="grow">
            <h4>Ниво ${L.n} — ${L.ime} ${L.n === n ? '<span class="tag brand">тука си</span>' : ""}</h4>
            <p>${esc(L.opis)}</p>
            <div class="tags">${L.otklucuva.map((t) =>
              `<span class="tag ${L.n <= n ? "accent" : ""}">${TIPOVI[t].emo} ${TIPOVI[t].ime}</span>`).join("")}</div>
          </div>
        </div>`).join("")}
    </div></div>`;

  $("#demo-note").innerHTML =
    "Ова е прототип. Заедницата (луѓето, кучињата и огласите) е вградена демонстрација — " +
    "нема сервер и ништо не излегува од телефонот. Сè друго — нивоата, гејтингот, " +
    "предавањето со фотографија, оцените и бројачите — работи навистина.";
}

/* =============================================================
   ЛИСТОВИ ОД „ЈАС“
   ============================================================= */
function listPravila() {
  otvori("Правила и безбедност",
    PRAVILA.map((p) => `<div class="msg"><span style="font-size:18px">${p.emo}</span>
      <span><b>${p.n}</b><br><span class="hint" style="margin:3px 0 0">${p.t}</span></span></div>`).join(""));
}

function listTipovi() {
  const n = mojNivo();
  otvori("Типови средби", TIP_LISTA.map((t) => {
    const T = TIPOVI[t], ok = T.minNivo <= n;
    return `<div class="card tight">
      <h3>${T.emo} ${T.ime} ${ok ? '<span class="tag good">достапно</span>'
        : `<span class="tag warn">🔒 ниво ${T.minNivo}</span>`}</h3>
      <p class="hint" style="margin:4px 0 0">${T.opis}</p>
      <div class="tags">
        <span class="tag ${T.sopstvenik ? "accent" : "brand"}">${T.sopstvenik ? "сопственикот е присутен" : "самостојно"}</span>
        ${T.baraZapoznavanje ? '<span class="tag warn">бара претходно запознавање</span>' : ""}
        <span class="tag">${fmtTraenje(T.traenje)}</span>
      </div>
    </div>`;
  }).join(""));
}

function listPravno() {
  otvori("Правна забелешка", `
    <p style="font-size:14px">${PRAVNO}</p>
    <div class="lock-note"><span>⚖️</span><span>Пред вистинско пуштање, ова мора да го погледне адвокат.
      Прашањето „кој одговара додека кучето е кај друг“ не е решено со текст во апликација.</span></div>`);
}

function listPostavki() {
  otvori("Поставки", `
    <div class="verif-row">
      <span style="font-size:19px">🌙</span>
      <div class="grow"><h4>Темна тема</h4><p>Полесно за очи навечер</p></div>
      <label class="switch"><input type="checkbox" id="set-dark" ${S.temno ? "checked" : ""}><span></span></label>
    </div>
    <div class="verif-row">
      <span style="font-size:19px">👤</span>
      <div class="grow"><h4>Име</h4><p>Како те гледаат другите</p></div>
    </div>
    <input class="inp" id="set-ime" value="${esc(S.me.ime)}">
    <div class="field" style="margin-top:12px"><label>Кварт</label>
      <select class="sel" id="set-kvart">${KVARTOVI.map((k) =>
        `<option ${k === S.me.kvart ? "selected" : ""}>${k}</option>`).join("")}</select></div>
    <button class="btn btn-primary btn-block" data-savepost="1">Зачувај</button>
    <h3 style="font-size:15px;margin:24px 0 4px">Демо</h3>
    <p class="hint">За да ги видиш повисоките нивоа без да чекаш.</p>
    <button class="btn btn-block" data-demo="1">Наполни историја (ниво 3)</button>
    <button class="btn btn-ghost btn-block" style="margin-top:8px" data-reset="1">Избриши сè и почни одново</button>`);
}

/* Демо-историја: 11 завршени средби со добри оцени */
function napolniDemo() {
  const pat = [
    ["grupna", "u_ana", null, "gradski", 34],
    ["grupna", "u_darko", null, "vodno", 30],
    ["zapoznavanje", "u_marko", "d_rej", "aerodrom", 27],
    ["proshetka", "u_marko", "d_rej", "aerodrom", 24],
    ["proshetka", "u_marko", "d_rej", "aerodrom", 20],
    ["zapoznavanje", "u_elena", "d_luna", "zenaborec", 17],
    ["proshetka", "u_elena", "d_luna", "zenaborec", 14],
    ["druzenje", "u_ivana", "d_bela", "taftalidze", 11],
    ["zapoznavanje", "u_biljana", "d_dina", "kozle", 8],
    ["proshetka", "u_biljana", "d_dina", "kozle", 5],
    ["trchanje", "u_darko", "d_maks", "kej", 2],
  ];
  S.sredbi = S.sredbi.filter((s) => s.status !== "zavrsena");
  S.ocenki = [];
  S.dela = { sredbi: 0, kuchinja: [], minuti: 0, luge: [] };
  pat.forEach((p, i) => {
    const ts = Date.now() - p[4] * 864e5;
    const s = {
      id: "demo" + i, oglas: "-", tip: p[0], avtor: p[1], kuche: p[2], mesto: p[3],
      kogaTS: ts, traenje: TIPOVI[p[0]].traenje, minuti: TIPOVI[p[0]].traenje,
      prijaveni: [], status: "zavrsena", ocenaDadena: true, poraka: "",
    };
    S.sredbi.push(s);
    delaObnovi(s);
    S.ocenki.push(i % 4 === 0 ? 5 : 5);
  });
  S.me.telefon = S.me.foto = S.me.dokument = true;
  zacuvaj();
  zatvori();
  crtajSè();
  toast("Историјата е наполнета. Сега си ниво " + mojNivo() + ".");
}

/* =============================================================
   НОВ ОГЛАС
   ============================================================= */
function formaOglas() {
  const moiKuc = S.kuchinja;
  const mozniTipovi = moiKuc.length ? TIP_LISTA : ["grupna"];
  const d = new Date(Date.now() + 36e5);
  const datum = d.getFullYear() + "-" + dve(d.getMonth() + 1) + "-" + dve(d.getDate());

  otvori("Нов оглас", `
    ${!moiKuc.length ? `<div class="lock-note" style="margin-bottom:12px"><span>ℹ️</span>
      <span>Немаш внесено куче, па можеш да организираш само <b>групна прошетка</b> —
      што и онака е најдобриот начин да почнеш.</span></div>` : ""}

    <div class="field"><label>Тип</label>
      <select class="sel" id="no-tip">${mozniTipovi.map((t) =>
        `<option value="${t}">${TIPOVI[t].emo} ${TIPOVI[t].ime}</option>`).join("")}</select>
      <p class="hint" id="no-tip-opis">${TIPOVI[mozniTipovi[0]].opis}</p></div>

    ${moiKuc.length ? `<div class="field" id="no-kuche-w"><label>Куче</label>
      <select class="sel" id="no-kuche">${moiKuc.map((k) =>
        `<option value="${k.id}">${esc(k.ime)}</option>`).join("")}</select></div>` : ""}

    <div class="field"><label>Место</label>
      <select class="sel" id="no-mesto">${MESTA.map((m) =>
        `<option value="${m.id}" ${m.kvart === S.me.kvart ? "selected" : ""}>${m.ime} — ${m.kvart}</option>`).join("")}</select></div>

    <div class="two">
      <div class="field"><label>Датум</label><input class="inp" type="date" id="no-datum" value="${datum}"></div>
      <div class="field"><label>Час</label><input class="inp" type="time" id="no-cas" value="18:00"></div>
    </div>
    <div class="two">
      <div class="field"><label>Траење (мин)</label><input class="inp" type="number" id="no-traenje" value="45" min="15" step="15"></div>
      <div class="field"><label>Колку луѓе</label><input class="inp" type="number" id="no-mesta" value="1" min="1" max="20"></div>
    </div>

    <div class="field"><label>Текст</label>
      <textarea class="ta" id="no-tekst" placeholder="Кажи ја вистината — зошто ти треба помош, каков е кучето, што те грижи."></textarea></div>

    <button class="btn btn-primary btn-block btn-lg" data-saveoglas="1">Објави</button>`);

  const sel = $("#no-tip");
  if (sel) sel.addEventListener("change", () => {
    $("#no-tip-opis").textContent = TIPOVI[sel.value].opis;
    $("#no-traenje").value = Math.min(TIPOVI[sel.value].traenje, 180);
    $("#no-mesta").value = sel.value === "grupna" ? 8 : 1;
  });
}

/* =============================================================
   ГЛОБАЛНИ КЛИКОВИ
   ============================================================= */
document.addEventListener("click", (e) => {
  const T = (a) => e.target.closest("[" + a + "]");
  let x;

  /* --- табови --- */
  if ((x = T("data-tab"))) { odiNa(x.dataset.tab); return; }
  if ((x = T("data-go"))) { odiNa(x.dataset.go); return; }

  /* --- филтри --- */
  if ((x = T("data-tip"))) { fTip = x.dataset.tip; crtajOglasi(); return; }
  if ((x = T("data-seg"))) {
    segSredbi = x.dataset.seg;
    $$("#sredbi-seg .seg").forEach((b) => b.classList.toggle("active", b === x));
    crtajSredbi(); return;
  }

  /* --- огласи --- */
  if ((x = T("data-join"))) { e.stopPropagation(); prijaviSe(x.dataset.join); return; }
  if ((x = T("data-oglas"))) { detalOglas(x.dataset.oglas); return; }
  if ((x = T("data-brisi"))) {
    S.oglasi = S.oglasi.filter((o) => o.id !== x.dataset.brisi);
    zacuvaj(); zatvori(); crtajSè(); toast("Огласот е избришан."); return;
  }
  if ((x = T("data-najdizap"))) {
    zatvori(); fTip = "zapoznavanje"; fKvart = "site"; fMozam = false;
    $("#f-kvart").value = "site"; $("#f-mozam").checked = false;
    odiNa("oglasi"); toast("Барај запознавање со " + imeLice(x.dataset.najdizap)); return;
  }

  /* --- средби --- */
  if ((x = T("data-pocni"))) { pocni(x.dataset.pocni); return; }
  if ((x = T("data-otkazi"))) {
    const s = S.sredbi.find((y) => y.id === x.dataset.otkazi);
    if (s) { s.status = "otkazana";
      const o = S.oglasi.find((y) => y.id === s.oglas);
      if (o) o.prijaveni = o.prijaveni.filter((p) => p !== "me"); }
    zacuvaj(); crtajSè(); toast("Средбата е откажана."); return;
  }
  if ((x = T("data-oceni"))) { izbranaOcena = 0; formaOcena(x.dataset.oceni, mojNivo()); return; }

  /* --- прошетка --- */
  if ((x = T("data-cek"))) {
    const [koj, i] = x.dataset.cek.split(":");
    const arr = aktivna.cek[koj], n = +i;
    const p = arr.indexOf(n);
    if (p < 0) arr.push(n); else arr.splice(p, 1);
    zacuvaj(); crtajWalk(); return;
  }
  if ((x = T("data-sos"))) { sos(); return; }
  if ((x = T("data-zavrsi"))) { zavrsiSredba(); return; }
  if ((x = T("data-nazad"))) {
    clearInterval(tajmer); aktivna = null;
    $("#walk").classList.add("hidden"); crtajSè(); return;
  }

  /* --- оцена --- */
  if ((x = T("data-star"))) {
    izbranaOcena = +x.dataset.star;
    $$("#stars .star").forEach((b, i) => b.classList.toggle("on", i < izbranaOcena));
    $("#star-txt").textContent = STAR_TXT[izbranaOcena];
    return;
  }
  if ((x = T("data-ocena"))) {
    if (!izbranaOcena) { toast("Избери оцена."); return; }
    const s = S.sredbi.find((y) => y.id === x.dataset.ocena);
    if (s) s.ocenaDadena = true;
    /* демо: и сопственикот те оценува */
    const dobiv = izbranaOcena >= 4 ? 5 : 4;
    S.ocenki.push(dobiv);
    const pre = x.dataset.pre === "" ? mojNivo() : +x.dataset.pre;
    izbranaOcena = 0;
    zacuvaj(); zatvori(); crtajSè();
    const po = mojNivo();
    if (po > pre) setTimeout(() => proslaviNivo(po), 350);
    else toast(`${imeLice(s ? s.avtor : "")} те оцени со ${dobiv} ⭐`);
    return;
  }

  /* --- кучиња --- */
  if ((x = T("data-dog"))) { pasos(x.dataset.dog); return; }
  if ((x = T("data-mydog"))) { pasos(x.dataset.mydog); return; }
  if ((x = T("data-pasos"))) { pasos(x.dataset.pasos); return; }
  if ((x = T("data-editdog"))) { formaKuche(x.dataset.editdog); return; }
  if ((x = T("data-deldog"))) {
    S.kuchinja = S.kuchinja.filter((k) => k.id !== x.dataset.deldog);
    zacuvaj(); zatvori(); crtajSè(); toast("Избришано."); return;
  }
  if ((x = T("data-fk"))) {
    const [p, v] = x.dataset.fk.split(":");
    formaK[p] = isNaN(+v) ? v : +v;
    crtajFormaKuche(S.kuchinja.some((k) => k.id === formaK.id)); return;
  }
  if ((x = T("data-fkt"))) { formaK[x.dataset.fkt] = !formaK[x.dataset.fkt];
    crtajFormaKuche(S.kuchinja.some((k) => k.id === formaK.id)); return; }
  if ((x = T("data-boja"))) {
    const b = BOI[+x.dataset.boja]; formaK.boja = b[0]; formaK.boja2 = b[1];
    crtajFormaKuche(S.kuchinja.some((k) => k.id === formaK.id)); return;
  }
  if ((x = T("data-savedog"))) { zacuvajKuche(); return; }

  /* --- јас --- */
  if ((x = T("data-verify"))) { verificiraj(x.dataset.verify); return; }
  if ((x = T("data-open"))) {
    const o = x.dataset.open;
    if (o === "pravila") listPravila();
    if (o === "tipovi") listTipovi();
    if (o === "pravno") listPravno();
    if (o === "postavki") listPostavki();
    return;
  }
  if ((x = T("data-savepost"))) {
    S.me.ime = $("#set-ime").value.trim() || S.me.ime;
    S.me.kvart = $("#set-kvart").value;
    zacuvaj(); zatvori(); crtajSè(); toast("Зачувано."); return;
  }
  if ((x = T("data-demo"))) { napolniDemo(); return; }
  if ((x = T("data-reset"))) {
    if (!confirm("Сигурно? Сè се брише.")) return;
    localStorage.removeItem(KLUC); location.reload(); return;
  }
  if ((x = T("data-saveoglas"))) { zacuvajOglas(); return; }
});

document.addEventListener("change", (e) => {
  if (e.target.id === "f-kvart") { fKvart = e.target.value; crtajOglasi(); }
  if (e.target.id === "f-mozam") { fMozam = e.target.checked; crtajOglasi(); }
  if (e.target.id === "set-dark") {
    S.temno = e.target.checked;
    document.body.classList.toggle("dark", S.temno);
    zacuvaj();
  }
  const f = e.target.closest("[data-foto]");
  if (f && f.files && f.files[0]) {
    citajFoto(f.files[0], (data) => {
      if (!data) { toast("Не успеа сликата."); return; }
      aktivna.cek[f.dataset.foto] = data;
      zacuvaj(); crtajWalk();
    });
  }
});

/* полињата од формата за куче се читаат при пишување */
document.addEventListener("input", (e) => {
  const v = e.target.closest("[data-fkv]");
  if (v && formaK) {
    const p = v.dataset.fkv;
    formaK[p] = p === "vozrast" ? +v.value : v.value;
  }
});

/* -------------------------------------------------------------
   Зачувување
   ------------------------------------------------------------- */
function zacuvajKuche() {
  if (!formaK.ime.trim()) { toast("Кучето мора да има име."); return; }
  if (!formaK.rasa.trim()) formaK.rasa = "Мешанец";
  const i = S.kuchinja.findIndex((k) => k.id === formaK.id);
  if (i >= 0) S.kuchinja[i] = formaK; else S.kuchinja.push(formaK);
  zacuvaj(); zatvori(); crtajSè();
  toast(esc(formaK.ime) + " е зачувано.");
  formaK = null;
}

function zacuvajOglas() {
  const tip = $("#no-tip").value;
  const kuche = $("#no-kuche") ? $("#no-kuche").value : null;
  const mesto = $("#no-mesto").value;
  const datum = $("#no-datum").value, cas = $("#no-cas").value;
  const tekst = $("#no-tekst").value.trim();
  if (!datum || !cas) { toast("Внеси датум и час."); return; }
  if (tekst.length < 10) { toast("Напиши барем една реченица."); return; }
  const ts = new Date(datum + "T" + cas).getTime();
  if (isNaN(ts)) { toast("Невалидно време."); return; }

  S.oglasi.push({
    id: "my" + Date.now(), tip, avtor: "me",
    kuche: tip === "grupna" ? null : kuche,
    mesto, kogaTS: ts, traenje: +$("#no-traenje").value || TIPOVI[tip].traenje,
    mesta: +$("#no-mesta").value || 1, prijaveni: [], tekst, seed: false,
  });
  zacuvaj(); zatvori(); odiNa("oglasi"); crtajSè();
  toast("Огласот е објавен.");
}

function verificiraj(sto) {
  const tekst = {
    telefon: ["Потврди телефон", "Во вистинската апликација тука доаѓа SMS со код. Овде притисни за да продолжиш.", "📱"],
    foto: ["Профилна фотографија", "Твое лице, јасно и скорешно. Профил без фото не се прифаќа од другите.", "🙂"],
    dokument: ["Документ за идентитет", "Лична карта или пасош. Ова е чекорот што ти дозволува сам да земеш куче.", "🪪"],
  }[sto];
  otvori(tekst[0], `
    <div style="text-align:center;font-size:44px;margin-bottom:6px">${tekst[2]}</div>
    <p style="font-size:14px;text-align:center">${tekst[1]}</p>
    <div class="lock-note"><span>ℹ️</span><span>Демо — не се испраќа ништо и не се чува ништо.
      Во вистинска верзија ова оди преку SMS и проверка на документ.</span></div>
    <button class="btn btn-primary btn-block btn-lg" style="margin-top:14px" data-vok="${sto}">Потврди</button>`);

  $("#sheet-body").querySelector("[data-vok]").addEventListener("click", () => {
    const pre = mojNivo();
    S.me[sto] = true;
    zacuvaj(); zatvori(); crtajSè();
    const po = mojNivo();
    if (po > pre) proslaviNivo(po); else toast("Потврдено ✓");
  });
}

function proslaviNivo(n) {
  const L = NIVOA[n];
  otvori("Ново ниво", `
    <div style="text-align:center">
      <div style="font-size:56px">${L.emo}</div>
      <h3 style="margin:6px 0 2px;font-size:21px">Ниво ${n} — ${L.ime}</h3>
      <p style="font-size:14px;margin:0 0 12px">${esc(L.opis)}</p>
    </div>
    <p class="hint" style="margin-bottom:4px">Отклучи</p>
    <div class="tags" style="margin-bottom:14px">${L.otklucuva.map((t) =>
      `<span class="tag accent">${TIPOVI[t].emo} ${TIPOVI[t].ime}</span>`).join("")}</div>
    ${n === 2 ? `<div class="lock-note"><span>🛡️</span><span>Отсега можеш да земеш куче сам —
      но само од сопственик со кој веќе си имал запознавање. Тоа правило останува засекогаш.</span></div>` : ""}
    <button class="btn btn-primary btn-block btn-lg" style="margin-top:14px" data-zatvori="1">Продолжи</button>`);
  $("#sheet-body").querySelector("[data-zatvori]").addEventListener("click", zatvori);
}

/* =============================================================
   НАВИГАЦИЈА И СТАРТ
   ============================================================= */
function odiNa(tab) {
  $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + tab));
  $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo(0, 0);
}

function crtajSè() {
  $("#brand-mark").innerHTML = pawSvg(28, "currentColor");
  const n = mojNivo();
  $("#level-chip").innerHTML = `${NIVOA[n].emo} ниво ${n}`;
  crtajDoma(); crtajOglasi(); crtajSredbi(); crtajKuchinja(); crtajJas();
}

$("#level-chip").addEventListener("click", () => { odiNa("jas"); });
$("#new-oglas").addEventListener("click", formaOglas);
$("#add-dog").addEventListener("click", () => formaKuche(null));
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-act='newoglas']")) formaOglas();
});

(function start() {
  S = vcitaj() || nova();
  document.body.classList.toggle("dark", !!S.temno);

  const p = new URLSearchParams(location.search);
  if (p.has("reset")) { localStorage.removeItem(KLUC); S = nova(); }

  if (!S.gotov) {
    if (p.has("demo")) {
      S.me.ime = "Ана Т."; S.me.kvart = "Капиштец"; S.me.uloga = "obete";
      S.gotov = true; S.pravilaOK = true;
      $("#app").classList.remove("hidden");
      crtajSè(); napolniDemo();
    } else onboard();
  } else {
    $("#app").classList.remove("hidden");
    crtajSè();
    if (p.has("demo")) napolniDemo();
  }
  if (p.has("tab")) odiNa(p.get("tab"));

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
