/* Länder – Weltkarte der besuchten Länder (übernommen aus „Geralds Länderkarte“).
 * Daten: state.countries = [{ id: 'visited', codes: ['AT', …], notes: { AT: 'VIE · Fotos …' }, updatedAt }]
 * Läuft im globalen Scope von app.js (state, save, toast, esc).
 */
(function () {
  'use strict';
  const CONT = {AF:'AS',AL:'EU',DZ:'AF',AO:'AF',AR:'SA',AM:'AS',AU:'OC',AT:'EU',AZ:'AS',BS:'NA',BH:'AS',BD:'AS',BY:'EU',BE:'EU',BZ:'NA',BJ:'AF',BT:'AS',BO:'SA',BA:'EU',BW:'AF',BR:'SA',BN:'AS',BG:'EU',BF:'AF',BI:'AF',KH:'AS',CM:'AF',CA:'NA',CF:'AF',TD:'AF',CL:'SA',CN:'AS',CO:'SA',CG:'AF',CD:'AF',CR:'NA',CI:'AF',HR:'EU',CU:'NA',CY:'EU',CZ:'EU',DK:'EU',DJ:'AF',DO:'NA',EC:'SA',EG:'AF',SV:'NA',GQ:'AF',ER:'AF',EE:'EU',SZ:'AF',ET:'AF',FJ:'OC',FI:'EU',FR:'EU',GA:'AF',GM:'AF',GE:'AS',DE:'EU',GH:'AF',GR:'EU',GL:'NA',GT:'NA',GN:'AF',GW:'AF',GY:'SA',HT:'NA',HN:'NA',HU:'EU',IS:'EU',IN:'AS',ID:'AS',IR:'AS',IQ:'AS',IE:'EU',IL:'AS',IT:'EU',JM:'NA',JP:'AS',JO:'AS',KZ:'AS',KE:'AF',KP:'AS',KR:'AS',XK:'EU',KW:'AS',KG:'AS',LA:'AS',LV:'EU',LB:'AS',LS:'AF',LR:'AF',LY:'AF',LI:'EU',LT:'EU',LU:'EU',MG:'AF',MW:'AF',MY:'AS',MV:'AS',ML:'AF',MT:'EU',MR:'AF',MU:'AF',MX:'NA',MD:'EU',MC:'EU',MN:'AS',ME:'EU',MA:'AF',MZ:'AF',MM:'AS',NA:'AF',NP:'AS',NL:'EU',NC:'OC',NZ:'OC',NI:'NA',NE:'AF',NG:'AF',MK:'EU',NO:'EU',OM:'AS',PK:'AS',PS:'AS',PA:'NA',PG:'OC',PY:'SA',PE:'SA',PH:'AS',PL:'EU',PT:'EU',PR:'NA',QA:'AS',RO:'EU',RU:'EU',RW:'AF',SA:'AS',SN:'AF',RS:'EU',SL:'AF',SG:'AS',SK:'EU',SI:'EU',SB:'OC',SO:'AF',ZA:'AF',SS:'AF',ES:'EU',LK:'AS',SD:'AF',SR:'SA',SE:'EU',CH:'EU',SY:'AS',TW:'AS',TJ:'AS',TZ:'AF',TH:'AS',TL:'AS',TG:'AF',TT:'NA',TN:'AF',TR:'AS',TM:'AS',UG:'AF',UA:'EU',AE:'AS',GB:'EU',US:'NA',UY:'SA',UZ:'AS',VU:'OC',VE:'SA',VN:'AS',EH:'AF',YE:'AS',ZM:'AF',ZW:'AF',AD:'EU',SM:'EU',VA:'EU',HK:'AS',MO:'AS',SC:'AF',CV:'AF',KM:'AF',ST:'AF',BB:'NA',BM:'NA',AW:'NA',CW:'NA',LC:'NA',GD:'NA',AG:'NA',KN:'NA',VC:'NA',DM:'NA',KY:'NA',TC:'NA',VG:'NA',VI:'NA',WS:'OC',TO:'OC',PF:'OC',PW:'OC',FM:'OC',MH:'OC',KI:'OC',NR:'OC',GU:'OC',FO:'EU',AX:'EU',JE:'EU',GG:'EU',IM:'EU'};
  const CONT_NAME = { EU: 'Europa', AS: 'Asien', AF: 'Afrika', NA: 'Nordamerika', SA: 'Südamerika', OC: 'Ozeanien' };
  const CONT_TOTAL = { EU: 44, AS: 48, AF: 54, NA: 23, SA: 12, OC: 14 };
  const UN_TOTAL = 195;
  const W = 1000, H = 520;
  const L = window.__fwLand || (window.__fwLand = { names: null, topo: null, loading: null, failed: false });
  const ui = { sel: null, q: '', zoom: null };

  const flag = cc => /^[A-Z]{2}$/.test(cc) && cc !== 'XK' ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '🏳️';
  const coll = new Intl.Collator('de');
  const nameOf = cc => (L.names && L.names[cc]) || (() => { try { return new Intl.DisplayNames(['de'], { type: 'region' }).of(cc); } catch { return cc; } })();

  function doc() {
    state.countries ||= [];
    let d = state.countries.find(x => x.id === 'visited');
    if (!d) { d = { id: 'visited', codes: [], notes: {}, updatedAt: 0 }; state.countries.push(d); }
    d.codes ||= []; d.notes ||= {};
    return d;
  }
  function toggle(cc) {
    const d = doc(), s = new Set(d.codes);
    if (s.has(cc)) { s.delete(cc); delete d.notes[cc]; toast(`${nameOf(cc)} entfernt`); }
    else { s.add(cc); toast(`${flag(cc)} ${nameOf(cc)} hinzugefügt`); }
    d.codes = [...s]; d.updatedAt = Date.now(); save(); render();
  }
  function fromFlights() { return window.Meilen?.flightCountries ? window.Meilen.flightCountries() : {}; }

  function load() {
    return L.loading || (L.loading = Promise.all([
      window.loadGeoLibs(),
      fetch('geo/world-countries.json').then(r => { if (!r.ok) throw 0; return r.json(); }),
      fetch('geo/country-names.json').then(r => { if (!r.ok) throw 0; return r.json(); }),
    ]).then(([, topo, names]) => { L.topo = topo; L.names = names; if (location.hash.startsWith('#/laender')) render(); })
      .catch(() => { L.failed = true; L.loading = null; if (location.hash.startsWith('#/laender')) render(); }));
  }

  /* ---------- Ansicht ---------- */
  function view() {
    if (!L.names && !L.loading) load();
    const d = doc(), codes = d.codes, n = codes.length;
    const byCont = {}; codes.forEach(c => { const k = CONT[c]; if (k) (byCont[k] ||= []).push(c); });
    const contN = Object.keys(byCont).length;
    const fl = fromFlights(), missing = Object.keys(fl).filter(c => !codes.includes(c));
    const pct = Math.round(n / UN_TOTAL * 100);
    return `
    <div class="topbar"><div><div class="eyebrow">Weltkarte</div><h1>Besuchte Länder</h1></div>
      <label class="btn small" style="cursor:pointer">⬆️ Import<input type="file" accept="application/json" data-action="import" hidden></label></div>
    <div class="hero land-hero">
      <div class="row">
        <svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="12"/>
          <circle cx="60" cy="60" r="50" fill="none" stroke="#FFB347" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(pct / 100 * 314.16).toFixed(1)} 400" transform="rotate(-90 60 60)"/>
          <text x="60" y="58" text-anchor="middle" fill="#FFF8EC" font-size="30" font-weight="800">${pct}%</text><text x="60" y="78" text-anchor="middle" fill="#FFF8EC" opacity=".7" font-size="11">der Welt</text></svg>
        <div class="stats">
          <div><div class="lbl">Länder</div><div class="big">${n}</div></div>
          <div><div class="lbl">Kontinente</div><div class="big">${contN}<small style="font-size:18px;opacity:.6"> / 6</small></div></div>
          <div style="grid-column:1/-1"><div class="lbl">Zuletzt hinzugefügt</div><b>${codes.slice(-4).reverse().map(c => flag(c) + ' ' + esc(nameOf(c))).join(' · ') || '–'}</b></div>
        </div>
      </div>
    </div>

    <div class="card land-map" style="margin-top:14px;padding:0;overflow:hidden">
      <div class="card-head" style="padding:16px 18px 10px;margin:0"><h2>Weltkarte</h2>
        <div class="seg"><button data-lz="world" type="button">Welt</button><button data-lz="EU" type="button">Europa</button><button data-lz="fit" type="button">Meine</button></div></div>
      <div class="land-box" id="landBox"><div class="map-load">${L.failed ? 'Karte konnte nicht geladen werden – bitte neu laden.' : 'Karte wird geladen …'}</div></div>
      <div class="land-info" id="landInfo"></div>
    </div>

    ${missing.length ? `<div class="notice" style="margin-top:14px"><span>✈️</span><div><b>${missing.length} ${missing.length === 1 ? 'Land' : 'Länder'} aus deinem Meilenbuch fehlen:</b> ${missing.map(c => `${flag(c)} ${esc(nameOf(c))}`).join(', ')}.
      <a href="#" data-action="land-addflights">Alle hinzufügen</a></div></div>` : ''}

    <div class="section-title"><h2>Nach Kontinent</h2></div>
    <div class="card"><div class="conts">${Object.keys(CONT_NAME).map(k => {
      const c = (byCont[k] || []).length;
      return `<div class="cont"><div class="cont-h"><b>${CONT_NAME[k]}</b><span class="mono">${c} / ${CONT_TOTAL[k]}</span></div><div class="bar"><i style="width:${Math.min(100, c / CONT_TOTAL[k] * 100)}%;background:${c ? 'var(--coral)' : 'transparent'}"></i></div></div>`;
    }).join('')}</div></div>

    <div class="section-title"><h2>Alle Länder <span class="muted tiny">${n}</span></h2>
      <form class="land-add" data-form="land-add"><input name="q" list="landNames" placeholder="Land hinzufügen, z. B. Spanien" autocomplete="off" aria-label="Land hinzufügen"><button class="btn small primary">+</button></form></div>
    <datalist id="landNames">${L.names ? Object.keys(L.names).filter(c => c !== 'AQ').sort((a, b) => coll.compare(L.names[a], L.names[b])).map(c => `<option value="${esc(L.names[c])}">`).join('') : ''}</datalist>
    ${n ? Object.keys(CONT_NAME).filter(k => byCont[k]).map(k => `
      <div class="land-group"><div class="eyebrow" style="margin:16px 4px 8px">${CONT_NAME[k]} · ${byCont[k].length}</div>
      <div class="land-list">${byCont[k].sort((a, b) => coll.compare(nameOf(a), nameOf(b))).map(c => {
        const note = d.notes[c] || (fl[c] ? [...fl[c]].join(' · ') : '');
        return `<button class="land-item" type="button" data-action="land-focus" data-cc="${c}"><span class="fl">${flag(c)}</span><span class="t"><b>${esc(nameOf(c))}</b><small>${esc(note || c)}</small></span></button>`;
      }).join('')}</div></div>`).join('') + (codes.some(c => !CONT[c]) ? `<div class="land-list" style="margin-top:12px">${codes.filter(c => !CONT[c]).map(c => `<button class="land-item" type="button" data-action="land-focus" data-cc="${c}"><span class="fl">${flag(c)}</span><span class="t"><b>${esc(nameOf(c))}</b><small>${esc(d.notes[c] || c)}</small></span></button>`).join('')}</div>` : '')
      : `<div class="card empty"><div class="e">🌍</div><p>Noch keine Länder markiert. Tippe ein Land auf der Karte an oder importiere deine Länderliste.</p></div>`}`;
  }

  /* ---------- Karte ---------- */
  let M = null; // {svg, g, zoom, proj, path, pins}
  function after() {
    if (!L.topo || !window.d3) return;
    const box = document.getElementById('landBox'); if (!box) return;
    const d = doc(), set = new Set(d.codes);
    const feats = topojson.feature(L.topo, L.topo.objects.countries).features.filter(f => f.properties.a2 && f.properties.a2 !== 'AQ');
    const proj = d3.geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' });
    proj.scale(proj.scale() * 1.1).translate([W / 2, H / 2 + 26]);
    const path = d3.geoPath(proj);
    box.innerHTML = '';
    const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').attr('role', 'img').attr('aria-label', 'Weltkarte der besuchten Länder');
    svg.append('rect').attr('class', 'sea').attr('width', W).attr('height', H);
    const g = svg.append('g');
    g.append('path').attr('class', 'grat').attr('d', path(d3.geoGraticule10()));
    g.append('g').selectAll('path').data(feats).join('path')
      .attr('class', f => 'cty' + (set.has(f.properties.a2) ? ' v' : '') + (f.properties.a2 === ui.sel ? ' sel' : ''))
      .attr('d', path)
      .on('click', (ev, f) => { ev.stopPropagation(); select(f.properties.a2); });
    // Flaggen-Pins am größten Landesteil
    const pos = {};
    feats.forEach(f => {
      const c = f.properties.a2; if (!set.has(c)) return;
      let main = f;
      if (f.geometry.type === 'MultiPolygon') { let ba = -1; f.geometry.coordinates.forEach(co => { const p = { type: 'Feature', geometry: { type: 'Polygon', coordinates: co } }; const a = d3.geoArea(p); if (a > ba) { ba = a; main = p; } }); }
      const a = path.area(main), xy = proj(d3.geoCentroid(main));
      if (!pos[c] || a > pos[c].a) pos[c] = { a, x: xy[0], y: xy[1] };
    });
    const pins = g.append('g').attr('class', 'pins').selectAll('text').data(Object.entries(pos).sort((a, b) => a[1].y - b[1].y)).join('text')
      .attr('class', 'pin').attr('x', p => p[1].x).attr('y', p => p[1].y).attr('text-anchor', 'middle').attr('dominant-baseline', 'central').text(p => flag(p[0]));
    const scalePins = k => {
      const px = box.clientWidth / W; // SVG-Einheit → Bildschirm-Pixel
      const size = 17 / px / k;
      pins.attr('font-size', size).attr('display', p => Math.sqrt(p[1].a) * k * px > 14 || k > 5 ? null : 'none');
    };
    const zoom = d3.zoom().scaleExtent([1, 14]).translateExtent([[0, 0], [W, H]])
      .on('zoom', ev => { g.attr('transform', ev.transform); scalePins(ev.transform.k); ui.zoom = ev.transform; });
    svg.call(zoom).on('dblclick.zoom', null);
    svg.on('click', () => select(null));
    M = { svg, g, zoom, proj, path, feats, set };
    if (ui.zoom) svg.call(zoom.transform, ui.zoom); else { scalePins(1); goto(d.codes.length ? 'fit' : 'world', true); }
    document.querySelectorAll('[data-lz]').forEach(b => b.onclick = () => goto(b.dataset.lz));
    info();
  }
  function goto(what, instant) {
    if (!M) return;
    let t = d3.zoomIdentity;
    const fitTo = fs => { if (!fs.length) return d3.zoomIdentity; const b = M.path.bounds({ type: 'FeatureCollection', features: fs });
      const k = Math.min(14, 0.88 / Math.max((b[1][0] - b[0][0]) / W, (b[1][1] - b[0][1]) / H));
      return d3.zoomIdentity.translate(W / 2 - k * (b[0][0] + b[1][0]) / 2, H / 2 - k * (b[0][1] + b[1][1]) / 2).scale(Math.max(1, k)); };
    if (what === 'EU') t = fitTo(M.feats.filter(f => ['PT', 'IS', 'NO', 'FI', 'GR', 'CY', 'IE', 'ES'].includes(f.properties.a2)).map(clipEU));
    else if (what === 'fit') t = fitTo(M.feats.filter(f => M.set.has(f.properties.a2)).map(clipEU));
    else if (/^[A-Z]{2}$/.test(what)) { t = fitTo(M.feats.filter(x => x.properties.a2 === what).map(clipEU)); if (t.k > 6) t = rescale(t, 6); }
    (instant ? M.svg : M.svg.transition().duration(550)).call(M.zoom.transform, t);
  }
  function rescale(t, k) { const cx = (W / 2 - t.x) / t.k, cy = (H / 2 - t.y) / t.k; return d3.zoomIdentity.translate(W / 2 - k * cx, H / 2 - k * cy).scale(k); }
  // Überseegebiete (z. B. Französisch-Guayana, Kanaren, Spitzbergen) beim Zoomen ignorieren
  function clipEU(f) {
    if (f.geometry.type !== 'MultiPolygon') return f;
    let best = null, ba = -1; f.geometry.coordinates.forEach(co => { const p = { type: 'Feature', geometry: { type: 'Polygon', coordinates: co } }; const a = d3.geoArea(p); if (a > ba) { ba = a; best = p; } });
    return best;
  }
  function select(cc) {
    ui.sel = cc;
    if (M) M.g.selectAll('path.cty').classed('sel', f => f.properties.a2 === cc);
    info();
  }
  function info() {
    const box = document.getElementById('landInfo'); if (!box) return;
    const d = doc(), cc = ui.sel;
    if (!cc) { box.innerHTML = `<span class="muted">Tippe ein Land an, um es als besucht zu markieren oder zu entfernen. Ziehen & Zwei-Finger-Zoom bewegen die Karte.</span>`; return; }
    const v = d.codes.includes(cc), fl = fromFlights()[cc];
    const note = d.notes[cc] || (fl ? 'Flughäfen: ' + [...fl].join(' · ') : '');
    box.innerHTML = `<span class="fl">${flag(cc)}</span><div style="min-width:0;flex:1"><b>${esc(nameOf(cc))}</b>${note ? `<div class="muted tiny">${esc(note)}</div>` : ''}</div>
      <button class="btn small ${v ? '' : 'primary'}" data-action="land-toggle" data-cc="${cc}">${v ? 'Entfernen' : '✓ Besucht'}</button>`;
  }

  /* ---------- Aktionen ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action^="land-"]'); if (!el) return;
    const a = el.dataset.action;
    if (a === 'land-toggle') { const cc = el.dataset.cc; ui.zoom = M ? d3.zoomTransform(M.svg.node()) : ui.zoom; toggle(cc); ui.sel = cc; }
    if (a === 'land-focus') { const cc = el.dataset.cc; select(cc); goto(cc); document.getElementById('landBox')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (a === 'land-addflights') {
      e.preventDefault(); const d = doc(), fl = fromFlights(); const add = Object.keys(fl).filter(c => !d.codes.includes(c));
      add.forEach(c => { d.codes.push(c); if (!d.notes[c]) d.notes[c] = [...fl[c]].join(' · '); });
      d.updatedAt = Date.now(); save(); ui.zoom = null; render(); toast(`${add.length} ${add.length === 1 ? 'Land' : 'Länder'} hinzugefügt`);
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.dataset.form !== 'land-add') return;
    e.preventDefault();
    const v = e.target.q.value.trim().toLowerCase(); if (!v || !L.names) return;
    const c = Object.keys(L.names).find(k => L.names[k].toLowerCase() === v) || Object.keys(L.names).find(k => L.names[k].toLowerCase().startsWith(v));
    if (!c) { toast('Kein Land mit diesem Namen gefunden'); return; }
    if (doc().codes.includes(c)) { toast(`${nameOf(c)} ist schon markiert`); select(c); goto(c); return; }
    ui.zoom = null; ui.sel = c; toggle(c);
  });

  window.Laender = { view, after, reset() { ui.zoom = null; ui.sel = null; M = null; } };
})();
