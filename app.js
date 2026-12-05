/* Fernweh – Familien-Reiseplaner
 * Reine Web-App (PWA). Daten liegen lokal im Browser und werden über ein
 * privates GitHub-Gist zwischen allen Geräten synchronisiert.
 */
'use strict';

/* ================= Konstanten ================= */
const LS_DATA = 'fernweh.data.v1';
const LS_TOKEN = 'fernweh.gh.token';
const LS_GIST = 'fernweh.gh.gist';
const LS_YEAR = 'fernweh.year';
const LS_THEME = 'fernweh.theme';
const GIST_FILE = 'fernweh-reisen.json';
const GIST_DESC = 'Fernweh Reiseplaner – Familiendaten (bitte nicht löschen)';

const TYPES = {
  ski:     { label: 'Skiurlaub',   emoji: '⛷️', grad: 'linear-gradient(135deg,#7FB8EE 0%,#3A6FB0 50%,#1B2A41 100%)' },
  strand:  { label: 'Strand',      emoji: '🏖️', grad: 'linear-gradient(135deg,#FFC56E 0%,#FF8A4C 55%,#E2504A 100%)' },
  stadt:   { label: 'Städtereise', emoji: '🏙️', grad: 'linear-gradient(135deg,#B28CFF 0%,#6A4BC4 55%,#2E2563 100%)' },
  berge:   { label: 'Wandern',     emoji: '🥾', grad: 'linear-gradient(135deg,#8FD694 0%,#3E9C6B 55%,#1E4D3A 100%)' },
  roadtrip:{ label: 'Roadtrip',    emoji: '🚐', grad: 'linear-gradient(135deg,#5ED0C6 0%,#1F8A8A 55%,#0E4747 100%)' },
  kreuz:   { label: 'Kreuzfahrt',  emoji: '🚢', grad: 'linear-gradient(135deg,#7FD3F5 0%,#2A8CC4 55%,#173E6B 100%)' },
  park:    { label: 'Freizeitpark',emoji: '🎢', grad: 'linear-gradient(135deg,#FF9AC1 0%,#E0508A 55%,#6B1E4D 100%)' },
  sonst:   { label: 'Sonstiges',   emoji: '✈️', grad: 'linear-gradient(135deg,#FFD27A 0%,#E2654A 50%,#23406B 100%)' },
};
const STATUS = { idee: '💭 Idee', geplant: '🗺️ Geplant', gebucht: '✅ Gebucht', erledigt: '📸 Erledigt' };
const CATS = {
  unterkunft:   { label: 'Unterkunft',        icon: '🏨', color: '#FF6B4A' },
  anreise:      { label: 'Anreise & Mobilität',icon: '🚗', color: '#1F8A8A' },
  skipass:      { label: 'Skipass & Lifte',   icon: '🎿', color: '#5BA4E6' },
  verpflegung:  { label: 'Essen & Trinken',   icon: '🍽️', color: '#FFB347' },
  aktivitaeten: { label: 'Aktivitäten & Eintritte', icon: '🎟️', color: '#9B6BFF' },
  ausruestung:  { label: 'Ausrüstung & Verleih', icon: '🎒', color: '#4CAF7A' },
  versicherung: { label: 'Versicherung',      icon: '🛡️', color: '#8A94A6' },
  sonstiges:    { label: 'Sonstiges',         icon: '✨', color: '#D96BA0' },
};
const COST_STATUS = { geschaetzt: 'geschätzt', gebucht: 'gebucht', bezahlt: 'bezahlt' };
const QTY = { once: 'einmalig', nights: '× Nächte', days: '× Tage', custom: '× Anzahl' };

const eur = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d, opt = { day: 'numeric', month: 'short' }) => d ? new Date(d + 'T12:00:00').toLocaleDateString('de-AT', opt) : '–';
const fmtLong = d => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const money = v => eur.format(Math.round(v || 0));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const now = () => Date.now();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const todayISO = () => new Date().toISOString().slice(0, 10);
const DAY = 86400000;
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);

/* ================= Startdaten ================= */
function seed() {
  // Feste IDs + updatedAt = 1 → jede echte Änderung (auch vom anderen Gerät) gewinnt beim Sync.
  const family = [
    { id: 'm-papa', name: 'Gerald', role: 'adult', birth: '', emoji: '🧔', updatedAt: 1 },
    { id: 'm-mama', name: 'Partnerin', role: 'adult', birth: '', emoji: '👩', updatedAt: 1 },
    { id: 'm-kind1', name: 'Kind 1', role: 'child', birth: '2014-01-15', emoji: '🧒', updatedAt: 1 },
    { id: 'm-kind2', name: 'Kind 2', role: 'child', birth: '2016-01-15', emoji: '👧', updatedAt: 1 },
  ];
  const budgets = [
    { id: 'b-2026', year: 2026, amount: 10000, updatedAt: 1 },
    { id: 'b-2027', year: 2027, amount: 12000, updatedAt: 1 },
  ];
  const c = (id, cat, label, mode, extra) => Object.assign({ id, cat, label, mode, amount: 0, adult: 0, child: 0, qtyMode: 'once', qty: 1, status: 'geschaetzt', note: '' }, extra);
  const flachau = {
    id: 't-flachau-2027', updatedAt: 1,
    title: 'Skiurlaub Flachau', destination: 'Flachau, Salzburger Land', country: 'AT', code: 'FLA', type: 'ski',
    start: '2027-01-30', end: '2027-02-06', status: 'gebucht', budget: 6000,
    travelers: ['m-papa', 'm-mama', 'm-kind1', 'm-kind2'],
    datesUnconfirmed: true,
    accommodation: {
      name: 'Hotel Waidmannsheil ★★★★',
      address: 'Wastlgasse 195, 5542 Flachau, Österreich',
      phone: '+43 6457 2368',
      email: 'info@hotel-waidmannsheil.at',
      web: 'https://www.hotel-waidmannsheil.at',
      board: 'Halbpension',
      checkin: 'ab 14:00', checkout: 'bis 10:00',
      geo: '47.342987,13.389814',
      highlights: ['Ski-in / Ski-out', 'Direkt an der 6er-Sesselbahn Starjet 1', 'Übungslift Piggy Jet', 'Panorama-Hallenbad', 'Wellness & Saunen', 'Skischule & Kinderland vor Ort', 'Skiverleih nebenan', 'Tiefgarage (€ 15/Tag, € 70/Woche)', 'E-Ladestation', 'Gratis WLAN', 'Snow Space Salzburg · Ski amadé'],
    },
    notes: 'Gebucht für 2027. Termin, Zimmerkategorie und Preis bitte aus der Buchungsbestätigung übernehmen – die Beträge unten sind Schätzungen (Hotel-Skipauschale ab € 1.462 p. P. für 7 Nächte HP + 6 Tage Skipass).\n\nSkigebiet: Snow Space Salzburg (Flachau – Wagrain – St. Johann), Teil von Ski amadé.',
    costs: [
      c('c-fl-hotel', 'unterkunft', 'Hotel Waidmannsheil · Halbpension', 'pp', { adult: 150, child: 90, qtyMode: 'nights', note: 'Schätzung – Preis aus Buchung eintragen' }),
      c('c-fl-ortstaxe', 'unterkunft', 'Ortstaxe', 'pp', { adult: 2.5, child: 0, qtyMode: 'nights' }),
      c('c-fl-garage', 'anreise', 'Tiefgarage Hotel (Woche)', 'fix', { amount: 70 }),
      c('c-fl-auto', 'anreise', 'Anreise Auto (Sprit hin & retour)', 'fix', { amount: 110 }),
      c('c-fl-skipass', 'skipass', 'Skipass Ski amadé · 6 Tage', 'pp', { adult: 395, child: 200, note: 'Schätzung Saison 2026/27 – Online-Vorverkauf prüfen' }),
      c('c-fl-huette', 'verpflegung', 'Mittag auf der Hütte', 'pp', { adult: 25, child: 18, qtyMode: 'custom', qty: 6 }),
      c('c-fl-getraenke', 'verpflegung', 'Getränke abends & Après-Ski', 'fix', { amount: 180 }),
      c('c-fl-service', 'ausruestung', 'Skiservice vor dem Urlaub', 'fix', { amount: 120 }),
      c('c-fl-sonst', 'sonstiges', 'Puffer (Rodeln, Souvenirs …)', 'fix', { amount: 150 }),
    ],
    checklist: [
      { id: 'k1', text: 'Buchungsbestätigung prüfen & Termin/Preis in der App eintragen', done: false },
      { id: 'k2', text: 'Tiefgaragenplatz beim Hotel reservieren', done: false },
      { id: 'k3', text: 'Skipässe online vorab kaufen (Rabatt prüfen)', done: false },
      { id: 'k4', text: 'Skiservice & Bindungen der Kinder einstellen lassen', done: false },
      { id: 'k5', text: 'Helme, Brillen, Handschuhe – passt noch alles?', done: false },
      { id: 'k6', text: 'Badesachen fürs Hallenbad einpacken', done: false },
      { id: 'k7', text: 'Winterreifen / Schneeketten checken', done: false },
    ],
  };
  return { v: 1, family, budgets, trips: [flachau] };
}

/* ================= Zustand & Speicher ================= */
let state = load();
const ui = {
  year: parseInt(lsGet(LS_YEAR)) || Math.max(new Date().getFullYear(), 2027),
  tripTab: 'kosten',
};
function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }
function load() {
  try { const d = JSON.parse(lsGet(LS_DATA)); if (d && d.trips) return d; } catch {}
  return seed();
}
function save({ sync = true } = {}) {
  lsSet(LS_DATA, JSON.stringify(state));
  if (sync) Sync.schedule();
}
const alive = x => x && !x.deleted;
const trips = () => state.trips.filter(alive);
const family = () => state.family.filter(alive);
const tripYear = t => parseInt((t.start || '').slice(0, 4)) || ui.year;
const tripsOfYear = y => trips().filter(t => tripYear(t) === y).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
const budgetOf = y => state.budgets.find(b => alive(b) && b.year === y)?.amount || 0;
function setBudget(y, amount) {
  let b = state.budgets.find(b => b.year === y);
  if (!b) { b = { id: 'b-' + y, year: y }; state.budgets.push(b); }
  b.amount = amount; b.deleted = false; b.updatedAt = now(); save();
}
function touch(t) { t.updatedAt = now(); save(); }
const getTrip = id => state.trips.find(t => t.id === id && alive(t));

/* ================= Kalkulation ================= */
function nights(t) { return t.start && t.end ? Math.max(0, dayDiff(t.start, t.end)) : 0; }
function travelers(t) {
  const ids = t.travelers?.length ? t.travelers : family().map(m => m.id);
  return family().filter(m => ids.includes(m.id));
}
function counts(t) {
  const ms = travelers(t);
  return { a: ms.filter(m => m.role !== 'child').length, c: ms.filter(m => m.role === 'child').length };
}
function ageAt(birth, date) {
  if (!birth || !date) return null;
  const b = new Date(birth + 'T12:00:00'), d = new Date(date + 'T12:00:00');
  let a = d.getFullYear() - b.getFullYear();
  if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a--;
  return a;
}
function qtyOf(item, t) {
  const n = nights(t);
  switch (item.qtyMode) {
    case 'nights': return n;
    case 'days': return n + 1;
    case 'custom': return num(item.qty);
    default: return 1;
  }
}
function itemTotal(item, t) {
  const { a, c } = counts(t);
  const base = item.mode === 'pp' ? num(item.adult) * a + num(item.child) * c : num(item.amount);
  return base * qtyOf(item, t);
}
function itemDesc(item, t) {
  const { a, c } = counts(t);
  let s = item.mode === 'pp'
    ? `${a} × ${eur2.format(num(item.adult))}` + (c ? ` + ${c} × ${eur2.format(num(item.child))}` : '')
    : eur2.format(num(item.amount));
  if (item.qtyMode !== 'once') s += ` · ${qtyOf(item, t)} ${item.qtyMode === 'nights' ? 'Nächte' : item.qtyMode === 'days' ? 'Tage' : '×'}`;
  return s;
}
function tripCosts(t) {
  const r = { total: 0, geschaetzt: 0, gebucht: 0, bezahlt: 0, cats: {} };
  for (const i of t.costs || []) {
    const v = itemTotal(i, t);
    r.total += v; r[i.status || 'geschaetzt'] += v;
    r.cats[i.cat] = (r.cats[i.cat] || 0) + v;
  }
  return r;
}
function yearCosts(y) {
  const r = { total: 0, geschaetzt: 0, gebucht: 0, bezahlt: 0, cats: {}, days: 0 };
  for (const t of tripsOfYear(y)) {
    const c = tripCosts(t);
    for (const k of ['total', 'geschaetzt', 'gebucht', 'bezahlt']) r[k] += c[k];
    for (const [k, v] of Object.entries(c.cats)) r.cats[k] = (r.cats[k] || 0) + v;
    r.days += nights(t) + (t.start ? 1 : 0);
  }
  return r;
}

/* ================= GitHub-Sync (privates Gist) ================= */
const Sync = {
  status: 'off', msg: '', last: 0, busy: false, again: false, timer: null,
  get token() { return lsGet(LS_TOKEN); },
  get gist() { return lsGet(LS_GIST); },
  get on() { return !!(this.token && this.gist); },
  setStatus(s, msg = '') { this.status = s; this.msg = msg; document.querySelectorAll('.sync-dot').forEach(el => el.className = 'sync-dot ' + ({ ok: 'ok', busy: 'busy', err: 'err' }[s] || '')); const st = document.getElementById('sync-status'); if (st) st.textContent = this.label(); },
  label() {
    if (!this.on) return 'Nicht verbunden – Daten nur auf diesem Gerät';
    if (this.status === 'busy') return 'Synchronisiere …';
    if (this.status === 'err') return 'Fehler: ' + this.msg;
    return this.last ? 'Synchron · ' + new Date(this.last).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }) : 'Verbunden';
  },
  async api(path, opts = {}, token = this.token) {
    const res = await fetch('https://api.github.com' + path, {
      ...opts, cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    });
    if (!res.ok) {
      const t = res.status === 401 ? 'Token ungültig oder abgelaufen' : res.status === 404 ? 'Gist nicht gefunden (Token braucht Gist-Recht)' : 'GitHub ' + res.status;
      throw new Error(t);
    }
    return res.status === 204 ? null : res.json();
  },
  async connect(token) {
    token = token.trim();
    // vorhandenes Daten-Gist suchen, sonst neu anlegen
    let gistId = null;
    for (let page = 1; page <= 5 && !gistId; page++) {
      const list = await this.api(`/gists?per_page=100&page=${page}`, {}, token);
      const hit = list.find(g => g.files && g.files[GIST_FILE]);
      if (hit) gistId = hit.id;
      if (list.length < 100) break;
    }
    if (!gistId) {
      const g = await this.api('/gists', { method: 'POST', body: JSON.stringify({ description: GIST_DESC, public: false, files: { [GIST_FILE]: { content: JSON.stringify(state, null, 1) } } }) }, token);
      gistId = g.id;
    }
    lsSet(LS_TOKEN, token); lsSet(LS_GIST, gistId);
    await this.sync();
    return gistId;
  },
  disconnect() { lsSet(LS_TOKEN, null); lsSet(LS_GIST, null); this.setStatus('off'); },
  async remote() {
    const g = await this.api('/gists/' + this.gist);
    const f = g.files?.[GIST_FILE];
    if (!f) return null;
    let txt = f.content;
    if (f.truncated) txt = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
    return JSON.parse(txt);
  },
  schedule(delay = 1200) {
    if (!this.on) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sync(), delay);
  },
  async sync() {
    if (!this.on) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true; this.setStatus('busy');
    try {
      const remote = await this.remote();
      const merged = remote ? mergeState(state, remote) : normalize(state);
      const before = JSON.stringify(normalize(state));
      const after = JSON.stringify(merged);
      if (before !== after) { state = merged; save({ sync: false }); if (!document.activeElement?.matches('textarea, input')) render(); }
      if (!remote || JSON.stringify(normalize(remote)) !== after) {
        await this.api('/gists/' + this.gist, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content: JSON.stringify(merged, null, 1) } } }) });
      }
      this.last = now(); this.setStatus('ok');
    } catch (e) {
      console.warn(e); this.setStatus('err', e.message || 'offline');
    } finally {
      this.busy = false;
      if (this.again) { this.again = false; this.schedule(300); }
    }
  },
};
function normalize(s) {
  const sort = a => [...(a || [])].sort((x, y) => String(x.id).localeCompare(String(y.id)));
  return { v: 1, family: sort(s.family), budgets: sort(s.budgets), trips: sort(s.trips) };
}
function mergeList(a = [], b = []) {
  const m = new Map();
  for (const x of [...a, ...b]) {
    const cur = m.get(x.id);
    if (!cur || (x.updatedAt || 0) > (cur.updatedAt || 0)) m.set(x.id, x);
  }
  return [...m.values()];
}
function mergeState(local, remote) {
  return normalize({ family: mergeList(local.family, remote.family), budgets: mergeList(local.budgets, remote.budgets), trips: mergeList(local.trips, remote.trips) });
}

/* ================= Icons ================= */
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  trips: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 16.5l19-7.5-3-3-6 2.5-5-4-2 1 3 5-4 1.5-2-1.5-1.5.8z"/><path d="M3 21h18"/></svg>',
  budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.5"/><path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V6"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17.5" cy="9.5" r="2.4"/><path d="M16.5 14.6c2.4.2 4 1.9 4.5 4.4"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
};

/* ================= Rendering ================= */
const $view = () => document.getElementById('view');
function renderNav() {
  const r = route();
  const item = (href, icon, label, key) => `<a class="nav-item ${r.name === key ? 'active' : ''}" href="${href}">${I[icon]}<span>${label}</span></a>`;
  document.getElementById('nav').innerHTML = `
    <div class="brand"><img src="icons/icon-192.png" alt=""><b>Fernweh</b></div>
    ${item('#/', 'home', 'Übersicht', 'home')}
    ${item('#/reisen', 'trips', 'Reisen', 'reisen')}
    ${item('#/budget', 'budget', 'Budget', 'budget')}
    ${item('#/familie', 'settings', 'Familie & Sync', 'familie')}`;
}
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, id] = h.split('/');
  if (name === 'reise' && id) return { name: 'reise', id };
  if (['reisen', 'budget', 'familie'].includes(name)) return { name };
  return { name: 'home' };
}
function render() {
  renderNav();
  const r = route();
  const v = $view();
  v.innerHTML = r.name === 'reise' ? viewTrip(r.id) : r.name === 'reisen' ? viewTrips() : r.name === 'budget' ? viewBudget() : r.name === 'familie' ? viewFamily() : viewHome();
  Sync.setStatus(Sync.on ? Sync.status : 'off', Sync.msg);
  if (r.name === 'familie') drawQR();
}

function yearPicker() {
  return `<div class="yearpick"><button data-action="year" data-d="-1" aria-label="Vorheriges Jahr">‹</button><span>${ui.year}</span><button data-action="year" data-d="1" aria-label="Nächstes Jahr">›</button></div>`;
}
function ring(pct, label) {
  const r = 52, C = 2 * Math.PI * r, p = Math.min(pct, 1);
  const col = pct > 1 ? '#FF8A6E' : pct > .85 ? '#FFC56E' : '#7FE0B0';
  return `<svg class="ring" viewBox="0 0 132 132" role="img" aria-label="${label}">
    <circle cx="66" cy="66" r="${r}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="12"/>
    <circle cx="66" cy="66" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 66 66)"/>
    <text x="66" y="64" text-anchor="middle" fill="#fff" font-size="28" font-weight="800">${Math.round(pct * 100)}%</text>
    <text x="66" y="84" text-anchor="middle" fill="rgba(255,255,255,.75)" font-size="11" font-family="Space Mono, monospace">VERPLANT</text></svg>`;
}
function stackBar(c, budget, dark) {
  const max = Math.max(budget, c.total) || 1;
  const seg = (v, col) => v > 0 ? `<i style="width:${v / max * 100}%;background:${col}"></i>` : '';
  return `<div class="bar">${seg(c.bezahlt, '#2E9B6A')}${seg(c.gebucht, '#5BA4E6')}${seg(c.geschaetzt, '#FFB347')}</div>
    <div class="legend" ${dark ? 'style="color:rgba(255,255,255,.8)"' : ''}><span style="--c:#2E9B6A">bezahlt ${money(c.bezahlt)}</span><span style="--c:#5BA4E6">gebucht ${money(c.gebucht)}</span><span style="--c:#FFB347">geschätzt ${money(c.geschaetzt)}</span></div>`;
}

/* ---------- Übersicht ---------- */
function viewHome() {
  const y = ui.year, b = budgetOf(y), c = yearCosts(y), list = tripsOfYear(y);
  const rest = b - c.total;
  const next = trips().filter(t => t.start && t.end >= todayISO()).sort((a, b) => a.start.localeCompare(b.start))[0];
  return `
  <div class="topbar"><div><div class="eyebrow">Reisejahr</div><h1>Fernweh ${y}</h1></div>${yearPicker()}</div>
  <section class="hero">
    <div class="row">
      ${ring(b ? c.total / b : 0, 'Budget verplant')}
      <div class="stats">
        <div><div class="lbl">Budget</div><b>${money(b)}</b></div>
        <div><div class="lbl">Verplant</div><b>${money(c.total)}</b></div>
        <div><div class="lbl">${rest >= 0 ? 'Noch frei' : 'Überzogen'}</div><b style="color:${rest >= 0 ? '#9FF0C8' : '#FFB3A0'}">${money(Math.abs(rest))}</b></div>
        <div><div class="lbl">Reisen · Tage</div><b>${list.length} · ${c.days}</b></div>
      </div>
    </div>
    <div style="position:relative;z-index:1;margin-top:16px">${stackBar(c, b, true)}</div>
  </section>

  ${next ? countdownCard(next) : ''}

  <div class="section-title"><h2>Dein Jahr auf einen Blick</h2></div>
  <div class="card">${timeline(y, list)}</div>

  <div class="section-title"><h2>Reisen ${y}</h2><a class="btn small" href="#/reisen">Alle</a></div>
  ${list.length ? `<div class="trips">${list.map(passCard).join('')}</div>` : emptyTrips()}

  ${Object.keys(c.cats).length ? `<div class="section-title"><h2>Wofür das Geld draufgeht</h2></div><div class="card">${catBars(c.cats, c.total)}</div>` : ''}
  <button class="fab" data-action="new-trip" aria-label="Neue Reise">+</button>`;
}
function countdownCard(t) {
  const d = dayDiff(todayISO(), t.start), ty = TYPES[t.type] || TYPES.sonst;
  const txt = d > 1 ? `<div class="days">${d}</div><div><div class="eyebrow">Tage bis</div><b>${esc(t.title)}</b><div class="muted tiny">${fmtLong(t.start)}</div></div>`
    : d >= 0 ? `<div class="days">${d === 0 ? 'Heute!' : 'Morgen!'}</div><div><b>${esc(t.title)}</b></div>`
    : `<div class="days">🌞</div><div><div class="eyebrow">Gerade unterwegs</div><b>${esc(t.title)}</b></div>`;
  return `<a class="card countdown" href="#/reise/${t.id}" style="margin-top:14px"><span class="emoji">${ty.emoji}</span>${txt}</a>`;
}
function timeline(y, list) {
  const start = new Date(y, 0, 1), len = (new Date(y + 1, 0, 1) - start) / DAY;
  const pos = d => Math.max(0, Math.min(1, (new Date(d + 'T12:00:00') - start) / DAY / len)) * 100;
  const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const today = new Date();
  const todayMark = today.getFullYear() === y ? `<div class="today" style="left:${pos(todayISO())}%"></div>` : '';
  return `<div class="timeline"><div class="months">${months.map(m => `<span>${m}</span>`).join('')}</div>
    <div class="track">${list.filter(t => t.start).map(t => {
      const l = pos(t.start), r = pos(t.end || t.start), ty = TYPES[t.type] || TYPES.sonst;
      return `<a class="trip" href="#/reise/${t.id}" title="${esc(t.title)}" style="left:${l}%;width:${Math.max(r - l, 1.5)}%;background:${ty.grad}">${ty.emoji}</a>`;
    }).join('')}${todayMark}</div></div>`;
}
function catBars(cats, total) {
  const rows = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] || 1;
  return `<div class="catbars">${rows.map(([k, v]) => {
    const c = CATS[k] || CATS.sonstiges;
    return `<div class="catbar"><span style="font-size:20px">${c.icon}</span><div><div style="display:flex;justify-content:space-between"><span>${c.label}</span><span class="muted tiny">${total ? Math.round(v / total * 100) : 0}%</span></div><div class="bar"><i style="width:${v / max * 100}%;background:${c.color}"></i></div></div><b class="mono">${money(v)}</b></div>`;
  }).join('')}</div>`;
}
function emptyTrips() {
  return `<div class="card empty"><div class="e">🧭</div><p>Noch keine Reise für ${ui.year} geplant.<br>Wohin soll's gehen?</p><button class="btn primary" data-action="new-trip">Reise planen</button></div>`;
}
function passCard(t) {
  const ty = TYPES[t.type] || TYPES.sonst, c = tripCosts(t), n = nights(t);
  const code = (t.code || t.destination || t.title || '???').replace(/[^A-Za-zÄÖÜäöü]/g, '').slice(0, 3).toUpperCase();
  const tb = t.budget ? (c.total <= t.budget ? '🟢' : '🔴') : '';
  return `<a class="pass" href="#/reise/${t.id}" style="--grad:${ty.grad}">
    <div class="main">
      <div class="route"><span>HOME</span><span class="line"></span><span>✈</span><span class="line"></span><span>${esc(code)}</span></div>
      <h3>${esc(t.title)}</h3>
      <div class="muted tiny">${esc(t.destination || '')}</div>
      <div class="meta"><span>📅 <b>${fmtDate(t.start)} – ${fmtDate(t.end)}</b></span><span>🌙 <b>${n}</b> Nächte</span><span>👨‍👩‍👧‍👦 <b>${travelers(t).length}</b></span></div>
      <div style="margin-top:10px"><span class="stamp st-${t.status}">${STATUS[t.status] || t.status}</span></div>
    </div>
    <div class="stub"><span class="n">${ty.label}</span><span class="emoji">${ty.emoji}</span><span class="code">${esc(code)}</span><span class="sum">${tb} ${money(c.total)}</span></div>
  </a>`;
}

/* ---------- Reisen ---------- */
function viewTrips() {
  const list = tripsOfYear(ui.year);
  const years = [...new Set(trips().map(tripYear))].sort();
  return `
  <div class="topbar"><div><div class="eyebrow">Boarding Passes</div><h1>Reisen</h1></div>${yearPicker()}</div>
  ${list.length ? `<div class="trips">${list.map(passCard).join('')}</div>` : emptyTrips()}
  ${years.filter(y => y !== ui.year).length ? `<div class="section-title"><h2>Andere Jahre</h2></div><div class="btn-row">${years.filter(y => y !== ui.year).map(y => `<button class="btn small" data-action="goyear" data-y="${y}">${y} · ${tripsOfYear(y).length} Reise(n)</button>`).join('')}</div>` : ''}
  <button class="fab" data-action="new-trip" aria-label="Neue Reise">+</button>`;
}

/* ---------- Reise-Detail ---------- */
function viewTrip(id) {
  const t = getTrip(id);
  if (!t) return `<div class="card empty"><div class="e">🗺️</div><p>Reise nicht gefunden.</p><a class="btn" href="#/reisen">Zu den Reisen</a></div>`;
  const ty = TYPES[t.type] || TYPES.sonst, n = nights(t), c = tripCosts(t), ms = travelers(t);
  const tab = ui.tripTab;
  const tabs = [['kosten', '💶 Kosten'], ['infos', '🏨 Unterkunft'], ['check', '✅ Checkliste'], ['notizen', '📝 Notizen']];
  return `
  <section class="trip-hero" style="--grad:${ty.grad}">
    <span class="bigemoji">${ty.emoji}</span>
    <div class="hero-actions"><a class="iconbtn" href="#/reisen" aria-label="Zurück">${I.back}</a>
      <div class="btn-row"><button class="iconbtn" data-action="dup-trip" data-id="${t.id}" title="Für nächstes Jahr kopieren" aria-label="Duplizieren">⧉</button><button class="iconbtn" data-action="edit-trip" data-id="${t.id}" aria-label="Bearbeiten">${I.edit}</button></div></div>
    <div style="position:relative;z-index:1">
      <div style="margin-top:14px"><span class="stamp">${STATUS[t.status] || ''}</span></div>
      <h1>${esc(t.title)}</h1>
      <div class="sub">${esc(t.destination || '')}</div>
      <div class="sub" style="margin-top:6px;font-weight:700">${fmtLong(t.start)} → ${fmtLong(t.end)} · ${n} Nächte</div>
      <div class="chips">${ms.map(m => `<span class="chip">${m.emoji || '🙂'} ${esc(m.name)}${m.role === 'child' && ageAt(m.birth, t.start) != null ? ` · ${ageAt(m.birth, t.start)} J.` : ''}</span>`).join('')}</div>
    </div>
  </section>
  ${t.datesUnconfirmed ? `<div class="notice"><span>⚠️</span><div><b>Daten aus der Buchung prüfen.</b> Termin (angenommen: Semesterferien Wien/NÖ, Sa–Sa) und Preise sind Platzhalter, weil keine Buchungsbestätigung gefunden wurde. <a href="#" data-action="confirm-dates" data-id="${t.id}">Als geprüft markieren</a></div></div>` : ''}
  <div class="card" style="margin-bottom:14px">
    <div class="card-head"><h2>Reisekosten</h2><b class="mono" style="font-size:20px">${money(c.total)}</b></div>
    ${stackBar(c, t.budget || 0)}
    ${t.budget ? `<p class="muted tiny" style="margin:10px 0 0">Reisebudget ${money(t.budget)} · ${c.total <= t.budget ? `noch <b style="color:var(--good)">${money(t.budget - c.total)}</b> frei` : `<b style="color:var(--bad)">${money(c.total - t.budget)} drüber</b>`} · ${money(c.total / Math.max(ms.length, 1))} pro Person · ${n ? money(c.total / n) + ' pro Nacht' : ''}</p>` : ''}
  </div>
  <div class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'active' : ''}" data-action="trip-tab" data-tab="${k}">${l}</button>`).join('')}</div>
  ${tab === 'kosten' ? tripCostsView(t, c) : tab === 'infos' ? tripInfoView(t) : tab === 'check' ? tripCheckView(t) : tripNotesView(t)}
  ${tab === 'kosten' ? `<button class="fab" data-action="new-cost" data-id="${t.id}" aria-label="Kosten hinzufügen">+</button>` : ''}`;
}
function tripCostsView(t, c) {
  if (!t.costs?.length) return `<div class="card empty"><div class="e">💶</div><p>Noch keine Kosten erfasst.</p><button class="btn primary" data-action="new-cost" data-id="${t.id}">Erste Position anlegen</button></div>`;
  const groups = {};
  for (const i of t.costs) (groups[i.cat] ||= []).push(i);
  return `<div class="card">${Object.keys(CATS).filter(k => groups[k]).map(k => {
    const cat = CATS[k], sum = groups[k].reduce((s, i) => s + itemTotal(i, t), 0);
    return `<div class="costgroup"><h4><span>${cat.label}</span><span>${money(sum)}</span></h4>${groups[k].map(i => `
      <div class="costrow" data-action="edit-cost" data-id="${t.id}" data-cid="${i.id}" style="--c:${cat.color}" role="button" tabindex="0">
        <div class="ico">${cat.icon}</div>
        <div><div class="t">${esc(i.label || cat.label)}</div><div class="d">${itemDesc(i, t)}${i.note ? ' · ' + esc(i.note) : ''}</div></div>
        <div class="v">${eur.format(itemTotal(i, t))}<br><span class="stamp cs-${i.status}">${COST_STATUS[i.status]}</span></div>
      </div>`).join('')}</div>`;
  }).join('')}
  <div class="total-line"><span>Gesamt</span><span>${eur2.format(c.total)}</span></div></div>`;
}
function tripInfoView(t) {
  const a = t.accommodation || {};
  const map = a.geo ? `https://maps.apple.com/?ll=${a.geo}&q=${encodeURIComponent(a.name || t.destination)}` : a.address ? `https://maps.apple.com/?q=${encodeURIComponent(a.address)}` : '';
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  return `<div class="card">
    <div class="card-head"><h2>${esc(a.name || 'Unterkunft')}</h2><button class="btn small" data-action="edit-trip" data-id="${t.id}">Bearbeiten</button></div>
    ${a.name || a.address ? `<dl class="kv">
      ${row('Adresse', esc(a.address))}
      ${row('Verpflegung', esc(a.board))}
      ${row('Check-in', esc(a.checkin))}${row('Check-out', esc(a.checkout))}
      ${row('Telefon', a.phone ? `<a href="tel:${esc(a.phone.replace(/\s/g, ''))}">${esc(a.phone)}</a>` : '')}
      ${row('E-Mail', a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : '')}
      ${row('Web', a.web ? `<a href="${esc(a.web)}" target="_blank" rel="noopener">${esc(a.web.replace(/^https?:\/\//, ''))}</a>` : '')}
      ${row('Buchungs-Nr.', esc(a.booking))}
    </dl>` : '<p class="muted">Noch keine Unterkunft eingetragen.</p>'}
    ${a.highlights?.length ? `<div class="highlights">${a.highlights.map(h => `<span class="chip">${esc(h)}</span>`).join('')}</div>` : ''}
    ${map ? `<div class="btn-row" style="margin-top:16px"><a class="btn dark small" href="${map}" target="_blank" rel="noopener">📍 Karte öffnen</a>${a.address ? `<a class="btn small" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(a.address)}" target="_blank" rel="noopener">🚗 Route planen</a>` : ''}</div>` : ''}
  </div>`;
}
function tripCheckView(t) {
  const list = t.checklist || [];
  const done = list.filter(i => i.done).length;
  return `<div class="card">
    <div class="card-head"><h2>Checkliste</h2><span class="muted tiny">${done}/${list.length} erledigt</span></div>
    ${list.map(i => `<div class="check ${i.done ? 'done' : ''}"><input type="checkbox" ${i.done ? 'checked' : ''} data-action="check" data-id="${t.id}" data-cid="${i.id}" aria-label="${esc(i.text)}"><span>${esc(i.text)}</span><button data-action="del-check" data-id="${t.id}" data-cid="${i.id}" aria-label="Löschen">×</button></div>`).join('')}
    <form data-form="add-check" data-id="${t.id}" style="display:flex;gap:8px;margin-top:12px"><input name="text" placeholder="Neuer Punkt …" style="flex:1;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--card)" autocomplete="off"><button class="btn dark small">Hinzufügen</button></form>
  </div>`;
}
function tripNotesView(t) {
  return `<div class="card"><h2>Notizen</h2><div class="field"><textarea data-notes="${t.id}" rows="10" placeholder="Ideen, Links, Restaurants, Buchungsnummern …">${esc(t.notes || '')}</textarea></div><p class="muted tiny">Wird automatisch gespeichert.</p></div>`;
}

/* ---------- Budget ---------- */
function viewBudget() {
  const y = ui.year, b = budgetOf(y), c = yearCosts(y), list = tripsOfYear(y);
  const years = [...new Set([...trips().map(tripYear), ...state.budgets.filter(alive).map(x => x.year), y])].sort().slice(-5);
  const maxY = Math.max(1, ...years.map(yy => Math.max(budgetOf(yy), yearCosts(yy).total)));
  return `
  <div class="topbar"><div><div class="eyebrow">Kalkulation</div><h1>Budget ${y}</h1></div>${yearPicker()}</div>
  <div class="grid two">
    <div class="card">
      <h2>Jahresbudget</h2>
      <form data-form="budget" style="display:flex;gap:8px"><div class="field" style="flex:1;margin:0"><input name="amount" inputmode="decimal" value="${b || ''}" placeholder="z. B. 12000" aria-label="Jahresbudget in Euro"></div><button class="btn dark">Speichern</button></form>
      <dl class="kv" style="margin-top:16px">
        <dt>Verplant</dt><dd class="mono"><b>${money(c.total)}</b></dd>
        <dt>davon bezahlt</dt><dd class="mono">${money(c.bezahlt)}</dd>
        <dt>davon gebucht</dt><dd class="mono">${money(c.gebucht)}</dd>
        <dt>davon geschätzt</dt><dd class="mono">${money(c.geschaetzt)}</dd>
        <dt>${b - c.total >= 0 ? 'Noch frei' : 'Überzogen'}</dt><dd class="mono" style="color:${b - c.total >= 0 ? 'var(--good)' : 'var(--bad)'}"><b>${money(Math.abs(b - c.total))}</b></dd>
        <dt>Noch zu zahlen</dt><dd class="mono">${money(c.total - c.bezahlt)}</dd>
      </dl>
      <div style="margin-top:14px">${stackBar(c, b)}</div>
    </div>
    <div class="card">
      <h2>Reisen im Vergleich</h2>
      ${list.length ? `<div class="rows">${list.map(t => {
        const tc = tripCosts(t), ty = TYPES[t.type] || TYPES.sonst, share = b ? tc.total / b : 0;
        return `<a class="r" href="#/reise/${t.id}"><span>${ty.emoji} <b>${esc(t.title)}</b> <span class="muted tiny">${fmtDate(t.start)}</span></span><b class="mono">${money(tc.total)}</b>
          <div class="bar"><i style="width:${Math.min(share, 1) * 100}%;background:${ty.grad}"></i></div>
          <span class="muted tiny">${Math.round(share * 100)}% vom Jahresbudget${t.budget ? ` · Reisebudget ${money(t.budget)}` : ''}</span></a>`;
      }).join('')}</div>` : '<p class="muted">Keine Reisen in diesem Jahr.</p>'}
    </div>
  </div>
  ${Object.keys(c.cats).length ? `<div class="section-title"><h2>Nach Kategorie</h2></div><div class="card">${catBars(c.cats, c.total)}</div>` : ''}
  <div class="section-title"><h2>Jahre im Vergleich</h2></div>
  <div class="card">
    <div class="yearchart">${years.map(yy => {
      const bb = budgetOf(yy), cc = yearCosts(yy).total;
      return `<button class="col" data-action="goyear" data-y="${yy}" style="border:0;background:none;cursor:pointer" aria-label="${yy}: Budget ${money(bb)}, Kosten ${money(cc)}"><div class="pair"><i style="height:${bb / maxY * 100}%;background:var(--line)" title="Budget ${money(bb)}"></i><i style="height:${cc / maxY * 100}%;background:${cc > bb ? 'var(--coral)' : 'var(--teal)'}" title="Kosten ${money(cc)}"></i></div><span style="${yy === y ? 'color:var(--coral-ink)' : ''}">${yy}</span></button>`;
    }).join('')}</div>
    <div class="legend"><span style="--c:var(--line)">Budget</span><span style="--c:var(--teal)">Kosten</span><span style="--c:var(--coral)">über Budget</span></div>
  </div>`;
}

/* ---------- Familie & Sync ---------- */
function viewFamily() {
  const refDate = `${ui.year}-01-31`;
  return `
  <div class="topbar"><div><div class="eyebrow">Crew & Einstellungen</div><h1>Familie & Sync</h1></div></div>
  <div class="grid two">
    <div class="card">
      <div class="card-head"><h2>Unsere Crew</h2><button class="btn small" data-action="new-member">+ Person</button></div>
      ${family().map(m => `<div class="member" data-action="edit-member" data-mid="${m.id}" role="button" tabindex="0"><div class="av">${m.emoji || '🙂'}</div><div style="flex:1"><b>${esc(m.name)}</b><div class="muted tiny">${m.role === 'child' ? 'Kind' : 'Erwachsen'}${m.birth ? ` · ${ageAt(m.birth, refDate)} Jahre (Ende Jänner ${ui.year})` : ''}</div></div><span class="muted">›</span></div>`).join('')}
      <p class="muted tiny" style="margin-top:12px">Erwachsene und Kinder werden bei Kosten „pro Person" getrennt kalkuliert. Das Alter wird pro Reise zum Reisebeginn angezeigt (wichtig für Kinder-Tarife).</p>
    </div>
    <div class="card">
      <div class="card-head"><h2>Sync über GitHub</h2><span class="sync-dot"></span></div>
      <p id="sync-status" class="muted tiny" style="margin-top:-6px">${Sync.label()}</p>
      ${Sync.on ? syncConnected() : syncSetup()}
    </div>
  </div>
  <div class="section-title"><h2>Daten</h2></div>
  <div class="card">
    <div class="btn-row">
      <button class="btn small" data-action="export">⬇️ Backup exportieren</button>
      <label class="btn small" style="cursor:pointer">⬆️ Backup importieren<input type="file" accept="application/json" data-action="import" hidden></label>
      <button class="btn small" data-action="theme">🌓 Hell/Dunkel</button>
    </div>
  </div>`;
}
function syncSetup() {
  return `<p>Damit Handy, iPad und Computer dieselben Daten sehen, speichert die App alles in einem <b>privaten GitHub-Gist</b> auf deinem Account – kein anderer Dienst nötig.</p>
  <ol class="steps tiny">
    <li>Auf GitHub: <a href="https://github.com/settings/tokens/new?scopes=gist&description=Fernweh%20Reiseplaner" target="_blank" rel="noopener"><b>Settings → Developer settings → Personal access tokens (classic)</b></a></li>
    <li>Nur das Häkchen <code class="inline">gist</code> setzen, Ablauf z. B. „No expiration“, Token erzeugen.</li>
    <li>Token hier einfügen. Auf den anderen Geräten genügt dann der Verbindungs-Link bzw. QR-Code.</li>
  </ol>
  <form data-form="connect"><div class="field"><span>GitHub-Token</span><input name="token" type="password" autocomplete="off" placeholder="ghp_…" required></div><button class="btn primary block">Verbinden & synchronisieren</button></form>`;
}
function syncConnected() {
  return `<div class="btn-row" style="margin-bottom:14px"><button class="btn dark small" data-action="sync-now">🔄 Jetzt synchronisieren</button><a class="btn small" href="https://gist.github.com/${esc(Sync.gist)}" target="_blank" rel="noopener">Gist ansehen</a></div>
  <h3 style="font-size:17px;margin:6px 0 8px">Weiteres Gerät verbinden</h3>
  <p class="tiny muted">QR-Code mit der Kamera von iPhone/iPad scannen oder den Link auf das Gerät schicken. Der Link enthält deinen Zugangs-Token – nur an eigene Geräte weitergeben.</p>
  <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="qr" id="qr"></div><button class="btn small" data-action="copy-pair">🔗 Link kopieren</button></div>
  <button class="btn danger small" style="margin-top:12px" data-action="disconnect">Verbindung auf diesem Gerät trennen</button>`;
}
function pairLink() {
  const base = location.href.split('#')[0];
  return base + '#pair=' + btoa(JSON.stringify({ t: Sync.token, g: Sync.gist }));
}
function drawQR() {
  const el = document.getElementById('qr');
  if (!el) return;
  if (!window.qrcode) { el.innerHTML = '<span class="tiny" style="color:#333">QR lädt …</span>'; setTimeout(drawQR, 500); return; }
  const q = qrcode(0, 'L'); q.addData(pairLink()); q.make();
  el.innerHTML = q.createImgTag(4, 0);
}

/* ================= Sheets (Formulare) ================= */
function openSheet(html, onSubmit, onMount) {
  const root = document.getElementById('sheet-root');
  root.innerHTML = `<div class="overlay" data-close><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  const form = root.querySelector('form');
  const close = () => { root.innerHTML = ''; };
  root.querySelector('.overlay').addEventListener('click', e => { if (e.target.hasAttribute('data-close') || e.target.closest('[data-cancel]')) close(); });
  if (form) form.addEventListener('submit', e => { e.preventDefault(); if (onSubmit(new FormData(form), form) !== false) close(); });
  onMount && onMount(root.querySelector('.sheet'), close);
  setTimeout(() => root.querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox])')?.focus({ preventScroll: true }), 250);
}
const opt = (obj, sel, fn = v => v) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(fn(v))}</option>`).join('');

function tripForm(t) {
  const isNew = !t;
  t = t || { id: uid(), title: '', destination: '', type: 'strand', status: 'idee', start: `${ui.year}-07-01`, end: `${ui.year}-07-08`, travelers: family().map(m => m.id), accommodation: {}, costs: [], checklist: [], notes: '' };
  const a = t.accommodation || {};
  openSheet(`<h2>${isNew ? 'Neue Reise ✈️' : 'Reise bearbeiten'}</h2>
  <form>
    <label class="field"><span>Titel</span><input name="title" value="${esc(t.title)}" placeholder="z. B. Sommer an der Adria" required></label>
    <div class="fields2"><label class="field"><span>Reiseziel</span><input name="destination" value="${esc(t.destination)}" placeholder="Ort, Region"></label>
    <label class="field"><span>Kürzel (3 Buchst.)</span><input name="code" value="${esc(t.code || '')}" maxlength="3" placeholder="z. B. GRA" style="text-transform:uppercase"></label></div>
    <fieldset><legend>Art der Reise</legend><div class="choice">${Object.entries(TYPES).map(([k, v]) => `<label><input type="radio" name="type" value="${k}" ${t.type === k ? 'checked' : ''}><span>${v.emoji} ${v.label}</span></label>`).join('')}</div></fieldset>
    <div class="fields2"><label class="field"><span>Von</span><input type="date" name="start" value="${t.start || ''}" required></label><label class="field"><span>Bis</span><input type="date" name="end" value="${t.end || ''}" required></label></div>
    <fieldset><legend>Status</legend><div class="choice">${Object.entries(STATUS).map(([k, v]) => `<label><input type="radio" name="status" value="${k}" ${t.status === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Wer fährt mit?</legend><div class="choice">${family().map(m => `<label><input type="checkbox" name="travelers" value="${m.id}" ${(t.travelers || []).includes(m.id) ? 'checked' : ''}><span>${m.emoji || '🙂'} ${esc(m.name)}</span></label>`).join('')}</div></fieldset>
    <label class="field"><span>Reisebudget (optional, €)</span><input name="budget" inputmode="decimal" value="${t.budget || ''}" placeholder="z. B. 4000"></label>
    <details class="more" ${a.name ? 'open' : ''}><summary>🏨 Unterkunft</summary>
      <label class="field"><span>Name</span><input name="a_name" value="${esc(a.name || '')}"></label>
      <label class="field"><span>Adresse</span><input name="a_address" value="${esc(a.address || '')}"></label>
      <div class="fields2"><label class="field"><span>Verpflegung</span><input name="a_board" value="${esc(a.board || '')}" placeholder="HP, Frühstück …"></label><label class="field"><span>Buchungs-Nr.</span><input name="a_booking" value="${esc(a.booking || '')}"></label></div>
      <div class="fields2"><label class="field"><span>Check-in</span><input name="a_checkin" value="${esc(a.checkin || '')}"></label><label class="field"><span>Check-out</span><input name="a_checkout" value="${esc(a.checkout || '')}"></label></div>
      <div class="fields2"><label class="field"><span>Telefon</span><input name="a_phone" type="tel" value="${esc(a.phone || '')}"></label><label class="field"><span>E-Mail</span><input name="a_email" type="email" value="${esc(a.email || '')}"></label></div>
      <label class="field"><span>Webseite</span><input name="a_web" type="url" value="${esc(a.web || '')}" placeholder="https://"></label>
    </details>
    <div class="actions">${isNew ? '<button type="button" class="btn" data-cancel>Abbrechen</button>' : `<button type="button" class="btn danger" data-del>Löschen</button>`}<button class="btn primary">${isNew ? 'Reise anlegen' : 'Speichern'}</button></div>
  </form>`, fd => {
    if (fd.get('end') < fd.get('start')) { toast('Das Ende liegt vor dem Beginn'); return false; }
    Object.assign(t, {
      title: fd.get('title').trim(), destination: fd.get('destination').trim(), code: fd.get('code').trim().toUpperCase(), type: fd.get('type') || 'sonst',
      start: fd.get('start'), end: fd.get('end'), status: fd.get('status') || 'idee', travelers: fd.getAll('travelers'), budget: num(fd.get('budget')) || 0,
      accommodation: { ...a, name: fd.get('a_name').trim(), address: fd.get('a_address').trim(), board: fd.get('a_board').trim(), booking: fd.get('a_booking').trim(), checkin: fd.get('a_checkin').trim(), checkout: fd.get('a_checkout').trim(), phone: fd.get('a_phone').trim(), email: fd.get('a_email').trim(), web: fd.get('a_web').trim() },
    });
    if (isNew) state.trips.push(t);
    touch(t);
    ui.year = tripYear(t); lsSet(LS_YEAR, ui.year);
    if (isNew) { ui.tripTab = 'kosten'; location.hash = '#/reise/' + t.id; } else render();
    toast(isNew ? 'Reise angelegt 🎉' : 'Gespeichert');
  }, sheet => {
    sheet.querySelector('[data-del]')?.addEventListener('click', () => {
      if (!confirm(`„${t.title}“ wirklich löschen?`)) return;
      t.deleted = true; touch(t); document.getElementById('sheet-root').innerHTML = ''; location.hash = '#/reisen'; toast('Reise gelöscht');
    });
  });
}

function costForm(t, item) {
  const isNew = !item;
  item = item || { id: uid(), cat: t.type === 'ski' ? 'skipass' : 'unterkunft', label: '', mode: 'fix', amount: '', adult: '', child: '', qtyMode: 'once', qty: 1, status: 'geschaetzt', note: '' };
  const { a, c } = counts(t);
  openSheet(`<h2>${isNew ? 'Kosten erfassen' : 'Kosten bearbeiten'}</h2>
  <form>
    <fieldset><legend>Kategorie</legend><div class="choice">${Object.entries(CATS).map(([k, v]) => `<label><input type="radio" name="cat" value="${k}" ${item.cat === k ? 'checked' : ''}><span>${v.icon} ${v.label}</span></label>`).join('')}</div></fieldset>
    <label class="field"><span>Bezeichnung</span><input name="label" value="${esc(item.label)}" placeholder="z. B. Hotel, Flug, Skipass …"></label>
    <fieldset><legend>Berechnung</legend><div class="choice">
      <label><input type="radio" name="mode" value="fix" ${item.mode !== 'pp' ? 'checked' : ''}><span>💶 Pauschal</span></label>
      <label><input type="radio" name="mode" value="pp" ${item.mode === 'pp' ? 'checked' : ''}><span>👨‍👩‍👧‍👦 Pro Person (${a} Erw. · ${c} Kinder)</span></label></div></fieldset>
    <div data-show="fix"><label class="field"><span>Betrag (€)</span><input name="amount" inputmode="decimal" value="${item.amount || ''}" placeholder="0"></label></div>
    <div data-show="pp" class="fields2"><label class="field"><span>Preis Erwachsene (€)</span><input name="adult" inputmode="decimal" value="${item.adult || ''}" placeholder="0"></label><label class="field"><span>Preis Kind (€)</span><input name="child" inputmode="decimal" value="${item.child || ''}" placeholder="0"></label></div>
    <div class="fields2"><label class="field"><span>Multiplikator</span><select name="qtyMode">${opt(QTY, item.qtyMode)}</select></label><label class="field" data-qty><span>Anzahl</span><input name="qty" inputmode="decimal" value="${item.qty || 1}"></label></div>
    <div class="calcpreview"><span data-desc></span><b data-total></b></div>
    <fieldset><legend>Status</legend><div class="choice">${Object.entries(COST_STATUS).map(([k, v]) => `<label><input type="radio" name="status" value="${k}" ${item.status === k ? 'checked' : ''}><span>${{ geschaetzt: '🤔', gebucht: '📌', bezahlt: '💸' }[k]} ${v}</span></label>`).join('')}</div></fieldset>
    <label class="field"><span>Notiz</span><input name="note" value="${esc(item.note || '')}" placeholder="optional"></label>
    <div class="actions">${isNew ? '<button type="button" class="btn" data-cancel>Abbrechen</button>' : '<button type="button" class="btn danger" data-del>Löschen</button>'}<button class="btn primary">Speichern</button></div>
  </form>`, fd => {
    Object.assign(item, { cat: fd.get('cat'), label: fd.get('label').trim(), mode: fd.get('mode'), amount: num(fd.get('amount')), adult: num(fd.get('adult')), child: num(fd.get('child')), qtyMode: fd.get('qtyMode'), qty: num(fd.get('qty')) || 1, status: fd.get('status'), note: fd.get('note').trim() });
    if (isNew) (t.costs ||= []).push(item);
    touch(t); render(); toast('Kosten gespeichert');
  }, (sheet, close) => {
    const form = sheet.querySelector('form');
    const upd = () => {
      const fd = new FormData(form);
      const tmp = { mode: fd.get('mode'), amount: fd.get('amount'), adult: fd.get('adult'), child: fd.get('child'), qtyMode: fd.get('qtyMode'), qty: fd.get('qty') };
      sheet.querySelectorAll('[data-show]').forEach(el => el.hidden = el.dataset.show !== tmp.mode);
      sheet.querySelector('[data-qty]').hidden = tmp.qtyMode !== 'custom';
      sheet.querySelector('[data-desc]').textContent = itemDesc(tmp, t);
      sheet.querySelector('[data-total]').textContent = eur2.format(itemTotal(tmp, t));
    };
    form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
    sheet.querySelector('[data-del]')?.addEventListener('click', () => {
      t.costs = t.costs.filter(x => x.id !== item.id); touch(t); close(); render(); toast('Position gelöscht');
    });
  });
}

function memberForm(m) {
  const isNew = !m;
  m = m || { id: uid(), name: '', role: 'child', birth: '', emoji: '🙂' };
  const emojis = ['🧔', '👨', '👩', '👱‍♀️', '🧒', '👦', '👧', '🧑', '👵', '👴', '🐶', '🙂'];
  openSheet(`<h2>${isNew ? 'Person hinzufügen' : 'Person bearbeiten'}</h2>
  <form>
    <label class="field"><span>Name</span><input name="name" value="${esc(m.name)}" required></label>
    <fieldset><legend>Avatar</legend><div class="choice">${emojis.map(e => `<label><input type="radio" name="emoji" value="${e}" ${m.emoji === e ? 'checked' : ''}><span style="font-size:20px">${e}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Tarif</legend><div class="choice"><label><input type="radio" name="role" value="adult" ${m.role !== 'child' ? 'checked' : ''}><span>Erwachsen</span></label><label><input type="radio" name="role" value="child" ${m.role === 'child' ? 'checked' : ''}><span>Kind</span></label></div></fieldset>
    <label class="field"><span>Geburtsdatum</span><input type="date" name="birth" value="${m.birth || ''}"></label>
    <div class="actions">${isNew ? '<button type="button" class="btn" data-cancel>Abbrechen</button>' : '<button type="button" class="btn danger" data-del>Entfernen</button>'}<button class="btn primary">Speichern</button></div>
  </form>`, fd => {
    Object.assign(m, { name: fd.get('name').trim(), emoji: fd.get('emoji') || '🙂', role: fd.get('role'), birth: fd.get('birth'), updatedAt: now(), deleted: false });
    if (isNew) state.family.push(m);
    save(); render();
  }, (sheet, close) => {
    sheet.querySelector('[data-del]')?.addEventListener('click', () => {
      if (!confirm(`${m.name} entfernen?`)) return;
      m.deleted = true; m.updatedAt = now(); save(); close(); render();
    });
  });
}

/* ================= Events ================= */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const act = el.dataset.action, t = el.dataset.id && getTrip(el.dataset.id);
  switch (act) {
    case 'year': ui.year += +el.dataset.d; lsSet(LS_YEAR, ui.year); render(); break;
    case 'goyear': ui.year = +el.dataset.y; lsSet(LS_YEAR, ui.year); location.hash = location.hash.startsWith('#/budget') ? '#/budget' : '#/reisen'; render(); break;
    case 'new-trip': tripForm(); break;
    case 'edit-trip': tripForm(t); break;
    case 'dup-trip': {
      const copy = JSON.parse(JSON.stringify(t));
      const shift = d => d ? (parseInt(d.slice(0, 4)) + 1) + d.slice(4) : d;
      Object.assign(copy, { id: uid(), title: t.title, start: shift(t.start), end: shift(t.end), status: 'idee', datesUnconfirmed: false, checklist: (t.checklist || []).map(i => ({ ...i, id: uid(), done: false })), costs: (t.costs || []).map(i => ({ ...i, id: uid(), status: 'geschaetzt' })) });
      state.trips.push(copy); touch(copy); ui.year = tripYear(copy); lsSet(LS_YEAR, ui.year);
      location.hash = '#/reise/' + copy.id; toast(`Kopie für ${ui.year} angelegt`); break;
    }
    case 'confirm-dates': e.preventDefault(); t.datesUnconfirmed = false; touch(t); render(); break;
    case 'trip-tab': ui.tripTab = el.dataset.tab; render(); break;
    case 'new-cost': costForm(t); break;
    case 'edit-cost': costForm(t, t.costs.find(c => c.id === el.dataset.cid)); break;
    case 'del-check': t.checklist = t.checklist.filter(i => i.id !== el.dataset.cid); touch(t); render(); break;
    case 'new-member': memberForm(); break;
    case 'edit-member': memberForm(state.family.find(m => m.id === el.dataset.mid)); break;
    case 'sync-now': Sync.sync(); break;
    case 'disconnect': if (confirm('Sync auf diesem Gerät trennen? Die Daten bleiben lokal und im Gist erhalten.')) { Sync.disconnect(); render(); } break;
    case 'copy-pair': try { await navigator.clipboard.writeText(pairLink()); toast('Link kopiert'); } catch { prompt('Link kopieren:', pairLink()); } break;
    case 'export': {
      const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fernweh-backup-${todayISO()}.json`; a.click(); break;
    }
    case 'theme': {
      const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const nxt = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = nxt; lsSet(LS_THEME, nxt); break;
    }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.getElementById('sheet-root').innerHTML = '';
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-action]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.action === 'check') {
    const t = getTrip(el.dataset.id), i = t.checklist.find(x => x.id === el.dataset.cid);
    i.done = el.checked; touch(t); render();
  }
  if (el.dataset.action === 'import' && el.files[0]) {
    el.files[0].text().then(txt => {
      const d = JSON.parse(txt);
      if (!d.trips) throw new Error();
      state = mergeState(state, d); save(); render(); toast('Backup importiert');
    }).catch(() => toast('Datei konnte nicht gelesen werden'));
  }
});
let notesTimer;
document.addEventListener('input', e => {
  const id = e.target.dataset.notes;
  if (!id) return;
  const t = getTrip(id); t.notes = e.target.value;
  clearTimeout(notesTimer); notesTimer = setTimeout(() => touch(t), 600);
});
document.addEventListener('submit', async e => {
  const f = e.target, kind = f.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (kind === 'budget') { setBudget(ui.year, num(fd.get('amount'))); render(); toast('Budget gespeichert'); }
  if (kind === 'add-check') {
    const text = fd.get('text').trim(); if (!text) return;
    const t = getTrip(f.dataset.id); (t.checklist ||= []).push({ id: uid(), text, done: false }); touch(t); render();
    document.querySelector('[data-form=add-check] input')?.focus();
  }
  if (kind === 'connect') {
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Verbinde …';
    try { await Sync.connect(fd.get('token')); toast('Verbunden ☁️'); render(); }
    catch (err) { toast(err.message); btn.disabled = false; btn.textContent = 'Verbinden & synchronisieren'; }
  }
});

let toastT;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ================= Start ================= */
(function init() {
  const th = lsGet(LS_THEME); if (th) document.documentElement.dataset.theme = th;
  // Verbindungs-Link von einem anderen Gerät
  const m = location.hash.match(/^#pair=(.+)$/);
  if (m) {
    try {
      const { t, g } = JSON.parse(atob(decodeURIComponent(m[1])));
      lsSet(LS_TOKEN, t); lsSet(LS_GIST, g);
      setTimeout(() => toast('Gerät verbunden ☁️'), 400);
    } catch { setTimeout(() => toast('Verbindungs-Link ungültig'), 400); }
    history.replaceState(null, '', location.pathname + location.search + '#/');
  }
  if (!lsGet(LS_DATA)) save({ sync: false });
  window.addEventListener('hashchange', () => { document.getElementById('sheet-root').innerHTML = ''; if (route().name !== 'reise') ui.tripTab = 'kosten'; render(); window.scrollTo(0, 0); });
  render();
  Sync.sync();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Sync.sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') Sync.sync(); }, 120000);
  window.addEventListener('online', () => Sync.sync());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
