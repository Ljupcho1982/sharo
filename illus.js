/* =============================================================
   ШАРО — рачно нацртани SVG илустрации.
   Нема слики, нема надворешни ресурси: секое куче се црта од
   неговите својства (големина, уши, опаш, боја), па секое
   изгледа поинаку без ниту еден пиксел на диск.

   Трик за контурата: секоја група се црта двапати — прво со
   дебел потег во боја на линија (тоа ја дава надворешната
   контура на унијата од облиците), потоа исполнета одозгора.
   Така нема внатрешни линии таму каде телото, вратот и главата
   се преклопуваат.
   ============================================================= */

const IL_LINE = "var(--il-line)";

/* облици без fill/stroke → се цртаат двапати */
function dd(shapes, fill, sw = 4.4) {
  return `<g fill="${IL_LINE}" stroke="${IL_LINE}" stroke-width="${sw}"
            stroke-linejoin="round" stroke-linecap="round">${shapes}</g>
          <g fill="${fill}" stroke="none">${shapes}</g>`;
}

/* --------------------------------------------------------------
   ГЛАВА — за аватари во листи. viewBox 0 0 64 64
   -------------------------------------------------------------- */
function dogHead(d, px = 48) {
  const c = d.boja || "#d9a566";
  const c2 = d.boja2 || "#a87840";
  const cream = "var(--il-w)";
  const mesan = (d.rasa || "").indexOf("Мешанец") >= 0;

  let usi;
  if (d.uvo === "spic") {
    usi = `<path d="M17 27 L11 7 Q11 4 14 6 L30 17 Z"/>
           <path d="M47 27 L53 7 Q53 4 50 6 L34 17 Z"/>`;
  } else if (d.uvo === "polu") {
    usi = `<path d="M16 30 L11 15 Q10 11 14 13 L28 20 Z"/>
           <path d="M48 30 L53 15 Q54 11 50 13 L36 20 Z"/>`;
  } else {
    usi = `<ellipse cx="13" cy="39" rx="8.5" ry="14"/>
           <ellipse cx="51" cy="39" rx="8.5" ry="14"/>`;
  }

  const damka = mesan
    ? `<path d="M21 23 a11 10 0 0 0 -3 14 a13 13 0 0 0 13 -3 a10 10 0 0 0 -10 -11 Z"
         fill="${c2}" opacity=".8"/>`
    : "";

  return `<svg class="dog-svg" viewBox="0 0 64 64" width="${px}" height="${px}"
      role="img" aria-label="${d.ime || "куче"}">
    ${dd(usi, c2, 4)}
    ${dd(`<ellipse cx="32" cy="33" rx="18" ry="16"/>`, c, 4)}
    ${damka}
    ${dd(`<ellipse cx="32" cy="44.5" rx="12.5" ry="9"/>`, cream, 3.6)}
    <path d="M26.5 40 h11 a5.5 5.5 0 0 1 -5.5 5.4 a5.5 5.5 0 0 1 -5.5 -5.4 Z" fill="${IL_LINE}"/>
    <path d="M32 45.4 v3 M32 48.4 q-3.6 2.8 -6 .2 M32 48.4 q3.6 2.8 6 .2"
          fill="none" stroke="${IL_LINE}" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="24" cy="30" r="3.1" fill="${IL_LINE}"/>
    <circle cx="40" cy="30" r="3.1" fill="${IL_LINE}"/>
    <circle cx="25.1" cy="28.9" r="1.05" fill="#fff"/>
    <circle cx="41.1" cy="28.9" r="1.05" fill="#fff"/>
  </svg>`;
}

/* --------------------------------------------------------------
   ЦЕЛО КУЧЕ, од страна. viewBox 0 0 130 70
   Големината навистина се менува: нозе, тело, глава.
   -------------------------------------------------------------- */
function dogBody(d, px = 150) {
  const g = Math.min(3, Math.max(1, d.golemina || 2));
  const c = d.boja || "#d9a566";
  const c2 = d.boja2 || "#a87840";
  const cream = "var(--il-w)";

  const legLen = [10, 14, 18][g - 1];
  const legW = [5, 5.8, 6.6][g - 1];
  const bodyH = [20, 23, 26][g - 1];
  const bodyW = [40, 47, 54][g - 1];
  const R = [10, 11, 12][g - 1];          /* радиус на главата */
  const bx = 22;
  const zemja = 62;
  const byB = zemja - legLen;             /* дно на телото */
  const byT = byB - bodyH;                /* врв на телото  */
  const hx = bx + bodyW + R * 0.2;        /* центар на глава */
  const hy = byT - R * 0.35;

  const noga = (x) =>
    `<rect x="${x}" y="${byB - 8}" width="${legW}" height="${legLen + 8}" rx="${legW / 2}"/>`;

  /* опаш — затворен, стеснет облик */
  const tx = bx + 5, ty = byT + 8;
  let opash;
  if (d.opash === "krivo") {
    opash = `<path d="M${tx} ${ty + 2}
      Q${tx - 14} ${ty + 3} ${tx - 15} ${ty - 8}
      Q${tx - 16} ${ty - 18} ${tx - 7} ${ty - 17}
      Q${tx - 1} ${ty - 16} ${tx - 3} ${ty - 9}
      L${tx - 8} ${ty - 10}
      Q${tx - 7} ${ty - 13} ${tx - 10} ${ty - 12}
      Q${tx - 12} ${ty - 11} ${tx - 11} ${ty - 6}
      Q${tx - 10} ${ty - 2} ${tx} ${ty - 4} Z"/>`;
  } else if (d.opash === "pufki") {
    opash = `<path d="M${tx} ${ty + 4}
      Q${tx - 17} ${ty + 5} ${tx - 21} ${ty - 8}
      Q${tx - 24} ${ty - 19} ${tx - 13} ${ty - 18}
      Q${tx - 6} ${ty - 17} ${tx - 8} ${ty - 8}
      Q${tx - 10} ${ty - 2} ${tx} ${ty - 5} Z"/>`;
  } else {
    opash = `<path d="M${tx} ${ty + 3}
      Q${tx - 13} ${ty + 1} ${tx - 20} ${ty - 11}
      L${tx - 14} ${ty - 14}
      Q${tx - 9} ${ty - 4} ${tx} ${ty - 4} Z"/>`;
  }

  /* тело + врат + глава + муцка како една унија */
  const telo = `
    <rect x="${bx}" y="${byT}" width="${bodyW}" height="${bodyH}" rx="${bodyH * 0.46}"/>
    <path d="M${bx + bodyW - 13} ${byT + 1}
             L${bx + bodyW - 4} ${byT + bodyH * 0.8}
             L${hx + 1} ${hy + R * 0.9}
             L${hx - 6} ${hy - R * 0.45} Z"/>
    <circle cx="${hx}" cy="${hy}" r="${R}"/>
    <rect x="${hx + R * 0.45}" y="${hy + 0.5}" width="${R * 1.15}" height="${R * 0.78}"
          rx="${R * 0.38}"/>`;

  /* уши */
  let uvo;
  if (d.uvo === "spic") {
    uvo = `<path d="M${hx - R * 0.55} ${hy - R * 0.5}
             L${hx - R * 0.3} ${hy - R * 1.95} Q${hx - R * 0.2} ${hy - R * 2.2} ${hx} ${hy - R * 1.9}
             L${hx + R * 0.4} ${hy - R * 0.6} Z"/>`;
  } else if (d.uvo === "polu") {
    uvo = `<path d="M${hx - R * 0.55} ${hy - R * 0.5}
             L${hx - R * 0.35} ${hy - R * 1.4} Q${hx - R * 0.25} ${hy - R * 1.7} ${hx + R * 0.1} ${hy - R * 1.5}
             L${hx + R * 0.4} ${hy - R * 0.6} Z"/>`;
  } else {
    uvo = `<ellipse cx="${hx - R * 0.32}" cy="${hy + R * 0.2}" rx="${R * 0.42}" ry="${R * 0.86}"/>`;
  }

  return `<svg class="dog-svg" viewBox="0 0 130 70" width="${px}" height="${px * 70 / 130}"
      role="img" aria-label="${d.ime || "куче"}">
    <ellipse cx="${bx + bodyW / 2 + 5}" cy="${zemja + 3}" rx="${bodyW / 1.6}" ry="3.6"
      fill="${IL_LINE}" opacity=".13"/>
    ${dd(opash, c2, 4)}
    ${dd(noga(bx + 6) + noga(bx + bodyW - 19), c2, 4)}
    ${dd(noga(bx + 14) + noga(bx + bodyW - 10), c, 4)}
    ${dd(telo, c, 4.6)}
    <path d="M${bx + 8} ${byB - 1.5} q${bodyW / 2 - 4} 6 ${bodyW - 16} 0"
      fill="none" stroke="${cream}" stroke-width="5" stroke-linecap="round" opacity=".45"/>
    ${dd(uvo, c2, 3.6)}
    <path d="M${hx - R * 1.15} ${hy + R * 0.72} l${R * 0.5} ${R * 0.92}"
      stroke="var(--il-leash)" stroke-width="${R * 0.36}" stroke-linecap="round"/>
    <circle cx="${hx + R * 1.5}" cy="${hy + R * 0.42}" r="${R * 0.2}" fill="${IL_LINE}"/>
    <circle cx="${hx + R * 0.3}" cy="${hy - R * 0.18}" r="${R * 0.2}" fill="${IL_LINE}"/>
    <circle cx="${hx + R * 0.38}" cy="${hy - R * 0.28}" r="${R * 0.07}" fill="#fff"/>
  </svg>`;
}

/* --------------------------------------------------------------
   Знаци и сцени
   -------------------------------------------------------------- */
function pawSvg(px = 24, fill = "currentColor") {
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">
    <ellipse cx="32" cy="41" rx="15" ry="12" fill="${fill}"/>
    <ellipse cx="16" cy="26" rx="6.4" ry="8" fill="${fill}"/>
    <ellipse cx="27" cy="18" rx="6.4" ry="8.4" fill="${fill}"/>
    <ellipse cx="39" cy="18" rx="6.4" ry="8.4" fill="${fill}"/>
    <ellipse cx="49" cy="26" rx="6.4" ry="8" fill="${fill}"/>
  </svg>`;
}

/* Човек и куче на кајш — за онбординг */
function heroSvg() {
  const kuche = {
    golemina: 2, uvo: "visi", opash: "krivo",
    boja: "var(--il-dog)", boja2: "var(--il-dog2)",
  };
  return `<div class="hero-scene">
    <svg viewBox="0 0 120 150" class="hero-covek" role="img" aria-label="Човек шета куче">
      <circle cx="96" cy="26" r="16" fill="var(--il-sun)"/>
      <g opacity=".3">
        <path d="M22 132 v-30" stroke="${IL_LINE}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="22" cy="94" r="17" fill="var(--il-tree)"/>
      </g>
      <g stroke="${IL_LINE}" stroke-width="5.5" stroke-linecap="round" fill="none">
        <path d="M52 133 l7 -30 M76 133 l-7 -30"/>
        <path d="M66 103 v-28"/>
        <path d="M66 82 l20 12"/>
      </g>
      <circle cx="66" cy="63" r="13" fill="var(--il-skin)" stroke="${IL_LINE}" stroke-width="3.5"/>
      <path d="M53 59 a13 13 0 0 1 26 0 a28 28 0 0 0 -26 0 Z" fill="${IL_LINE}"/>
      <path d="M86 94 q18 12 30 14" fill="none" stroke="var(--il-leash)"
        stroke-width="3.6" stroke-linecap="round"/>
      <path d="M0 133 h120" stroke="${IL_LINE}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>
    </svg>
    <div class="hero-kuche">${dogBody(kuche, 170)}</div>
  </div>`;
}

/* Празен екран — куче што чека */
function waitSvg() {
  const kuche = {
    golemina: 2, uvo: "visi", opash: "prav",
    boja: "var(--il-dog)", boja2: "var(--il-dog2)",
  };
  return `<div style="opacity:.85">${dogBody(kuche, 170)}</div>`;
}
