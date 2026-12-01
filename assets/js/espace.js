/* Alab Partners private workspace — pages: Projects, Finances, Tenders, Talent pool, Love Banana. */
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

  const LOGO = `<svg viewBox="0 0 40 40" width="30" height="30" class="mark" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#12233d"/><path d="M20 6c1 6 9 9 9 18a9 9 0 0 1-18 0c0-6 4-8 5-12 2 3 2 5 4 6 1-4 0-8 0-12z" fill="none" stroke="#f3b23c" stroke-width="2.4" stroke-linecap="round"/><path d="M20 22c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#e8664a"/></svg>`;
  const GOOGLE = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.6 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

  /* ======================= boot / gate ======================= */
  async function boot() {
    if (S.demo) return start({ name: "Demo", email: "demo mode" });
    const s = S.session();
    if (s && S.allowed(s.email)) return start(s);
    gate(s);
  }
  function gate(s, err) {
    const denied = s && !S.allowed(s.email);
    let body;
    if (!C.googleClientId) body = `<div class="notice"><strong>Google sign-in is not configured yet.</strong> Add <code>googleClientId</code> and Love's Gmail address in <code>assets/js/config.js</code>.</div>`;
    else if (denied) body = `<div class="notice err">The account <strong>${esc(s.email)}</strong> has no access to this workspace.</div><button class="btn ghost" id="out">Use another account</button>`;
    else body = `<p class="muted">Sign in with your Google account to open your workspace.</p><button class="btn-google" id="in">${GOOGLE}<span>Sign in with Google</span></button>`;
    app.innerHTML = `<div class="gate"><div class="gate-card">${LOGO.replace('width="30" height="30"', 'width="64" height="64"')}
      <h1>Private workspace</h1>${body}${err ? `<div class="notice err">${esc(err)}</div>` : ""}
      <p class="small muted" style="margin-top:22px"><a href="?demo">Preview with demo data</a> · <a href="../">Public site</a></p></div></div>`;
    $("#out")?.addEventListener("click", S.signOut);
    $("#in")?.addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      try { const ss = await S.signIn(); ss && S.allowed(ss.email) ? start(ss) : gate(ss); } catch (er) { gate(null, er.message); }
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
    ["banana", "🍌", "Love Banana", pageBanana],
  ];
  function shell(user) {
    app.innerHTML = `${S.demo ? `<div class="demo-banner">Demo mode — fictional data, nothing is saved</div>` : ""}
      <div class="shell"><aside class="side"><a class="brand" href="../">${LOGO}Alab Partners</a>
        ${PAGES.map(([k, i, t]) => `<a class="nav" href="#${k}" data-k="${k}"><span class="i">${i}</span>${t}</a>`).join("")}
        <div class="who">${user.picture ? `<img src="${esc(user.picture)}" alt="" referrerpolicy="no-referrer">` : ""}<div><div>${esc(user.name || user.email)}</div>
        ${S.url ? `<a href="${S.url}" target="_blank" rel="noopener" style="color:#9fb0c8;font-size:.78rem">Open data sheet ↗</a><br>` : ""}<button id="signout">${S.demo ? "Exit demo" : "Sign out"}</button></div></div>
      </aside><main class="main" id="page"></main></div>`;
    $("#signout").addEventListener("click", () => (S.demo ? (location.href = location.pathname) : S.signOut()));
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
    ["start", "Start", "date"], ["end", "End", "date"], ["budget", "Budget", "number"], ["currency", "Currency", CURRENCIES], ["progress", "Progress (%)", "number"], ["notes", "Notes", "textarea", 1]];
  let pView = "cards";
  function pageProjects(el) {
    const L = S.list("Projects");
    const active = L.filter((p) => p.status === "Ongoing");
    const pipe = L.filter((p) => ["Lead", "Proposal"].includes(p.status));
    const due = active.filter((p) => { const n = daysLeft(p.end); return n != null && n <= 30; });
    el.innerHTML = `<div class="top"><div><h1>Projects</h1><p class="muted">Ongoing assignments, proposals and past work.</p></div>
      <div class="controls" style="margin:0"><button class="btn ghost sm" data-v="cards">Cards</button><button class="btn ghost sm" data-v="board">Board</button><button class="btn accent" id="addP">+ New project</button></div></div>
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
    const draw = () => {
      const q = $("#pq").value.toLowerCase(), st = $("#ps").value;
      const F = L.filter((p) => (!st || p.status === st) && (!q || Object.values(p).join(" ").toLowerCase().includes(q)))
        .sort((a, b) => P_STATUS.indexOf(a.status) - P_STATUS.indexOf(b.status) || (a.end || "").localeCompare(b.end || ""));
      $$("[data-v]", el).forEach((b) => b.classList.toggle("accent", b.dataset.v === pView));
      $("#plist").innerHTML = !F.length ? `<div class="empty card">No project yet — add your first one.</div>`
        : pView === "board" ? `<div class="board">${["Lead", "Proposal", "Ongoing", "Delivered"].map((s) => { const c = F.filter((p) => p.status === s); return `<div class="col"><h3>${s}<span>${c.length}</span></h3>${c.map(card).join("")}</div>`; }).join("")}</div>`
        : `<div class="proj-grid">${F.map(card).join("")}</div>`;
      $$(".proj", el).forEach((c) => c.addEventListener("click", () => editForm({ title: "Edit project", tab: "Projects", obj: L.find((p) => p.id === c.dataset.id), fields: P_FIELDS, after: () => pageProjects(el) })));
    };
    $("#pq").addEventListener("input", draw); $("#ps").addEventListener("change", draw);
    $$("[data-v]", el).forEach((b) => b.addEventListener("click", () => { pView = b.dataset.v; draw(); }));
    $("#addP").addEventListener("click", () => editForm({ title: "New project", tab: "Projects", obj: { status: "Lead", currency: "USD", progress: "0" }, fields: P_FIELDS, after: () => pageProjects(el) }));
    draw();
  }

  /* ======================= Finances ======================= */
  const F_CATS = { Income: ["Fees", "Grant", "Reimbursement", "Other income"], Expense: ["Travel", "Subcontractors", "Staff", "Software & tools", "Office", "Admin & accounting", "Taxes", "Marketing", "Other expense"] };
  const F_STATUS = ["Paid", "To invoice", "Invoiced — unpaid", "To pay"];
  let rates = null;
  async function getRates() {
    if (rates) return rates;
    try { const r = await (await fetch("https://open.er-api.com/v6/latest/USD")).json(); if (r.rates) rates = r.rates; } catch (e) {}
    return (rates = rates || { USD: 1, PHP: 58, EUR: 0.92, GBP: 0.78, AUD: 1.5, SGD: 1.34, KHR: 4050, LAK: 21500, VND: 25400, THB: 35, IDR: 16000 });
  }
  const usd = (f) => (+f.amount || 0) / ((rates && rates[f.currency]) || 1);
  async function pageFinances(el) {
    await getRates();
    const L = S.list("Finances");
    const years = [...new Set(L.map((f) => (f.date || "").slice(0, 4)).filter(Boolean).concat(String(new Date().getFullYear())))].sort().reverse();
    let year = pageFinances.year || years[0];
    const fields = () => [["date", "Date", "date"], ["type", "Type", ["Income", "Expense"]], ["category", "Category", [...F_CATS.Income, ...F_CATS.Expense]], ["status", "Status", F_STATUS],
      ["label", "Description", "text", 1], ["amount", "Amount", "number"], ["currency", "Currency", CURRENCIES], ["project", "Project", ["", ...S.list("Projects").map((p) => p.name)], 1]];
    const add = (type) => editForm({ title: type === "Income" ? "New income" : "New expense", tab: "Finances", obj: { date: today(), type, currency: "USD", status: "Paid", category: F_CATS[type][0] }, fields: fields(), after: () => pageFinances(el) });
    el.innerHTML = `<div class="top"><div><h1>Finances</h1><p class="muted">Income, expenses and invoices. Totals converted to USD at today's rate.</p></div>
      <div class="controls" style="margin:0"><select id="fy">${years.map((y) => `<option${y === year ? " selected" : ""}>${y}</option>`).join("")}</select>
      <button class="btn ghost" id="addE">+ Expense</button><button class="btn accent" id="addI">+ Income</button></div></div><div id="fbody"></div>`;
    $("#fy").addEventListener("change", (e) => { pageFinances.year = e.target.value; pageFinances(el); });
    $("#addI").addEventListener("click", () => add("Income")); $("#addE").addEventListener("click", () => add("Expense"));
    const Y = L.filter((f) => (f.date || "").startsWith(year));
    const paid = Y.filter((f) => f.status === "Paid");
    const inc = paid.filter((f) => f.type === "Income").reduce((s, f) => s + usd(f), 0);
    const exp = paid.filter((f) => f.type === "Expense").reduce((s, f) => s + usd(f), 0);
    const pending = L.filter((f) => f.type === "Income" && f.status !== "Paid").reduce((s, f) => s + usd(f), 0);
    const months = Array.from({ length: 12 }, (_, m) => {
      const M = paid.filter((f) => +f.date.slice(5, 7) === m + 1);
      return { i: M.filter((f) => f.type === "Income").reduce((s, f) => s + usd(f), 0), e: M.filter((f) => f.type === "Expense").reduce((s, f) => s + usd(f), 0) };
    });
    const max = Math.max(1, ...months.map((m) => Math.max(m.i, m.e)));
    const W = 720, H = 240, bw = 18, gx = W / 12;
    const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly income and expenses ${year}">
      ${[0.25, 0.5, 0.75, 1].map((t) => `<line x1="0" x2="${W}" y1="${200 - t * 180}" y2="${200 - t * 180}" stroke="#eee9df"/><text x="0" y="${196 - t * 180}" font-size="10" fill="#9aa5b8">${money(max * t)}</text>`).join("")}
      ${months.map((m, k) => `<g><title>${new Date(2000, k).toLocaleString("en", { month: "long" })}: income ${money(m.i)}, expenses ${money(m.e)}</title>
        <rect x="${k * gx + gx / 2 - bw - 1}" y="${200 - (m.i / max) * 180}" width="${bw}" height="${(m.i / max) * 180}" rx="3" fill="#1f8a83"/>
        <rect x="${k * gx + gx / 2 + 1}" y="${200 - (m.e / max) * 180}" width="${bw}" height="${(m.e / max) * 180}" rx="3" fill="#e8664a"/>
        <text x="${k * gx + gx / 2}" y="${H - 22}" font-size="11" text-anchor="middle" fill="#6b7890">${new Date(2000, k).toLocaleString("en", { month: "short" })}</text></g>`).join("")}
      <line x1="0" x2="${W}" y1="200" y2="200" stroke="#c9c1b3"/></svg>`;
    const byProject = {};
    Y.forEach((f) => { const k = f.project || "General / overhead"; byProject[k] = byProject[k] || { i: 0, e: 0 }; byProject[k][f.type === "Income" ? "i" : "e"] += usd(f); });
    $("#fbody").innerHTML = `<div class="kpis"><div class="kpi"><span>Income ${year}</span><b class="pos">${money(inc)}</b></div><div class="kpi"><span>Expenses ${year}</span><b class="neg">${money(exp)}</b></div>
      <div class="kpi"><span>Net result</span><b>${money(inc - exp)}</b></div><div class="kpi"><span>To invoice / unpaid</span><b style="color:var(--orange)">${money(pending)}</b></div></div>
      <div class="two"><div class="card"><div class="controls" style="justify-content:space-between"><h3 style="margin:0">Month by month</h3><div class="legend"><span><i style="background:#1f8a83"></i>Income</span><span><i style="background:#e8664a"></i>Expenses</span></div></div>${chart}</div>
      <div class="card"><h3>By project</h3><table><tbody>${Object.entries(byProject).sort((a, b) => b[1].i - a[1].i).map(([k, v]) => `<tr><td style="white-space:normal">${esc(k)}</td><td class="num pos">${money(v.i)}</td><td class="num neg">${v.e ? "−" + money(v.e) : ""}</td></tr>`).join("") || `<tr><td class="muted">No entries</td></tr>`}</tbody></table></div></div>
      <div class="controls"><input type="search" id="fq" placeholder="Search entries…"><select id="ft"><option value="">Income & expenses</option><option>Income</option><option>Expense</option></select><select id="fs"><option value="">All statuses</option>${F_STATUS.map((s) => `<option>${s}</option>`).join("")}</select>
      <button class="btn ghost sm" id="csv">Export CSV</button></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Project</th><th>Status</th><th class="num">Amount</th><th class="num">≈ USD</th></tr></thead><tbody id="ftb"></tbody></table></div>`;
    const drawT = () => {
      const q = $("#fq").value.toLowerCase(), t = $("#ft").value, s = $("#fs").value;
      const F = Y.filter((f) => (!t || f.type === t) && (!s || f.status === s) && (!q || Object.values(f).join(" ").toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
      $("#ftb").innerHTML = F.map((f) => `<tr class="click" data-id="${esc(f.id)}"><td>${fmtDate(f.date)}</td><td>${esc(f.label)}</td><td>${esc(f.category)}</td><td>${esc(f.project)}</td>
        <td><span class="tag ${f.status === "Paid" ? "green" : "orange"}">${esc(f.status)}</span></td><td class="num ${f.type === "Income" ? "pos" : "neg"}">${f.type === "Expense" ? "−" : ""}${money(f.amount, f.currency)}</td><td class="num muted">${money(usd(f))}</td></tr>`).join("")
        || `<tr><td colspan="7" class="empty">No entries for ${year}.</td></tr>`;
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
      const refs = projects.slice(0, 5).map((p) => `• ${p.name} — ${p.client}${p.donor ? " / " + p.donor : ""}, ${p.country} (${(p.start || "").slice(0, 4)}–${(p.end || "").slice(0, 4)})`).join("\n") || "• [Add relevant past assignments]";
      const head = `${kind === "tech" ? "TECHNICAL PROPOSAL" : "GRANT PROPOSAL"} — ${t.title}\nClient / funder: ${t.funder || "…"} · Country: ${t.country || "…"} · Deadline: ${fmtDate(t.deadline)}\nNotice: ${t.url || "…"}\n`;
      const about = `Alab Partners is an education and human capital development consultancy based in the Philippines, working across Asia. Led by ${C.founder} (Ed.M. International Education Policy, Harvard; former Executive Director of Philippine Business for Education; senior consultant for development research on SDG 4, gender equality and social inclusion), the firm links education and the economy through policy research, program design and evaluation, and multi-stakeholder partnerships.`;
      $("#ht").value = kind === "tech" ? [head,
        "1. COMPANY PROFILE", about, "",
        "2. RELEVANT EXPERIENCE", refs, "",
        "3. UNDERSTANDING OF THE ASSIGNMENT", "Context: … (education sector, policy framework, recent reforms)\nObjectives of the assignment as we understand them: …\nKey challenges and risks: …", "",
        "4. APPROACH AND METHODOLOGY", "Overall approach: evidence-based, participatory, aligned with national priorities.\nPhase 1 — Inception: desk review, stakeholder mapping, inception report.\nPhase 2 — Data collection: KIIs, FGDs, surveys, classroom observation…\nPhase 3 — Analysis and validation workshop.\nPhase 4 — Final report and dissemination.", "",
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
      <div class="tabs">${[["pool", `Pool (${L.length})`], ["find", "Find talent"], ["import", "Quick import"]].map(([k, t]) => `<button data-t="${k}" class="${k === talTab ? "on" : ""}">${t}</button>`).join("")}</div><div id="tt"></div>`;
    $$("[data-t]", el).forEach((b) => b.addEventListener("click", () => { talTab = b.dataset.t; pageTalents(el); }));
    $("#addT").addEventListener("click", () => editForm({ title: "New talent", tab: "Talents", obj: { added: today(), expertise: ROLES[0] }, fields: T_F, after: () => pageTalents(el) }));
    ({ pool: talPool, find: talFind, import: talImport })[talTab]($("#tt"), el);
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
  function talFind(body) {
    body.innerHTML = `<p class="muted">Pick a profile and a country: the searches below open ready-made queries on LinkedIn, Google and expert directories. When you find someone, copy their public profile into <b>Quick import</b>.</p>
      <div class="controls"><select id="fr">${ROLES.map((r) => `<option>${r}</option>`).join("")}</select><select id="fc">${COUNTRIES.map((c) => `<option>${c}</option>`).join("")}</select><input id="fx" placeholder="Extra keyword (e.g. UNICEF, Khmer)"></div>
      <div class="search-links" id="fl"></div>
      <p class="small muted" style="margin-top:16px">Only keep professional contact details that people publish themselves, and tell them you hold their details when you first reach out.</p>`;
    const draw = () => {
      const r = $("#fr").value, c = $("#fc").value, x = $("#fx").value.trim();
      const kw = r.replace(/\s*\(.*\)/, "").split(/[\/&]/)[0].trim();
      const g = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);
      const links = [
        ["LinkedIn — people", "Search profiles (sign-in needed)", "https://www.linkedin.com/search/results/people/?keywords=" + encodeURIComponent(`${kw} education ${c} ${x}`.trim())],
        ["Google × LinkedIn", "Public LinkedIn profiles", g(`site:linkedin.com/in "${kw}" education "${c}" ${x}`)],
        ["Consultants with a website", "Personal pages with contact", g(`"${kw}" "education consultant" "${c}" (email OR contact) ${x} -jobs`)],
        ["Report authors", "People who wrote on the topic", g(`"${kw}" ${c} education report filetype:pdf ${x}`)],
        ["Google Scholar", "Researchers & academics", "https://scholar.google.com/scholar?q=" + encodeURIComponent(`${kw} ${c} ${x}`)],
        ["ADB & World Bank consultants", "Names in project documents", g(`"${kw}" consultant ${c} (site:adb.org OR site:worldbank.org) ${x}`)],
        ["UN agencies", "UNICEF / UNESCO experts", g(`"${kw}" ${c} (site:unicef.org OR site:unesco.org) consultant ${x}`)],
        ["Devex", "Development professionals", "https://www.devex.com/people?query=" + encodeURIComponent(`${kw} ${c}`)],
        ["Conference speakers", "CIES, regional forums", g(`"${kw}" ${c} speaker education conference ${x}`)],
      ];
      $("#fl").innerHTML = links.map(([t, s, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><b>${t}</b><small>${s}</small></a>`).join("");
    };
    ["fr", "fc", "fx"].forEach((id) => $("#" + id).addEventListener("input", draw));
    draw();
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

  /* ======================= Love Banana ======================= */
  function pageBanana(el) {
    el.innerHTML = `<div class="banana-hero"><div><p style="font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin:0 0 8px">Side project</p><h2>Love Banana 🍌</h2>
      <p>Sponsor a banana tree in the Philippines for a few dollars, give it a name, follow it grow like a Tamagotchi — seasons, weather, harvest — watch the plantation live, and receive dried bananas when it's ready.</p>
      <a class="btn" href="../banana/" target="_blank" rel="noopener" style="background:#173b3a">Open Love Banana ↗</a></div>
      <div style="font-size:9rem;text-align:center;line-height:1">🌴</div></div>
      <div class="card" style="margin-top:16px"><h3>Status</h3><p class="small muted" style="margin:0">Prototype: adoptions and payments are simulated in the visitor's browser; the live camera is a demo scene that follows the real time and weather in Davao. Next steps: choose the partner farm, the payment provider and the shipping of dried bananas.</p></div>`;
  }

  boot();
})();
