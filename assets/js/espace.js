/* Alab Partners private workspace — pages: Projects, Finances, Tenders, Talent pool, Cocolove. */
(function () {
  const C = window.LP_CONFIG, S = window.LP_STORE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const fmtDate = (s) => { const d = parseD(s); return d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"; };
  const parseD = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const daysLeft = (s) => { const d = parseD(s); return d ? Math.ceil((d - new Date(new Date().toDateString())) / 864e5) : null; };
  const money = (n, cur = "USD") => { try { return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(+n || 0); } catch (e) { return (+n || 0).toLocaleString() + " " + cur; } };
  const toast = (msg) => { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
  const app = $("#app");

  const LOGO = `<span class="wm" aria-hidden="true"><b>ALAB</b><span>PARTNERS</span></span>`;
  const GOOGLE = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.6 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

  /* ======================= boot / gate ======================= */
  async function boot() {
    if (S.demo) return start({ name: "Demo", email: "demo mode" });
    const s = S.session();
    if (s && (await S.allowed(s.email))) return start(s);
    gate(s);
  }
  async function gate(s, err) {
    const denied = s && !(await S.allowed(s.email));
    let body;
    if (denied) body = `<div class="notice err">The account <strong>${esc(s.email)}</strong> has no access to this workspace.</div><button class="btn ghost" id="out">Use another account</button>`;
    else body = `<p class="muted">Sign in with your Google account to open your workspace.</p><button class="btn-google" id="in">${GOOGLE}<span>Sign in with Google</span></button>`;
    app.innerHTML = `<div class="gate"><div class="gate-card"><div class="gate-logo">${LOGO}</div>
      <h1>Private workspace</h1>${body}${err ? `<div class="notice err">${esc(err)}</div>` : ""}
      <p class="small muted" style="margin-top:22px"><a href="?demo">Preview with demo data</a> · <a href="../">Public site</a></p></div></div>`;
    $("#out")?.addEventListener("click", S.signOut);
    $("#in")?.addEventListener("click", async (e) => {
      if (!C.googleClientId) return gate(null, "Google sign-in is almost ready: the Google client ID and Love's Gmail address still need to be added in assets/js/config.js.");
      e.currentTarget.disabled = true;
      try { const ss = await S.signIn(); ss && (await S.allowed(ss.email)) ? start(ss) : gate(ss); } catch (er) { gate(null, er.message); }
    });
  }
  async function start(user) {
    app.innerHTML = `<div class="boot">Opening your workspace…</div>`;
    try { await S.init(); } catch (e) { if (e.code === "auth") return gate(null, e.message); app.innerHTML = `<div class="gate"><div class="gate-card"><div class="notice err">${esc(e.message)}</div><button class="btn" onclick="location.reload()">Retry</button></div></div>`; return; }
    shell(user);
  }

  /* ======================= shell & router ======================= */
  const PAGES = [
    ["projects", "📁", "Projects", pageProjects],
    ["finances", "💰", "Finances", pageFinances],
    ["tenders", "🔎", "Tenders & calls", pageTenders],
    ["talents", "🧑‍🏫", "Talent pool", pageTalents],
    ["cocolove", "🥥", "Cocolove", pageCocolove],
  ];
  function shell(user) {
    app.innerHTML = `${S.demo ? `<div class="demo-banner">Demo mode — fictional data, nothing is saved</div>` : ""}
      <div class="shell"><aside class="side"><a class="brand" href="../">${LOGO}</a>
        ${PAGES.map(([k, i, t]) => `<a class="nav" href="#${k}" data-k="${k}"><span class="i">${i}</span>${t}</a>`).join("")}
        <div class="who">${user.picture ? `<img src="${esc(user.picture)}" alt="" referrerpolicy="no-referrer">` : ""}<div><div>${esc(user.name || user.email)}</div>
        ${S.url ? `<a href="${S.url}" target="_blank" rel="noopener" style="color:#9fb0c8;font-size:.78rem">Open data sheet ↗</a><br>` : ""}<button id="shareBtn">👥 Share workspace</button><br><button id="signout">${S.demo ? "Exit demo" : "Sign out"}</button></div></div>
      </aside><main class="main" id="page"></main></div>`;
    $("#signout").addEventListener("click", () => (S.demo ? (location.href = location.pathname) : S.signOut()));
    $("#shareBtn").addEventListener("click", shareDialog);
    addEventListener("hashchange", route);
    route();
  }
  function route() {
    const k = location.hash.slice(1) || "projects";
    const p = PAGES.find((x) => x[0] === k) || PAGES[0];
    $$(".side a.nav").forEach((a) => a.classList.toggle("on", a.dataset.k === p[0]));
    const el = $("#page"); el.innerHTML = "";
    Promise.resolve(p[3](el)).catch((e) => { el.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; if (e.code === "auth") gate(null, e.message); });
    scrollTo(0, 0);
  }

  /* ======================= sharing ======================= */
  async function shareDialog() {
    const id = S.sheetId || "demo-sheet-id";
    const list = S.demo ? [{ emailAddress: "love@alabpartners.com", role: "owner" }] : await S.people().catch(() => null);
    const rows = list === null ? `<p class="small muted">Only the owner of the sheet can see who has access.</p>`
      : list.map((p) => `<li>${esc(p.emailAddress || p.displayName || "")} <span class="muted small">· ${esc(p.role)}</span></li>`).join("");
    modal(`<h2>👥 Share the workspace</h2>
      <p class="muted">Everyone works on the same Google Sheet. Add a teammate's Google address: they get an email from Google and can sign in here.</p>
      <form class="form" id="shareForm"><label class="full">Google email<input name="email" type="email" required placeholder="name@gmail.com"></label>
      <div class="actions"><span></span><button class="btn accent" type="submit">Share</button></div></form>
      <h3 style="margin-top:18px">Who has access</h3><ul class="small">${rows}</ul>
      <p class="small muted" style="margin-top:14px">Workspace sheet ID: <code>${esc(id)}</code>${C.sheetId ? " (shared workspace)" : "<br>Send this ID to Quentin so it is set in config.js: then every allowed account opens this same sheet."}</p>
      <p class="small muted">The person must also be on the workspace's allowed list.</p>`, (root, close) => {
      $("#shareForm", root).addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = e.target.email.value.trim(), b = e.target.querySelector("[type=submit]");
        if (S.demo) { close(); return toast("Demo: " + email + " would be added"); }
        b.disabled = true;
        try { await S.share(email); close(); toast("Shared with " + email); } catch (er) { alert(er.message); b.disabled = false; }
      });
    });
  }

  /* ======================= modal form ======================= */
  function modal(html, bind) {
    const m = $("#modal"); $("#modalBody").innerHTML = html; m.hidden = false;
    const close = () => { m.hidden = true; };
    m.onclick = (e) => { if (e.target === m || e.target.classList.contains("modal-x")) close(); };
    document.onkeydown = (e) => { if (e.key === "Escape") close(); };
    bind && bind($("#modalBody"), close);
  }
  /* fields: [key, label, type|options[], full?] */
  function editForm({ title, tab, obj, fields, after }) {
    const isNew = !obj.id;
    const input = ([k, , type]) => Array.isArray(type)
      ? `<select name="${k}">${type.map((o) => `<option${String(obj[k]) === o ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`
      : type === "textarea" ? `<textarea name="${k}" rows="4">${esc(obj[k])}</textarea>`
      : `<input name="${k}" type="${type || "text"}" value="${esc(obj[k])}"${type === "number" ? ' step="any"' : ""}>`;
    modal(`<h2>${esc(title)}</h2><form class="form">${fields.map((f) => `<label class="${f[3] ? "full" : ""}">${esc(f[1])}${input(f)}</label>`).join("")}
      <div class="actions">${isNew ? "<span></span>" : `<button type="button" class="btn danger" data-del>Delete</button>`}<button class="btn accent" type="submit">${isNew ? "Add" : "Save"}</button></div></form>`, (root, close) => {
      const form = $("form", root);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const o = { ...obj, ...Object.fromEntries(new FormData(form)) };
        form.querySelector("[type=submit]").disabled = true;
        try { await (isNew ? S.add(tab, o) : S.update(tab, o)); close(); toast("Saved"); after(); } catch (er) { alert(er.message); form.querySelector("[type=submit]").disabled = false; }
      });
      $("[data-del]", root)?.addEventListener("click", async () => {
        if (!confirm("Delete this entry?")) return;
        try { await S.remove(tab, obj.id); close(); toast("Deleted"); after(); } catch (er) { alert(er.message); }
      });
    });
  }

  /* ======================= Projects ======================= */
  const P_STATUS = ["Lead", "Proposal", "Ongoing", "Delivered", "On hold", "Lost"];
  const P_COLOR = { Lead: "gray", Proposal: "orange", Ongoing: "teal", Delivered: "green", "On hold": "gray", Lost: "red" };
  const CURRENCIES = ["USD", "PHP", "EUR", "GBP", "AUD", "SGD", "KHR", "LAK", "VND", "THB", "IDR"];
  const P_FIELDS = [["name", "Project name", "text", 1], ["client", "Client"], ["country", "Country"], ["donor", "Donor / funder"], ["status", "Status", P_STATUS],
    ["start", "Start", "date"], ["end", "End", "date"], ["budget", "Budget", "number"], ["currency", "Currency", CURRENCIES], ["progress", "Progress (%)", "number"],
    ["dailyRate", "Daily rate (USD)", "number"], ["days", "Working days (total)", "number"], ["daysYear", "Working days this year", "number"], ["perDiem", "Per diem this year (USD)", "number"], ["notes", "Notes", "textarea", 1]];
  let pView = "roadmap";
  function pageProjects(el) {
    const L = S.list("Projects");
    const active = L.filter((p) => p.status === "Ongoing");
    const pipe = L.filter((p) => ["Lead", "Proposal"].includes(p.status));
    const due = active.filter((p) => { const n = daysLeft(p.end); return n != null && n <= 30; });
    el.innerHTML = `<div class="top"><div><h1>Projects</h1><p class="muted">Ongoing assignments, proposals and past work.</p></div>
      <div class="controls" style="margin:0"><button class="btn ghost sm" data-v="roadmap">Roadmap</button><button class="btn ghost sm" data-v="board">Board</button><button class="btn accent" id="addP">+ New project</button></div></div>
      <div class="kpis"><div class="kpi"><span>Ongoing</span><b>${active.length}</b></div><div class="kpi"><span>In pipeline</span><b>${pipe.length}</b></div>
      <div class="kpi"><span>Delivered</span><b>${L.filter((p) => p.status === "Delivered").length}</b></div><div class="kpi"><span>Ending ≤ 30 days</span><b>${due.length}</b></div></div>
      <div class="controls"><input type="search" placeholder="Search projects, clients, countries…" id="pq"><select id="ps"><option value="">All statuses</option>${P_STATUS.map((s) => `<option>${s}</option>`).join("")}</select></div>
      <div id="plist"></div>`;
    const card = (p) => {
      const n = daysLeft(p.end);
      return `<div class="card proj" data-id="${esc(p.id)}"><div class="row"><span class="tag ${P_COLOR[p.status] || ""}">${esc(p.status || "—")}</span><span>${esc(p.country)}</span></div>
        <h3 style="margin:0">${esc(p.name)}</h3><div class="small muted">${esc(p.client)}${p.donor ? " · " + esc(p.donor) : ""}</div>
        <div class="bar" title="${+p.progress || 0}%"><i style="width:${Math.min(100, +p.progress || 0)}%"></i></div>
        <div class="row"><span>${fmtDate(p.start)} → ${fmtDate(p.end)}${p.status === "Ongoing" && n != null && n >= 0 && n <= 30 ? ` <span class="tag orange">${n} d left</span>` : ""}</span><b style="color:var(--ink)">${p.budget ? money(p.budget, p.currency) : ""}</b></div></div>`;
    };
    /* roadmap: one line per project on a month timeline, today marked */
    const roadmap = (F) => {
      const dated = F.filter((p) => parseD(p.start) || parseD(p.end)), undated = F.filter((p) => !parseD(p.start) && !parseD(p.end));
      const today = new Date(new Date().toDateString());
      const starts = dated.map((p) => parseD(p.start) || parseD(p.end)), ends = dated.map((p) => parseD(p.end) || parseD(p.start));
      let from = new Date(Math.min(today, ...starts)), to = new Date(Math.max(today, ...ends));
      from = new Date(from.getFullYear(), from.getMonth() - 1, 1); to = new Date(to.getFullYear(), to.getMonth() + 2, 1);
      const span = to - from, pct = (dt) => ((dt - from) / span) * 100;
      const months = []; for (let m = new Date(from); m < to; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) months.push(new Date(m));
      const head = months.map((m, i) => { const l = pct(m), w = pct(months[i + 1] || to) - l;
        return `<div class="rm-m${m.getMonth() === 0 ? " y" : ""}" style="left:${l}%;width:${w}%">${m.getMonth() === 0 || i === 0 ? `<b>${m.getFullYear()}</b>` : ""}${m.toLocaleString("en", { month: "short" })}</div>`; }).join("");
      const grid = months.map((m) => `<i class="rm-g${m.getMonth() === 0 ? " y" : ""}" style="left:${pct(m)}%"></i>`).join("");
      const now = `<i class="rm-today" style="left:${pct(today)}%"><span>Today</span></i>`;
      const rows = dated.sort((a, b) => (parseD(a.start) || parseD(a.end)) - (parseD(b.start) || parseD(b.end))).map((p) => {
        const s = parseD(p.start) || parseD(p.end), e = parseD(p.end) || parseD(p.start), l = pct(s), w = Math.max(1.2, pct(e) - l), pr = Math.min(100, +p.progress || 0);
        const n = daysLeft(p.end), soon = p.status === "Ongoing" && n != null && n >= 0 && n <= 30;
        return `<div class="rm-row" data-id="${esc(p.id)}"><div class="rm-label"><b>${esc(p.name)}</b><span>${esc(p.client)}${p.country ? " · " + esc(p.country) : ""}</span></div>
          <div class="rm-track">${grid}<div class="rm-bar s-${esc((p.status || "").replace(/\s/g, ""))}" style="left:${l}%;width:${w}%" title="${esc(p.name)} — ${fmtDate(p.start)} → ${fmtDate(p.end)}${pr ? " · " + pr + "%" : ""}">
            <i style="width:${pr}%"></i><span>${esc(p.status || "")}${pr ? " · " + pr + "%" : ""}${soon ? " · " + n + " d left" : ""}</span></div></div></div>`;
      }).join("");
      const legend = ["Lead", "Proposal", "Ongoing", "Delivered", "On hold", "Lost"].map((s) => `<span><i class="s-${s.replace(/\s/g, "")}"></i>${s}</span>`).join("");
      return `<div class="card roadmap"><div class="rm-legend">${legend}</div><div class="rm-scroll"><div class="rm">
          <div class="rm-row rm-head"><div class="rm-label"></div><div class="rm-track">${head}</div></div>
          ${rows || `<div class="empty">No dated project yet.</div>`}
          <div class="rm-now"><div class="rm-label"></div><div class="rm-track">${now}</div></div></div></div>
        ${undated.length ? `<p class="small muted" style="margin:14px 0 6px">Without dates — click to add them:</p><div class="proj-grid">${undated.map(card).join("")}</div>` : ""}</div>`;
    };
    const draw = () => {
      const q = $("#pq").value.toLowerCase(), st = $("#ps").value;
      const F = L.filter((p) => (!st || p.status === st) && (!q || Object.values(p).join(" ").toLowerCase().includes(q)))
        .sort((a, b) => P_STATUS.indexOf(a.status) - P_STATUS.indexOf(b.status) || (a.end || "").localeCompare(b.end || ""));
      $$("[data-v]", el).forEach((b) => b.classList.toggle("accent", b.dataset.v === pView));
      $("#plist").innerHTML = !F.length ? `<div class="empty card">No project yet — add your first one.</div>`
        : pView === "board" ? `<div class="board">${["Lead", "Proposal", "Ongoing", "Delivered"].map((s) => { const c = F.filter((p) => p.status === s); return `<div class="col"><h3>${s}<span>${c.length}</span></h3>${c.map(card).join("")}</div>`; }).join("")}</div>`
        : roadmap(F);
      $$(".proj, .rm-row[data-id]", el).forEach((c) => c.addEventListener("click", () => editForm({ title: "Edit project", tab: "Projects", obj: L.find((p) => p.id === c.dataset.id), fields: P_FIELDS, after: () => pageProjects(el) })));
    };
    $("#pq").addEventListener("input", draw); $("#ps").addEventListener("change", draw);
    $$("[data-v]", el).forEach((b) => b.addEventListener("click", () => { pView = b.dataset.v; draw(); }));
    $("#addP").addEventListener("click", () => editForm({ title: "New project", tab: "Projects", obj: { status: "Lead", currency: "USD", progress: "0" }, fields: P_FIELDS, after: () => pageProjects(el) }));
    draw();
  }

  /* ======================= Finances ======================= */
  const F_CATS = { Income: ["Fees", "Per diem", "Grant", "Reimbursement", "Other income"], Expense: ["Travel", "Accommodation", "Research assistance", "Software & tools", "Admin & accounting", "Taxes", "Office", "Marketing", "Other expense"] };
  const F_STATUS = ["Paid", "To invoice", "Invoiced — unpaid", "To pay"];
  const CAT_COLORS = ["#9b1c1c", "#c2410c", "#d9a441", "#2f6f68", "#5b6c8f", "#8a5a83", "#77726a", "#3f7d4e", "#b65f5f"];
  let rates = null;
  async function getRates() {
    if (rates) return rates;
    try { const r = await (await fetch("https://open.er-api.com/v6/latest/USD")).json(); if (r.rates) rates = r.rates; } catch (e) {}
    return (rates = rates || { USD: 1, PHP: 58, EUR: 0.86, GBP: 0.78, AUD: 1.5, SGD: 1.34, KHR: 4050, LAK: 21500, VND: 25400, THB: 35, IDR: 16000 });
  }
  /* amount in USD: the USD value recorded at the time (Excel), else today's rate */
  const usd = (f) => (f.usd !== undefined && f.usd !== "" ? +f.usd : (+f.amount || 0) / ((rates && rates[f.currency]) || 1));
  const contractValue = (p) => (+p.dailyRate || 0) * (+p.daysYear || 0) + (+p.perDiem || 0);

  /* --- Excel import (Love's "Revenue and Expenses Tracking" workbook) --- */
  function loadXLSX() {
    return new Promise((res, rej) => {
      if (window.XLSX) return res(window.XLSX);
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error("Could not load the Excel reader"));
      document.head.appendChild(s);
    });
  }
  const xlDate = (v) => {
    if (typeof v === "number") { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
    const d = parseD(v) || (v ? new Date(v) : null); return d && !isNaN(d) ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";
  };
  const curOf = (rate) => { rate = +rate; return !rate || rate === 1 ? "USD" : rate > 20 ? "PHP" : rate < 1 ? "EUR" : "USD"; };
  const catOf = (t) => /air|flight|etihad|oman|cebu pac|pal\b|grab|taxi|transport/i.test(t) ? "Travel" : /hotel|booking|airbnb|accommodation/i.test(t) ? "Accommodation"
    : /research assist/i.test(t) ? "Research assistance" : /tax|bir\b/i.test(t) ? "Taxes" : /account|permit|registration|notar|legal/i.test(t) ? "Admin & accounting"
    : /godaddy|claude|ai tool|software|subscription|google|zoom|canva/i.test(t) ? "Software & tools" : "Other expense";
  const hashId = (s) => "x" + [...s].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36);
  function headerIndex(rows, must) {
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const r = Array.from(rows[i] || [], (x) => String(x ?? "").trim().toLowerCase());
      if (must.every((m) => r.some((c) => c.startsWith(m)))) return { i, col: (name) => r.findIndex((c) => c.startsWith(name)), cols: r };
    }
    return null;
  }
  function parseWorkbook(XLSX, wb) {
    const out = { projects: [], receipts: [], expenses: [] };
    const sheet = (re) => { const n = wb.SheetNames.find((x) => re.test(x)); return n ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true }) : null; };
    const year = new Date().getFullYear();
    const rev = sheet(/revenue/i);
    if (rev) {
      const h = headerIndex(rev, ["project", "daily rate"]);
      if (h) {
        const wdYear = h.cols.findIndex((c) => /^wd\s*\d{4}/.test(c)), perDiem = h.col("per diem");
        rev.slice(h.i + 1).forEach((r) => {
          const name = String(r[h.col("project")] ?? "").trim(); if (!name || /^total/i.test(name)) return;
          const rate = +r[h.col("daily rate")] || 0, days = +r[h.col("wd")] || 0;
          out.projects.push({ name, client: name.split(/[\s-]/)[0], dailyRate: String(rate), days: String(days), daysYear: String(wdYear >= 0 ? +r[wdYear] || 0 : days),
            perDiem: perDiem >= 0 ? String(+r[perDiem] || 0) : "0", budget: String(rate * days), currency: "USD", status: "Ongoing", progress: "" });
        });
      }
    }
    const rec = sheet(/receipt/i);
    if (rec) {
      const h = headerIndex(rec, ["date", "project", "amount"]);
      if (h) rec.slice(h.i + 1).forEach((r) => {
        const date = xlDate(r[h.col("date")]); if (!date) return;
        const rate = r[h.col("conversion")], label = String(r[h.col("item")] ?? "").trim(), amount = +r[h.col("amount")] || 0;
        const usdCol = h.cols.findIndex((c) => c.includes("usd"));
        out.receipts.push({ id: hashId("r" + date + label + amount + r[h.col("project")]), date, type: "Income", category: "Fees", project: String(r[h.col("project")] ?? "").trim(), label, amount: String(amount),
          currency: curOf(rate), status: "Paid", usd: String(usdCol >= 0 ? (+r[usdCol] || 0).toFixed(2) : amount) });
      });
    }
    const exp = sheet(/expense/i);
    if (exp) {
      const h = headerIndex(exp, ["date", "item"]);
      if (h) exp.slice(h.i + 1).forEach((r) => {
        const date = xlDate(r[h.col("date")]); if (!date) return;
        const item = String(r[h.col("item")] ?? "").trim(), desc = String(r[h.col("description")] ?? "").trim();
        const amtCol = h.cols.findIndex((c) => c.startsWith("unit price") || c.startsWith("amount")), rate = r[h.col("conversion")];
        const usdCol = h.cols.findIndex((c) => c.includes("usd")), amount = +r[amtCol] || 0;
        out.expenses.push({ id: hashId("e" + date + item + desc + amount), date, type: "Expense", category: catOf(item + " " + desc), project: "", label: desc ? `${item} — ${desc}` : item,
          amount: String(amount), currency: curOf(rate), status: "Paid", usd: String(usdCol >= 0 ? (+r[usdCol] || 0).toFixed(2) : amount) });
      });
    }
    return out;
  }
  function importExcel(after) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".xlsx,.xls";
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      try {
        const XLSX = await loadXLSX();
        const data = parseWorkbook(XLSX, XLSX.read(await file.arrayBuffer(), { type: "array" }));
        previewImport(data, after);
      } catch (e) { alert("Import failed: " + e.message); }
    };
    inp.click();
  }
  function previewImport(data, after) {
    const F = S.list("Finances"), P = S.list("Projects");
    const newRec = data.receipts.filter((x) => !F.some((f) => f.id === x.id)), newExp = data.expenses.filter((x) => !F.some((f) => f.id === x.id));
    const newProj = data.projects.filter((x) => !P.some((p) => p.name.toLowerCase() === x.name.toLowerCase()));
    const updProj = data.projects.filter((x) => P.some((p) => p.name.toLowerCase() === x.name.toLowerCase()));
    const sum = (L) => money(L.reduce((s, x) => s + +x.usd, 0));
    modal(`<h2>Import from Excel</h2><p class="muted small">Rows already imported are skipped, so you can re-import the same workbook every month.</p>
      <table><tbody>
      <tr><td>Contracts (Revenues sheet)</td><td class="num"><b>${newProj.length}</b> new · ${updProj.length} updated</td></tr>
      <tr><td>Receipts</td><td class="num"><b>${newRec.length}</b> new · ${sum(newRec)}</td></tr>
      <tr><td>Expenses</td><td class="num"><b>${newExp.length}</b> new · ${sum(newExp)}</td></tr></tbody></table>
      <div class="form"><div class="actions"><span class="small muted">${S.demo ? "Demo mode: imported into this page only, nothing is saved." : "Saved to your private Google Sheet."}</span><button class="btn accent" id="doImp">Import</button></div></div>`, (root, close) => {
      $("#doImp", root).addEventListener("click", async (e) => {
        e.target.disabled = true; e.target.textContent = "Importing…";
        try {
          for (const p of updProj) { const cur = P.find((x) => x.name.toLowerCase() === p.name.toLowerCase()); await S.update("Projects", { ...cur, dailyRate: p.dailyRate, days: p.days, daysYear: p.daysYear, perDiem: p.perDiem, budget: cur.budget || p.budget }); }
          await S.addMany("Projects", newProj);
          await S.addMany("Finances", newRec.concat(newExp));
          close(); toast("Imported ✓"); after();
        } catch (er) { alert(er.message); e.target.disabled = false; }
      });
    });
  }

  /* --- small SVG charts --- */
  function barsChart(months, max, year) {
    const W = 720, H = 240, bw = 18, gx = W / 12;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly receipts and expenses ${year}">
      ${[0.25, 0.5, 0.75, 1].map((t) => `<line x1="0" x2="${W}" y1="${200 - t * 180}" y2="${200 - t * 180}" stroke="#eee9df"/><text x="0" y="${196 - t * 180}" font-size="10" fill="#9a958c">${money(max * t)}</text>`).join("")}
      ${months.map((m, k) => `<g><title>${new Date(2000, k).toLocaleString("en", { month: "long" })}: received ${money(m.i)}, spent ${money(m.e)}</title>
        <rect x="${k * gx + gx / 2 - bw - 1}" y="${200 - (m.i / max) * 180}" width="${bw}" height="${(m.i / max) * 180}" rx="3" fill="#2f6f68"/>
        <rect x="${k * gx + gx / 2 + 1}" y="${200 - (m.e / max) * 180}" width="${bw}" height="${(m.e / max) * 180}" rx="3" fill="#9b1c1c"/>
        <text x="${k * gx + gx / 2}" y="${H - 22}" font-size="11" text-anchor="middle" fill="#77726a">${new Date(2000, k).toLocaleString("en", { month: "short" })}</text></g>`).join("")}
      <line x1="0" x2="${W}" y1="200" y2="200" stroke="#c9c1b3"/></svg>`;
  }
  function cumulChart(months, contracted) {
    const W = 720, H = 240;
    let ci = 0, ce = 0; const pts = months.map((m) => ({ i: (ci += m.i), e: (ce += m.e) }));
    const max = Math.max(1, contracted, ...pts.map((p) => p.i));
    const x = (k) => 30 + k * ((W - 60) / 11), y = (v) => 200 - (v / max) * 180;
    const line = (key) => pts.map((p, k) => `${k ? "L" : "M"}${x(k)} ${y(p[key])}`).join(" ");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative cash in and out">
      ${contracted ? `<line x1="30" x2="${W - 30}" y1="${y(contracted)}" y2="${y(contracted)}" stroke="#d9a441" stroke-dasharray="6 5" stroke-width="2"/><text x="${W - 30}" y="${y(contracted) - 6}" font-size="11" text-anchor="end" fill="#a07a2c">Contracted ${money(contracted)}</text>` : ""}
      <path d="${line("i")}" fill="none" stroke="#2f6f68" stroke-width="3"/><path d="${line("e")}" fill="none" stroke="#9b1c1c" stroke-width="3"/>
      ${pts.map((p, k) => `<circle cx="${x(k)}" cy="${y(p.i)}" r="3" fill="#2f6f68"><title>Received to date: ${money(p.i)}</title></circle><text x="${x(k)}" y="${H - 22}" font-size="11" text-anchor="middle" fill="#77726a">${new Date(2000, k).toLocaleString("en", { month: "short" })}</text>`).join("")}
      <line x1="30" x2="${W - 30}" y1="200" y2="200" stroke="#c9c1b3"/></svg>`;
  }
  /* donut ("camembert") with legend: rows = [[label, value], ...] */
  function donut(rows, title) {
    rows = rows.filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]);
    const total = rows.reduce((s, r) => s + r[1], 0);
    if (!total) return `<p class="muted small">No data yet.</p>`;
    const R = 80, C = 2 * Math.PI * R; let off = 0;
    const segs = rows.map(([k, v], i) => { const len = (v / total) * C, s = `<circle r="${R}" cx="110" cy="110" fill="none" stroke="${CAT_COLORS[i % CAT_COLORS.length]}" stroke-width="34"
        stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 110 110)"><title>${esc(k)}: ${money(v)} (${Math.round((v / total) * 100)}%)</title></circle>`; off += len; return s; }).join("");
    return `<div class="donut"><svg viewBox="0 0 220 220" role="img" aria-label="${esc(title)}">${segs}
        <text x="110" y="104" text-anchor="middle" font-size="12" fill="#77726a">Total</text><text x="110" y="126" text-anchor="middle" font-size="18" font-weight="700" fill="#1e1d1b">${money(total)}</text></svg>
      <ul>${rows.map(([k, v], i) => `<li><i style="background:${CAT_COLORS[i % CAT_COLORS.length]}"></i><span>${esc(k)}</span><b>${Math.round((v / total) * 100)}%</b><small>${money(v)}</small></li>`).join("")}</ul></div>`;
  }

  /* ---------- receipt scanner: photo -> text (Tesseract.js, runs in the browser) -> prefilled entry ---------- */
  function loadOCR() {
    return new Promise((res, rej) => {
      if (window.Tesseract) return res(window.Tesseract);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
      s.onload = () => res(window.Tesseract); s.onerror = () => rej(new Error("Could not load the receipt reader"));
      document.head.appendChild(s);
    });
  }
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  function parseReceipt(text) {
    const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
    const num = (s) => +String(s).replace(/[,\s](?=\d{3}\b)/g, "").replace(/,/g, "");
    const NUM = /(\d{1,3}(?:[,\s]\d{3})+(?:\.\d{2})?|\d+\.\d{2}|\d+)/g;
    // amount: the "total / amount due" line wins, else the largest decimal amount
    let amount = 0;
    const pri = [/grand\s*total/i, /amount\s*due|total\s*due|balance\s*due|total\s*amount|amount\s*paid/i, /^(?!.*sub).*\btotal\b/i];
    for (const re of pri) {
      const l = lines.filter((x) => re.test(x)).pop();
      if (l) { const m = l.match(NUM); if (m) { amount = num(m[m.length - 1]); if (amount) break; } }
    }
    if (!amount) amount = Math.max(0, ...(text.match(/\d{1,3}(?:,\d{3})*\.\d{2}/g) || []).map(num));
    // date
    let date = "";
    const iso = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
    const dmy = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
    const named = text.match(/\b(\d{1,2})?\s*-?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*-?\s*(\d{1,2})?,?\s*(20\d{2})\b/i);
    if (iso) date = `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}`;
    else if (named) date = `${named[4]}-${pad(MONTHS.indexOf(named[2].toLowerCase().slice(0, 3)) + 1)}-${pad(+(named[1] || named[3] || 1))}`;
    else if (dmy) { let a = +dmy[1], b = +dmy[2], y = dmy[3].length === 2 ? "20" + dmy[3] : dmy[3];
      if (a <= 12 && b > 12) [a, b] = [b, a]; /* PH receipts are mm/dd/yyyy */ else if (a <= 12 && b <= 12) [a, b] = [b, a];
      date = `${y}-${pad(b)}-${pad(a)}`; }
    if (date && isNaN(new Date(date))) date = "";
    // currency
    const currency = /₱|\bphp\b|\bpeso/i.test(text) ? "PHP" : /€|\beur\b/i.test(text) ? "EUR" : /\busd\b|us\$/i.test(text) ? "USD"
      : /\bvat\b|\btin\b|philippines|manila|cebu|davao/i.test(text) ? "PHP" : /\$/.test(text) ? "USD" : "PHP";
    // merchant: first line with real letters
    const merchant = (lines.find((l) => /[a-z]{3,}/i.test(l) && !/receipt|invoice|official|tin\b|vat reg/i.test(l)) || "").replace(/[^\w&'.,\- ]/g, "").trim().slice(0, 60);
    return { amount, date, currency, merchant, category: catOf(text) };
  }
  function scanReceipt(fields, after) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.setAttribute("capture", "environment");
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      const url = URL.createObjectURL(file);
      modal(`<h2>📷 Reading the receipt…</h2><div class="scan-prev"><img src="${url}" alt="Receipt photo"></div><p class="muted small" id="ocrSt">Loading the reader…</p><div class="bar"><i id="ocrBar" style="width:5%"></i></div>`);
      try {
        const T = await loadOCR();
        const r = await T.recognize(file, "eng", { logger: (m) => { if (m.status === "recognizing text") { const b = $("#ocrBar"); if (b) b.style.width = Math.round(m.progress * 100) + "%"; const st = $("#ocrSt"); if (st) st.textContent = "Reading the text… " + Math.round(m.progress * 100) + "%"; } } });
        const g = parseReceipt(r.data.text || "");
        editForm({ title: "New expense — check the scanned details", tab: "Finances",
          obj: { type: "Expense", status: "Paid", date: g.date || today(), amount: g.amount ? String(g.amount) : "", currency: g.currency, category: g.category, label: g.merchant ? g.merchant : "Receipt" },
          fields, after });
        toast(g.amount ? "Receipt read — please check before saving" : "Could not find the total — please type it");
      } catch (e) { alert("Scan failed: " + e.message); }
      finally { setTimeout(() => URL.revokeObjectURL(url), 60000); }
    };
    inp.click();
  }
  /* ---------- project bill (invoice) ---------- */
  function billDialog(P, L, after) {
    const yr = new Date().getFullYear();
    const n = L.filter((f) => /ALAB-\d{4}-\d+/.test(f.label || "") && (f.label || "").includes("ALAB-" + yr)).length + 1;
    const due = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    modal(`<h2>🧾 Generate a project bill</h2><form class="form" id="billF">
      <label class="full">Project<select name="project"><option value="">— choose —</option>${P.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label>
      <label>Bill to<input name="client" required></label><label>Invoice no.<input name="no" value="ALAB-${yr}-${String(n).padStart(3, "0")}"></label>
      <label>Invoice date<input name="date" type="date" value="${today()}"></label><label>Due date<input name="due" type="date" value="${due}"></label>
      <label class="full">Period / service<input name="period" placeholder="e.g. Consulting services, November ${yr}"></label>
      <label>Working days<input name="days" type="number" step="any" value="0"></label><label>Daily rate<input name="rate" type="number" step="any" value="0"></label>
      <label>Per diem / expenses<input name="perdiem" type="number" step="any" value="0"></label><label>Currency<select name="currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join("")}</select></label>
      <label class="full">Payment details<textarea name="pay" rows="3" placeholder="Bank name, account name, account number, SWIFT…"></textarea></label>
      <label class="full chk"><input type="checkbox" name="record" checked> Add it to Finances as “Invoiced — unpaid”</label>
      <div class="actions"><b id="billTotal">Total: —</b><button class="btn accent" type="submit">Preview & print</button></div></form>`, (root, close) => {
      const f = $("#billF", root);
      try { f.pay.value = localStorage.getItem("alab-bill-pay") || ""; } catch (e) {}
      const tot = () => (+f.days.value || 0) * (+f.rate.value || 0) + (+f.perdiem.value || 0);
      const show = () => ($("#billTotal", root).textContent = "Total: " + money(tot(), f.currency.value));
      f.project.addEventListener("change", () => { const p = P.find((x) => x.id === f.project.value); if (!p) return;
        f.client.value = p.client || ""; f.rate.value = p.dailyRate || 0; f.currency.value = p.currency || "USD"; if (!+f.days.value) f.days.value = 0; show(); });
      f.addEventListener("input", show); show();
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const p = P.find((x) => x.id === f.project.value) || { name: "" };
        const b = { no: f.no.value.trim(), date: f.date.value, due: f.due.value, client: f.client.value.trim(), project: p.name, period: f.period.value.trim(),
          days: +f.days.value || 0, rate: +f.rate.value || 0, perdiem: +f.perdiem.value || 0, currency: f.currency.value, pay: f.pay.value.trim() };
        try { localStorage.setItem("alab-bill-pay", b.pay); } catch (er) {}
        printBill(b);
        if (f.record.checked && tot() > 0) {
          await S.add("Finances", { date: b.date, type: "Income", category: "Fees", project: b.project, label: `Invoice ${b.no} — ${b.client}`, amount: String(tot()), currency: b.currency, status: "Invoiced — unpaid", usd: "" });
          toast("Bill recorded in Finances");
        }
        close(); after();
      });
    });
  }
  function printBill(b) {
    const fmt = (v) => money(v, b.currency), total = b.days * b.rate + b.perdiem;
    const lines = [b.days && b.rate ? [`${b.period || "Consulting services"}${b.project ? " — " + b.project : ""}`, `${b.days} day${b.days > 1 ? "s" : ""} × ${fmt(b.rate)}`, b.days * b.rate] : null,
      b.perdiem ? ["Per diem / reimbursable expenses", "", b.perdiem] : null].filter(Boolean);
    const w = window.open("", "_blank");
    if (!w) return alert("Please allow pop-ups to print the bill.");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(b.no)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;700&family=Fraunces:opsz,wght@9..144,600&display=swap" rel="stylesheet">
      <style>body{font-family:Montserrat,Arial,sans-serif;color:#1e1d1b;margin:0;padding:48px;background:#fff}.inv{max-width:780px;margin:0 auto}
      .hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1e1d1b;padding-bottom:22px}
      .wm{font-family:Montserrat;line-height:1;letter-spacing:.06em;font-size:30px}.wm b{color:#9b1c1c;font-weight:500;display:block}.wm span{display:block}
      h1{font-family:Fraunces,serif;font-size:34px;margin:0;text-align:right}.meta{text-align:right;font-size:13px;color:#45423d;margin-top:6px;line-height:1.7}
      .two{display:flex;justify-content:space-between;gap:30px;margin:28px 0;font-size:13px;line-height:1.6}.two h3{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9b1c1c;margin:0 0 6px}
      table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#77726a;border-bottom:1px solid #d8d1c4;padding:8px 6px}
      td{padding:12px 6px;border-bottom:1px solid #eee8dc}.num{text-align:right;white-space:nowrap}.tot td{border:0;font-size:16px;font-weight:700;padding-top:18px}
      .pay{margin-top:30px;font-size:12px;white-space:pre-line;background:#fbf8f3;border:1px solid #e7e1d6;border-radius:8px;padding:14px 16px}.ft{margin-top:36px;font-size:12px;color:#77726a;text-align:center}
      @media print{body{padding:0}.noprint{display:none}}</style></head><body><div class="inv">
      <p class="noprint" style="text-align:right"><button onclick="print()" style="font:inherit;padding:8px 16px;border-radius:6px;border:1px solid #1e1d1b;background:#1e1d1b;color:#fff;cursor:pointer">Print / save as PDF</button></p>
      <div class="hd"><div class="wm"><b>ALAB</b><span>PARTNERS</span></div><div><h1>Invoice</h1><div class="meta">No. <b>${esc(b.no)}</b><br>Date: ${fmtDate(b.date)}<br>Due: ${fmtDate(b.due)}</div></div></div>
      <div class="two"><div><h3>From</h3><b>Alab Partners</b><br>Love Basillote, Founder<br>${esc(C.email || "")}${C.phone ? "<br>" + esc(C.phone) : ""}</div>
        <div style="text-align:right"><h3>Bill to</h3><b>${esc(b.client || "—")}</b>${b.project ? `<br>Project: ${esc(b.project)}` : ""}</div></div>
      <table><thead><tr><th>Description</th><th>Detail</th><th class="num">Amount</th></tr></thead><tbody>
        ${lines.map((l) => `<tr><td>${esc(l[0])}</td><td>${esc(l[1])}</td><td class="num">${fmt(l[2])}</td></tr>`).join("")}
        <tr class="tot"><td></td><td class="num">Total due</td><td class="num">${fmt(total)}</td></tr></tbody></table>
      ${b.pay ? `<div class="pay"><b>Payment details</b>\n${esc(b.pay)}</div>` : ""}
      <div class="ft">Thank you for your trust. · Alab Partners — Education & human capital consulting</div></div>
      <script>setTimeout(function(){print()},600)<\/script></body></html>`);
    w.document.close();
  }
  const hbars = (rows, color) => {
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return rows.length ? `<div class="hbars">${rows.map(([k, v], i) => `<div class="hb"><span>${esc(k)}</span><div class="hb-track"><i style="width:${(v / max) * 100}%;background:${color || CAT_COLORS[i % CAT_COLORS.length]}"></i></div><b>${money(v)}</b></div>`).join("")}</div>` : `<p class="muted small">No data yet.</p>`;
  };

  async function pageFinances(el) {
    await getRates();
    const L = S.list("Finances"), P = S.list("Projects");
    const years = [...new Set(L.map((f) => (f.date || "").slice(0, 4)).filter(Boolean).concat(String(new Date().getFullYear())))].sort().reverse();
    let year = pageFinances.year || years[0];
    const fields = () => [["date", "Date", "date"], ["type", "Type", ["Income", "Expense"]], ["category", "Category", [...F_CATS.Income, ...F_CATS.Expense]], ["status", "Status", F_STATUS],
      ["label", "Description", "text", 1], ["amount", "Amount (original currency)", "number"], ["currency", "Currency", CURRENCIES], ["usd", "Amount in USD (leave empty = today's rate)", "number"], ["project", "Project", ["", ...P.map((p) => p.name)], 1]];
    const add = (type) => editForm({ title: "New entry — income or expense", tab: "Finances", obj: { date: today(), type, currency: "USD", status: "Paid", category: F_CATS[type][0] }, fields: fields(), after: () => pageFinances(el) });
    el.innerHTML = `<div class="top"><div><h1>Finances</h1><p class="muted">Contracts, receipts, expenses and receivables, in USD.</p></div>
      <div class="controls" style="margin:0"><select id="fy">${years.map((y) => `<option${y === year ? " selected" : ""}>${y}</option>`).join("")}</select>
      <button class="btn ghost" id="bill">🧾 Generate project bill</button><button class="btn ghost" id="imp">⬆ Import Excel</button><button class="btn ghost" id="exp">⬇ Export Excel</button><button class="btn ghost" id="scan">📷 Scan a receipt</button><button class="btn accent" id="addN">+ New entry</button></div></div><div id="fbody"></div>`;
    $("#fy").addEventListener("change", (e) => { pageFinances.year = e.target.value; pageFinances(el); });
    $("#addN").addEventListener("click", () => add("Expense"));
    $("#scan").addEventListener("click", () => scanReceipt(fields(), () => pageFinances(el)));
    $("#imp").addEventListener("click", () => importExcel(() => pageFinances(el)));
    $("#bill").addEventListener("click", () => billDialog(P, L, () => pageFinances(el)));
    $("#exp").addEventListener("click", async () => {
      try {
        const XLSX = await loadXLSX(), Yr = L.filter((f) => (f.date || "").startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
        const row = (f) => ({ Date: f.date, Description: f.label, Category: f.category, Project: f.project, Status: f.status, Amount: +f.amount || 0, Currency: f.currency, "Amount USD": Math.round(usd(f) * 100) / 100 });
        const inc = Yr.filter((f) => f.type === "Income"), exp = Yr.filter((f) => f.type === "Expense");
        const sum = (A, paidOnly) => Math.round(A.filter((f) => !paidOnly || f.status === "Paid").reduce((s, f) => s + usd(f), 0) * 100) / 100;
        const summary = [["Alab Partners — Finances " + year], [], ["Received (paid income, USD)", sum(inc, true)], ["Invoiced, not yet paid (USD)", Math.round((sum(inc) - sum(inc, true)) * 100) / 100],
          ["Expenses paid (USD)", sum(exp, true)], ["Net cash (USD)", Math.round((sum(inc, true) - sum(exp, true)) * 100) / 100], [], ["Exported on", today()]];
        const wb = XLSX.utils.book_new();
        const ws0 = XLSX.utils.aoa_to_sheet(summary); ws0["!cols"] = [{ wch: 34 }, { wch: 16 }];
        XLSX.utils.book_append_sheet(wb, ws0, "Summary");
        const cols = [{ wch: 12 }, { wch: 46 }, { wch: 20 }, { wch: 28 }, { wch: 18 }, { wch: 12 }, { wch: 9 }, { wch: 13 }];
        const ws1 = XLSX.utils.json_to_sheet(inc.map(row)); ws1["!cols"] = cols; XLSX.utils.book_append_sheet(wb, ws1, "Income");
        const ws2 = XLSX.utils.json_to_sheet(exp.map(row)); ws2["!cols"] = cols; XLSX.utils.book_append_sheet(wb, ws2, "Expenses");
        const ws3 = XLSX.utils.json_to_sheet(P.map((p) => ({ Project: p.name, Client: p.client, Country: p.country, Status: p.status, Start: p.start, End: p.end, "Daily rate": +p.dailyRate || 0,
          "Working days (year)": +p.daysYear || 0, "Per diem": +p.perDiem || 0, "Contract value": contractValue(p), Budget: +p.budget || 0, Currency: p.currency })));
        ws3["!cols"] = [{ wch: 40 }, { wch: 24 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 18 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 9 }];
        XLSX.utils.book_append_sheet(wb, ws3, "Contracts");
        XLSX.writeFile(wb, `alabpartners-finances-${year}.xlsx`);
      } catch (e) { alert("Export failed: " + e.message); }
    });

    const Y = L.filter((f) => (f.date || "").startsWith(year));
    const paid = Y.filter((f) => f.status === "Paid");
    const received = paid.filter((f) => f.type === "Income").reduce((s, f) => s + usd(f), 0);
    const spent = paid.filter((f) => f.type === "Expense").reduce((s, f) => s + usd(f), 0);
    const isThisYear = year === String(new Date().getFullYear());
    const contracts = isThisYear ? P.filter((p) => contractValue(p) > 0) : [];
    const contracted = contracts.reduce((s, p) => s + contractValue(p), 0);
    const pendingInv = L.filter((f) => f.type === "Income" && f.status !== "Paid").reduce((s, f) => s + usd(f), 0);
    const receivable = contracted ? Math.max(0, contracted - received) : pendingInv;
    const days = contracts.reduce((s, p) => s + (+p.daysYear || 0), 0);
    const months = Array.from({ length: 12 }, (_, m) => {
      const M = paid.filter((f) => +f.date.slice(5, 7) === m + 1);
      return { i: M.filter((f) => f.type === "Income").reduce((s, f) => s + usd(f), 0), e: M.filter((f) => f.type === "Expense").reduce((s, f) => s + usd(f), 0) };
    });
    const max = Math.max(1, ...months.map((m) => Math.max(m.i, m.e)));
    const byCat = {}; paid.filter((f) => f.type === "Expense").forEach((f) => { byCat[f.category || "Other expense"] = (byCat[f.category || "Other expense"] || 0) + usd(f); });
    const byInc = {}; paid.filter((f) => f.type === "Income").forEach((f) => { byInc[f.category || "Other income"] = (byInc[f.category || "Other income"] || 0) + usd(f); });
    const incBySource = Object.keys(byInc).length < 2;
    if (incBySource) { for (const k in byInc) delete byInc[k]; paid.filter((f) => f.type === "Income").forEach((f) => { const k = f.project || "Other"; byInc[k] = (byInc[k] || 0) + usd(f); }); }
    const recByProj = (name) => Y.filter((f) => f.type === "Income" && f.status === "Paid" && f.project && (f.project.toLowerCase() === name.toLowerCase() || name.toLowerCase().includes(f.project.toLowerCase()) || f.project.toLowerCase().includes(name.toLowerCase().split(/[\s-]/)[0]))).reduce((s, f) => s + usd(f), 0);
    $("#fbody").innerHTML = `
      <div class="kpis kpis-5">
        ${contracted ? `<div class="kpi"><span>Contracted ${year}</span><b>${money(contracted)}</b><small>${contracts.length} contracts · ${days} working days</small></div>` : ""}
        <div class="kpi"><span>Received ${year}</span><b class="pos">${money(received)}</b>${contracted ? `<small>${Math.round(received / contracted * 100)}% of contracted</small>` : ""}</div>
        <div class="kpi"><span>Receivables</span><b style="color:var(--orange)">${money(receivable)}</b><small>${contracted ? "contracted − received" : "invoices not paid"}</small></div>
        <div class="kpi"><span>Expenses ${year}</span><b class="neg">${money(spent)}</b>${received ? `<small>${Math.round(spent / received * 100)}% of receipts</small>` : ""}</div>
        <div class="kpi"><span>Net cash</span><b>${money(received - spent)}</b><small>received − spent</small></div>
      </div>
      ${contracted ? `<div class="card" style="margin-bottom:16px"><div class="controls" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Collection progress</h3><span class="small muted">${money(received)} of ${money(contracted)}</span></div>
        <div class="bar" style="height:14px"><i style="width:${Math.min(100, received / contracted * 100)}%;background:linear-gradient(90deg,#2f6f68,#d9a441)"></i></div></div>` : ""}
      <div class="two"><div class="card"><div class="controls" style="justify-content:space-between"><h3 style="margin:0">Month by month</h3><div class="legend"><span><i style="background:#2f6f68"></i>Received</span><span><i style="background:#9b1c1c"></i>Spent</span></div></div>${barsChart(months, max, year)}</div>
        <div class="card"><h3>Expenses by type</h3>${donut(Object.entries(byCat), "Expenses by type")}</div></div>
      <div class="two"><div class="card"><div class="controls" style="justify-content:space-between"><h3 style="margin:0">Cumulative cash</h3><div class="legend"><span><i style="background:#2f6f68"></i>Received</span><span><i style="background:#9b1c1c"></i>Spent</span>${contracted ? `<span><i style="background:#d9a441"></i>Contracted</span>` : ""}</div></div>${cumulChart(months, contracted)}</div>
        <div class="card"><h3>Income by ${incBySource ? "source" : "type"}</h3>${donut(Object.entries(byInc), "Income")}</div></div>
      <div class="card" style="margin-bottom:16px"><h3>Contracts — contracted vs received</h3>${contracts.length ? `<table><thead><tr><th>Project</th><th class="num">Rate</th><th class="num">Days</th><th class="num">Contracted</th><th class="num">Received</th></tr></thead><tbody>${contracts.map((p) => { const r = recByProj(p.name), c = contractValue(p);
          return `<tr><td style="white-space:normal">${esc(p.name)}<div class="bar" style="margin-top:4px"><i style="width:${Math.min(100, r / c * 100)}%"></i></div></td><td class="num">${money(p.dailyRate)}</td><td class="num">${esc(p.daysYear)}</td><td class="num">${money(c)}</td><td class="num pos">${money(r)}</td></tr>`; }).join("")}</tbody></table>`
          : `<p class="muted small">Add a daily rate and working days to your projects (or import your Excel) to follow contracts here.</p>`}</div>
      <div class="controls"><input type="search" id="fq" placeholder="Search entries…"><select id="ft"><option value="">Income & expenses</option><option value="Income">Income</option><option value="Expense">Expenses</option></select><select id="fs"><option value="">All statuses</option>${F_STATUS.map((s) => `<option>${s}</option>`).join("")}</select>
      <button class="btn ghost sm" id="csv">Export CSV</button></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Project</th><th>Status</th><th class="num">Amount</th><th class="num">USD</th></tr></thead><tbody id="ftb"></tbody></table></div>`;
    const drawT = () => {
      const q = $("#fq").value.toLowerCase(), t = $("#ft").value, s = $("#fs").value;
      const F = Y.filter((f) => (!t || f.type === t) && (!s || f.status === s) && (!q || Object.values(f).join(" ").toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
      $("#ftb").innerHTML = F.map((f) => `<tr class="click" data-id="${esc(f.id)}"><td>${fmtDate(f.date)}</td><td>${esc(f.label)}</td><td>${esc(f.category)}</td><td>${esc(f.project)}</td>
        <td><span class="tag ${f.status === "Paid" ? "green" : "orange"}">${esc(f.status)}</span></td><td class="num ${f.type === "Income" ? "pos" : "neg"}">${f.type === "Expense" ? "−" : ""}${money(f.amount, f.currency)}</td><td class="num">${money(usd(f))}</td></tr>`).join("")
        || `<tr><td colspan="7" class="empty">No entries for ${year}. Use “Import Excel” to bring in your tracking workbook.</td></tr>`;
      $$("#ftb tr.click").forEach((r) => r.addEventListener("click", () => editForm({ title: "Edit entry", tab: "Finances", obj: L.find((f) => f.id === r.dataset.id), fields: fields(), after: () => pageFinances(el) })));
      return F;
    };
    ["fq", "ft", "fs"].forEach((id) => $("#" + id).addEventListener("input", drawT));
    $("#csv").addEventListener("click", () => {
      const F = drawT(), H2 = S.TABS.Finances;
      const csv = [H2.join(","), ...F.map((f) => H2.map((h) => `"${String(f[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `alabpartners-finances-${year}.csv`; a.click();
    });
    drawT();
  }

  /* ======================= Tenders & calls ======================= */
  const T_STATUS = ["To review", "Go", "Writing", "Submitted", "Won", "Lost", "Dropped"];
  const T_ACTIVE = ["To review", "Go", "Writing", "Submitted"];
  let feed = null, tTab = "watch", hiddenOpp = new Set();
  try { hiddenOpp = new Set(JSON.parse(localStorage.getItem("lp-hidden-opp") || "[]")); } catch (e) {}
  const dlTag = (s) => {
    const n = daysLeft(s);
    if (n == null) return `<span class="tag gray">No deadline given</span>`;
    return `<span class="tag ${n < 0 ? "gray" : n <= 7 ? "red" : n <= 30 ? "orange" : "green"}">${n < 0 ? "Closed" : n === 0 ? "Today!" : n + " days left"} · ${fmtDate(s)}</span>`;
  };
  async function pageTenders(el) {
    if (!feed) { try { feed = await (await fetch("../data/funding.json?t=" + Math.floor(Date.now() / 36e5))).json(); } catch (e) { feed = { updated: null, items: [] }; } }
    const tracked = S.list("Tenders");
    const act = tracked.filter((t) => T_ACTIVE.includes(t.status));
    el.innerHTML = `<div class="top"><div><h1>Tenders & calls for proposals</h1><p class="muted">Education opportunities in Asia, scanned every morning — World Bank procurement notices, EU Funding & Tenders, fundsforNGOs and news.</p></div></div>
      <div class="kpis"><div class="kpi"><span>Open opportunities</span><b>${feed.items.filter((o) => !o.deadline || daysLeft(o.deadline) >= 0).length}</b></div><div class="kpi"><span>In my pipeline</span><b>${act.length}</b></div>
      <div class="kpi"><span>Deadlines ≤ 14 days</span><b>${act.filter((t) => { const n = daysLeft(t.deadline); return n != null && n >= 0 && n <= 14; }).length}</b></div><div class="kpi"><span>Won</span><b>${tracked.filter((t) => t.status === "Won").length}</b></div></div>
      <div class="tabs">${[["watch", "Watch"], ["pipe", "My pipeline"], ["help", "Proposal helper"]].map(([k, t]) => `<button data-t="${k}" class="${k === tTab ? "on" : ""}">${t}</button>`).join("")}</div><div id="tb"></div>`;
    $$("[data-t]", el).forEach((b) => b.addEventListener("click", () => { tTab = b.dataset.t; pageTenders(el); }));
    ({ watch: tWatch, pipe: tPipe, help: tHelp })[tTab]($("#tb"), el);
  }
  function track(o, el) {
    return S.add("Tenders", { id: o.id, title: o.title, funder: o.funder, url: o.url, country: o.region, deadline: o.deadline || "", status: "To review", next: "Read the ToR / eligibility", notes: o.summary || "", added: today(), source: o.source })
      .then(() => { toast("Added to your pipeline"); pageTenders(el); });
  }
  function tWatch(body, el) {
    const items = feed.items;
    const countries = [...new Set(items.map((o) => o.region).filter(Boolean))].sort();
    const sources = [...new Set(items.map((o) => o.source))].sort();
    body.innerHTML = `<p class="small muted">Last scan: ${feed.updated ? new Date(feed.updated).toLocaleString("en-GB") : "—"}. Always check eligibility and dates on the official notice.</p>
      <div class="controls"><input type="search" id="oq" placeholder="Keyword, country, funder…"><select id="oc"><option value="">All countries</option>${countries.map((c) => `<option>${esc(c)}</option>`).join("")}</select>
      <select id="os"><option value="">All sources</option>${sources.map((c) => `<option>${esc(c)}</option>`).join("")}</select>
      <select id="ow"><option value="">Any deadline</option><option value="14">Within 14 days</option><option value="30">Within 30 days</option><option value="dated">With a deadline</option></select>
      <select id="oo"><option value="score">Most relevant</option><option value="deadline">Closest deadline</option><option value="new">Newest</option></select>
      <label class="small"><input type="checkbox" id="oh"> Show hidden</label><span class="tag" id="on"></span></div>
      <details class="card" style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:600">+ Add an opportunity found elsewhere (UNGM, ADB, DevelopmentAid, email…)</summary>
        <form class="form" id="manual" style="margin-top:12px"><label class="full">Title<input name="title" required></label><label>Funder<input name="funder"></label><label>Country<input name="country"></label>
        <label>Link<input name="url" type="url"></label><label>Deadline<input name="deadline" type="date"></label><div class="actions"><span></span><button class="btn accent">Add to pipeline</button></div></form></details>
      <div id="olist"></div>`;
    $("#manual").addEventListener("submit", async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      await S.add("Tenders", { ...f, status: "To review", next: "Read the ToR / eligibility", added: today(), source: "Manual" }); toast("Added"); tTab = "pipe"; pageTenders(el);
    });
    const draw = () => {
      const q = $("#oq").value.toLowerCase(), c = $("#oc").value, s = $("#os").value, w = $("#ow").value, o = $("#oo").value, sh = $("#oh").checked;
      let F = items.filter((x) => (sh || !hiddenOpp.has(x.id)) && (!c || x.region === c) && (!s || x.source === s) && (!q || [x.title, x.funder, x.summary, x.region].join(" ").toLowerCase().includes(q)));
      if (w === "dated") F = F.filter((x) => x.deadline); else if (w) F = F.filter((x) => { const n = daysLeft(x.deadline); return n != null && n >= 0 && n <= +w; });
      F.sort((a, b) => o === "deadline" ? (a.deadline || "9999").localeCompare(b.deadline || "9999") : o === "new" ? (b.first_seen || "").localeCompare(a.first_seen || "") : b.score - a.score);
      $("#on").textContent = F.length + " results";
      const T = S.list("Tenders");
      $("#olist").innerHTML = F.slice(0, 120).map((x) => {
        const t = T.find((y) => y.id === x.id);
        return `<article class="opp ${hiddenOpp.has(x.id) ? "hidden-opp" : ""}" data-id="${esc(x.id)}"><div class="opp-top">${dlTag(x.deadline)}<span class="stars" title="Relevance">${"★".repeat(Math.max(1, Math.min(5, Math.round(x.score / 2))))}</span>
          ${x.region ? `<span class="tag teal">${esc(x.region)}</span>` : ""}${x.type ? `<span class="tag">${esc(x.type)}</span>` : ""}<span class="muted">${esc(x.source)}</span></div>
          <h3><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></h3>${x.funder ? `<div class="small muted">${esc(x.funder)}</div>` : ""}<p>${esc(x.summary)}</p>
          <div class="acts">${t ? `<span class="tag green">In pipeline · ${esc(t.status)}</span>` : `<button class="btn sm" data-track>Track</button>`}<a class="btn ghost sm" href="${esc(x.url)}" target="_blank" rel="noopener">Open notice ↗</a>
          <button class="btn ghost sm" data-hide>${hiddenOpp.has(x.id) ? "Unhide" : "Hide"}</button></div></article>`;
      }).join("") || `<div class="empty card">No opportunity matches these filters.</div>`;
      $$("[data-track]", body).forEach((b) => b.addEventListener("click", () => { b.disabled = true; track(items.find((x) => x.id === b.closest(".opp").dataset.id), el).catch((e) => alert(e.message)); }));
      $$("[data-hide]", body).forEach((b) => b.addEventListener("click", () => {
        const id = b.closest(".opp").dataset.id; hiddenOpp.has(id) ? hiddenOpp.delete(id) : hiddenOpp.add(id);
        try { localStorage.setItem("lp-hidden-opp", JSON.stringify([...hiddenOpp])); } catch (e) {} draw();
      }));
    };
    ["oq", "oc", "os", "ow", "oo", "oh"].forEach((id) => $("#" + id).addEventListener("input", draw));
    draw();
  }
  const T_FIELDS = [["title", "Title", "text", 1], ["funder", "Funder"], ["country", "Country"], ["url", "Link", "url", 1], ["deadline", "Deadline", "date"], ["status", "Status", T_STATUS], ["next", "Next step", "text", 1], ["notes", "Notes", "textarea", 1]];
  function tPipe(body, el) {
    const T = S.list("Tenders").slice().sort((a, b) => T_STATUS.indexOf(a.status) - T_STATUS.indexOf(b.status) || (a.deadline || "9999").localeCompare(b.deadline || "9999"));
    if (!T.length) { body.innerHTML = `<div class="empty card">Nothing tracked yet. Click <b>Track</b> on an opportunity in the Watch tab.</div>`; return; }
    const gcal = (t) => { const d = (t.deadline || "").replace(/-/g, ""); return d ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("Deadline: " + t.title)}&dates=${d}/${d}&details=${encodeURIComponent(t.url || "")}` : ""; };
    body.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Deadline</th><th>Opportunity</th><th>Status</th><th>Next step</th><th></th></tr></thead><tbody>${T.map((t) => `<tr class="click" data-id="${esc(t.id)}">
      <td>${dlTag(t.deadline)}</td><td style="white-space:normal;min-width:260px"><b>${esc(t.title)}</b><div class="small muted">${esc(t.funder)} ${t.country ? "· " + esc(t.country) : ""}</div></td>
      <td><span class="tag ${t.status === "Won" ? "green" : t.status === "Lost" || t.status === "Dropped" ? "gray" : t.status === "Submitted" ? "teal" : "orange"}">${esc(t.status)}</span></td><td style="white-space:normal">${esc(t.next)}</td>
      <td><button class="btn ghost sm" data-help>Prepare</button> ${gcal(t) ? `<a class="btn ghost sm" href="${gcal(t)}" target="_blank" rel="noopener" data-stop>📅</a>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
    $$("tr.click", body).forEach((r) => r.addEventListener("click", (e) => {
      if (e.target.closest("[data-stop]")) return;
      if (e.target.closest("[data-help]")) { tHelp.id = r.dataset.id; tTab = "help"; return pageTenders(el); }
      editForm({ title: "Edit opportunity", tab: "Tenders", obj: T.find((t) => t.id === r.dataset.id), fields: T_FIELDS, after: () => pageTenders(el) });
    }));
  }
  const DOCS = ["Company registration (SEC/DTI) & business permit", "BIR registration / tax clearance", "Company profile & capability statement", "Similar assignments (references list)", "CVs of key experts (donor format)",
    "Audited financial statements (last 2–3 years)", "Signed declarations (no conflict of interest, integrity)", "Technical proposal", "Financial proposal (fees, per diem, travel)", "Joint venture / sub-consultant letters"];
  function tHelp(body) {
    const T = S.list("Tenders").filter((t) => t.status !== "Dropped");
    if (!T.length) { body.innerHTML = `<div class="empty card">Track an opportunity first (Watch tab).</div>`; return; }
    const projects = S.list("Projects").filter((p) => p.status === "Delivered" || p.status === "Ongoing");
    const cur = T.find((t) => t.id === tHelp.id) || T[0];
    body.innerHTML = `<div class="controls"><select id="hs" style="flex:1">${T.map((t) => `<option value="${esc(t.id)}"${t === cur ? " selected" : ""}>${esc(t.title)}</option>`).join("")}</select>
      <select id="hk"><option value="tech">Technical proposal (consultancy / EOI)</option><option value="grant">Grant proposal (call for proposals)</option></select></div>
      <div class="aide"><div class="card"><h3>Draft</h3><textarea id="ht" rows="26"></textarea>
        <div class="controls" style="margin-top:10px"><button class="btn" id="hc">Copy</button><a class="btn accent" id="hai" target="_blank" rel="noopener">Improve with Claude ↗</a><span class="small muted" id="hm"></span></div></div>
      <div class="card"><h3>Documents to prepare</h3><ul class="checklist">${DOCS.map((d, i) => `<li><label><input type="checkbox" data-doc="${i}"> ${esc(d)}</label></li>`).join("")}</ul>
        <h3>Tips</h3><ul class="tips"><li>Read the eligibility criteria first (firm vs individual, nationality, joint ventures).</li><li>Mirror the ToR wording in your understanding of the assignment and methodology.</li>
        <li>Choose 3–5 references that match the sector <i>and</i> the country.</li><li>Use the donor's CV format; one page per expert summary.</li><li>Plan an internal review 3 days before the deadline.</li></ul></div></div>`;
    const draw = () => {
      const t = T.find((x) => x.id === $("#hs").value), kind = $("#hk").value;
      const FEATURED = "• Basic Education Assessment Reform Roadmap 2025–2035 — Department of Education (DepEd), Philippines (2025–2026): three-phase reform roadmap based on EdCom II findings, consultations and comparative research; presented at the DepEd National Planning Conference, Feb 2026";
      const refs = [FEATURED].concat(projects.filter((p) => !/assessment reform roadmap/i.test(p.name)).slice(0, 4).map((p) => `• ${p.name} — ${p.client}${p.donor ? " / " + p.donor : ""}, ${p.country} (${(p.start || "").slice(0, 4)}–${(p.end || "").slice(0, 4)})`)).join("\n");
      const head = `${kind === "tech" ? "TECHNICAL PROPOSAL" : "GRANT PROPOSAL"} — ${t.title}\nClient / funder: ${t.funder || "…"} · Country: ${t.country || "…"} · Deadline: ${fmtDate(t.deadline)}\nNotice: ${t.url || "…"}\n`;
      const about = `Alab Partners is an education and human capital development consultancy based in the Philippines, working across Asia. Led by ${C.founder} (Ed.M. International Education Policy, Harvard; former Executive Director of Philippine Business for Education; senior consultant for development research on SDG 4, gender equality and social inclusion), the firm links education and the economy through policy research, program design and evaluation, and multi-stakeholder partnerships. Recent work includes the Basic Education Assessment Reform Roadmap 2025–2035 for the Philippine Department of Education.\nContact: ${C.founder}, Founder — ${C.email} — ${C.phone || ""}`;
      $("#ht").value = kind === "tech" ? [head,
        "1. COMPANY PROFILE", about, "",
        "2. RELEVANT EXPERIENCE", refs, "",
        "3. UNDERSTANDING OF THE ASSIGNMENT", "Context: … (education sector, policy framework, recent reforms)\nObjectives of the assignment as we understand them: …\nKey challenges and risks: …", "",
        "4. APPROACH AND METHODOLOGY", "Overall approach: evidence-based, participatory, aligned with national priorities, structured around an explicit theory of change and a phased roadmap (as in our DepEd assessment reform roadmap: diagnosis → quick wins → institutionalization → culture change).\nPhase 1 — Inception: desk review, stakeholder mapping, inception report.\nPhase 2 — Data collection: KIIs, FGDs, surveys, classroom observation…\nPhase 3 — Analysis and validation workshop.\nPhase 4 — Final report and dissemination.", "",
        "5. WORK PLAN", "Month 1: …\nMonth 2–3: …\nMonth 4: …", "",
        "6. TEAM COMPOSITION", `Team leader: ${C.founder} — education policy expert\nKey expert 2: …\nKey expert 3: …`, "",
        "7. DELIVERABLES", "Inception report · Data collection tools · Draft report · Validation workshop · Final report & policy brief", "",
        "8. QUALITY ASSURANCE & ETHICS", "Peer review of deliverables, safeguarding and informed consent, data protection.",
      ].join("\n") : [head,
        "1. ORGANIZATION", about, "",
        "2. PROBLEM STATEMENT", "Learning outcomes, access gaps, target population, evidence…", "",
        "3. PROJECT DESCRIPTION", "Title · location · duration · beneficiaries\nGoal: …\nSpecific objectives: 1) … 2) … 3) …", "",
        "4. ACTIVITIES AND TIMELINE", "…", "",
        "5. EXPECTED RESULTS AND INDICATORS", "Output and outcome indicators, baseline, targets, means of verification.", "",
        "6. PARTNERSHIPS", "Government counterparts, schools, private sector, civil society…", "",
        "7. BUDGET SUMMARY", "Personnel · activities · travel · M&E · indirect costs (≤ x%) · co-funding", "",
        "8. TRACK RECORD", refs,
      ].join("\n");
      $("#hai").href = "https://claude.ai/new?q=" + encodeURIComponent(`You help Alab Partners, an education consultancy in Asia, answer this opportunity: ${t.title} (${t.url || "no link"}). Improve the draft below to match the ToR/call (criteria, keywords, structure). Do not invent figures or references.\n\n${$("#ht").value}`.slice(0, 6000));
      const key = "lp-docs-" + t.id; let ck = []; try { ck = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
      $$("[data-doc]", body).forEach((c) => { c.checked = ck.includes(+c.dataset.doc); c.onchange = () => { try { localStorage.setItem(key, JSON.stringify($$("[data-doc]:checked", body).map((x) => +x.dataset.doc))); } catch (e) {} }; });
    };
    $("#hs").addEventListener("change", draw); $("#hk").addEventListener("change", draw);
    $("#hc").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("#ht").value); $("#hm").textContent = "Copied ✓"; } catch (e) { $("#ht").select(); } });
    draw();
  }

  /* ======================= Talent pool ======================= */
  const ROLES = ["Education policy specialist", "Teacher training / professional development", "Monitoring & evaluation (education)", "Early-grade reading / literacy", "TVET & skills development",
    "Early childhood education", "EdTech / digital learning", "Education economist", "Gender & inclusive education", "Curriculum & assessment", "Higher education", "Education data / EMIS"];
  const COUNTRIES = ["Philippines", "Cambodia", "Laos", "Vietnam", "Indonesia", "Thailand", "Myanmar", "Timor-Leste", "Bangladesh", "Nepal", "Pakistan", "Mongolia", "Pacific"];
  const T_F = [["name", "Full name", "text", 1], ["headline", "Headline", "text", 1], ["expertise", "Expertise", ROLES.concat("Other")], ["country", "Country"], ["languages", "Languages"], ["rating", "Fit (1–5)", ["", "1", "2", "3", "4", "5"]],
    ["email", "Email", "email"], ["phone", "Phone"], ["linkedin", "LinkedIn / profile URL", "url", 1], ["source", "Where found (URL)", "text", 1], ["summary", "Short description", "textarea", 1]];
  let talTab = "pool";
  function pageTalents(el) {
    const L = S.list("Talents");
    el.innerHTML = `<div class="top"><div><h1>Talent pool</h1><p class="muted">Experts in education development for your teams and proposals.</p></div><button class="btn accent" id="addT">+ Add a talent</button></div>
      <div class="tabs">${[["pool", `Pool (${L.length})`], ["find", "Find talent"], ["potential", "Potential for projects"], ["import", "Quick import"]].map(([k, t]) => `<button data-t="${k}" class="${k === talTab ? "on" : ""}">${t}</button>`).join("")}</div><div id="tt"></div>`;
    $$("[data-t]", el).forEach((b) => b.addEventListener("click", () => { talTab = b.dataset.t; pageTalents(el); }));
    $("#addT").addEventListener("click", () => editForm({ title: "New talent", tab: "Talents", obj: { added: today(), expertise: ROLES[0] }, fields: T_F, after: () => pageTalents(el) }));
    ({ pool: talPool, find: talFind, potential: talPotential, import: talImport })[talTab]($("#tt"), el);
  }
  const hue = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  function talPool(body, el) {
    const L = S.list("Talents");
    body.innerHTML = `<div class="controls"><input type="search" id="kq" placeholder="Search name, skill, country, language…"><select id="ke"><option value="">All expertise</option>${ROLES.map((r) => `<option>${r}</option>`).join("")}</select>
      <select id="kc"><option value="">All countries</option>${[...new Set(L.map((t) => t.country).filter(Boolean))].sort().map((c) => `<option>${esc(c)}</option>`).join("")}</select></div><div id="kl"></div>`;
    const draw = () => {
      const q = $("#kq").value.toLowerCase(), e = $("#ke").value, c = $("#kc").value;
      const F = L.filter((t) => (!e || t.expertise === e) && (!c || t.country === c) && (!q || Object.values(t).join(" ").toLowerCase().includes(q))).sort((a, b) => (+b.rating || 0) - (+a.rating || 0));
      $("#kl").innerHTML = F.length ? `<div class="tal-grid">${F.map((t) => `<div class="card tal" data-id="${esc(t.id)}">
        <div class="head"><div class="ava" style="background:hsl(${hue(t.name)} 45% 45%)">${esc((t.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase())}</div>
        <div><b>${esc(t.name)}</b><div class="small muted">${esc(t.headline)}</div></div></div>
        <div><span class="tag teal">${esc(t.expertise)}</span> ${t.country ? `<span class="tag">${esc(t.country)}</span>` : ""} ${t.rating ? `<span class="stars">${"★".repeat(+t.rating)}</span>` : ""}</div>
        <p class="small" style="margin:0;color:var(--ink-2)">${esc(t.summary)}</p>${t.languages ? `<div class="small muted">🗣 ${esc(t.languages)}</div>` : ""}
        <div class="contacts">${t.email ? `<a href="mailto:${esc(t.email)}">✉ ${esc(t.email)}</a>` : ""}${t.phone ? `<a href="tel:${esc(t.phone.replace(/\s/g, ""))}">☎ ${esc(t.phone)}</a>` : ""}${t.linkedin ? `<a href="${esc(t.linkedin)}" target="_blank" rel="noopener">in Profile</a>` : ""}${t.source && /^https?:/.test(t.source) ? `<a href="${esc(t.source)}" target="_blank" rel="noopener">Source ↗</a>` : ""}</div>
        <div><button class="btn ghost sm" data-edit>Edit</button></div></div>`).join("")}</div>`
        : `<div class="empty card">No talent yet. Use <b>Find talent</b> to search the web, then <b>Quick import</b> to create a card in seconds.</div>`;
      $$("[data-edit]", body).forEach((b) => b.addEventListener("click", () => editForm({ title: "Edit talent", tab: "Talents", obj: L.find((t) => t.id === b.closest(".tal").dataset.id), fields: T_F, after: () => pageTalents(el) })));
    };
    ["kq", "ke", "kc"].forEach((id) => $("#" + id).addEventListener("input", draw));
    draw();
  }
  /* ---------- talent matching ---------- */
  const STOP = new Set("a an the and or of for to in on at by with from into review design study project support phase program programme services technical assistance development consultant consultancy national country final report".split(" "));
  const keywordsOf = (txt) => [...new Set(String(txt || "").toLowerCase().replace(/[^\p{L}\p{N}\s&-]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))];
  /* score a pool talent against keywords: name/expertise/headline weigh more than the summary */
  function scoreTalent(t, kws) {
    const hay = { strong: `${t.expertise} ${t.headline}`.toLowerCase(), mid: `${t.country} ${t.languages}`.toLowerCase(), weak: `${t.summary} ${t.name}`.toLowerCase() };
    return kws.reduce((sc, k) => sc + (hay.strong.includes(k) ? 3 : 0) + (hay.mid.includes(k) ? 2 : 0) + (hay.weak.includes(k) ? 1 : 0), 0);
  }
  const regionName = (cc) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(cc); } catch (e) { return cc || ""; } };
  /* experts who published on the topic (OpenAlex: open catalogue of research & reports) */
  async function findExperts(query) {
    const key = "alab-ox:" + query.toLowerCase();
    try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c) return c; } catch (e) {}
    const url = "https://api.openalex.org/works?search=" + encodeURIComponent(query) + "&filter=from_publication_date:2012-01-01&per-page=100&select=title,publication_year,authorships,doi,id";
    const r = await fetch(url); if (!r.ok) throw new Error("Expert search unavailable (" + r.status + ")");
    const works = (await r.json()).results || [];
    const by = {};
    works.forEach((w) => (w.authorships || []).slice(0, 6).forEach((a) => {
      const id = a.author?.id; if (!id || !a.author.display_name) return;
      const e = by[id] || (by[id] = { id, name: a.author.display_name, orcid: a.author.orcid || "", inst: "", cc: "", n: 0, last: 0, title: "", url: "" });
      e.n++; const inst = (a.institutions || [])[0];
      if (inst && w.publication_year >= e.last) { e.inst = inst.display_name || e.inst; e.cc = (a.countries || [])[0] || inst.country_code || e.cc; }
      if (w.publication_year >= e.last) { e.last = w.publication_year; e.title = w.title || e.title; e.url = w.doi || w.id; }
    }));
    const list = Object.values(by).sort((x, y) => y.n - x.n || y.last - x.last).slice(0, 15);
    try { sessionStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
    return list;
  }
  const guessRole = (txt) => { const KW = [[/m&e|monitoring|evaluation|impact/i, 2], [/reading|literacy|egra/i, 3], [/tvet|vocational|skills|workforce/i, 4], [/early childhood|ecce|ecd\b/i, 5], [/edtech|digital|ict|mobile/i, 6], [/econom/i, 7], [/gender|inclusi|disabilit/i, 8], [/curricul|assessment/i, 9], [/higher education|universit/i, 10], [/emis|data/i, 11], [/teacher|training|professional development/i, 1]];
    return ROLES[(KW.find(([re]) => re.test(txt)) || [0, 0])[1]]; };
  function expertCard(e, query, onAdd) {
    const pool = S.list("Talents"), inPool = pool.some((t) => (t.name || "").toLowerCase() === e.name.toLowerCase());
    const li = "https://www.linkedin.com/search/results/people/?keywords=" + encodeURIComponent(e.name);
    return `<div class="card tal ext"><div class="head"><div class="ava" style="background:hsl(${hue(e.name)} 35% 50%)">${esc(e.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase())}</div>
      <div><b>${esc(e.name)}</b><div class="small muted">${esc(e.inst || "Independent / unknown affiliation")}${e.cc ? " · " + esc(regionName(e.cc)) : ""}</div></div></div>
      <div class="small"><span class="tag teal">${e.n} publication${e.n > 1 ? "s" : ""} on this</span> <span class="tag">latest ${e.last}</span></div>
      <p class="small muted" style="margin:0">“${esc((e.title || "").slice(0, 120))}${(e.title || "").length > 120 ? "…" : ""}”</p>
      <div class="contacts"><a href="${esc(e.id)}" target="_blank" rel="noopener">Profile ↗</a>${e.orcid ? `<a href="${esc(e.orcid)}" target="_blank" rel="noopener">ORCID ↗</a>` : ""}<a href="${esc(li)}" target="_blank" rel="noopener">in LinkedIn search</a></div>
      <div>${inPool ? `<span class="tag green">In your pool</span>` : `<button class="btn ghost sm" data-addx="${esc(e.id)}">+ Add to pool</button>`}</div></div>`;
  }
  function bindAdd(root, list, query, after) {
    $$("[data-addx]", root).forEach((b) => b.addEventListener("click", async () => {
      const e = list.find((x) => x.id === b.dataset.addx); b.disabled = true;
      try {
        await S.add("Talents", { name: e.name, headline: e.inst || "", expertise: guessRole(query + " " + e.title), country: e.cc ? regionName(e.cc) : "", languages: "", email: "", phone: "", linkedin: "",
          source: e.id, summary: `${e.n} publication(s) on “${query}”, latest ${e.last}: ${e.title}`.slice(0, 320), rating: "", added: today() });
        b.outerHTML = `<span class="tag green">Added ✓</span>`; toast("Added to your pool");
      } catch (er) { alert(er.message); b.disabled = false; }
    }));
  }
  function poolMatches(kws, min = 2) {
    return S.list("Talents").map((t) => [t, scoreTalent(t, kws)]).filter(([, sc]) => sc >= min).sort((a, b) => b[1] - a[1] || (+b[0].rating || 0) - (+a[0].rating || 0));
  }
  const miniTal = ([t, sc]) => `<div class="card tal mini"><div class="head"><div class="ava" style="background:hsl(${hue(t.name)} 45% 45%)">${esc((t.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase())}</div>
      <div><b>${esc(t.name)}</b><div class="small muted">${esc(t.headline || t.expertise)}${t.country ? " · " + esc(t.country) : ""}</div></div></div>
      <div class="small"><span class="tag green">match ${sc}</span> ${t.rating ? `<span class="stars">${"★".repeat(+t.rating)}</span>` : ""}</div>
      <div class="contacts">${t.email ? `<a href="mailto:${esc(t.email)}">✉ Email</a>` : ""}${t.linkedin ? `<a href="${esc(t.linkedin)}" target="_blank" rel="noopener">in Profile</a>` : ""}</div></div>`;

  let talQuery = "";
  function talFind(body, el) {
    body.innerHTML = `<form class="find-bar" id="ff"><input id="fq2" type="search" placeholder="Keywords — e.g. early grade reading Cambodia, TVET Indonesia, teacher training Philippines" value="${esc(talQuery)}" autofocus><button class="btn accent">Search</button></form>
      <div id="fres"><p class="muted small">Type a few keywords. You get the people from your pool who fit, then experts who published on the topic (open research & report catalogue), with a one-click “Add to pool”.</p></div>`;
    const run = async () => {
      const q = $("#fq2").value.trim(); talQuery = q; if (!q) return;
      const kws = keywordsOf(q), mine = poolMatches(kws, 1);
      $("#fres").innerHTML = `<h3>From your pool <span class="muted small">(${mine.length})</span></h3>${mine.length ? `<div class="tal-grid">${mine.slice(0, 9).map(miniTal).join("")}</div>` : `<p class="muted small">Nobody in your pool matches yet.</p>`}
        <h3 style="margin-top:22px">Experts who published on this</h3><div id="fx2"><p class="muted small">Searching…</p></div>
        <p class="small muted" style="margin-top:14px"><a href="https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(q)}" target="_blank" rel="noopener">Also search LinkedIn for “${esc(q)}” ↗</a> · Only keep contact details people publish themselves.</p>`;
      try {
        const list = await findExperts(q);
        $("#fx2").innerHTML = list.length ? `<div class="tal-grid">${list.map((e) => expertCard(e, q)).join("")}</div>` : `<p class="muted small">No published expert found — try broader keywords.</p>`;
        bindAdd($("#fx2"), list, q);
      } catch (e) { $("#fx2").innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
    };
    $("#ff").addEventListener("submit", (e) => { e.preventDefault(); run(); });
    if (talQuery) run();
  }
  /* people suggested automatically for each tracked project (lead, proposal, ongoing) */
  function talPotential(body) {
    const P = S.list("Projects").filter((p) => ["Lead", "Proposal", "Ongoing"].includes(p.status));
    if (!P.length) { body.innerHTML = `<div class="empty card">No tracked project yet. Projects with status Lead, Proposal or Ongoing get suggested people here.</div>`; return; }
    body.innerHTML = `<p class="muted small">For every project you track, people are searched automatically from its title, country and notes.</p>` +
      P.map((p, i) => `<div class="card pot"><div class="controls" style="justify-content:space-between;margin:0 0 10px"><div><span class="tag ${P_COLOR[p.status] || ""}">${esc(p.status)}</span> <b>${esc(p.name)}</b><span class="small muted"> · ${esc(p.client || "")}${p.country ? " · " + esc(p.country) : ""}</span></div>
        <button class="btn ghost sm" data-goq="${esc(p.name + " " + (p.country || ""))}">Refine search</button></div><div id="pot${i}"><p class="muted small">Searching…</p></div></div>`).join("");
    $$("[data-goq]", body).forEach((b) => b.addEventListener("click", () => { talQuery = b.dataset.goq; talTab = "find"; pageTalents(body.closest("#page")); }));
    P.forEach(async (p, i) => {
      const box = $("#pot" + i, body), kws = keywordsOf(`${p.name} ${p.country} ${p.notes}`);
      const q = keywordsOf(`${p.name} ${p.country}`).slice(0, 6).join(" ");
      const mine = poolMatches(kws, 3).slice(0, 4); /* country alone is not enough */
      let ext = [];
      try { ext = (await findExperts(q)).slice(0, 4); } catch (e) {}
      if (!box) return;
      box.innerHTML = `${mine.length ? `<div class="small muted" style="margin-bottom:6px">From your pool</div><div class="tal-grid">${mine.map(miniTal).join("")}</div>` : ""}
        ${ext.length ? `<div class="small muted" style="margin:12px 0 6px">Published experts</div><div class="tal-grid">${ext.map((e) => expertCard(e, q)).join("")}</div>` : ""}
        ${!mine.length && !ext.length ? `<p class="muted small">No match yet — add notes or keywords to the project.</p>` : ""}`;
      bindAdd(box, ext, q);
    });
  }
  function talImport(body, el) {
    body.innerHTML = `<div class="aide"><div class="card"><h3>Paste a public profile</h3><p class="small muted">Paste the text of a LinkedIn profile, a bio, a report's author note or an email signature. The card fills itself in: name, email, phone, LinkedIn, languages, country and expertise. Check it, then save.</p>
      <textarea id="ip" rows="14" placeholder="Paste here…"></textarea><div class="controls" style="margin-top:10px"><input id="iu" placeholder="Source URL (where you found it)" style="flex:1"><button class="btn accent" id="ig">Create card</button>
      <a class="btn ghost" id="iai" target="_blank" rel="noopener">Summarize with Claude ↗</a></div></div>
      <div class="card"><h3>What gets detected</h3><ul class="tips"><li>Email addresses and phone numbers</li><li>LinkedIn URL</li><li>Languages, countries of Asia</li><li>Expertise from keywords (M&E, literacy, TVET…)</li><li>A short description from the first lines</li></ul></div></div>`;
    const parse = (txt) => {
      const lines = txt.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      const email = (txt.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [""])[0];
      const phone = (txt.match(/(\+\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?){2,4}\d{3,4}/) || [""])[0].trim();
      const li = (txt.match(/https?:\/\/(www\.)?linkedin\.com\/in\/[\w%-]+\/?/i) || [""])[0];
      const langs = ["English", "Filipino", "Tagalog", "Cebuano", "Khmer", "Lao", "Vietnamese", "Bahasa", "Indonesian", "Thai", "French", "Spanish", "Mandarin", "Bengali", "Nepali", "Burmese", "Tetum"].filter((l) => new RegExp("\\b" + l + "\\b", "i").test(txt));
      const country = COUNTRIES.find((c) => new RegExp(c, "i").test(txt)) || "";
      const KW = [[/m&e|monitoring|evaluation|impact/i, 2], [/reading|literacy|egra/i, 3], [/tvet|vocational|skills|workforce/i, 4], [/early childhood|ecce|ecd\b/i, 5], [/edtech|digital|ict/i, 6], [/econom/i, 7], [/gender|inclusi|disabilit/i, 8], [/curricul|assessment/i, 9], [/higher education|universit/i, 10], [/emis|data/i, 11], [/teacher|training|professional development/i, 1], [/policy/i, 0]];
      const exp = (KW.find(([re]) => re.test(txt)) || [0, 0])[1];
      const name = lines.find((l) => /^[A-ZÀ-Ý][\w'’.-]+(\s+[A-ZÀ-Ý][\w'’.-]+){1,3}$/.test(l) && !/@/.test(l)) || lines[0] || "";
      const headline = lines.find((l) => l !== name && l.length < 140 && /specialist|consultant|expert|advisor|adviser|manager|director|officer|lead|researcher|professor|teacher/i.test(l)) || "";
      const summary = lines.filter((l) => l !== name && l !== headline && l.length > 40).slice(0, 2).join(" ").slice(0, 320);
      return { name, headline, email, phone: phone.replace(/\D/g, "").length >= 8 ? phone : "", linkedin: li, languages: langs.join(", "), country, expertise: ROLES[exp], summary, rating: "", added: today() };
    };
    $("#ip").addEventListener("input", () => { $("#iai").href = "https://claude.ai/new?q=" + encodeURIComponent(`Write a 3-line talent card (expertise, years of experience, countries, languages, notable employers) from this public profile, for an education consultancy's talent pool:\n\n${$("#ip").value}`.slice(0, 6000)); });
    $("#ig").addEventListener("click", () => {
      const t = $("#ip").value.trim(); if (!t) return $("#ip").focus();
      editForm({ title: "Check the talent card", tab: "Talents", obj: { ...parse(t), source: $("#iu").value.trim() }, fields: T_F, after: () => { talTab = "pool"; pageTalents(el); } });
    });
  }

  /* ======================= Cocolove ======================= */
  function pageCocolove(el) {
    el.innerHTML = `<div class="cocolove-hero"><div><p style="font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin:0 0 8px">Side project</p><h2>Cocolove 🥥</h2>
      <p>Sponsor a dwarf coconut tree on the family farm in Barangay Nato, Esperanza, Agusan del Sur (1.25 ha, 231 trees): give it a name, follow it grow like a Tamagotchi — seasons, weather, first flowers, first harvest — and watch the farm live.</p>
      <a class="btn" href="https://quentin-ravignan.github.io/Cocolove/" target="_blank" rel="noopener" style="background:#173b3a">Open Cocolove ↗</a></div>
      <div style="font-size:9rem;text-align:center;line-height:1">🌴</div></div>
      <div class="card" style="margin-top:16px"><h3>Status</h3><p class="small muted" style="margin:0">Prototype: adoptions and payments are simulated in the visitor's browser; the live camera is a demo scene that follows the real time and weather in Esperanza. Plans: $1 (dried coconut), $5 (+ coconut water), $10 (+ coconut oil and a farm tour). To do: planting date of the 231 seedlings, payment provider.</p></div>`;
  }

  boot();
})();
