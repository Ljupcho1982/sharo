/* =============================================================
   ШАРО — податоци: квартови, места, типови средби, нивоа,
   демо-заедница (луѓе, кучиња, огласи) и безбедносни правила.

   Сè што е тука е ВГРАДЕНО демо. Кога ќе се врзе вистински
   backend, се менува само слојот во store.js/app.js што чита
   од LUGE / KUCHINJA / seedOglasi().
   ============================================================= */

const KVARTOVI = [
  "Аеродром", "Капиштец", "Центар", "Дебар Маало", "Карпош",
  "Тафталиџе", "Козле", "Влае", "Ѓорче Петров", "Автокоманда",
  "Кисела Вода", "Чаир", "Бутел", "Драчево", "Ново Лисиче",
];

/* Места за средба — вистински зелени површини во Скопје */
const MESTA = [
  { id: "gradski", ime: "Градски парк", kvart: "Центар", tip: "парк" },
  { id: "kej", ime: "Кејот на Вардар", kvart: "Центар", tip: "кеј" },
  { id: "zenaborec", ime: "Парк „Жена Борец“", kvart: "Центар", tip: "парк" },
  { id: "vodno", ime: "Средно Водно", kvart: "Карпош", tip: "планина" },
  { id: "aerodrom", ime: "Паркот кај Три Бисери", kvart: "Аеродром", tip: "парк" },
  { id: "jane", ime: "Парк Јане Сандански", kvart: "Аеродром", tip: "парк" },
  { id: "kapishtec", ime: "Капиштец — горниот дел", kvart: "Капиштец", tip: "населба" },
  { id: "taftalidze", ime: "Тафталиџе — зелениот појас", kvart: "Тафталиџе", tip: "населба" },
  { id: "kozle", ime: "Козле — шеталиште", kvart: "Козле", tip: "шеталиште" },
  { id: "treska", ime: "Езеро Треска", kvart: "Ѓорче Петров", tip: "езеро" },
  { id: "kale", ime: "Кале", kvart: "Чаир", tip: "парк" },
  { id: "kiselavoda", ime: "Паркот во Кисела Вода", kvart: "Кисела Вода", tip: "парк" },
];

/* -------------------------------------------------------------
   ТИПОВИ СРЕДБИ
   minNivo   — најниско ниво на доверба за да се приклучиш
   sopstvenik— дали сопственикот е присутен цело време
   baraZapoznavanje — дали бара претходна завршена средба
                      со ТОЈ ист сопственик
   ------------------------------------------------------------- */
const TIPOVI = {
  grupna: {
    id: "grupna", ime: "Групна прошетка", emo: "👥", minNivo: 0,
    sopstvenik: true, baraZapoznavanje: false, traenje: 60,
    kratko: "Повеќе луѓе и кучиња, јавно место.",
    opis: "Најбезбедниот начин да почнеш. Сите сопственици се присутни, местото е јавно, никој никому не му предава куче.",
  },
  druzenje: {
    id: "druzenje", ime: "Дружење куче-куче", emo: "🐕", minNivo: 0,
    sopstvenik: true, baraZapoznavanje: false, traenje: 45,
    kratko: "Две кучиња се играат, двајцата сопственици присутни.",
    opis: "За кучиња што им треба друштво од свој вид. И двајцата сопственици се тука.",
  },
  zapoznavanje: {
    id: "zapoznavanje", ime: "Запознавање", emo: "🤝", minNivo: 1,
    sopstvenik: true, baraZapoznavanje: false, traenje: 30,
    kratko: "Прва средба со кучето — сопственикот шета со тебе.",
    opis: "Задолжителен чекор пред било каква самостојна прошетка со тоа куче. Шетате заедно, се запознавате, кучето те памети.",
  },
  proshetka: {
    id: "proshetka", ime: "Прошетка", emo: "🦮", minNivo: 2,
    sopstvenik: false, baraZapoznavanje: true, traenje: 45,
    kratko: "Самостојна прошетка — ти го земаш кучето.",
    opis: "Сопственикот ти го доверува кучето. Можно е само ако веќе сте имале запознавање.",
  },
  trchanje: {
    id: "trchanje", ime: "Трчање", emo: "🏃", minNivo: 2,
    sopstvenik: false, baraZapoznavanje: true, traenje: 40,
    kratko: "Потрчи со куче што има енергија за тоа.",
    opis: "Само за кучиња означени како издржливи. Исто правило — прво запознавање.",
  },
  chuvanje: {
    id: "chuvanje", ime: "Чување", emo: "🏠", minNivo: 3,
    sopstvenik: false, baraZapoznavanje: true, traenje: 1440,
    kratko: "Кучето останува кај тебе или ти одиш кај него.",
    opis: "Највисоко ниво на доверба. Повеќе денови, обично кога сопственикот патува.",
  },
};

const TIP_LISTA = ["grupna", "druzenje", "zapoznavanje", "proshetka", "trchanje", "chuvanje"];

/* -------------------------------------------------------------
   НИВОА НА ДОВЕРБА
   Ова е јадрото на апликацијата: што смееш зависи од тоа
   што веќе си направил.
   ------------------------------------------------------------- */
const NIVOA = [
  {
    n: 0, ime: "Нов", emo: "🌱", boja: "#8a9a92",
    opis: "Штотуку влезе. Добредојде.",
    uslovi: ["Регистрација"],
    otklucuva: ["grupna", "druzenje"],
  },
  {
    n: 1, ime: "Запознаен", emo: "🤝", boja: "#3f7d5c",
    opis: "Луѓето те виделе во живо барем еднаш.",
    uslovi: ["Потврден телефон", "Профилна фотографија", "1 групна прошетка"],
    otklucuva: ["zapoznavanje"],
  },
  {
    n: 2, ime: "Проверен", emo: "🛡️", boja: "#c9772f",
    opis: "Можеш да земеш куче сам.",
    uslovi: ["Потврден документ", "3 завршени средби", "Оцена 4.0+"],
    otklucuva: ["proshetka", "trchanje"],
  },
  {
    n: 3, ime: "Доверлив", emo: "⭐", boja: "#a4432c",
    opis: "Луѓето ти го оставаат кучето кога патуваат.",
    uslovi: ["10 завршени средби", "Оцена 4.5+"],
    otklucuva: ["chuvanje"],
  },
];

/* -------------------------------------------------------------
   ДЕМО-ЗАЕДНИЦА
   ------------------------------------------------------------- */
const LUGE = [
  { id: "u_marko",   ime: "Марко С.",   kvart: "Аеродром",    nivo: 2, ocena: 4.8, sredbi: 22, od: "мај 2026", bio: "Работам 9 часа. Реј заслужува повеќе од тоа." },
  { id: "u_ana",     ime: "Ана Т.",     kvart: "Капиштец",    nivo: 3, ocena: 4.9, sredbi: 41, od: "март 2026", bio: "Живеам во стан каде не смее куче. Ова ми е спасот." },
  { id: "u_elena",   ime: "Елена П.",   kvart: "Центар",      nivo: 2, ocena: 4.7, sredbi: 15, od: "јуни 2026", bio: "Луна е плашлива, но кога ќе те прифати — те прифати." },
  { id: "u_darko",   ime: "Дарко В.",   kvart: "Карпош",      nivo: 3, ocena: 5.0, sredbi: 38, od: "февруари 2026", bio: "Трчам секое утро. Кучињата трчаат подобро од мене." },
  { id: "u_ivana",   ime: "Ивана Н.",   kvart: "Тафталиџе",   nivo: 1, ocena: 4.6, sredbi: 6,  od: "август 2026", bio: "Нова сум тука, ама Бела веќе има свој круг пријатели." },
  { id: "u_nikola",  ime: "Никола Ј.",  kvart: "Дебар Маало", nivo: 2, ocena: 4.5, sredbi: 12, od: "јули 2026", bio: "Мечо е голем, добар и мисли дека е кученце." },
  { id: "u_biljana", ime: "Билјана К.", kvart: "Козле",       nivo: 3, ocena: 4.9, sredbi: 29, od: "април 2026", bio: "Пензионерка. Имам време и трпение за секое куче." },
  { id: "u_stefan",  ime: "Стефан А.",  kvart: "Аеродром",    nivo: 1, ocena: 4.4, sredbi: 4,  od: "август 2026", bio: "Студент. Немам услови за куче, ама имам време." },
  { id: "u_tamara",  ime: "Тамара Р.",  kvart: "Центар",      nivo: 2, ocena: 4.8, sredbi: 18, od: "мај 2026", bio: "Зара е мешанец од улица и најпаметното нешто што го знам." },
  { id: "u_goran",   ime: "Горан Д.",   kvart: "Влае",        nivo: 2, ocena: 4.6, sredbi: 11, od: "јуни 2026", bio: "Патувам многу по работа. Тоби трпи повеќе отколку што заслужува." },
  { id: "u_marija",  ime: "Марија Ѓ.",  kvart: "Кисела Вода", nivo: 1, ocena: 4.7, sredbi: 5,  od: "август 2026", bio: "Детството ми помина со куче. Фали ми." },
  { id: "u_filip",   ime: "Филип М.",   kvart: "Капиштец",    nivo: 2, ocena: 4.5, sredbi: 9,  od: "јули 2026", bio: "Ронка е стара дама, ѝ треба бавна прошетка и муабет." },
];

/* golemina: 1 мало, 2 средно, 3 големо
   energija: 1 мирно, 2 нормално, 3 многу
   uvo: "visi" | "spic" | "polu"
   opash: "krivo" | "prav" | "pufki"
   boja/boja2: за цртежот                                */
const KUCHINJA = [
  {
    id: "d_rej", ime: "Реј", sopstvenik: "u_marko", rasa: "Лабрадор", vozrast: 4, pol: "м",
    golemina: 3, energija: 3, uvo: "visi", opash: "prav", boja: "#e0b878", boja2: "#c99a58",
    chip: "МК-118 442 907", vakcini: "Бесност — 03.2026 · Комбинирана — 03.2026",
    sterilizirano: true, alergii: "Пилешко", lekovi: "Нема",
    vet: "Вет. амбуланта Аеродром · 02 244 8871",
    deca: "одличен", kuchinja: "одличен", vleche: true, izdrzhliv: true,
    hrana: "Само сува храна. Ништо од маса.",
    beleshka: "Кога ќе види вода — влегува. Немој покрај Вардар без кајш.",
  },
  {
    id: "d_luna", ime: "Луна", sopstvenik: "u_elena", rasa: "Мешанец", vozrast: 6, pol: "ж",
    golemina: 2, energija: 2, uvo: "polu", opash: "krivo", boja: "#8f7a6a", boja2: "#6f5c4e",
    chip: "МК-118 330 214", vakcini: "Бесност — 01.2026 · Комбинирана — 01.2026",
    sterilizirano: true, alergii: "Нема", lekovi: "Нема",
    vet: "Вет. Центар · 02 312 7745",
    deca: "внимателно", kuchinja: "добар", vleche: false, izdrzhliv: false,
    hrana: "Две оброци, наутро и навечер.",
    beleshka: "Од улица е. Ѝ треба време да те прифати. Не ја касај со поглед, чекај да дојде сама.",
  },
  {
    id: "d_bela", ime: "Бела", sopstvenik: "u_ivana", rasa: "Шпиц", vozrast: 3, pol: "ж",
    golemina: 1, energija: 3, uvo: "spic", opash: "pufki", boja: "#f4f0e8", boja2: "#ddd6c8",
    chip: "МК-118 501 663", vakcini: "Бесност — 05.2026 · Комбинирана — 05.2026",
    sterilizirano: false, alergii: "Нема", lekovi: "Нема",
    vet: "Вет. Тафталиџе · 02 306 1120",
    deca: "одличен", kuchinja: "добар", vleche: true, izdrzhliv: false,
    hrana: "Мали порции, три пати дневно.",
    beleshka: "Лае на сè што е поголемо од неа, значи на сè.",
  },
  {
    id: "d_mecho", ime: "Мечо", sopstvenik: "u_nikola", rasa: "Голден ретривер", vozrast: 5, pol: "м",
    golemina: 3, energija: 2, uvo: "visi", opash: "pufki", boja: "#e8c48a", boja2: "#cfa463",
    chip: "МК-118 277 038", vakcini: "Бесност — 02.2026 · Комбинирана — 02.2026",
    sterilizirano: true, alergii: "Нема", lekovi: "Таблети за зглобови — наутро",
    vet: "Вет. Дебар Маало · 02 322 9014",
    deca: "одличен", kuchinja: "одличен", vleche: false, izdrzhliv: true,
    hrana: "Ќе изеде сè. Затоа мери.",
    beleshka: "Мисли дека е кученце од 5 кила. Не е.",
  },
  {
    id: "d_zara", ime: "Зара", sopstvenik: "u_tamara", rasa: "Мешанец", vozrast: 2, pol: "ж",
    golemina: 2, energija: 3, uvo: "spic", opash: "krivo", boja: "#c58a5a", boja2: "#9d6a41",
    chip: "МК-118 612 455", vakcini: "Бесност — 06.2026 · Комбинирана — 06.2026",
    sterilizirano: true, alergii: "Нема", lekovi: "Нема",
    vet: "Вет. Центар · 02 312 7745",
    deca: "добар", kuchinja: "одличен", vleche: true, izdrzhliv: true,
    hrana: "Сува храна, наутро и навечер.",
    beleshka: "Ако видиш маче — држи цврсто. Тоа е единствената нејзина мана.",
  },
  {
    id: "d_tobi", ime: "Тоби", sopstvenik: "u_goran", rasa: "Бигл", vozrast: 7, pol: "м",
    golemina: 2, energija: 2, uvo: "visi", opash: "prav", boja: "#d9a566", boja2: "#8a6038",
    chip: "МК-118 190 771", vakcini: "Бесност — 04.2026 · Комбинирана — 04.2026",
    sterilizirano: true, alergii: "Житарки", lekovi: "Нема",
    vet: "Вет. Влае · 02 205 4432",
    deca: "одличен", kuchinja: "добар", vleche: true, izdrzhliv: false,
    hrana: "Храна без житарки. Строго.",
    beleshka: "Носот му командува. Ако фати трага, престанува да те слуша.",
  },
  {
    id: "d_ronka", ime: "Ронка", sopstvenik: "u_filip", rasa: "Коцкер шпаниел", vozrast: 11, pol: "ж",
    golemina: 2, energija: 1, uvo: "visi", opash: "prav", boja: "#b87a52", boja2: "#8f5c3a",
    chip: "МК-117 884 220", vakcini: "Бесност — 03.2026 · Комбинирана — 03.2026",
    sterilizirano: true, alergii: "Нема", lekovi: "Капки за очи — навечер",
    vet: "Вет. Капиштец · 02 313 0087",
    deca: "одличен", kuchinja: "внимателно", vleche: false, izdrzhliv: false,
    hrana: "Мека храна, стара е.",
    beleshka: "Бавно оди и често застанува. Тоа не е мрза — има артроза. Не ја брзај.",
  },
  {
    id: "d_maks", ime: "Макс", sopstvenik: "u_darko", rasa: "Белгиски овчар", vozrast: 3, pol: "м",
    golemina: 3, energija: 3, uvo: "spic", opash: "prav", boja: "#5f5348", boja2: "#3b332c",
    chip: "МК-118 445 019", vakcini: "Бесност — 05.2026 · Комбинирана — 05.2026",
    sterilizirano: false, alergii: "Нема", lekovi: "Нема",
    vet: "Вет. Карпош · 02 306 6612",
    deca: "внимателно", kuchinja: "добар", vleche: false, izdrzhliv: true,
    hrana: "Двапати дневно, по трчање пауза од 30 минути.",
    beleshka: "Одлично слуша команди. Бара работа — ако се досадува, прави проблеми.",
  },
  {
    id: "d_dina", ime: "Дина", sopstvenik: "u_biljana", rasa: "Мешанец", vozrast: 9, pol: "ж",
    golemina: 1, energija: 1, uvo: "polu", opash: "krivo", boja: "#cfc3b0", boja2: "#a89880",
    chip: "МК-117 902 338", vakcini: "Бесност — 02.2026 · Комбинирана — 02.2026",
    sterilizirano: true, alergii: "Нема", lekovi: "Нема",
    vet: "Вет. Козле · 02 307 2210",
    deca: "одличен", kuchinja: "одличен", vleche: false, izdrzhliv: false,
    hrana: "Мали порции.",
    beleshka: "Најмирното куче во Козле. Спие повеќе од што шета.",
  },
];

/* -------------------------------------------------------------
   ДЕМО-ОГЛАСИ
   Времињата се пресметуваат во однос на ДЕНЕС, за да не
   застарат. dNa = за колку дена, chas = час од денот.
   ------------------------------------------------------------- */
const SEED_OGLASI = [
  { tip: "grupna",       avtor: "u_ana",     kuche: null,     mesto: "gradski",    dNa: 0, chas: 18.5, mesta: 8, prijaveni: ["u_elena", "u_tamara", "u_stefan"],
    tekst: "Сабота вечер во паркот, како секоја недела. Кој сака нека дојде — со куче или без. Има и луѓе што само сакаат да прошетаат со нечие куче." },
  { tip: "grupna",       avtor: "u_darko",   kuche: null,     mesto: "vodno",      dNa: 1, chas: 9,    mesta: 10, prijaveni: ["u_marko", "u_nikola"],
    tekst: "Излегување на Средно Водно. Полесна патека, околу час и половина. Носете вода за кучињата, горе нема." },
  { tip: "proshetka",    avtor: "u_marko",   kuche: "d_rej",  mesto: "aerodrom",   dNa: 0, chas: 17,   mesta: 1, prijaveni: [],
    tekst: "Работам до 19. Реј е сам од 8 наутро. Ако некој може да го изведе околу 17 — ќе ми биде спас, а нему уште повеќе." },
  { tip: "zapoznavanje", avtor: "u_elena",   kuche: "d_luna", mesto: "zenaborec",  dNa: 1, chas: 11,   mesta: 1, prijaveni: [],
    tekst: "Луна е плашлива и сакам прво да се запознаете како треба. Ќе прошетаме заедно половина час, без брзање." },
  { tip: "druzenje",     avtor: "u_ivana",   kuche: "d_bela", mesto: "taftalidze", dNa: 2, chas: 18,   mesta: 3, prijaveni: ["u_filip"],
    tekst: "Бела сака друштво од свој ранг — мали кучиња. Големите ја плашат иако лае на нив." },
  { tip: "trchanje",     avtor: "u_darko",   kuche: "d_maks", mesto: "kej",        dNa: 2, chas: 7,    mesta: 1, prijaveni: [],
    tekst: "Макс може 8 километри без да трепне. Јас веќе не можам. Ако некој трча — вие двајца сте пар." },
  { tip: "proshetka",    avtor: "u_filip",   kuche: "d_ronka",mesto: "kapishtec",  dNa: 0, chas: 19,   mesta: 1, prijaveni: [],
    tekst: "Ронка е стара и бара бавна прошетка од 20-30 минути. Повеќе седење на клупа отколку одење, ако сме искрени." },
  { tip: "chuvanje",     avtor: "u_goran",   kuche: "d_tobi", mesto: "kozle",      dNa: 5, chas: 8,    mesta: 1, prijaveni: [],
    tekst: "Патувам по работа од 21-ви до 24-ти. Тоби не поднесува пансион — станува тажен и не јаде. Барам некој да остане со него." },
  { tip: "grupna",       avtor: "u_biljana", kuche: null,     mesto: "kozle",      dNa: 3, chas: 10,   mesta: 6, prijaveni: ["u_marija"],
    tekst: "Утринска прошетка за постари кучиња и постари луѓе. Бавно темпо, многу паузи, уште повеќе муабет." },
  { tip: "zapoznavanje", avtor: "u_nikola",  kuche: "d_mecho",mesto: "gradski",    dNa: 2, chas: 17.5, mesta: 1, prijaveni: [],
    tekst: "Мечо е 34 килограми љубов. Не влече, ама ако види друго куче се радува гласно. Дојди да се запознаете." },
  { tip: "druzenje",     avtor: "u_tamara",  kuche: "d_zara", mesto: "kej",        dNa: 1, chas: 19,   mesta: 2, prijaveni: [],
    tekst: "Зара има две години и енергија за четири. Бара куче што ќе издржи со неа." },
  { tip: "proshetka",    avtor: "u_biljana", kuche: "d_dina", mesto: "kozle",      dNa: 1, chas: 16,   mesta: 1, prijaveni: [],
    tekst: "Имам операција на колк следната недела. Дина не бара многу — 20 минути бавно одење и малку внимание." },
];

/* Одговори на сопственик кога ќе побараш средба (демо) */
const ODGOVORI_DA = [
  "Супер, се гледаме! Ако задоцниш јави ми.",
  "Одлично. Ќе бидам таму пет минути порано.",
  "Ти благодарам многу. Навистина ми значи.",
  "Прифатено. Пиши ми ако нешто се смени.",
  "Со задоволство. Ќе понесам вода и вреќички.",
];

const ODGOVORI_NE = [
  "Извини, некој друг ме контактираше пред тебе. Следен пат?",
  "Морам да го откажам, ми се смени распоредот. Извини навистина.",
];

/* -------------------------------------------------------------
   БЕЗБЕДНОСТ
   ------------------------------------------------------------- */
const PRAVILA = [
  { emo: "🤝", n: "Првата средба е секогаш заедно",
    t: "Никогаш не земај куче што не си го запознал со сопственикот присутен. Ова не е предлог — апликацијата не ти дозволува поинаку." },
  { emo: "📍", n: "Јавно место, секогаш",
    t: "Првите средби се во парк или на кеј. Никој не оди во ничиј стан додека не се знаете." },
  { emo: "📷", n: "Фото пред и по",
    t: "Кога го земаш кучето и кога го враќаш — сликај. Тоа ги штити и двајцата ако нешто тргне наопаку." },
  { emo: "🔗", n: "Кајшот не се пушта",
    t: "Освен ако сопственикот изрично не кажал дека смее, и само на ограден простор." },
  { emo: "🆘", n: "SOS копчето постои со причина",
    t: "Повреда, бегство, туѓо агресивно куче — притисни. Веднаш добиваш сопственик, ветеринар и итен број." },
  { emo: "🚫", n: "Не се разменуваат пари",
    t: "Шаро не е услуга. Ако некој бара плаќање, пријави го." },
  { emo: "👤", n: "Профил без фото не се прифаќа",
    t: "Ако не сакаат да ти го покажат лицето, не им го давај кучето." },
  { emo: "🗣️", n: "Кажи некому каде си",
    t: "Особено првите пати. Сподели ја средбата со пријател со едно копче." },
];

/* Правна забелешка — краткa и чесна */
const PRAVNO =
  "Шаро ги поврзува луѓето, но не е страна во договорот меѓу вас. " +
  "Одговорноста за кучето и за евентуална штета останува кај сопственикот и кај лицето " +
  "што го држи кучето во тој момент, според законот. Апликацијата не обезбедува " +
  "осигурување и не гарантира за корисниците. Верификацијата ја намалува, но не ја " +
  "отстранува ризиката — затоа правилата погоре не се украс.";

/* -------------------------------------------------------------
   Помошни
   ------------------------------------------------------------- */
function lugeById(id) { return LUGE.find((l) => l.id === id); }
function kucheById(id) { return KUCHINJA.find((k) => k.id === id); }
function mestoById(id) { return MESTA.find((m) => m.id === id); }

/* Гради оглас со реален timestamp во однос на денес */
function seedOglasi() {
  const out = [];
  SEED_OGLASI.forEach((o, i) => {
    const d = new Date();
    d.setDate(d.getDate() + o.dNa);
    d.setHours(Math.floor(o.chas), Math.round((o.chas % 1) * 60), 0, 0);
    /* ако е денешен оглас а часот веќе поминал, префрли го за утре */
    if (o.dNa === 0 && d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    out.push({
      id: "o" + i,
      tip: o.tip,
      avtor: o.avtor,
      kuche: o.kuche,
      mesto: o.mesto,
      kogaTS: d.getTime(),
      traenje: TIPOVI[o.tip].traenje,
      mesta: o.mesta,
      prijaveni: o.prijaveni.slice(),
      tekst: o.tekst,
      seed: true,
    });
  });
  return out.sort((a, b) => a.kogaTS - b.kogaTS);
}
