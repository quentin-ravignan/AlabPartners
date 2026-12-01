/* Cocolove — sponsor a dwarf coconut tree on a family farm in Barangay Nato,
   Esperanza, Agusan del Sur (Mindanao): 1.25 ha, 231 dwarf coconut trees.
   Prototype: adoption stored in this browser only; payment is simulated.
   Weather: Open-Meteo (free, no key) for Esperanza. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (x, v) => (window.LB_T ? window.LB_T(x, v) : x);
  const LOC = () => (window.LB_LOCALE ? window.LB_LOCALE() : "en-GB");
  const KEY = "love-coconut-tree";
  const FARM = { lat: 8.68, lon: 125.64, name: "Esperanza, Agusan del Sur", place: "Barangay Nato, Esperanza, Agusan del Sur", hectares: 1.25, trees: 231 };
  /* Date the 231 seedlings were planted on the farm ("YYYY-MM-DD"). While unknown,
     each sponsor's tree grows from the day it is adopted. */
  const PLANTED = null;
  const DAY = 864e5;
  const PLANS = { sprout: ["Little Sprout", 1, "dried coconut"], bunch: ["Happy Palm", 5, "dried coconut + coconut water"], family: ["Coconut Family", 10, "dried coconut, coconut water + coconut oil"] };

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const save = (t) => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} };
  let tree = load();
  let offset = 0; // time machine (days)
  let weather = null;

  /* ---------------- growth model ---------------- */
  const STAGES = [
    [0, "🌱", "Seedling planted", "Your dwarf coconut seedling is settling into the rich Agusan soil."],
    [60, "🌿", "New fronds", "Fresh green fronds unfold from the nut. Roots are spreading."],
    [240, "🪴", "Young palm", "The fronds split into feathery leaflets. Hello, little palm!"],
    [540, "🌴", "Trunk forming", "A short, sturdy trunk appears. Dwarf palms stay low and easy to harvest."],
    [900, "🌼", "First flowers", "The first flower spike opens — the bees are visiting!"],
    [1110, "🥥", "Buko season", "Young green coconuts are filling with sweet coconut water."],
    [1260, "🎉", "First harvest!", "The first mature coconuts are picked by hand."],
    [1290, "📦", "Coconut Box shipped", "Your Coconut Box is on its way. From now on, a harvest every 45 days, for decades!"],
  ];
  const HARVEST = 1260;
  const startOf = (t) => (PLANTED ? Date.parse(PLANTED) : t.adoptedAt);
  const ageOf = (t) => Math.max(0, Math.floor((Date.now() - startOf(t)) / DAY) + offset);
  const stageOf = (d) => { let i = 0; STAGES.forEach((s, k) => { if (d >= s[0]) i = k; }); return i; };
  const heightOf = (d) => Math.round(40 + 260 / (1 + Math.exp(-(Math.min(d, 1300) - 600) / 180)));  // cm, dwarf palm
  const leavesOf = (d) => Math.min(24, 3 + Math.floor(Math.min(d, 1100) / 50));  // fronds
  const fmt = (ts) => new Date(ts).toLocaleDateString(LOC(), { day: "numeric", month: "short", year: "numeric" });

  function season(date) {
    const m = date.getMonth() + 1;
    if (m >= 11 || m === 1) return 0; if (m <= 5) return 1; return 2;
  }
  /* Agusan del Sur: climate type II — no real dry season, heaviest rains Nov–Jan */
  const SEASONS = [["🌧️", "Peak rains", "Nov–Jan · wettest months (Amihan)"], ["🌤️", "Fair weather", "Feb–May · sunnier, with showers"], ["🌦️", "Habagat", "Jun–Oct · warm with showers"]];

  function mood(t) {
    const now = Date.now();
    const care = (t.cares || []).filter((c) => now - c < DAY).length;
    let m = 55 + care * 12;
    if (weather) {
      const temp = weather.current.temperature_2m, rain = weather.current.precipitation;
      if (temp >= 24 && temp <= 33) m += 10; if (temp > 35) m -= 10;
      if (rain > 0 && rain < 10) m += 8; if (weather.current.wind_speed_10m > 50) m -= 25;
    }
    return Math.max(5, Math.min(100, m));
  }

  /* ---------------- plant drawing ---------------- */
  function plantSVG(t, d) {
    const st = stageOf(d), n = leavesOf(d), md = mood(t);
    const night = isNight(), rainy = weather && weather.current.precipitation > 0;
    const cx = 200, base = 330;
    const trunkH = d < 540 ? 0 : Math.min(110, ((d - 540) / 760) * 110);
    const crownY = base - 26 - trunkH;
    const span = 55 + Math.min(1, d / 900) * 95;
    const qp = (x0, y0, x1, y1, x2, y2, u) => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * x1 + u * u * x2, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * y1 + u * u * y2];
    const k = Math.min(n, 14);
    let fronds = "";
    for (let i = 0; i < k; i++) {
      const a = -Math.PI * (0.06 + 0.88 * (k > 1 ? i / (k - 1) : 0.5));
      const len = span * (0.72 + ((i * 7) % 4) / 10);
      const ex = cx + Math.cos(a) * len, ey = crownY + Math.sin(a) * len * 0.7 + len * 0.38;
      const mx = cx + Math.cos(a) * len * 0.5, my = crownY + Math.sin(a) * len * 0.7 - 10;
      let leafs = "";
      if (st >= 2) {
        for (let u = 0.16; u < 0.96; u += 0.075) {
          const [px, py] = qp(cx, crownY, mx, my, ex, ey, u), L = 15 * (1 - u * 0.45);
          leafs += `M${px.toFixed(1)} ${py.toFixed(1)}l${(-L * 0.45).toFixed(1)} ${L.toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}l${(L * 0.45).toFixed(1)} ${L.toFixed(1)}`;
        }
        leafs = `<path d="${leafs}" stroke="${i % 2 ? "#4caf50" : "#3c9a45"}" stroke-width="3" stroke-linecap="round"/>`;
      } else {
        leafs = `<path d="M${cx} ${crownY} Q${mx} ${my - 12} ${ex} ${ey} Q${mx + 6} ${my + 10} ${cx} ${crownY}z" fill="${i % 2 ? "#4caf50" : "#3c9a45"}"/>`;
      }
      fronds += `<g class="lf" style="animation-delay:${-i * 0.35}s;transform-origin:${cx}px ${crownY}px">${leafs}<path d="M${cx} ${crownY} Q${mx} ${my} ${ex} ${ey}" fill="none" stroke="#2b7a36" stroke-width="3" stroke-linecap="round"/></g>`;
    }
    let trunk = "";
    if (trunkH > 0) {
      trunk = `<path d="M${cx - 13} ${base} Q${cx - 6} ${base - trunkH / 2} ${cx - 9} ${crownY + 6} L${cx + 9} ${crownY + 6} Q${cx + 8} ${base - trunkH / 2} ${cx + 13} ${base}z" fill="#9a7148" stroke="#6b4a24" stroke-width="2"/>`;
      for (let y = base - 10; y > crownY + 12; y -= 11) trunk += `<path d="M${cx - 11} ${y} q11 5 22 0" stroke="#6b4a24" stroke-width="1.6" fill="none"/>`;
    }
    const nut = d < 540 ? `<ellipse cx="${cx}" cy="${base - 12}" rx="24" ry="17" fill="#8a5a2b" stroke="#5c3a17" stroke-width="2"/><path d="M${cx - 14} ${base - 18} q14 -8 28 0" stroke="#5c3a17" stroke-width="2" fill="none"/>` : "";
    let fruit = "";
    if (st >= 4) fruit += `<path d="M${cx - 4} ${crownY + 8} q-26 10 -34 34" stroke="#e8d9a0" stroke-width="6" stroke-linecap="round" fill="none"/>` + [0, 1, 2, 3].map((j) => `<circle cx="${cx - 18 - j * 4}" cy="${crownY + 18 + j * 6}" r="2.6" fill="#fff6c9"/>`).join("");
    if (st >= 5) {
      const big = st >= 6 ? 11 : 8, col = st >= 6 ? "#7fa83a" : "#9cc94d";
      fruit += [[-12, 14], [10, 15], [-2, 22], [16, 6], [-18, 4], [4, 8]].map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${crownY + dy}" r="${big}" fill="${col}" stroke="#55772a" stroke-width="1.5"/>`).join("");
    }
    if (st === 7) fruit += `<text x="300" y="300" font-size="40">📦</text>`;
    const eye = md > 40 ? `<circle r="5" fill="#173b3a"/><circle r="1.8" cx="1.5" cy="-1.5" fill="#fff"/>` : `<path d="M-5 0h10" stroke="#173b3a" stroke-width="3" stroke-linecap="round"/>`;
    const fy2 = trunkH > 40 ? base - trunkH / 2 - 8 : base - 16;
    const mouth = md > 70 ? `<path d="M-8 0 q8 9 16 0" stroke="#173b3a" stroke-width="3" fill="#ff7a59" stroke-linecap="round"/>` : md > 40 ? `<path d="M-6 2 q6 5 12 0" stroke="#173b3a" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M-6 4 q6 -5 12 0" stroke="#173b3a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const sky = night ? "#22305a" : rainy ? "#b9c9cf" : "#bfeef0";
    let fx = "";
    if (rainy) for (let i = 0; i < 26; i++) fx += `<line class="drop" x1="${(i * 53) % 400}" y1="${(i * 37) % 300}" x2="${(i * 53) % 400 - 4}" y2="${(i * 37) % 300 + 12}" stroke="#5aa9c9" stroke-width="2" style="animation-delay:${-i * .07}s"/>`;
    else if (!night) fx = `<circle cx="340" cy="60" r="28" fill="#ffd23f"/><g stroke="#ffd23f" stroke-width="4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${340 + 36 * Math.cos(a * Math.PI / 180)}" y1="${60 + 36 * Math.sin(a * Math.PI / 180)}" x2="${340 + 46 * Math.cos(a * Math.PI / 180)}" y2="${60 + 46 * Math.sin(a * Math.PI / 180)}"/>`).join("")}</g>`;
    else fx = `<circle cx="330" cy="60" r="20" fill="#fff6c9"/><circle cx="340" cy="54" r="18" fill="${sky}"/>` + [[40, 40], [90, 80], [160, 30], [250, 70], [370, 120], [60, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join("");
    return `<svg viewBox="0 0 400 400" aria-label="${esc(t.name)}, ${T(STAGES[st][2])}">
      <style>.lf{animation:lf 4s ease-in-out infinite}@keyframes lf{50%{transform:rotate(3deg)}}.drop{animation:dr .7s linear infinite}@keyframes dr{to{transform:translate(-8px,60px)}}.bob{animation:bob 2.4s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-3px)}}</style>
      <rect width="400" height="400" fill="${sky}"/>${fx}
      <ellipse cx="200" cy="380" rx="260" ry="70" fill="${night ? "#2f5d3a" : "#8fd16a"}"/><ellipse cx="200" cy="335" rx="62" ry="12" fill="#6b4f1d" opacity=".55"/>
      ${nut}${trunk}${fronds}${fruit}
      <g class="bob"><g transform="translate(${cx - 7} ${fy2})">${eye}</g><g transform="translate(${cx + 7} ${fy2})">${eye}</g><g transform="translate(${cx} ${fy2 + 11})">${mouth}</g>
      ${md > 70 ? `<circle cx="${cx - 14}" cy="${fy2 + 7}" r="4" fill="#ff9eb5" opacity=".8"/><circle cx="${cx + 14}" cy="${fy2 + 7}" r="4" fill="#ff9eb5" opacity=".8"/>` : ""}</g>
      <g transform="translate(${cx - 30} 345)"><rect width="60" height="20" rx="4" fill="#c98b45"/><text x="30" y="14" font-size="11" text-anchor="middle" fill="#fff" font-family="Fredoka">${esc(t.name.slice(0, 10))}</text></g>
    </svg>`;
  }

  function isNight() {
    const h = +new Date().toLocaleString("en-US", { timeZone: "Asia/Manila", hour: "numeric", hour12: false }) % 24;
    return h < 6 || h >= 18;
  }

  /* ---------------- tree panel ---------------- */
  function renderTree() {
    const root = $("#treeApp");
    if (!tree) {
      root.innerHTML = `<div class="panel empty-tree"><div style="font-size:5rem">🌱</div><h3 style="font-size:1.6rem">${T("No coconut tree yet")}</h3><p>${T("Adopt one and it will live right here.")}</p><button class="btn" data-plan="bunch">${T("Adopt my coconut tree")}</button> <button class="btn white" id="peek">${T("Peek at a demo tree")}</button></div>`;
      $("[data-plan]", root).addEventListener("click", () => adopt("bunch"));
      $("#peek").addEventListener("click", () => { tree = { name: "Niyog", plan: "bunch", sponsor: "Demo", adoptedAt: Date.now() - 950 * DAY, plot: "#23", cares: [], demo: true }; renderTree(); });
      return;
    }
    const d = ageOf(tree), st = stageOf(d), s = STAGES[st], md = mood(tree);
    const harvest = startOf(tree) + HARVEST * DAY, ship = startOf(tree) + 1290 * DAY;
    const curS = season(new Date(Date.now() + offset * DAY));
    const caresToday = (tree.cares || []).filter((c) => Date.now() - c < DAY).length;
    root.innerHTML = `<div class="tama">
      <div><div class="device"><div class="name">${esc(tree.name)}</div><div class="screen" id="screen">${plantSVG(tree, d)}</div>
        <div class="btns"><button data-care="rain" title="${T("Do a rain dance")}" aria-label="${T("Do a rain dance")}">💧</button><button data-care="sing" title="${T("Sing a song")}" aria-label="${T("Sing a song")}">🎵</button><button data-care="love" title="${T("Send love")}" aria-label="${T("Send love")}">❤️</button></div>
        <p style="text-align:center;margin:10px 0 0;color:#6b4f1d;font-weight:600">${caresToday >= 3 ? T("So much love today! Come back tomorrow 💛") : T(3 - caresToday > 1 ? "{n} cuddles left today" : "{n} cuddle left today", { n: 3 - caresToday })}</p></div></div>
      <div><div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><div class="stage-title">${s[1]} ${T(s[2])}</div><p style="margin:4px 0">${T(s[3])}</p></div>
        <div style="text-align:right;font-size:.9rem;color:#6d8b89">${T("Dwarf coconut")} · ${T("Tree {n} of {t}", { n: esc(String(tree.plot).replace(/^.*?(#?\d+).*$/, "$1").replace(/^(\d)/, "#$1")), t: FARM.trees })}<br>${esc(PLANS[tree.plan]?.[0] || "")}${tree.demo ? " · " + T("demo") : ""}</div></div>
        <div class="meter"><label><span>${T("Road to harvest")}</span><span>${Math.min(100, Math.round(d / HARVEST * 100))}%</span></label><div class="track"><div class="fill" style="width:${Math.min(100, d / HARVEST * 100)}%"></div></div></div>
        <div class="meter"><label><span>${T("Happiness")}</span><span>${md}%</span></label><div class="track"><div class="fill" style="width:${md}%;background:linear-gradient(90deg,#ff9eb5,#ff7a59)"></div></div></div>
        <div class="stats"><div class="stat"><b>${d}</b><span>${T("days old")}</span></div><div class="stat"><b>${(heightOf(d) / 100).toFixed(1)} m</b><span>${T("height")}</span></div><div class="stat"><b>${leavesOf(d)}</b><span>${T("fronds")}</span></div></div>
        <div class="timemachine"><span>${T("⏳ Time machine")}</span><input type="range" min="0" max="1500" value="${d}" id="tm" aria-label="Preview another day"><button class="btn sm white" id="tmr">${T("Today")}</button></div></div>
      <div class="panel"><h3>${T("Journey")}</h3><ul class="timeline">${STAGES.map((x, k) => `<li class="${k < st ? "done" : k === st ? "now" : ""}"><span>${x[1]}</span><span>${T(x[2])}</span><span>${fmt(startOf(tree) + x[0] * DAY)}</span></li>`).join("")}</ul>
        <p style="margin:12px 0 0">${T("📦 Your Coconut Box ({q}): first harvest around {h}, shipped around {s}. After that, your palm gives coconuts every 45 days for decades.", { q: T(PLANS[tree.plan]?.[2] || ""), h: `<b>${fmt(harvest)}</b>`, s: `<b>${fmt(ship)}</b>` })}</p></div>
      <div class="panel"><h3>${T("Season on the farm")}</h3><div class="seasons">${SEASONS.map((x, k) => `<div class="season ${k === curS ? "on" : ""}"><b>${x[0]}</b>${T(x[1])}<br><span style="color:#6d8b89">${T(x[2])}</span></div>`).join("")}</div></div>
      <div class="panel"><h3>${T("Weather in {p}", { p: FARM.name })}</h3><div id="wx">${T("Loading the farm's weather…")}</div></div>
      <p style="text-align:center;font-size:.9rem"><button class="btn sm white" id="rename">${T("Rename")}</button> <button class="btn sm white" id="release">${tree.demo ? T("Close demo") : T("Start over")}</button></p></div></div>`;
    $$("[data-care]", root).forEach((b) => { b.disabled = caresToday >= 3; b.addEventListener("click", () => care(b.dataset.care)); });
    $("#tm").addEventListener("input", (e) => { offset += +e.target.value - ageOf(tree); renderTree(); });
    $("#tmr").addEventListener("click", () => { offset = 0; renderTree(); });
    $("#rename").addEventListener("click", () => { const n = prompt(T("New name for your coconut tree:"), tree.name); if (n && n.trim()) { tree.name = n.trim().slice(0, 24); if (!tree.demo) save(tree); renderTree(); } });
    $("#release").addEventListener("click", () => { if (tree.demo || confirm(T("Remove this tree from this browser?"))) { if (!tree.demo) localStorage.removeItem(KEY); tree = load(); offset = 0; renderTree(); } });
    renderWeather();
  }

  function care(kind) {
    tree.cares = (tree.cares || []).filter((c) => Date.now() - c < DAY).concat(Date.now());
    if (!tree.demo) save(tree);
    const msg = { rain: "Ahh, refreshing! 💧", sing: "Coco-co-conut! 🎶", love: "Love you too! 💛" }[kind];
    renderTree();
    const b = document.createElement("div"); b.className = "bubble"; b.textContent = T(msg); $("#screen").appendChild(b);
    setTimeout(() => b.remove(), 1800);
  }

  /* ---------------- weather ---------------- */
  const WMO = (c) => c === 0 ? ["☀️", "Clear sky"] : c <= 2 ? ["🌤️", "Partly cloudy"] : c === 3 ? ["☁️", "Overcast"] : c <= 48 ? ["🌫️", "Fog"] : c <= 57 ? ["🌦️", "Drizzle"] : c <= 67 ? ["🌧️", "Rain"] : c <= 82 ? ["🌧️", "Rain showers"] : ["⛈️", "Thunderstorm"];
  async function getWeather() {
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${FARM.lat}&longitude=${FARM.lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FManila&forecast_days=5`;
      weather = await (await fetch(u)).json();
      if (!weather.current) throw 0;
    } catch (e) { weather = null; }
    renderWeather(); if (tree) { const sc = $("#screen"); if (sc) sc.innerHTML = plantSVG(tree, ageOf(tree)); }
  }
  function renderWeather() {
    const el = $("#wx"); if (!el) return;
    if (!weather) { el.textContent = T("Weather unavailable right now — it's probably warm and sunny 🌞"); return; }
    const c = weather.current, [ic, label] = WMO(c.weather_code), dd = weather.daily;
    const tip = T(c.precipitation > 0 ? "Rain today — your tree is drinking happily." : c.temperature_2m > 33 ? "Hot day! The farmers mulch the soil to keep it cool." : "Nice growing weather.");
    el.innerHTML = `<div class="weather"><span class="big">${ic}</span><div><b style="font-size:1.6rem">${Math.round(c.temperature_2m)}°C</b> · ${T(label)}<br><span style="color:#6d8b89">💧 ${c.relative_humidity_2m}% ${T("humidity")} · 🌬 ${Math.round(c.wind_speed_10m)} km/h · ☔ ${c.precipitation} mm</span></div></div>
      <p style="margin:8px 0 0">${tip}</p><div class="forecast">${dd.time.map((t, i) => `<div>${new Date(t).toLocaleDateString(LOC(), { weekday: "short" })}<br><span style="font-size:1.3rem">${WMO(dd.weather_code[i])[0]}</span><br>${Math.round(dd.temperature_2m_max[i])}° / ${Math.round(dd.temperature_2m_min[i])}°</div>`).join("")}</div>`;
  }

  /* ---------------- adoption (simulated payment) ---------------- */
  function adopt(plan) {
    const m = $("#modal");
    $("#modalBody").innerHTML = `<h2>${T("Adopt a")} <span class="script" style="color:var(--coral)">${T("coconut tree")}</span></h2>
      <form id="af"><div class="field">${T("Name your tree")}<input name="name" required maxlength="24" placeholder="${T("e.g. Niyog, Sunny, Lola Coco")}"></div>
      <div class="field">${T("Plan")}<div class="choices">${Object.entries(PLANS).map(([k, p]) => `<label><input type="radio" name="plan" value="${k}"${k === plan ? " checked" : ""}><span>${p[0]}<br><b>$${p[1]}</b>${T("/mo")}</span></label>`).join("")}</div></div>
      <div class="field">${T("Your first name")}<input name="sponsor" maxlength="30" placeholder="${T("So the farmers know who to wave at")}"></div>
      <div class="demo-note">${T("🧪 Prototype: no payment is taken. Your tree is saved in this browser only.")}</div>
      <button class="btn" type="submit" style="width:100%;justify-content:center">${T("Adopt & plant my tree 🌱")}</button></form>`;
    m.hidden = false;
    const close = () => { m.hidden = true; };
    m.onclick = (e) => { if (e.target === m || e.target.classList.contains("modal-x")) close(); };
    $("#af").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      tree = { name: f.name.trim(), plan: f.plan, sponsor: f.sponsor.trim(), adoptedAt: Date.now(), plot: "#" + (1 + Math.floor(Math.random() * FARM.trees)), cares: [] };
      save(tree); offset = 0; close(); renderTree(); confetti();
      $("#tree").scrollIntoView({ behavior: "smooth" });
    });
    setTimeout(() => $("#af [name=name]").focus(), 50);
  }
  function confetti() {
    for (let i = 0; i < 28; i++) {
      const c = document.createElement("div"); c.className = "confetti"; c.textContent = ["🥥", "🌴", "🌺", "💛", "🌱"][i % 5];
      c.style.left = Math.random() * 100 + "vw"; c.style.animationDuration = 2 + Math.random() * 2.5 + "s"; c.style.animationDelay = Math.random() * .6 + "s";
      document.body.appendChild(c); setTimeout(() => c.remove(), 5500);
    }
  }
  $$("[data-plan]").forEach((b) => b.addEventListener("click", () => adopt(b.dataset.plan)));

  /* ---------------- live cam (canvas scene) ---------------- */
  const cv = $("#camCanvas"), ctx = cv.getContext("2d"), W = cv.width, Hh = cv.height;
  /* real footage under a transparent overlay; if the video cannot play, the drawn scene is used */
  const vid = $("#camVideo");
  let videoOk = false;
  if (vid) {
    vid.addEventListener("playing", () => { videoOk = true; cv.parentElement.classList.add("has-video"); });
    vid.addEventListener("error", () => { videoOk = false; cv.parentElement.classList.remove("has-video"); }, true);
    vid.play?.().catch(() => {});
  }
  let camMode = "day"; /* sunny by default; Live follows the real weather */
  const camBox = cv.parentElement;
  $$("#camBtns button").forEach((b) => b.addEventListener("click", () => { camMode = b.dataset.cam; camBox.classList.toggle("sunny", camMode === "day"); $$("#camBtns button").forEach((x) => x.classList.toggle("on", x === b)); }));
  const rnd = (i) => { const x = Math.sin(i * 999.13) * 43758.5453; return x - Math.floor(x); };
  const manilaHour = () => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }).formatToParts(new Date()); const g = (t) => +p.find((x) => x.type === t).value; return (g("hour") % 24) + g("minute") / 60 + g("second") / 3600; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c1, c2, t) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(",")})`;
  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: rnd(i) * W, y: 60 + rnd(i + 9) * 160, s: 0.6 + rnd(i + 3) * 0.9, v: 4 + rnd(i + 5) * 8 }));
  const drops = Array.from({ length: 260 }, (_, i) => ({ x: rnd(i + 50) * W, y: rnd(i + 80) * Hh, v: 900 + rnd(i) * 500 }));
  const rows = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 9 + r * 2; k++) rows.push({ r, x: (k + (r % 2) * .5) / (8 + r * 2) * W * 1.1 - 40 + rnd(r * 50 + k) * 30, s: .45 + r * .22, ph: rnd(r * 9 + k) * 6 });
  const noise = document.createElement("canvas"); noise.width = 256; noise.height = 256;
  { const n = noise.getContext("2d"), im = n.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 18; } n.putImageData(im, 0, 0); }

  function palm(x, base, h, sway, dark) {
    ctx.strokeStyle = dark ? "#1d1a14" : "#6b4a24"; ctx.lineWidth = 12; ctx.lineCap = "round";
    const tx = x + 40 + sway * 10, ty = base - h;
    ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + 10, base - h * .5, tx, ty); ctx.stroke();
    ctx.fillStyle = dark ? "#10261a" : "#2f7d3a";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + sway * .25, len = 120 + (i % 3) * 20;
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .45 + 30;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - 40, ex, ey); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - 18, tx, ty); ctx.fill();
    }
    if (!dark) { ctx.fillStyle = "#6a4a1c"; [[-8, 10], [8, 12], [0, 18]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(tx + dx, ty + dy, 9, 0, 7); ctx.fill(); }); }
  }
  function coco(x, base, s, t, ph, dark, rainy) {
    const h = 60 * s, cx = x + 4 * s, cy = base - h;
    ctx.strokeStyle = dark ? "#1d1a14" : "#7a5a33"; ctx.lineWidth = 11 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(cx, cy); ctx.stroke();
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI * (0.04 + 0.92 * i / 10) + Math.sin(t * (rainy ? 2.4 : 1.2) + ph + i) * (rainy ? 0.08 : 0.035), len = (95 + (i % 3) * 18) * s;
      const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len * 0.7 + len * 0.36, mx = cx + Math.cos(a) * len * 0.5, my = cy + Math.sin(a) * len * 0.7 - 8 * s;
      ctx.strokeStyle = dark ? "#10261a" : i % 2 ? "#3f8f3a" : "#2f7d3a"; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      ctx.lineWidth = 1.7 * s; ctx.beginPath();
      for (let u = 0.18; u < 0.96; u += 0.09) {
        const px = (1 - u) ** 2 * cx + 2 * (1 - u) * u * mx + u * u * ex, py = (1 - u) ** 2 * cy + 2 * (1 - u) * u * my + u * u * ey, L = 17 * s * (1 - u * 0.4);
        ctx.moveTo(px, py); ctx.lineTo(px - L * 0.45, py + L); ctx.moveTo(px, py); ctx.lineTo(px + L * 0.45, py + L);
      }
      ctx.stroke();
    }
    if (!dark && ph > 2) { ctx.fillStyle = "#8fb846"; [[-8, 7], [7, 9], [-1, 15], [12, 2]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, 7 * s, 0, 7); ctx.fill(); }); }
  }
  function draw(ts) {
    const t = ts / 1000;
    let hr = manilaHour(), rainy = !!(weather && weather.current.precipitation > 0);
    if (camMode === "day") { hr = 11; rainy = false; } else if (camMode === "rain") { hr = 15; rainy = true; } else if (camMode === "night") { hr = 23; rainy = false; }
    const sunUp = hr >= 6 && hr <= 18, dayT = sunUp ? Math.sin(((hr - 6) / 12) * Math.PI) : 0;
    const dusk = sunUp ? Math.max(0, 1 - dayT * 3) : 0, dark = !sunUp;
    if (videoOk) {
      ctx.clearRect(0, 0, W, Hh);
      if (dusk > 0.15 && !dark) { ctx.fillStyle = `rgba(255,120,60,${(dusk * 0.28).toFixed(2)})`; ctx.fillRect(0, 0, W, Hh); }
      if (rainy) { ctx.fillStyle = "rgba(70,90,105,.28)"; ctx.fillRect(0, 0, W, Hh); }
    }
    if (!videoOk) {
    // sky
    const g = ctx.createLinearGradient(0, 0, 0, Hh * .6);
    if (dark) { g.addColorStop(0, "#0b1430"); g.addColorStop(1, "#1d2c55"); }
    else { const top = rainy ? [120, 135, 145] : [70, 160, 225], bot = rainy ? [170, 180, 185] : [180, 230, 245], dt = [255, 140, 90];
      g.addColorStop(0, mix(top, [60, 70, 140], dusk * .6)); g.addColorStop(1, mix(bot, dt, dusk)); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    if (dark) { for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${.4 + .5 * Math.abs(Math.sin(t + i))})`; ctx.fillRect(rnd(i) * W, rnd(i + 7) * Hh * .45, 2, 2); }
      ctx.fillStyle = "#fff6c9"; ctx.beginPath(); ctx.arc(W * .8, 110, 34, 0, 7); ctx.fill(); }
    else if (!rainy) { const sx = W * ((hr - 6) / 12), sy = Hh * .55 - dayT * Hh * .45; ctx.fillStyle = dusk > .3 ? "#ffb347" : "#fff3b0"; ctx.shadowColor = "#ffd23f"; ctx.shadowBlur = 60; ctx.beginPath(); ctx.arc(sx, sy, 38, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    // clouds
    clouds.forEach((c) => { const x = ((c.x + t * c.v) % (W + 300)) - 150; ctx.fillStyle = dark ? "rgba(40,50,80,.7)" : rainy ? "rgba(110,120,128,.9)" : "rgba(255,255,255,.85)";
      [[0, 0, 40], [35, -15, 48], [75, 0, 38], [40, 12, 40]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx * c.s, c.y + dy * c.s, r * c.s * (rainy ? 1.4 : 1), 0, 7); ctx.fill(); }); });
    // mountains
    [[Hh * .46, dark ? "#16233a" : rainy ? "#7f9a9c" : "#7fb3a8", 0.004, 70], [Hh * .52, dark ? "#132033" : rainy ? "#6a8c84" : "#5f9c7e", 0.007, 50]].forEach(([y, col, f, a]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, Hh); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y - Math.sin(x * f + 1) * a - Math.sin(x * f * 2.3) * a * .4); ctx.lineTo(W, Hh); ctx.fill(); });
    // river (Agusan basin) + grass bank
    ctx.fillStyle = dark ? "#0f2440" : rainy ? "#6d8a86" : "#5aa0a0"; ctx.fillRect(0, Hh * .56, W, Hh * .06);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, Hh * .57 + i * 7 + Math.sin(x * .02 + t * 1.5 + i) * 2); ctx.stroke(); }
    ctx.fillStyle = dark ? "#22301f" : "#5d9648"; ctx.fillRect(0, Hh * .62, W, Hh * .03);
    palm(W * .08, Hh * .66, 260, Math.sin(t * .9), dark); palm(W * .88, Hh * .66, 300, Math.sin(t * .8 + 1), dark); palm(W * .72, Hh * .66, 220, Math.sin(t + 2), dark);
    // field
    ctx.fillStyle = dark ? "#1b2c1d" : rainy ? "#4f7a3e" : "#6aa84f"; ctx.fillRect(0, Hh * .64, W, Hh * .36);
    rows.forEach((b) => coco(b.x, Hh * (.68 + b.r * .09), b.s, t, b.ph, dark, rainy));
    // farmer crossing every 45 s
    const cyc = (t % 45) / 45;
    if (!dark && cyc < .6) { const fx = -60 + (W + 120) * (cyc / .6), fy = Hh * .86, step = Math.sin(t * 6) * 6;
      ctx.fillStyle = "#2f3a4a"; ctx.fillRect(fx - 6, fy - 50, 12, 32); ctx.strokeStyle = "#2f3a4a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx, fy - 20); ctx.lineTo(fx - step, fy); ctx.moveTo(fx, fy - 20); ctx.lineTo(fx + step, fy); ctx.stroke();
      ctx.fillStyle = "#c98b45"; ctx.beginPath(); ctx.arc(fx, fy - 58, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#d9b26a"; ctx.beginPath(); ctx.moveTo(fx - 22, fy - 58); ctx.lineTo(fx, fy - 74); ctx.lineTo(fx + 22, fy - 58); ctx.fill(); }
    // birds
    if (!dark && !rainy) { ctx.strokeStyle = "#233"; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const bx = ((t * 40 + i * 70) % (W + 200)) - 100, by = 140 + i * 18 + Math.sin(t * 2 + i) * 8, w = Math.sin(t * 8 + i) * 6;
      ctx.beginPath(); ctx.moveTo(bx - 10, by - w); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by); ctx.quadraticCurveTo(bx + 4, by - 6, bx + 10, by - w); ctx.stroke(); } }
    }
    // rain
    if (rainy) { ctx.strokeStyle = "rgba(200,220,235,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); drops.forEach((d) => { const y = (d.y + t * d.v) % Hh, x = (d.x - t * 60) % W; ctx.moveTo((x + W) % W, y); ctx.lineTo((x + W) % W - 4, y + 18); }); ctx.stroke(); ctx.fillStyle = "rgba(90,110,120,.15)"; ctx.fillRect(0, 0, W, Hh); }
    if (dark) { ctx.fillStyle = videoOk ? "rgba(6,14,40,.72)" : "rgba(10,30,60,.25)"; ctx.fillRect(0, 0, W, Hh);
      if (videoOk) for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(t + i))})`; ctx.fillRect(rnd(i) * W, rnd(i + 7) * Hh * .3, 2, 2); } }
    // camera overlay
    ctx.drawImage(noise, (t * 97) % 256 - 256, (t * 53) % 256 - 256, W + 512, Hh + 512);
    const vg = ctx.createRadialGradient(W / 2, Hh / 2, Hh * .4, W / 2, Hh / 2, Hh * .95); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, Hh);
    ctx.font = "600 26px Fredoka, sans-serif"; ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(24, 24, 220, 44); ctx.fillRect(W - 360, Hh - 66, 336, 44);
    if (Math.floor(t * 1.2) % 2) { ctx.fillStyle = "#ff3b30"; ctx.beginPath(); ctx.arc(48, 46, 9, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#fff"; ctx.fillText(camMode === "live" ? "LIVE · CAM 02" : "REPLAY · CAM 02", 66, 55);
    const now = new Date().toLocaleString("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const temp = weather ? ` · ${Math.round(weather.current.temperature_2m)}°C` : "";
    ctx.fillText(`${camMode === "live" ? now : String(Math.floor(hr)).padStart(2, "0") + ":00:00"} PHT${temp}`, W - 344, Hh - 35);
    ctx.font = "500 16px Fredoka, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillText(T("demo feed"), 28, Hh - 28);
    requestAnimationFrame(draw);
  }

  window.LB_rerender = () => { renderTree(); };
  renderTree();
  getWeather();
  requestAnimationFrame(draw);
  /* satellite map: the Philippines, with a dot on the farm (Esri World Imagery tiles via Leaflet) */
  (function farmMap() {
    const el = $("#farmMap");
    if (!el || !window.L) return;
    const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25, attributionControl: true });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 17, attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
    }).addTo(map);
    map.fitBounds([[4.6, 116.9], [20.9, 126.8]]);
    const icon = L.divIcon({ className: "", html: '<div class="farm-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
    L.marker([FARM.lat, FARM.lon], { icon, title: "Cocolove farm" }).addTo(map)
      .bindTooltip("🌴 <span>" + T("Cocolove farm") + "</span>", { permanent: true, direction: "left", offset: [-12, 0], className: "farm-label" });
    map.on("click", () => map.scrollWheelZoom.enable());
  })();

  setInterval(() => { if (tree && $("#screen") && !document.hidden) $("#screen").innerHTML = plantSVG(tree, ageOf(tree)); }, 60000);
})();
