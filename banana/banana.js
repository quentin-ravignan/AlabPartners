/* Love Banana — prototype. Adoption stored in this browser only; payment is simulated.
   Weather: Open-Meteo (free, no key) for the farm in Davao del Norte. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "love-banana-tree";
  const FARM = { lat: 7.45, lon: 125.8, name: "Davao del Norte" };
  const DAY = 864e5;
  const PLANS = { sprout: ["Little Sprout", 3, "250 g"], bunch: ["Happy Bunch", 5, "1 kg"], family: ["Banana Family", 9, "3 kg"] };
  const VARIETIES = { saba: ["Saba", "the cooking banana, perfect for sweet dried slices"], lakatan: ["Lakatan", "golden, fragrant, the Filipino favourite"], latundan: ["Latundan", "small, sweet and a little tangy"] };

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const save = (t) => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} };
  let tree = load();
  let offset = 0; // time machine (days)
  let weather = null;

  /* ---------------- growth model ---------------- */
  const STAGES = [
    [0, "🌱", "Sucker planted", "Your baby banana is settling into the warm soil."],
    [15, "🌿", "Sprouting", "The first rolled leaves unfurl — hello world!"],
    [60, "🪴", "Growing tall", "A new leaf every week or so. The stem is getting chunky."],
    [180, "💜", "Flowering", "The purple banana heart appears at the top!"],
    [240, "🍏", "Bunch filling", "Little green hands of bananas are getting plump."],
    [330, "🍌", "Harvest!", "The bunch is ready. The farmers cut it with care."],
    [345, "☀️", "Sun-drying & packing", "Slices dry slowly in the sun, then into your box."],
    [366, "📦", "Shipped!", "Your dried bananas are on their way. A new sucker grows."],
  ];
  const ageOf = (t) => Math.max(0, Math.floor((Date.now() - t.adoptedAt) / DAY) + offset);
  const stageOf = (d) => { let i = 0; STAGES.forEach((s, k) => { if (d >= s[0]) i = k; }); return i; };
  const heightOf = (d) => Math.round(30 + 370 / (1 + Math.exp(-(Math.min(d, 260) - 120) / 35)));
  const leavesOf = (d) => Math.min(12, 2 + Math.floor(Math.min(d, 240) / 22));
  const fmt = (ts) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function season(date) {
    const m = date.getMonth() + 1;
    if (m === 12 || m <= 2) return 0; if (m <= 5) return 1; if (m <= 10) return 2; return 3;
  }
  const SEASONS = [["🌬️", "Amihan", "Dec–Feb · cool & dry"], ["🔆", "Tag-init", "Mar–May · hot & dry"], ["🌧️", "Habagat", "Jun–Oct · monsoon rains"], ["🌦️", "Late rains", "Nov · rains ease"]];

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
    const st = stageOf(d), h = heightOf(d), n = leavesOf(d), md = mood(t);
    const night = isNight();
    const H = 40 + (h / 400) * 190;           // stem px
    const base = 330, top = base - H, cx = 200;
    const rainy = weather && weather.current.precipitation > 0;
    let leaves = "";
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, ang = side * (25 + (i * 37) % 50), len = 40 + Math.min(H * .7, 110) * (0.6 + ((i * 13) % 5) / 10);
      const y = top + (i % 3) * 6;
      leaves += `<g transform="rotate(${ang} ${cx} ${y})"><g class="lf" style="animation-delay:${-i * .4}s;transform-origin:${cx}px ${y}px"><path d="M${cx} ${y} q${side * 4} ${-len * .5} 0 ${-len} q${-side * 26} ${len * .45} 0 ${len}z" fill="${i % 2 ? "#4caf50" : "#3c9a45"}" stroke="#2b7a36" stroke-width="1.5"/>
        <line x1="${cx}" y1="${y}" x2="${cx}" y2="${y - len}" stroke="#2b7a36" stroke-width="1.5"/></g></g>`;
    }
    let fruit = "";
    if (st >= 3 && st <= 5) {
      const fy = top + 22, col = st === 5 ? "#ffd23f" : "#8bc34a";
      fruit += `<path d="M${cx + 6} ${top + 4} q30 10 28 40" stroke="#5d7b2f" stroke-width="4" fill="none"/>`;
      if (st >= 4) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) fruit += `<path d="M${cx + 20 + k * 6} ${fy + r * 12} q10 -6 14 -18" stroke="${col}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
      fruit += `<ellipse cx="${cx + 34}" cy="${fy + (st >= 4 ? 56 : 30)}" rx="9" ry="15" fill="#7b2d5b"/>`;
    }
    if (st === 6) fruit = `<g transform="translate(280 240)"><rect width="60" height="40" rx="6" fill="#c98b45"/><text x="30" y="27" font-size="20" text-anchor="middle">🍌</text></g>`;
    if (st === 7) fruit = `<text x="300" y="260" font-size="40">📦</text>`;
    const eye = md > 40 ? `<circle r="5" fill="#173b3a"/><circle r="1.8" cx="1.5" cy="-1.5" fill="#fff"/>` : `<path d="M-5 0h10" stroke="#173b3a" stroke-width="3" stroke-linecap="round"/>`;
    const fy2 = Math.max(top + 30, base - 60);
    const mouth = md > 70 ? `<path d="M-8 0 q8 9 16 0" stroke="#173b3a" stroke-width="3" fill="#ff7a59" stroke-linecap="round"/>` : md > 40 ? `<path d="M-6 2 q6 5 12 0" stroke="#173b3a" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M-6 4 q6 -5 12 0" stroke="#173b3a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const sky = night ? "#22305a" : rainy ? "#b9c9cf" : "#bfeef0";
    let fx = "";
    if (rainy) for (let i = 0; i < 26; i++) fx += `<line class="drop" x1="${(i * 53) % 400}" y1="${(i * 37) % 300}" x2="${(i * 53) % 400 - 4}" y2="${(i * 37) % 300 + 12}" stroke="#5aa9c9" stroke-width="2" style="animation-delay:${-i * .07}s"/>`;
    else if (!night) fx = `<circle cx="340" cy="60" r="28" fill="#ffd23f"/><g stroke="#ffd23f" stroke-width="4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${340 + 36 * Math.cos(a * Math.PI / 180)}" y1="${60 + 36 * Math.sin(a * Math.PI / 180)}" x2="${340 + 46 * Math.cos(a * Math.PI / 180)}" y2="${60 + 46 * Math.sin(a * Math.PI / 180)}"/>`).join("")}</g>`;
    else fx = `<circle cx="330" cy="60" r="20" fill="#fff6c9"/><circle cx="340" cy="54" r="18" fill="${sky}"/>` + [[40, 40], [90, 80], [160, 30], [250, 70], [370, 120], [60, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join("");
    return `<svg viewBox="0 0 400 400" aria-label="${esc(t.name)}, ${STAGES[st][2]}">
      <style>.lf{animation:lf 4s ease-in-out infinite}@keyframes lf{50%{transform:rotate(4deg)}}.drop{animation:dr .7s linear infinite}@keyframes dr{to{transform:translate(-8px,60px)}}.bob{animation:bob 2.4s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-3px)}}</style>
      <rect width="400" height="400" fill="${sky}"/>${fx}
      <ellipse cx="200" cy="380" rx="260" ry="70" fill="${night ? "#2f5d3a" : "#8fd16a"}"/><ellipse cx="200" cy="335" rx="60" ry="12" fill="#6b4f1d" opacity=".55"/>
      ${st >= 7 ? `<g transform="translate(150 0)"><path d="M0 330 v-20" stroke="#3c9a45" stroke-width="6"/><path d="M0 312 q-10 -20 0 -30 q8 12 0 30" fill="#4caf50"/></g>` : ""}
      ${st < 7 ? `<rect x="${cx - 12}" y="${top}" width="24" height="${H}" rx="10" fill="#7fb04a" stroke="#5d7b2f" stroke-width="2"/>${leaves}${fruit}
        <g class="bob"><g transform="translate(${cx - 6} ${fy2})">${eye}</g><g transform="translate(${cx + 6} ${fy2})">${eye}</g><g transform="translate(${cx} ${fy2 + 12})">${mouth}</g>
        ${md > 70 ? `<circle cx="${cx - 12}" cy="${fy2 + 8}" r="4" fill="#ff9eb5" opacity=".8"/><circle cx="${cx + 12}" cy="${fy2 + 8}" r="4" fill="#ff9eb5" opacity=".8"/>` : ""}</g>` : fruit}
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
      root.innerHTML = `<div class="panel empty-tree"><div style="font-size:5rem">🌱</div><h3 style="font-size:1.6rem">No banana tree yet</h3><p>Adopt one and it will live right here.</p><button class="btn" data-plan="bunch">Adopt my banana tree</button> <button class="btn white" id="peek">Peek at a demo tree</button></div>`;
      $("[data-plan]", root).addEventListener("click", () => adopt("bunch"));
      $("#peek").addEventListener("click", () => { tree = { name: "Bananito", plan: "bunch", variety: "saba", sponsor: "Demo", adoptedAt: Date.now() - 200 * DAY, plot: "Row 7 · Tree 23", cares: [], demo: true }; renderTree(); });
      return;
    }
    const d = ageOf(tree), st = stageOf(d), s = STAGES[st], md = mood(tree);
    const harvest = tree.adoptedAt + 330 * DAY, ship = tree.adoptedAt + 366 * DAY, arrive = tree.adoptedAt + 380 * DAY;
    const curS = season(new Date(Date.now() + offset * DAY));
    const caresToday = (tree.cares || []).filter((c) => Date.now() - c < DAY).length;
    root.innerHTML = `<div class="tama">
      <div><div class="device"><div class="name">${esc(tree.name)}</div><div class="screen" id="screen">${plantSVG(tree, d)}</div>
        <div class="btns"><button data-care="rain" title="Rain dance" aria-label="Do a rain dance">💧</button><button data-care="sing" title="Sing a song" aria-label="Sing a song">🎵</button><button data-care="love" title="Send love" aria-label="Send love">❤️</button></div>
        <p style="text-align:center;margin:10px 0 0;color:#6b4f1d;font-weight:600">${caresToday >= 3 ? "So much love today! Come back tomorrow 💛" : `${3 - caresToday} cuddle${3 - caresToday > 1 ? "s" : ""} left today`}</p></div></div>
      <div><div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><div class="stage-title">${s[1]} ${s[2]}</div><p style="margin:4px 0">${s[3]}</p></div>
        <div style="text-align:right;font-size:.9rem;color:#6d8b89">${esc(VARIETIES[tree.variety]?.[0] || "")} · ${esc(tree.plot)}<br>${esc(PLANS[tree.plan]?.[0] || "")}${tree.demo ? " · demo" : ""}</div></div>
        <div class="meter"><label><span>Road to harvest</span><span>${Math.min(100, Math.round(d / 330 * 100))}%</span></label><div class="track"><div class="fill" style="width:${Math.min(100, d / 330 * 100)}%"></div></div></div>
        <div class="meter"><label><span>Happiness</span><span>${md}%</span></label><div class="track"><div class="fill" style="width:${md}%;background:linear-gradient(90deg,#ff9eb5,#ff7a59)"></div></div></div>
        <div class="stats"><div class="stat"><b>${d}</b><span>days old</span></div><div class="stat"><b>${(heightOf(d) / 100).toFixed(1)} m</b><span>height</span></div><div class="stat"><b>${st >= 7 ? 1 : leavesOf(d)}</b><span>leaves</span></div></div>
        <div class="timemachine"><span>⏳ Time machine</span><input type="range" min="0" max="400" value="${d}" id="tm" aria-label="Preview another day"><button class="btn sm white" id="tmr">Today</button></div></div>
      <div class="panel"><h3>Journey</h3><ul class="timeline">${STAGES.map((x, k) => `<li class="${k < st ? "done" : k === st ? "now" : ""}"><span>${x[1]}</span><span>${x[2]}</span><span>${fmt(tree.adoptedAt + x[0] * DAY)}</span></li>`).join("")}</ul>
        <p style="margin:12px 0 0">📦 Your ${esc(PLANS[tree.plan]?.[2] || "")} of dried bananas: harvest around <b>${fmt(harvest)}</b>, shipped <b>${fmt(ship)}</b>, at your door around <b>${fmt(arrive)}</b>.</p></div>
      <div class="panel"><h3>Season on the farm</h3><div class="seasons">${SEASONS.map((x, k) => `<div class="season ${k === curS ? "on" : ""}"><b>${x[0]}</b>${x[1]}<br><span style="color:#6d8b89">${x[2]}</span></div>`).join("")}</div></div>
      <div class="panel"><h3>Weather in ${FARM.name}</h3><div id="wx">Loading the farm's weather…</div></div>
      <p style="text-align:center;font-size:.9rem"><button class="btn sm white" id="rename">Rename</button> <button class="btn sm white" id="release">${tree.demo ? "Close demo" : "Start over"}</button></p></div></div>`;
    $$("[data-care]", root).forEach((b) => { b.disabled = caresToday >= 3; b.addEventListener("click", () => care(b.dataset.care)); });
    $("#tm").addEventListener("input", (e) => { offset += +e.target.value - ageOf(tree); renderTree(); });
    $("#tmr").addEventListener("click", () => { offset = 0; renderTree(); });
    $("#rename").addEventListener("click", () => { const n = prompt("New name for your banana tree:", tree.name); if (n && n.trim()) { tree.name = n.trim().slice(0, 24); if (!tree.demo) save(tree); renderTree(); } });
    $("#release").addEventListener("click", () => { if (tree.demo || confirm("Remove this tree from this browser?")) { if (!tree.demo) localStorage.removeItem(KEY); tree = load(); offset = 0; renderTree(); } });
    renderWeather();
  }

  function care(kind) {
    tree.cares = (tree.cares || []).filter((c) => Date.now() - c < DAY).concat(Date.now());
    if (!tree.demo) save(tree);
    const msg = { rain: "Ahh, refreshing! 💧", sing: "La la la-nana! 🎶", love: "Love you too! 💛" }[kind];
    renderTree();
    const b = document.createElement("div"); b.className = "bubble"; b.textContent = msg; $("#screen").appendChild(b);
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
    if (!weather) { el.textContent = "Weather unavailable right now — it's probably warm and sunny 🌞"; return; }
    const c = weather.current, [ic, label] = WMO(c.weather_code), dd = weather.daily;
    const tip = c.precipitation > 0 ? "Rain today — your tree is drinking happily." : c.temperature_2m > 33 ? "Hot day! The farmers mulch the soil to keep it cool." : "Nice growing weather.";
    el.innerHTML = `<div class="weather"><span class="big">${ic}</span><div><b style="font-size:1.6rem">${Math.round(c.temperature_2m)}°C</b> · ${label}<br><span style="color:#6d8b89">💧 ${c.relative_humidity_2m}% humidity · 🌬 ${Math.round(c.wind_speed_10m)} km/h · ☔ ${c.precipitation} mm</span></div></div>
      <p style="margin:8px 0 0">${tip}</p><div class="forecast">${dd.time.map((t, i) => `<div>${new Date(t).toLocaleDateString("en-GB", { weekday: "short" })}<br><span style="font-size:1.3rem">${WMO(dd.weather_code[i])[0]}</span><br>${Math.round(dd.temperature_2m_max[i])}° / ${Math.round(dd.temperature_2m_min[i])}°</div>`).join("")}</div>`;
  }

  /* ---------------- adoption (simulated payment) ---------------- */
  function adopt(plan) {
    const m = $("#modal");
    $("#modalBody").innerHTML = `<h2>Adopt a <span class="script" style="color:var(--coral)">banana tree</span></h2>
      <form id="af"><div class="field">Name your tree<input name="name" required maxlength="24" placeholder="e.g. Bananito, Sunny, Lola Saging"></div>
      <div class="field">Plan<div class="choices">${Object.entries(PLANS).map(([k, p]) => `<label><input type="radio" name="plan" value="${k}"${k === plan ? " checked" : ""}><span>${p[0]}<br><b>$${p[1]}</b>/mo</span></label>`).join("")}</div></div>
      <div class="field">Variety<select name="variety">${Object.entries(VARIETIES).map(([k, v]) => `<option value="${k}">${v[0]} — ${v[1]}</option>`).join("")}</select></div>
      <div class="field">Your first name<input name="sponsor" maxlength="30" placeholder="So the farmers know who to wave at"></div>
      <div class="demo-note">🧪 Prototype: no payment is taken. Your tree is saved in this browser only.</div>
      <button class="btn" type="submit" style="width:100%;justify-content:center">Adopt & plant my tree 🌱</button></form>`;
    m.hidden = false;
    const close = () => { m.hidden = true; };
    m.onclick = (e) => { if (e.target === m || e.target.classList.contains("modal-x")) close(); };
    $("#af").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      tree = { name: f.name.trim(), plan: f.plan, variety: f.variety, sponsor: f.sponsor.trim(), adoptedAt: Date.now(), plot: `Row ${2 + Math.floor(Math.random() * 12)} · Tree ${1 + Math.floor(Math.random() * 40)}`, cares: [] };
      save(tree); offset = 0; close(); renderTree(); confetti();
      $("#tree").scrollIntoView({ behavior: "smooth" });
    });
    setTimeout(() => $("#af [name=name]").focus(), 50);
  }
  function confetti() {
    for (let i = 0; i < 28; i++) {
      const c = document.createElement("div"); c.className = "confetti"; c.textContent = ["🍌", "🌴", "🌺", "💛", "🌱"][i % 5];
      c.style.left = Math.random() * 100 + "vw"; c.style.animationDuration = 2 + Math.random() * 2.5 + "s"; c.style.animationDelay = Math.random() * .6 + "s";
      document.body.appendChild(c); setTimeout(() => c.remove(), 5500);
    }
  }
  $$("[data-plan]").forEach((b) => b.addEventListener("click", () => adopt(b.dataset.plan)));

  /* ---------------- live cam (canvas scene) ---------------- */
  const cv = $("#camCanvas"), ctx = cv.getContext("2d"), W = cv.width, Hh = cv.height;
  let camMode = "live";
  $$("#camBtns button").forEach((b) => b.addEventListener("click", () => { camMode = b.dataset.cam; $$("#camBtns button").forEach((x) => x.classList.toggle("on", x === b)); }));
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
  function banana(x, base, s, t, ph, dark, rainy) {
    const h = 200 * s;
    ctx.fillStyle = dark ? "#18261b" : "#6f9b3c"; ctx.fillRect(x - 7 * s, base - h, 14 * s, h);
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1, a = side * (0.5 + (i % 3) * .35) + Math.sin(t * (rainy ? 2.6 : 1.3) + ph + i) * (rainy ? .12 : .06), len = (110 + (i % 3) * 30) * s;
      ctx.save(); ctx.translate(x, base - h + (i % 3) * 6); ctx.rotate(a - Math.PI / 2 * side * .2);
      ctx.fillStyle = dark ? "#132a17" : i % 2 ? "#4c9f45" : "#3d8a3a";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * len * .5, -len * .55, side * len, -len * .15); ctx.quadraticCurveTo(side * len * .5, -len * .1, 0, 0); ctx.fill();
      ctx.strokeStyle = dark ? "#0c1a0e" : "#2d6a2c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * len * .5, -len * .38, side * len, -len * .15); ctx.stroke();
      ctx.restore();
    }
    if (ph > 3 && !dark) { ctx.fillStyle = "#7b2d5b"; ctx.beginPath(); ctx.ellipse(x + 18 * s, base - h + 60 * s, 8 * s, 14 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#8bc34a"; ctx.fillRect(x + 6 * s, base - h + 20 * s, 18 * s, 30 * s); }
  }
  function draw(ts) {
    const t = ts / 1000;
    let hr = manilaHour(), rainy = !!(weather && weather.current.precipitation > 0);
    if (camMode === "day") { hr = 11; rainy = false; } else if (camMode === "rain") { hr = 15; rainy = true; } else if (camMode === "night") { hr = 23; rainy = false; }
    const sunUp = hr >= 6 && hr <= 18, dayT = sunUp ? Math.sin(((hr - 6) / 12) * Math.PI) : 0;
    const dusk = sunUp ? Math.max(0, 1 - dayT * 3) : 0, dark = !sunUp;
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
    // sea + beach
    ctx.fillStyle = dark ? "#0f2440" : rainy ? "#5f8c93" : "#33b3c0"; ctx.fillRect(0, Hh * .56, W, Hh * .06);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, Hh * .57 + i * 7 + Math.sin(x * .02 + t * 1.5 + i) * 2); ctx.stroke(); }
    ctx.fillStyle = dark ? "#3a3a32" : "#f0dca0"; ctx.fillRect(0, Hh * .62, W, Hh * .03);
    palm(W * .08, Hh * .66, 260, Math.sin(t * .9), dark); palm(W * .88, Hh * .66, 300, Math.sin(t * .8 + 1), dark); palm(W * .72, Hh * .66, 220, Math.sin(t + 2), dark);
    // field
    ctx.fillStyle = dark ? "#1b2c1d" : rainy ? "#4f7a3e" : "#6aa84f"; ctx.fillRect(0, Hh * .64, W, Hh * .36);
    rows.forEach((b) => banana(b.x, Hh * (.68 + b.r * .09), b.s, t, b.ph, dark, rainy));
    // farmer crossing every 45 s
    const cyc = (t % 45) / 45;
    if (!dark && cyc < .6) { const fx = -60 + (W + 120) * (cyc / .6), fy = Hh * .86, step = Math.sin(t * 6) * 6;
      ctx.fillStyle = "#2f3a4a"; ctx.fillRect(fx - 6, fy - 50, 12, 32); ctx.strokeStyle = "#2f3a4a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx, fy - 20); ctx.lineTo(fx - step, fy); ctx.moveTo(fx, fy - 20); ctx.lineTo(fx + step, fy); ctx.stroke();
      ctx.fillStyle = "#c98b45"; ctx.beginPath(); ctx.arc(fx, fy - 58, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#d9b26a"; ctx.beginPath(); ctx.moveTo(fx - 22, fy - 58); ctx.lineTo(fx, fy - 74); ctx.lineTo(fx + 22, fy - 58); ctx.fill(); }
    // birds
    if (!dark && !rainy) { ctx.strokeStyle = "#233"; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const bx = ((t * 40 + i * 70) % (W + 200)) - 100, by = 140 + i * 18 + Math.sin(t * 2 + i) * 8, w = Math.sin(t * 8 + i) * 6;
      ctx.beginPath(); ctx.moveTo(bx - 10, by - w); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by); ctx.quadraticCurveTo(bx + 4, by - 6, bx + 10, by - w); ctx.stroke(); } }
    // rain
    if (rainy) { ctx.strokeStyle = "rgba(200,220,235,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); drops.forEach((d) => { const y = (d.y + t * d.v) % Hh, x = (d.x - t * 60) % W; ctx.moveTo((x + W) % W, y); ctx.lineTo((x + W) % W - 4, y + 18); }); ctx.stroke(); ctx.fillStyle = "rgba(90,110,120,.15)"; ctx.fillRect(0, 0, W, Hh); }
    if (dark) { ctx.fillStyle = "rgba(10,30,60,.25)"; ctx.fillRect(0, 0, W, Hh); }
    // camera overlay
    ctx.drawImage(noise, (t * 97) % 256 - 256, (t * 53) % 256 - 256, W + 512, Hh + 512);
    const vg = ctx.createRadialGradient(W / 2, Hh / 2, Hh * .4, W / 2, Hh / 2, Hh * .95); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, Hh);
    ctx.font = "600 26px Fredoka, sans-serif"; ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(24, 24, 220, 44); ctx.fillRect(W - 360, Hh - 66, 336, 44);
    if (Math.floor(t * 1.2) % 2) { ctx.fillStyle = "#ff3b30"; ctx.beginPath(); ctx.arc(48, 46, 9, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#fff"; ctx.fillText(camMode === "live" ? "LIVE · CAM 02" : "REPLAY · CAM 02", 66, 55);
    const now = new Date().toLocaleString("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const temp = weather ? ` · ${Math.round(weather.current.temperature_2m)}°C` : "";
    ctx.fillText(`${camMode === "live" ? now : String(Math.floor(hr)).padStart(2, "0") + ":00:00"} PHT${temp}`, W - 344, Hh - 35);
    ctx.font = "500 16px Fredoka, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillText("demo feed", 28, Hh - 28);
    requestAnimationFrame(draw);
  }

  renderTree();
  getWeather();
  requestAnimationFrame(draw);
  setInterval(() => { if (tree && $("#screen") && !document.hidden) $("#screen").innerHTML = plantSVG(tree, ageOf(tree)); }, 60000);
})();
