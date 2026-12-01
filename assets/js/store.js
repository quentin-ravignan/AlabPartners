/* Alab Partners private workspace — sign-in and data storage.
   ---------------------------------------------------------------------------
   Sign-in: Google Identity Services (one pop-up gives identity + access to
   files this app creates in the user's Drive: scope drive.file).
   Data: one Google Sheet "Alab Partners — Private workspace", created in the
   Drive of the first person who signs in. Once its ID is set in config.js
   (sheetId) and it is shared with teammates (Share button), everyone opens
   that same sheet (scope spreadsheets). Nothing private is stored in the repository:
   even someone bypassing the page check would only reach their own Drive.
   Demo mode (?demo): in-memory sample data, no Google account needed. */
(function () {
  const C = window.LP_CONFIG;
  const SCOPES = "openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets";
  const KEY = "lp-session";
  const SHEET_KEY = "lp-sheet-id";

  const TABS = {
    Projects: ["id", "name", "client", "country", "donor", "status", "start", "end", "budget", "currency", "progress", "notes", "dailyRate", "days", "daysYear", "perDiem"],
    Finances: ["id", "date", "type", "category", "project", "label", "amount", "currency", "status", "usd"],
    Tenders: ["id", "title", "funder", "url", "country", "deadline", "status", "next", "notes", "added", "source"],
    Talents: ["id", "name", "headline", "expertise", "country", "languages", "email", "phone", "linkedin", "source", "summary", "rating", "added"],
  };

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const demo = /[?&]demo\b/.test(location.search);

  /* ---------------- session ---------------- */
  function session() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && s.exp > Date.now()) return s;
    } catch (e) {}
    return null;
  }
  /* An account may enter if its email is in allowedEmails, or if the SHA-256 of
     the lower-cased email is in allowedHashes (keeps addresses out of the public repo). */
  async function allowed(email) {
    const e = (email || "").trim().toLowerCase();
    if (!e) return false;
    if ((C.allowedEmails || []).map((x) => x.toLowerCase()).includes(e)) return true;
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(e));
      const h = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      return (C.allowedHashes || []).includes(h);
    } catch (er) { return false; }
  }
  function loadGIS() {
    return new Promise((res, rej) => {
      if (window.google?.accounts?.oauth2) return res();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = () => rej(new Error("Google sign-in could not load"));
      document.head.appendChild(s);
    });
  }
  function signIn() {
    return new Promise(async (resolve, reject) => {
      try {
        await loadGIS();
        let hint = ""; try { hint = localStorage.getItem("lp-last") || ""; } catch (e) {}
        const client = google.accounts.oauth2.initTokenClient({
          client_id: C.googleClientId, scope: SCOPES, hint, prompt: "",
          callback: async (r) => {
            if (r.error) return reject(new Error(r.error_description || r.error));
            try {
              const info = await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + r.access_token } })).json();
              if (!info.email || info.email_verified === false) throw new Error("Unverified Google address");
              const s = { email: info.email, name: info.name, picture: info.picture, token: r.access_token, exp: Date.now() + ((r.expires_in || 3600) - 60) * 1000 };
              if (!google.accounts.oauth2.hasGrantedAllScopes(r, "https://www.googleapis.com/auth/drive.file")) throw new Error("Please tick the Google Drive box so the workspace can save its data.");
              localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem("lp-last", info.email);
              resolve(s);
            } catch (e) { reject(e); }
          },
          error_callback: (e) => reject(new Error(e.type === "popup_closed" ? "Google window closed" : "Google window blocked")),
        });
        client.requestAccessToken();
      } catch (e) { reject(e); }
    });
  }
  function signOut() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.href = location.pathname;
  }

  /* ---------------- Google APIs ---------------- */
  async function api(url, opts = {}) {
    const s = session();
    if (!s) { const e = new Error("Session expired, please sign in again."); e.code = "auth"; throw e; }
    const r = await fetch(url, { ...opts, headers: { Authorization: "Bearer " + s.token, "Content-Type": "application/json", ...(opts.headers || {}) } });
    if (r.status === 401) { localStorage.removeItem(KEY); const e = new Error("Session expired, please sign in again."); e.code = "auth"; throw e; }
    if (!r.ok) { const e = new Error("Google error " + r.status + ": " + (await r.text()).slice(0, 200)); e.status = r.status; throw e; }
    return r.json();
  }
  const SH = "https://sheets.googleapis.com/v4/spreadsheets/";

  async function findOrCreateSheet() {
    /* shared workspace: everybody opens the sheet named in config.js */
    if (C.sheetId) {
      try { await api(SH + C.sheetId + "?fields=spreadsheetId"); }
      catch (e) {
        if (e.code === "auth") throw e;
        if (e.status === 403 || e.status === 404) throw new Error("This Google account cannot open the shared workspace yet. Ask Love to add you with the “Share workspace” button, then sign in again.");
        throw e;
      }
      localStorage.setItem(SHEET_KEY, C.sheetId);
    }
    let id = C.sheetId || localStorage.getItem(SHEET_KEY);
    if (id) {
      try { const m = await api(SH + id + "?fields=sheets.properties"); return { id, meta: m }; } catch (e) { if (e.code === "auth") throw e; id = null; }
    }
    const q = encodeURIComponent(`name='${C.sheetName.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`);
    const found = await api(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&orderBy=createdTime`);
    if (found.files?.length) id = found.files[0].id;
    else {
      const created = await api(SH, { method: "POST", body: JSON.stringify({
        properties: { title: C.sheetName },
        sheets: Object.keys(TABS).map((t) => ({ properties: { title: t, gridProperties: { frozenRowCount: 1 } } })),
      }) });
      id = created.spreadsheetId;
      await api(SH + id + "/values:batchUpdate", { method: "POST", body: JSON.stringify({
        valueInputOption: "RAW", data: Object.entries(TABS).map(([t, h]) => ({ range: `${t}!A1`, values: [h] })),
      }) });
    }
    localStorage.setItem(SHEET_KEY, id);
    const meta = await api(SH + id + "?fields=sheets.properties");
    // make sure every tab's header row has all current columns
    try {
      const heads = await api(SH + id + "/values:batchGet?" + Object.keys(TABS).map((t) => "ranges=" + encodeURIComponent(t + "!1:1")).join("&"));
      const fix = Object.keys(TABS).map((t, i) => [t, (heads.valueRanges[i].values || [[]])[0]]).filter(([t, h]) => h.length && h.join() !== TABS[t].join() && TABS[t].slice(0, h.length).join() === h.join());
      if (fix.length) await api(SH + id + "/values:batchUpdate", { method: "POST", body: JSON.stringify({ valueInputOption: "RAW", data: fix.map(([t]) => ({ range: `${t}!A1`, values: [TABS[t]] })) }) });
    } catch (e) { if (e.code === "auth") throw e; }
    // add any tab missing from an older sheet
    const have = meta.sheets.map((s) => s.properties.title);
    const missing = Object.keys(TABS).filter((t) => !have.includes(t));
    if (missing.length) {
      await api(SH + id + ":batchUpdate", { method: "POST", body: JSON.stringify({ requests: missing.map((t) => ({ addSheet: { properties: { title: t } } })) }) });
      await api(SH + id + "/values:batchUpdate", { method: "POST", body: JSON.stringify({ valueInputOption: "RAW", data: missing.map((t) => ({ range: `${t}!A1`, values: [TABS[t]] })) }) });
      return { id, meta: await api(SH + id + "?fields=sheets.properties") };
    }
    return { id, meta };
  }

  /* ---------------- sharing ---------------- */
  async function share(email) {
    const id = localStorage.getItem(SHEET_KEY);
    if (!id) throw new Error("No workspace sheet yet.");
    const msg = encodeURIComponent("You now have access to the Alab Partners private workspace: https://quentin-ravignan.github.io/AlabPartners/espace/");
    return api(`https://www.googleapis.com/drive/v3/files/${id}/permissions?sendNotificationEmail=true&emailMessage=${msg}`, {
      method: "POST", body: JSON.stringify({ role: "writer", type: "user", emailAddress: email.trim() }),
    });
  }
  async function people() {
    const id = localStorage.getItem(SHEET_KEY);
    if (!id) return [];
    try { return (await api(`https://www.googleapis.com/drive/v3/files/${id}/permissions?fields=permissions(emailAddress,role,displayName)`)).permissions || []; }
    catch (e) { if (e.code === "auth") throw e; return null; }
  }

  /* ---------------- Store ---------------- */
  const Store = {
    demo, TABS, uid, session, allowed, signIn, signOut, share, people,
    data: {}, sheetId: null, sheetIds: {},
    get url() { return this.sheetId ? "https://docs.google.com/spreadsheets/d/" + this.sheetId : ""; },

    async init() {
      if (demo) { this.data = window.LP_DEMO(); return; }
      const { id, meta } = await findOrCreateSheet();
      this.sheetId = id;
      meta.sheets.forEach((s) => { this.sheetIds[s.properties.title] = s.properties.sheetId; });
      const ranges = Object.keys(TABS).map((t) => "ranges=" + encodeURIComponent(t + "!A1:Z")).join("&");
      const res = await api(SH + id + "/values:batchGet?" + ranges);
      Object.keys(TABS).forEach((t, i) => {
        const rows = res.valueRanges[i].values || [];
        const head = rows[0] || TABS[t];
        this.data[t] = rows.slice(1).map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ""]))).filter((o) => o.id);
      });
    },
    list(t) { return this.data[t] || []; },
    async add(t, obj) {
      obj = { ...obj, id: obj.id || uid() };
      if (!demo) await api(SH + this.sheetId + "/values/" + encodeURIComponent(t + "!A1") + ":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",
        { method: "POST", body: JSON.stringify({ values: [TABS[t].map((h) => String(obj[h] ?? ""))] }) });
      this.data[t].push(obj);
      return obj;
    },
    async addMany(t, list) {
      if (!list.length) return [];
      list = list.map((o) => ({ ...o, id: o.id || uid() }));
      if (!demo) await api(SH + this.sheetId + "/values/" + encodeURIComponent(t + "!A1") + ":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",
        { method: "POST", body: JSON.stringify({ values: list.map((o) => TABS[t].map((h) => String(o[h] ?? ""))) }) });
      this.data[t].push(...list);
      return list;
    },
    async update(t, obj) {
      const i = this.data[t].findIndex((o) => o.id === obj.id);
      if (i < 0) return this.add(t, obj);
      if (!demo) await api(SH + this.sheetId + "/values/" + encodeURIComponent(`${t}!A${i + 2}`) + "?valueInputOption=RAW",
        { method: "PUT", body: JSON.stringify({ values: [TABS[t].map((h) => String(obj[h] ?? ""))] }) });
      this.data[t][i] = obj;
      return obj;
    },
    async remove(t, id) {
      const i = this.data[t].findIndex((o) => o.id === id);
      if (i < 0) return;
      if (!demo) await api(SH + this.sheetId + ":batchUpdate", { method: "POST", body: JSON.stringify({
        requests: [{ deleteDimension: { range: { sheetId: this.sheetIds[t], dimension: "ROWS", startIndex: i + 1, endIndex: i + 2 } } }],
      }) });
      this.data[t].splice(i, 1);
    },
  };

  /* ---------------- demo data (fictional) ---------------- */
  window.LP_DEMO = () => {
    const y = new Date().getFullYear();
    return {
      Projects: [
        { id: "p1", name: "Teacher professional development review", client: "Department of Education", country: "Philippines", donor: "World Bank", status: "Ongoing", start: `${y}-02-01`, end: `${y}-12-15`, budget: "48000", currency: "USD", progress: "65", notes: "Final report due mid-December." },
        { id: "p2", name: "SDG 4 country brief", client: "Research institute", country: "Philippines", donor: "", status: "Delivered", start: `${y - 1}-09-01`, end: `${y}-03-30`, budget: "1200000", currency: "PHP", progress: "100", notes: "" },
        { id: "p3", name: "Skills-to-jobs partnership design", client: "Foundation", country: "Cambodia", donor: "", status: "Proposal", start: `${y + 1}-01-15`, end: `${y + 1}-06-30`, budget: "35000", currency: "USD", progress: "10", notes: "Proposal sent, waiting for answer." },
        { id: "p4", name: "Early-grade reading evaluation", client: "NGO consortium", country: "Laos", donor: "EU", status: "Ongoing", start: `${y}-06-01`, end: `${y + 1}-02-28`, budget: "28000", currency: "EUR", progress: "40", notes: "" },
      ],
      Finances: [
        { id: "f1", date: `${y}-01-20`, type: "Income", category: "Fees", project: "SDG 4 country brief", label: "Invoice 2026-01", amount: "600000", currency: "PHP", status: "Paid" },
        { id: "f2", date: `${y}-03-05`, type: "Income", category: "Fees", project: "Teacher professional development review", label: "Inception payment 20%", amount: "9600", currency: "USD", status: "Paid" },
        { id: "f3", date: `${y}-04-10`, type: "Expense", category: "Travel", project: "Teacher professional development review", label: "Field visits Mindanao", amount: "2100", currency: "USD", status: "Paid" },
        { id: "f4", date: `${y}-06-18`, type: "Income", category: "Fees", project: "Early-grade reading evaluation", label: "Advance 30%", amount: "8400", currency: "EUR", status: "Paid" },
        { id: "f5", date: `${y}-07-02`, type: "Expense", category: "Subcontractors", project: "Early-grade reading evaluation", label: "Enumerators", amount: "3200", currency: "EUR", status: "Paid" },
        { id: "f6", date: `${y}-08-15`, type: "Income", category: "Fees", project: "Teacher professional development review", label: "Interim report 40%", amount: "19200", currency: "USD", status: "Paid" },
        { id: "f7", date: `${y}-09-01`, type: "Expense", category: "Software & tools", project: "", label: "Annual subscriptions", amount: "540", currency: "USD", status: "Paid" },
        { id: "f8", date: `${y}-10-12`, type: "Expense", category: "Admin & accounting", project: "", label: "Accountant", amount: "45000", currency: "PHP", status: "Paid" },
        { id: "f9", date: `${y}-12-15`, type: "Income", category: "Fees", project: "Teacher professional development review", label: "Final report 40%", amount: "19200", currency: "USD", status: "To invoice" },
      ],
      Tenders: [],
      Talents: [
        { id: "t1", name: "Sample profile — M&E specialist", headline: "Education M&E specialist, 12 years", expertise: "Monitoring & evaluation, EGRA", country: "Philippines", languages: "English, Filipino", email: "", phone: "", linkedin: "", source: "Demo", summary: "Fictional example of a talent card. Led baseline/endline surveys for literacy programs.", rating: "4", added: `${y}-10-01` },
      ],
    };
  };

  window.LP_STORE = Store;
})();
