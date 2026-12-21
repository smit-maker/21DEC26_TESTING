// PKS Group Hisaab — simple mobile web app (koi build step nahi).
// Screens: Login, Dashboard, Entries, Nayi Entry, Admin.
{
const CFG = window.APP_CONFIG || {};
const KEY = CFG.STORAGE_KEY || "pks-hisaab-v1";
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const pad = n => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowStamp = () => { const d = new Date(); return `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtDate = s => { const [y, m, d] = String(s).split("-"); return y && m && d ? `${d}-${MON[+m - 1]}-${y}` : s; };
const PERMS = [["enter", "Entry kar sakta"], ["approve", "Approve kar sakta"], ["edit", "Edit kar sakta"], ["reject", "Reject kar sakta"], ["reports", "Reports / balance dekh sakta"], ["autoApprove", "Auto-approve (limit tak)"]];
const ROLES = { firm_admin: "Firm Admin", biz_admin: "Business Admin", user: "User" };

// ---------- Data (demo: localStorage; baad mein Google Sheet) ----------
function fresh() {
  const s = JSON.parse(JSON.stringify(window.SEED));
  s.txns = s.txns.map((r, i) => {
    const [date, business, type, category, party, desc, amount, mode, from, to, by, status] = r;
    return { id: "TX" + String(i + 1).padStart(6, "0"), date, business, type, category, party, desc, amount, mode, from, to, billNo: "",
      by, on: date + " 10:00", status, apprBy: status === "Pending" ? "" : "SMIT", apprOn: status === "Pending" ? "" : date, remarks: "SAMPLE" };
  });
  return s;
}
let S, mem = null;
function load() {
  const hot = window.claude?.hot?.data;
  if (hot && hot.S) { S = hot.S; session = hot.session || null; return; }
  try { const raw = localStorage.getItem(KEY); if (raw) { const v = JSON.parse(raw); S = v.S; session = v.session || null; return; } } catch (e) {}
  S = mem || fresh();
}
let session = null;
function save() {
  mem = S;
  try { localStorage.setItem(KEY, JSON.stringify({ S, session })); } catch (e) {}
}
window.claude?.hot?.snapshot?.(() => ({ S, session }));

// ---------- Permissions ----------
const me = () => S.users.find(u => u.id === session);
const isAdmin = u => u.role !== "user";
const bizOf = u => u.biz.includes("All") ? S.businesses.map(b => b.name) : u.biz;
const canSeeBiz = (u, b) => bizOf(u).includes(b);
function visibleTxns(u) {
  return S.txns.filter(t => canSeeBiz(u, t.business) && (u.perms.reports || t.by === u.login));
}
const canApprove = (u, t) => u.perms.approve && canSeeBiz(u, t.business);
const canReject = (u, t) => u.perms.reject && canSeeBiz(u, t.business);
function manageableUsers(u) {
  if (u.role === "firm_admin") return S.users;
  if (u.role === "biz_admin") return S.users.filter(x => x.role === "user" && x.biz.every(b => u.biz.includes(b)));
  return [];
}

// ---------- Money ----------
function balances(txns) {
  const out = {};
  S.accounts.forEach(a => out[a.name] = { ...a, bal: a.opening, pend: 0 });
  txns.forEach(t => {
    if (t.status === "Rejected") return;
    const k = t.status === "Approved" ? "bal" : "pend";
    const f = out[t.from], to = out[t.to];
    if (t.type === "Income" && f) f[k] += t.amount;
    if (t.type === "Expense" && f) f[k] -= t.amount;
    if (t.type === "Transfer") { if (f) f[k] -= t.amount; if (to) to[k] += t.amount; }
  });
  return Object.values(out);
}
function totals(txns) {
  let inc = 0, exp = 0;
  txns.forEach(t => { if (t.status !== "Approved") return; if (t.type === "Income") inc += t.amount; if (t.type === "Expense") exp += t.amount; });
  return { inc, exp, net: inc - exp };
}

// ---------- UI helpers ----------
let bizFilter = "All", statusFilter = "All";
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); }
function chip(status) { return `<span class="chip ${status.toLowerCase()}">${esc(status === "Pending" ? "Pending" : status)}</span>`; }
function row(t) {
  const sign = t.type === "Income" ? "+" : t.type === "Expense" ? "−" : "⇄";
  return `<button class="row" data-open="${esc(t.id)}">
    <span class="r1"><b>${esc(t.category)}</b><span class="amt ${t.type.toLowerCase()}">${sign} ${inr(t.amount)}</span></span>
    <span class="r2">${esc(fmtDate(t.date))} · ${esc(t.business)} · ${esc(t.from)}${t.to ? " → " + esc(t.to) : ""} ${chip(t.status)}</span>
    ${t.party || t.desc ? `<span class="r2">${esc([t.party, t.desc].filter(Boolean).join(" — "))}</span>` : ""}
  </button>`;
}
function bizChips(u) {
  const list = ["All", ...bizOf(u)];
  if (!list.includes(bizFilter)) bizFilter = "All";
  return `<div class="chips">${list.map(b => `<button class="pill ${b === bizFilter ? "on" : ""}" data-biz="${esc(b)}">${esc(b === "All" ? "Sab business" : b)}</button>`).join("")}</div>`;
}

// ---------- Views ----------
function viewLogin() {
  $("#tabs").hidden = true; $("#logoutBtn").hidden = true; $("#who").textContent = "";
  const users = S.users.filter(u => u.active);
  $("#app").innerHTML = `<section class="login">
    <h1>Login karein</h1>
    <p class="muted">Apna naam chuno, phir 4 ankon ka PIN daalo.</p>
    <div class="users">${users.map(u => `<button class="user" data-user="${esc(u.id)}"><b>${esc(u.name)}</b><small>${esc(ROLES[u.role])} · ${esc(bizOf(u).join(", "))}</small></button>`).join("")}</div>
    <form id="pinForm" hidden>
      <label for="pin">PIN — <span id="pinFor"></span></label>
      <input id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required>
      <button class="primary" type="submit">Login</button>
    </form>
    <p class="note">Demo PIN: SMIT 1111 · Lamensa Admin 2222 · Test Admin 3333 · Tirth 4444 · LM Cashier 5555</p>
  </section>`;
  let pick = null;
  $("#app").querySelectorAll("[data-user]").forEach(b => b.onclick = () => {
    pick = S.users.find(u => u.id === b.dataset.user);
    $("#app").querySelectorAll(".user").forEach(x => x.classList.toggle("on", x === b));
    $("#pinFor").textContent = pick.name; $("#pinForm").hidden = false; $("#pin").value = ""; $("#pin").focus();
  });
  $("#pinForm").onsubmit = e => {
    e.preventDefault();
    if (!pick || $("#pin").value !== pick.pin) { toast("PIN galat hai"); return; }
    session = pick.id; save(); location.hash = "dashboard"; route();
  };
}

function viewDashboard(u) {
  const all = visibleTxns(u).filter(t => bizFilter === "All" || t.business === bizFilter);
  const td = today(), mon = td.slice(0, 7);
  const tToday = totals(all.filter(t => t.date === td)), tMon = totals(all.filter(t => t.date.startsWith(mon)));
  const pend = all.filter(t => t.status === "Pending");
  const approvable = pend.filter(t => canApprove(u, t));
  const accs = balances(S.txns.filter(t => bizFilter === "All" || t.business === bizFilter))
    .filter(a => u.perms.reports || a.name === u.cash);
  const recent = [...all].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).slice(0, 5);
  $("#app").innerHTML = `
  <section class="hero">
    ${bizChips(u)}
    <p class="lbl">Aaj (${esc(fmtDate(td))})</p>
    <div class="big"><div><small>Income</small><b>${inr(tToday.inc)}</b></div><div><small>Kharcha</small><b>${inr(tToday.exp)}</b></div></div>
    <p class="lbl">Is mahine — Net <b class="${tMon.net >= 0 ? "pos" : "neg"}">${inr(tMon.net)}</b></p>
    <div class="bar"><span style="width:${tMon.inc + tMon.exp ? Math.round(tMon.inc / (tMon.inc + tMon.exp) * 100) : 50}%"></span></div>
    <p class="lbl small">Income ${inr(tMon.inc)} · Kharcha ${inr(tMon.exp)}${u.perms.reports ? "" : " (sirf aapki entries)"}</p>
  </section>
  ${approvable.length ? `<a class="alert" href="#entries" data-pend>${approvable.length} entry approve karni baaki hai →</a>` :
    pend.length ? `<p class="info">${pend.length} entry Pending hai (admin approve karega)</p>` : ""}
  <section class="card">
    <h2>${u.perms.reports ? "Kis ke paas kitna paisa" : "Aapka cash"}</h2>
    ${accs.map(a => `<div class="acc"><span><b>${esc(a.name)}</b><small>${esc(a.type)} · ${esc(a.holder)}</small></span><span class="r"><b>${inr(a.bal)}</b>${a.pend ? `<small>Pending ${a.pend > 0 ? "+" : "−"}${inr(Math.abs(a.pend))}</small>` : ""}</span></div>`).join("") || `<p class="muted">Koi account set nahi.</p>`}
  </section>
  <section class="card">
    <h2>Haal ki entries</h2>
    <div class="list">${recent.map(row).join("") || `<p class="muted">Abhi koi entry nahi.</p>`}</div>
  </section>
  <p class="note pad">Sample data (December 2026) — sirf dikhane ke liye.</p>`;
  bindCommon(u);
  const p = $("[data-pend]"); if (p) p.onclick = () => { statusFilter = "Pending"; };
}

function viewEntries(u) {
  let list = visibleTxns(u).filter(t => bizFilter === "All" || t.business === bizFilter);
  const counts = { All: list.length };
  ["Pending", "Approved", "Rejected"].forEach(s => counts[s] = list.filter(t => t.status === s).length);
  if (statusFilter !== "All") list = list.filter(t => t.status === statusFilter);
  list.sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  $("#app").innerHTML = `<section class="card flat">
    ${bizChips(u)}
    <div class="chips">${["All", "Pending", "Approved", "Rejected"].map(s => `<button class="pill ${s === statusFilter ? "on" : ""}" data-st="${s}">${s === "All" ? "Sab" : s} (${counts[s]})</button>`).join("")}</div>
    <div class="list">${list.map(row).join("") || `<p class="muted pad">Is filter mein koi entry nahi.</p>`}</div>
  </section>`;
  bindCommon(u);
  $("#app").querySelectorAll("[data-st]").forEach(b => b.onclick = () => { statusFilter = b.dataset.st; route(); });
}

function openTxn(u, id) {
  const t = S.txns.find(x => x.id === id); if (!t) return;
  const f = [["Txn ID", t.id], ["Date", fmtDate(t.date)], ["Business", t.business], ["Type", t.type], ["Category", t.category], ["Party", t.party],
    ["Description", t.desc], ["Amount", inr(t.amount)], ["Mode", t.mode], ["Account (from)", t.from], ["To Account", t.to], ["Bill No", t.billNo],
    ["Entered By", t.by], ["Entered On", t.on], ["Status", t.status], ["Approved By", t.apprBy], ["Approved On", t.apprOn ? fmtDate(t.apprOn) : ""]].filter(r => r[1]);
  const acts = t.status === "Pending" ? [canApprove(u, t) && `<button class="primary" data-act="Approved">Approve</button>`, canReject(u, t) && `<button class="danger" data-act="Rejected">Reject</button>`].filter(Boolean).join("") : "";
  const sh = $("#sheet");
  sh.innerHTML = `<div class="panel" role="dialog" aria-label="Entry detail"><div class="ph"><h2>Entry</h2><button class="ghost" data-close>Band karo</button></div>
    <dl>${f.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    ${acts ? `<div class="acts">${acts}</div>` : t.status === "Pending" ? `<p class="muted">Admin approve karega.</p>` : ""}</div>`;
  sh.hidden = false;
  sh.onclick = e => { if (e.target === sh || e.target.closest("[data-close]")) sh.hidden = true; };
  sh.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    t.status = b.dataset.act; t.apprBy = u.login; t.apprOn = today(); save(); sh.hidden = true;
    toast(t.status === "Approved" ? "Approve ho gaya" : "Reject ho gaya"); route();
  });
}

function viewNew(u) {
  if (!u.perms.enter) { $("#app").innerHTML = `<p class="info">Aapko entry ki permission nahi hai.</p>`; return; }
  const biz = bizOf(u);
  const d = viewNew.draft || (viewNew.draft = { type: "Expense", date: today(), business: biz[0], category: "", party: "", amount: "", mode: "Cash", from: u.cash, to: "", desc: "", billNo: "" });
  const cats = S.categories.filter(c => c.type === d.type && (!c.biz || c.biz === d.business));
  if (!cats.some(c => c.name === d.category)) d.category = cats[0]?.name || "";
  const accOpts = sel => S.accounts.map(a => `<option ${a.name === sel ? "selected" : ""}>${esc(a.name)}</option>`).join("");
  const lim = S.settings.autoApproveLimit;
  $("#app").innerHTML = `<form id="entry" class="card form">
    <h2>Nayi entry</h2>
    <div class="seg">${["Income", "Expense", "Transfer"].map(t => `<button type="button" class="${t === d.type ? "on " + t.toLowerCase() : ""}" data-type="${t}">${t === "Expense" ? "Kharcha" : t === "Income" ? "Income" : "Transfer"}</button>`).join("")}</div>
    <label for="f-amount">Amount (₹)</label>
    <input id="f-amount" class="amount" type="number" inputmode="decimal" min="1" step="any" required value="${esc(d.amount)}" placeholder="0">
    <div class="two">
      <div><label for="f-date">Date</label><input id="f-date" type="date" required value="${esc(d.date)}"></div>
      <div><label for="f-business">Business</label><select id="f-business">${biz.map(b => `<option ${b === d.business ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
    </div>
    <label for="f-category">Category</label>
    <select id="f-category">${cats.map(c => `<option ${c.name === d.category ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
    ${d.type === "Transfer" ? "" : `<label for="f-party">Party (vendor / customer)</label>
    <input id="f-party" list="parties" value="${esc(d.party)}" placeholder="Naam likho ya chuno">
    <datalist id="parties">${S.parties.map(p => `<option value="${esc(p)}">`).join("")}</datalist>`}
    <div class="two">
      <div><label for="f-mode">Mode</label><select id="f-mode">${["Cash", "UPI", "Bank", "Card"].map(m => `<option ${m === d.mode ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      <div><label for="f-from">${d.type === "Income" ? "Kis account mein aaya" : "Kis account se"}</label><select id="f-from">${accOpts(d.from)}</select></div>
    </div>
    ${d.type === "Transfer" ? `<label for="f-to">Kis account mein</label><select id="f-to"><option value="">— chuno —</option>${accOpts(d.to)}</select>` : ""}
    <label for="f-desc">Detail</label>
    <input id="f-desc" value="${esc(d.desc)}" placeholder="Jaise: sabji, 2 cylinder">
    <label for="f-billNo">Bill No (agar hai)</label>
    <input id="f-billNo" value="${esc(d.billNo)}">
    <p class="note">${u.perms.autoApprove ? (isAdmin(u) ? "Aapki entry seedha Approved hogi." : `${inr(lim)} tak ki entry seedha Approved hogi, usse zyada Pending.`) : "Aapki entry Pending rahegi, admin approve karega."}</p>
    <button class="primary big-btn" type="submit">Save karo</button>
  </form>`;
  const F = $("#entry");
  const sync = () => { ["amount", "date", "business", "category", "party", "mode", "from", "to", "desc", "billNo"].forEach(k => { const el = $("#f-" + k); if (el) d[k] = el.value; }); };
  F.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { sync(); d.type = b.dataset.type; route(); });
  $("#f-business").onchange = () => { sync(); route(); };
  F.oninput = sync;
  F.onsubmit = e => {
    e.preventDefault(); sync();
    const amount = Number(d.amount);
    if (!(amount > 0)) return toast("Amount daalo");
    if (d.type === "Transfer" && (!d.to || d.to === d.from)) return toast("Transfer ke liye alag 'kis account mein' chuno");
    const auto = u.perms.autoApprove && (isAdmin(u) || amount <= lim);
    const n = S.txns.reduce((m, t) => Math.max(m, +t.id.slice(2) || 0), 0) + 1;
    const t = { id: "TX" + String(n).padStart(6, "0"), date: d.date, business: d.business, type: d.type, category: d.category, party: d.type === "Transfer" ? "" : d.party.trim(),
      desc: d.desc.trim(), amount, mode: d.mode, from: d.from, to: d.type === "Transfer" ? d.to : "", billNo: d.billNo.trim(),
      by: u.login, on: nowStamp(), status: auto ? "Approved" : "Pending", apprBy: auto ? "AUTO" : "", apprOn: auto ? today() : "", remarks: "WEB" };
    S.txns.push(t); save(); viewNew.draft = null;
    toast(`${t.id} save hua — ${t.status === "Approved" ? "Approved" : "Pending (approval baaki)"}`);
    location.hash = "entries"; statusFilter = "All";
  };
}

function viewAdmin(u) {
  if (!isAdmin(u)) { $("#app").innerHTML = `<p class="info">Yeh page sirf admin ke liye hai.</p>`; return; }
  const users = manageableUsers(u), firm = u.role === "firm_admin";
  const allBiz = S.businesses.map(b => b.name), myBiz = bizOf(u);
  $("#app").innerHTML = `
  ${firm ? `<section class="card form">
    <h2>Settings</h2>
    <label for="s-limit">Auto-approve limit (₹)</label>
    <input id="s-limit" type="number" inputmode="numeric" min="0" value="${esc(S.settings.autoApproveLimit)}">
    <p class="note">Jin users ko "Auto-approve" tick hai, unki is amount tak ki entry seedha Approved hogi.</p>
    <h3>Firm → Businesses</h3>
    ${S.businesses.map(b => `<div class="acc"><span><b>${esc(b.name)}</b><small>${esc(b.brand)}</small></span><small>${esc(b.id)}</small></div>`).join("")}
  </section>` : ""}
  <section class="card">
    <h2>Users aur permissions</h2>
    ${users.map(x => `<details class="usr"><summary><b>${esc(x.name)}</b> <small>${esc(ROLES[x.role])} · ${esc(x.biz.join(", "))}${x.active ? "" : " · Band"}</small></summary>
      <div class="form" data-uid="${esc(x.id)}">
        <div class="two">
          <div><label for="u-${esc(x.id)}-role">Role</label><select id="u-${esc(x.id)}-role" data-f="role" ${firm && x.id !== u.id ? "" : "disabled"}>${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${k === x.role ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div><label for="u-${esc(x.id)}-cash">Cash account</label><select id="u-${esc(x.id)}-cash" data-f="cash">${S.accounts.map(a => `<option ${a.name === x.cash ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>
        </div>
        <p class="lbl2">Business</p>
        <div class="checks">${(firm ? ["All", ...allBiz] : myBiz).map(b => `<label><input type="checkbox" data-biz="${esc(b)}" ${x.biz.includes(b) ? "checked" : ""}> ${esc(b === "All" ? "Sab (poori firm)" : b)}</label>`).join("")}</div>
        <p class="lbl2">Permissions</p>
        <div class="checks">${PERMS.map(([k, v]) => `<label><input type="checkbox" data-perm="${k}" ${x.perms[k] ? "checked" : ""} ${x.id === u.id ? "disabled" : ""}> ${v}</label>`).join("")}</div>
        <label class="inline"><input type="checkbox" data-f="active" ${x.active ? "checked" : ""} ${x.id === u.id ? "disabled" : ""}> Active (login kar sakta)</label>
        <label for="u-${esc(x.id)}-pin">PIN</label><input id="u-${esc(x.id)}-pin" data-f="pin" inputmode="numeric" maxlength="6" value="${esc(x.pin)}">
      </div></details>`).join("")}
    <form id="addUser" class="form add">
      <h3>Naya user</h3>
      <div class="two"><div><label for="n-name">Naam</label><input id="n-name" required placeholder="Jaise: Ramesh"></div>
      <div><label for="n-pin">PIN</label><input id="n-pin" inputmode="numeric" maxlength="6" required placeholder="4 ank"></div></div>
      <button class="primary" type="submit">User banao</button>
      <p class="note">Naya user "User" role mein banega (sirf entry). Upar se permission badal sakte ho.</p>
    </form>
  </section>
  <section class="card">
    <h2>Google Sheet ke liye</h2>
    <p class="muted">Web se aayi entries (Remarks = WEB) Transactions tab ke column order mein copy karo, aur Sheet mein paste karo. Baad mein yeh apne aap sync hoga.</p>
    <button class="primary" id="copyRows">Web entries copy karo (<span id="webCount">${S.txns.filter(t => t.remarks === "WEB").length}</span>)</button>
    ${firm ? `<button class="ghost danger-t" id="reset">Demo data reset karo</button>` : ""}
  </section>`;
  const lim = $("#s-limit"); if (lim) lim.onchange = () => { S.settings.autoApproveLimit = Math.max(0, Number(lim.value) || 0); save(); toast("Limit save hui"); };
  $("#app").querySelectorAll("[data-uid]").forEach(box => {
    const x = S.users.find(v => v.id === box.dataset.uid);
    box.onchange = e => {
      const el = e.target;
      if (el.dataset.perm) x.perms[el.dataset.perm] = el.checked;
      else if (el.dataset.biz) {
        const b = el.dataset.biz;
        x.biz = el.checked ? (b === "All" ? ["All"] : [...x.biz.filter(v => v !== "All"), b]) : x.biz.filter(v => v !== b);
        if (!x.biz.length) x.biz = [myBiz[0]];
      }
      else if (el.dataset.f === "active") x.active = el.checked;
      else if (el.dataset.f === "pin") { if (!/^\d{4,6}$/.test(el.value)) { toast("PIN 4-6 ank ka hona chahiye"); el.value = x.pin; return; } x.pin = el.value; }
      else if (el.dataset.f) x[el.dataset.f] = el.value;
      save(); toast(x.name + " — save hua");
      if (el.dataset.biz || el.dataset.f === "role") route();
    };
  });
  $("#addUser").onsubmit = e => {
    e.preventDefault();
    const name = $("#n-name").value.trim(), pin = $("#n-pin").value.trim();
    if (!/^\d{4,6}$/.test(pin)) return toast("PIN 4-6 ank ka hona chahiye");
    const n = S.users.reduce((m, v) => Math.max(m, +v.id.slice(1) || 0), 0) + 1;
    S.users.push({ id: "U" + pad(n), login: name.toUpperCase().replace(/\s+/g, ""), name, role: "user", biz: [myBiz[0]], cash: u.cash, pin, active: true,
      perms: { enter: true, approve: false, edit: false, reject: false, reports: false, autoApprove: false } });
    save(); toast(name + " ban gaya"); route();
  };
  $("#copyRows").onclick = async () => {
    const cols = t => [t.id, fmtDate(t.date), t.business, t.type, t.category, t.party, "", t.desc, t.amount, t.mode, t.from, t.to, "", t.billNo, "", t.by, t.on, "Web", t.status, t.apprBy, t.apprOn ? fmtDate(t.apprOn) : "", t.remarks];
    const tsv = S.txns.filter(t => t.remarks === "WEB").map(t => cols(t).join("\t")).join("\n");
    if (!tsv) return toast("Abhi koi web entry nahi");
    try { await navigator.clipboard.writeText(tsv); toast("Copy ho gaya — Sheet mein paste karo"); } catch (err) { toast("Copy nahi hua is browser mein"); }
  };
  const r = $("#reset"); if (r) r.onclick = () => {
    if (r.dataset.sure) { S = fresh(); save(); toast("Demo data wapas shuru jaisa"); route(); }
    else { r.dataset.sure = "1"; r.textContent = "Pakka? Dobara dabao"; }
  };
}

function bindCommon(u) {
  $("#app").querySelectorAll("[data-biz]").forEach(b => { if (b.classList.contains("pill")) b.onclick = () => { bizFilter = b.dataset.biz; route(); }; });
  $("#app").querySelectorAll("[data-open]").forEach(b => b.onclick = () => openTxn(u, b.dataset.open));
}

// ---------- Router ----------
function route() {
  $("#sheet").hidden = true;
  $("#firmName").textContent = S.settings.firmName;
  const u = me();
  if (!u || !u.active) { session = null; return viewLogin(); }
  $("#tabs").hidden = false; $("#logoutBtn").hidden = false;
  $("#who").textContent = `${u.name} · ${ROLES[u.role]}`;
  $("#adminTab").hidden = !isAdmin(u);
  const v = (location.hash || "#dashboard").slice(1);
  document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.v === v));
  ({ dashboard: viewDashboard, entries: viewEntries, new: viewNew, admin: viewAdmin }[v] || viewDashboard)(u);
  window.scrollTo(0, 0);
}
$("#logoutBtn").onclick = () => { session = null; viewNew.draft = null; save(); location.hash = ""; route(); };
addEventListener("hashchange", route);
load();
route();
}
