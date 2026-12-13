/* Meilenbuch – übernommen aus dem Meilenbuch-Artifact und in Fernweh eingebettet.
 * Läuft in einem Shadow DOM, damit Design und Klassen 1:1 erhalten bleiben.
 * Daten: state.flights (Flüge) und state.mbsettings (Einstellungen) – synchronisiert über das Fernweh-Gist.
 */
(function(){
"use strict";
let S_keep=null, keyBound=false;
const MB_CSS=`/* Meilenbuch im Fernweh-Design: Farben & Schriften kommen aus den App-Tokens (erben durch das Shadow DOM) */
:host{display:block;
  --bg:var(--paper,#FBF6EC); --surface:var(--card,#FFFDF8); --surface-2:var(--paper-2,#F3EBDA); --fg:var(--ink,#1B2A41);
  --muted:var(--ink-2,#51607A); --faint:var(--ink-3,#8A94A6); --hair:var(--line,#E6DCC6);
  --accent:var(--coral,#FF6B4A); --accent-ink:var(--coral-ink,#D9462A); --gold2:var(--gold,#FFB347); --teal2:var(--teal,#1F8A8A);
  --danger:var(--bad,#D9462A); --ok:var(--good,#2E9B6A); --sh:var(--shadow,0 8px 24px -12px rgba(27,42,65,.25));
  --sea:#D5E6EE; --land:#FBF6EC; --border:#C9BC9E; --arc:#FF6B4A; --arc-hi:#D9462A;
  --c-eco:#5BA4E6; --c-pre:#1F8A8A; --c-bus:#6A4BC4; --c-fir:#E59A1A;
  --f-display:"Fraunces",Georgia,serif;
  --f-body:"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif;
  --f-mono:"Space Mono",ui-monospace,Menlo,monospace;
}
@media (prefers-color-scheme: dark){:host(:not([data-theme="light"])){--sea:#0A1422;--land:#1F3350;--border:#33507A;--arc:#FF7D5E;--arc-hi:#FFB347;color-scheme:dark}}
:host([data-theme="dark"]){--sea:#0A1422;--land:#1F3350;--border:#33507A;--arc:#FF7D5E;--arc-hi:#FFB347;color-scheme:dark}

*{box-sizing:border-box}
[hidden]{display:none!important}
.mb-root{min-height:100%;color:var(--fg);font-family:var(--f-body);font-size:15px;line-height:1.45}
.wrap{max-width:1180px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
button,input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.num{font-variant-numeric:tabular-nums}
.mono{font-family:var(--f-mono)}

/* Kopf */
.head{padding-top:calc(18px + env(safe-area-inset-top,0px));display:grid;gap:14px}
.topbar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px 16px;justify-content:space-between}
.brand{display:grid;gap:4px;min-width:0}
.eyebrow{font:700 11px/1 var(--f-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--accent-ink)}
.brand h1{margin:0;font-family:var(--f-display);font-weight:800;font-size:clamp(30px,7vw,40px);letter-spacing:-.01em;line-height:1.05}
.sync{font:12px var(--f-mono);color:var(--muted);display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.sync i{width:8px;height:8px;border-radius:50%;background:var(--faint);display:inline-block}
.sync[data-s="ok"] i{background:var(--ok)}
.sync[data-s="saving"] i{background:var(--gold2)}
.sync[data-s="off"] i{background:var(--danger)}
.actions{display:flex;gap:8px;flex-wrap:wrap}
.btn{border:1px solid var(--hair);border-radius:999px;padding:10px 16px;cursor:pointer;font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:6px;background:var(--surface);color:var(--fg);box-shadow:var(--sh)}
.btn.primary{background:var(--accent);border-color:transparent;color:#fff}
.btn.ghost{background:var(--surface)}
.btn.danger{background:transparent;border-color:var(--danger);color:var(--danger);box-shadow:none}
.btn.small{padding:7px 12px;font-size:13px;box-shadow:none}
.btn:disabled{opacity:.5;cursor:not-allowed}

/* Hero mit Kennzahlen */
.board{position:relative;overflow:hidden;border-radius:26px;padding:20px;color:#FFF8EC;display:grid;gap:16px;
  background:radial-gradient(120% 140% at 100% 0%,rgba(255,179,71,.35),transparent 55%),linear-gradient(135deg,#1B2A41 0%,#23406B 50%,#3A5B8F 100%);
  box-shadow:0 18px 40px -20px rgba(27,42,65,.7)}
.board::after{content:"";position:absolute;right:-30px;top:-20px;width:220px;height:220px;opacity:.12;pointer-events:none;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none' stroke='%23fff' stroke-width='1.5'%3E%3Ccircle cx='50' cy='50' r='46'/%3E%3Cellipse cx='50' cy='50' rx='20' ry='46'/%3E%3Cpath d='M4 50h92M10 28h80M10 72h80'/%3E%3C/svg%3E") center/contain no-repeat}
.years{display:flex;gap:6px;flex-wrap:wrap;position:relative;z-index:1}
.chip{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#FFF8EC;border-radius:999px;padding:6px 14px;cursor:pointer;font:700 13px var(--f-mono)}
.chip[aria-pressed="true"]{background:#FFF8EC;color:#1B2A41;border-color:#FFF8EC}
.kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 18px;position:relative;z-index:1}
@media (min-width:700px){.kpis{grid-template-columns:repeat(5,minmax(0,1fr))}}
.kpi{min-width:0}
.kpi .lbl{font:700 10.5px var(--f-mono);letter-spacing:.12em;text-transform:uppercase;opacity:.7}
.kpi .val{font-family:var(--f-display);font-weight:800;font-size:clamp(28px,7vw,38px);line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kpi .val small{font:600 15px var(--f-body);opacity:.7;margin-left:4px}
.kpi .sub{font-size:12.5px;opacity:.75}
.kpi.hl .val{color:var(--gold2)}
.goal{display:grid;gap:6px;position:relative;z-index:1}
.goal .bar{height:10px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden}
.goal .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--gold2),var(--accent));width:0;border-radius:999px}
.goal .gl{display:flex;justify-content:space-between;font-size:12.5px;opacity:.85;gap:8px;flex-wrap:wrap}

.banner{border:1px dashed var(--accent);background:var(--surface);border-radius:18px;padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.banner p{margin:0;min-width:0}

main.wrap{padding-block:16px 40px;display:grid;gap:16px}
.grid2{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
@media (min-width:760px){.grid2{grid-template-columns:repeat(2,minmax(0,1fr))}}
.grid3{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
@media (min-width:760px){.grid3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:1100px){.grid3{grid-template-columns:repeat(3,minmax(0,1fr))}}
.panel{background:var(--surface);border:1px solid var(--hair);border-radius:22px;padding:18px;min-width:0;box-shadow:var(--sh)}
.panel h2{margin:0 0 12px;font-family:var(--f-display);font-weight:800;font-size:20px;letter-spacing:-.01em;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.panel h2 span{font:400 12.5px var(--f-body);color:var(--muted);letter-spacing:0}
.seg{display:inline-flex;background:var(--surface-2);border-radius:999px;padding:3px;gap:2px}
.seg button{border:0;background:transparent;padding:5px 11px;font:700 12px var(--f-body);cursor:pointer;color:var(--muted);border-radius:999px}
.seg button[aria-pressed="true"]{background:var(--surface);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.12)}

/* Streckennetz */
#map{padding:0;overflow:hidden}
.map-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:16px 18px 12px}
.map-head h2{padding:0;margin:0}
#mapBox{position:relative;background:var(--sea);aspect-ratio:16/10;max-height:560px;width:100%}
@media (max-width:600px){#mapBox{aspect-ratio:4/3.4}}
#mapBox svg{display:block;width:100%;height:100%;touch-action:manipulation}
#map .sea{fill:var(--sea)}
#map .land{fill:var(--land);stroke:var(--border);stroke-width:.6;stroke-linejoin:round}
#map .grat{stroke:var(--border);stroke-width:.5;fill:none;opacity:.5}
#map .arc{stroke:var(--arc);fill:none;stroke-linecap:round;opacity:.75;transition:opacity .2s}
#map .casing{stroke:var(--surface);fill:none;stroke-linecap:round;opacity:.9}
#map .hit{stroke:transparent;fill:none;stroke-width:16;cursor:pointer;pointer-events:stroke}
#map .ap{fill:var(--surface);stroke:var(--fg);stroke-width:1.8;cursor:pointer;transition:opacity .2s}
#map .ap.hub{fill:var(--accent);stroke:var(--surface);stroke-width:2.5}
#map .halo{fill:var(--accent);opacity:.18}
#map .lab{fill:var(--fg);font:700 11px var(--f-mono);paint-order:stroke;stroke:var(--land);stroke-width:3.5px;stroke-linejoin:round;pointer-events:none;transition:opacity .2s}
#map .lab.hub{font-size:13px}
#map svg.focus .arc,#map svg.focus .ap,#map svg.focus .lab{opacity:.15}
#map svg.focus .arc.on{opacity:1;stroke:var(--arc-hi)}
#map svg.focus .ap.on,#map svg.focus .lab.on{opacity:1}
.map-info{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 18px;border-top:1px solid var(--hair);min-height:52px;font-size:14px}
.map-info b{font:700 15px var(--f-mono)}
.map-info .x{margin-left:auto}
.map-info .muted{color:var(--muted)}
.rchips{display:flex;gap:8px;overflow-x:auto;padding:0 18px 16px;scrollbar-width:none}
.rchips::-webkit-scrollbar{display:none}
.rchip{flex:none;border:1px solid var(--hair);background:var(--bg);border-radius:999px;padding:6px 12px;font:700 12px var(--f-mono);cursor:pointer;color:var(--fg);display:inline-flex;gap:6px;align-items:center}
.rchip em{font-style:normal;font-weight:400;color:var(--muted)}
.rchip[aria-pressed="true"]{background:var(--fg);color:var(--surface);border-color:var(--fg)}
.rchip[aria-pressed="true"] em{color:inherit;opacity:.7}
.map-load{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:14px}
.empty-note{color:var(--muted);font-size:14px;padding:30px 8px;text-align:center}

#yearChart svg{display:block;width:100%}
#yearChart .bar{fill:var(--teal2);cursor:pointer}
#yearChart .bar.sel{fill:var(--accent)}
#yearChart text{fill:var(--muted);font:11px var(--f-mono)}
#yearChart .vl{fill:var(--fg);font-weight:700}
#yearChart .axis{stroke:var(--hair)}

.rank{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.rank li{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:4px 10px;align-items:center;font-size:14px}
.rank .pos{grid-row:span 2;width:28px;height:28px;border-radius:50%;background:var(--surface-2);display:grid;place-items:center;font:700 12px var(--f-mono);color:var(--muted)}
.rank li:first-child .pos{background:var(--accent);color:#fff}
.rank .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rank .nm b{font-family:var(--f-mono);font-weight:700;margin-right:6px}
.rank .ct{font:700 13px var(--f-mono);color:var(--muted)}
.rank .rb{grid-column:2/-1;height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden}
.rank .rb i{display:block;height:100%;background:linear-gradient(90deg,var(--teal2),#5BA4E6);border-radius:999px}
.rank li:first-child .rb i{background:linear-gradient(90deg,var(--accent),var(--gold2))}
.cabins{display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--surface-2);margin:2px 0 10px;gap:2px}
.cabins i{display:block;height:100%}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--muted)}
.legend span{display:inline-flex;align-items:center;gap:6px}
.legend i{width:10px;height:10px;border-radius:3px;display:inline-block}

/* Flugbuch */
.log-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px}
.log-head h2{margin:0}
.search{border:1px solid var(--hair);background:var(--bg);border-radius:999px;padding:9px 14px;min-width:0;width:240px;max-width:100%}
.yearhd{font-family:var(--f-display);font-size:22px;font-weight:800;margin:18px 2px 8px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.yearhd span{font:12px var(--f-body);color:var(--muted)}
.pass{display:grid;grid-template-columns:52px minmax(0,1fr) auto;align-items:center;gap:4px 14px;padding:10px 12px 10px 10px;border:1px solid var(--hair);border-radius:16px;background:var(--surface);cursor:pointer;text-align:left;width:100%;margin-bottom:8px;transition:transform .12s ease,border-color .12s}
.pass:hover{border-color:var(--accent)}
.pass:active{transform:scale(.99)}
.pass .dt{width:52px;height:52px;border-radius:12px;background:var(--surface-2);display:grid;place-content:center;text-align:center;line-height:1.05}
.pass .dt b{display:block;font:800 20px var(--f-display)}
.pass .dt span{font:700 10px var(--f-mono);text-transform:uppercase;color:var(--muted);letter-spacing:.06em}
.pass .rt{min-width:0}
.pass .codes{font:700 18px var(--f-mono);letter-spacing:.02em;line-height:1.1;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pass .codes .pl{color:var(--accent);font-size:14px}
.pass .meta{font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.pass .nums{text-align:right;font-size:13px;line-height:1.35;color:var(--muted);white-space:nowrap}
.pass .nums b{font:700 15px var(--f-body);color:var(--fg)}
.cab{display:inline-block;font:700 10px var(--f-body);padding:2px 8px;border-radius:999px;color:#fff;vertical-align:middle;letter-spacing:.04em;text-transform:uppercase}
.cab.economy{background:var(--c-eco)}.cab.premium{background:var(--c-pre)}.cab.business{background:var(--c-bus)}.cab.first{background:var(--c-fir)}
.more{display:flex;justify-content:center;margin-top:8px}
.demo-tag{font:700 10px var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:var(--accent);padding:2px 7px;border-radius:999px}
@media (max-width:480px){.pass .meta{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}}

/* Formular-Overlay */
.sheet{position:fixed;inset:0;z-index:50;background:rgba(15,26,43,.5);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;overflow-y:auto;padding:max(24px,env(safe-area-inset-top,0px)) 0 0}
@media (min-width:700px){.sheet{align-items:flex-start;padding:max(40px,env(safe-area-inset-top,0px)) 16px 40px}}
.sheet .card{background:var(--surface);color:var(--fg);border-radius:26px 26px 0 0;width:100%;max-width:640px;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px));border:1px solid var(--hair)}
@media (min-width:700px){.sheet .card{border-radius:26px}}
.sheet h3{margin:0 0 16px;font-family:var(--f-display);font-size:26px;font-weight:800}
.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fgrid .full{grid-column:1/-1}
@media (max-width:480px){.fgrid{grid-template-columns:minmax(0,1fr)}}
label.f{display:grid;gap:5px;font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.02em;min-width:0}
label.f input,label.f select,label.f textarea{border:1px solid var(--hair);background:var(--bg);border-radius:12px;padding:11px 12px;font-size:16px;font-weight:400;width:100%;min-width:0;color:var(--fg)}
label.f input.code{font-family:var(--f-mono);text-transform:uppercase;font-weight:700;letter-spacing:.05em}
.hint{font-size:12px;color:var(--muted);font-weight:400}
.hint.warn{color:var(--danger)}
.check{display:flex;gap:8px;align-items:center;font-size:14px}
.custom-ap{border:1px dashed var(--hair);border-radius:12px;padding:10px;display:grid;gap:8px}
.custom-ap .row{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:8px}
.formfoot{display:flex;justify-content:space-between;gap:10px;margin-top:20px;flex-wrap:wrap}
.formfoot .r{display:flex;gap:8px;margin-left:auto}
.err{color:var(--danger);font-size:13px;margin-top:10px}
.tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.toast{display:none}
#tip{position:fixed;z-index:70;pointer-events:none;background:var(--fg);color:var(--surface);font-size:12px;font-family:var(--f-body);padding:7px 10px;border-radius:10px;max-width:240px;line-height:1.35;box-shadow:0 8px 20px -8px rgba(0,0,0,.4)}
@media (prefers-reduced-motion: no-preference){.goal .bar i{transition:width .5s ease}}
`;
const MB_HTML=`<div class="head wrap">
  <div class="topbar">
    <div class="brand"><div class="eyebrow">Flüge · Meilen · Status</div><h1>Meilenbuch</h1><span class="sync" id="sync" data-s="wait"><i></i><span>Verbinde…</span></span></div>
    <div class="actions">
      <button class="btn ghost" id="btnSettings" type="button">⚙︎ Einstellungen</button>
      <button class="btn primary" id="btnAdd" type="button">+ Flug</button>
    </div>
  </div>
  <header class="board">
    <div class="years" id="years" role="group" aria-label="Jahr filtern"></div>
    <div class="kpis" id="kpis"></div>
    <div class="goal" id="goal" hidden>
      <div class="gl"><span id="goalL"></span><span id="goalR"></span></div>
      <div class="bar"><i id="goalBar"></i></div>
    </div>
  </header>
</div>

<main class="wrap">
  <div class="banner" id="demoBanner" hidden>
    <p><span class="demo-tag">Beispiel</span> Du siehst Beispieldaten. Sobald du deinen ersten Flug einträgst, zeigt das Meilenbuch nur noch deine eigenen Flüge.</p>
    <button class="btn primary" type="button" id="btnAdd2">Ersten Flug eintragen</button>
  </div>
  <div class="banner" id="offBanner" hidden>
    <p id="offText">Speichern ist in dieser Ansicht nicht möglich. Öffne das Meilenbuch angemeldet auf claude.ai, damit deine Flüge auf allen Geräten synchronisiert werden.</p>
  </div>

  <section class="panel" id="map">
    <div class="map-head"><h2>Streckennetz <span id="mapSub"></span></h2>
      <span class="seg" role="group" aria-label="Kartenausschnitt"><button type="button" data-mv="fit" aria-pressed="true">Meine Region</button><button type="button" data-mv="world" aria-pressed="false">Welt</button></span></div>
    <div id="mapBox"></div>
    <div class="map-info" id="mapInfo"></div>
    <div class="rchips" id="rChips" aria-label="Top-Strecken"></div>
  </section>

  <div class="grid2">
    <section class="panel" id="yearChart">
      <h2>Pro Jahr
        <span class="seg" role="group" aria-label="Kennzahl">
          <button type="button" data-ym="dist" aria-pressed="true">Distanz</button><button type="button" data-ym="flights" aria-pressed="false">Flüge</button><button type="button" data-ym="miles" aria-pressed="false">Meilen</button>
        </span>
      </h2>
      <div id="yearBox"></div>
    </section>
    <section class="panel" id="rankAirlines"><h2>Airlines &amp; Klassen</h2>
      <div class="cabins" id="cabBar"></div><div class="legend" id="cabLeg"></div>
      <ul class="rank" id="rkAl" style="margin-top:16px"></ul></section>
  </div>

  <div class="grid2">
    <section class="panel" id="rankAirports"><h2>Flughäfen <span>Starts + Landungen</span></h2><ul class="rank" id="rkAp"></ul></section>
    <section class="panel" id="rankRoutes"><h2>Strecken <span>beide Richtungen</span></h2><ul class="rank" id="rkRt"></ul></section>
  </div>

  <section class="panel" id="log">
    <div class="log-head">
      <h2>Flugbuch <span id="logSub"></span></h2>
      <div class="tools">
        <input class="search" id="q" type="search" placeholder="Suchen: FRA, Lufthansa, LH400…" aria-label="Flüge durchsuchen">
      </div>
    </div>
    <div id="logList"></div>
  </section>
</main>

<div class="sheet" id="sheet" hidden>
  <form class="card" id="form" novalidate>
    <h3 id="formTitle">Flug eintragen</h3>
    <div class="fgrid">
      <label class="f">Datum<input type="date" id="fDate" required></label>
      <label class="f">Flugnummer<input id="fNo" class="code" placeholder="LH400" autocomplete="off"></label>
      <label class="f">Von (IATA)<input id="fFrom" class="code" list="apList" placeholder="FRA" required autocomplete="off"><span class="hint" id="hFrom">&nbsp;</span></label>
      <label class="f">Nach (IATA)<input id="fTo" class="code" list="apList" placeholder="JFK" required autocomplete="off"><span class="hint" id="hTo">&nbsp;</span></label>
      <div class="custom-ap full" id="customAp" hidden></div>
      <label class="f">Airline<input id="fAirline" list="alList" placeholder="Lufthansa" autocomplete="off"></label>
      <label class="f">Klasse<select id="fCabin"><option value="economy">Economy</option><option value="premium">Premium Economy</option><option value="business">Business</option><option value="first">First</option></select></label>
      <label class="f">Distanz (km)<input id="fDist" type="number" min="0" step="1" inputmode="numeric"><span class="hint" id="hDist">wird aus den Flughäfen berechnet</span></label>
      <label class="f">Flugzeug<input id="fAc" placeholder="A350-900" autocomplete="off"></label>
      <label class="f">Prämienmeilen<input id="fMiles" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
      <label class="f">Status-/Qualifying-Punkte<input id="fPts" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
      <label class="f">Vielfliegerprogramm<input id="fProg" list="progList" placeholder="Miles &amp; More" autocomplete="off"></label>
      <label class="f">Sitz / Buchungsklasse<input id="fSeat" placeholder="34K / V" autocomplete="off"></label>
      <label class="f full">Notiz<textarea id="fNote" rows="2"></textarea></label>
      <div class="full" id="retWrap">
        <label class="check"><input type="checkbox" id="fRet"> Rückflug gleich mit anlegen</label>
        <label class="f" id="retDateL" hidden style="margin-top:8px;max-width:240px">Datum Rückflug<input type="date" id="fRetDate"></label>
      </div>
    </div>
    <div class="err" id="fErr" hidden></div>
    <div class="formfoot">
      <div id="delWrap" hidden>
        <button class="btn danger" type="button" id="btnDel">Löschen</button>
        <span id="delConfirm" hidden><button class="btn danger" type="button" id="btnDelYes">Wirklich löschen</button></span>
      </div>
      <div class="r">
        <button class="btn ghost" type="button" id="btnCancel">Abbrechen</button>
        <button class="btn primary" type="submit" id="btnSave">Speichern</button>
      </div>
    </div>
  </form>
</div>

<div class="sheet" id="setSheet" hidden>
  <div class="card">
    <h3>Einstellungen</h3>
    <div class="fgrid">
      <label class="f">Einheit für Distanzen<select id="sUnit"><option value="km">Kilometer</option><option value="mi">Meilen (statute)</option></select></label>
      <label class="f">Jahresziel Prämienmeilen<input id="sGoal" type="number" min="0" step="1000" placeholder="z. B. 50000"></label>
      <label class="f">Jahresziel Statuspunkte<input id="sGoalPts" type="number" min="0" step="10" placeholder="z. B. 650"></label>
    </div>
    <h3 style="font-size:20px;margin-top:22px">Daten</h3>
    <p class="hint" style="margin-top:0">Export als JSON (vollständig, zum Wiederherstellen) oder CSV (für Excel). Import akzeptiert beides. CSV-Spalten: datum, von, nach, airline, flugnummer, klasse, meilen, punkte, distanz_km.</p>
    <div class="tools">
      <button class="btn ghost" type="button" id="btnExpJson">Export JSON</button>
      <button class="btn ghost" type="button" id="btnExpCsv">Export CSV</button>
      <label class="btn ghost" for="impFile" style="cursor:pointer">Import…</label>
      <input type="file" id="impFile" accept=".json,.csv,text/csv,application/json" hidden>
    </div>
    <p class="hint" id="impMsg"></p>
    <div class="formfoot"><div class="r"><button class="btn ghost" type="button" id="sCancel">Schließen</button><button class="btn primary" type="button" id="sSave">Speichern</button></div></div>
  </div>
</div>

<datalist id="apList"></datalist><datalist id="alList"></datalist><datalist id="progList"></datalist>
<div id="tip" hidden></div>`;

// ---------- Flughafendaten: IATA|Stadt|Land|Breite|Länge ----------
const AP_RAW=`FRA|Frankfurt|DE|50.0333|8.5706
MUC|München|DE|48.3538|11.7861
BER|Berlin|DE|52.3667|13.5033
HAM|Hamburg|DE|53.6304|9.9882
DUS|Düsseldorf|DE|51.2895|6.7668
CGN|Köln/Bonn|DE|50.8659|7.1427
STR|Stuttgart|DE|48.6899|9.2220
HAJ|Hannover|DE|52.4611|9.6851
NUE|Nürnberg|DE|49.4987|11.0781
LEJ|Leipzig/Halle|DE|51.4239|12.2364
DRS|Dresden|DE|51.1328|13.7672
BRE|Bremen|DE|53.0475|8.7867
FMO|Münster/Osnabrück|DE|52.1346|7.6848
PAD|Paderborn|DE|51.6141|8.6163
DTM|Dortmund|DE|51.5183|7.6122
FKB|Karlsruhe/Baden-Baden|DE|48.7794|8.0805
FDH|Friedrichshafen|DE|47.6713|9.5115
HHN|Frankfurt-Hahn|DE|49.9487|7.2639
NRN|Weeze|DE|51.6024|6.1422
SCN|Saarbrücken|DE|49.2146|7.1095
FMM|Memmingen|DE|47.9888|10.2395
ERF|Erfurt|DE|50.9798|10.9581
RLG|Rostock|DE|54.1528|12.2783
GWT|Sylt|DE|54.9133|8.3405
VIE|Wien|AT|48.1103|16.5697
SZG|Salzburg|AT|47.7933|13.0043
INN|Innsbruck|AT|47.2602|11.3440
GRZ|Graz|AT|46.9911|15.4396
LNZ|Linz|AT|48.2332|14.1875
KLU|Klagenfurt|AT|46.6425|14.3377
ZRH|Zürich|CH|47.4647|8.5492
GVA|Genf|CH|46.2381|6.1090
BSL|Basel/Mulhouse|CH|47.5896|7.5299
AMS|Amsterdam|NL|52.3086|4.7639
EIN|Eindhoven|NL|51.4501|5.3745
RTM|Rotterdam|NL|51.9569|4.4372
BRU|Brüssel|BE|50.9014|4.4844
CRL|Brüssel-Charleroi|BE|50.4592|4.4538
LUX|Luxemburg|LU|49.6233|6.2044
LHR|London Heathrow|GB|51.4700|-0.4543
LGW|London Gatwick|GB|51.1537|-0.1821
STN|London Stansted|GB|51.8850|0.2350
LTN|London Luton|GB|51.8747|-0.3683
LCY|London City|GB|51.5053|0.0553
MAN|Manchester|GB|53.3537|-2.2750
EDI|Edinburgh|GB|55.9500|-3.3725
GLA|Glasgow|GB|55.8719|-4.4331
BHX|Birmingham|GB|52.4539|-1.7480
BRS|Bristol|GB|51.3827|-2.7191
BFS|Belfast|GB|54.6575|-6.2158
DUB|Dublin|IE|53.4213|-6.2701
SNN|Shannon|IE|52.7020|-8.9248
CDG|Paris CDG|FR|49.0097|2.5479
ORY|Paris Orly|FR|48.7262|2.3652
NCE|Nizza|FR|43.6584|7.2159
LYS|Lyon|FR|45.7256|5.0811
MRS|Marseille|FR|43.4393|5.2214
TLS|Toulouse|FR|43.6291|1.3638
BOD|Bordeaux|FR|44.8283|-0.7156
NTE|Nantes|FR|47.1532|-1.6107
SXB|Straßburg|FR|48.5383|7.6282
MAD|Madrid|ES|40.4719|-3.5626
BCN|Barcelona|ES|41.2971|2.0785
PMI|Palma de Mallorca|ES|39.5517|2.7388
AGP|Málaga|ES|36.6749|-4.4991
ALC|Alicante|ES|38.2822|-0.5582
VLC|Valencia|ES|39.4893|-0.4816
SVQ|Sevilla|ES|37.4180|-5.8931
IBZ|Ibiza|ES|38.8729|1.3731
MAH|Menorca|ES|39.8626|4.2186
BIO|Bilbao|ES|43.3011|-2.9106
LPA|Gran Canaria|ES|27.9319|-15.3866
TFS|Teneriffa Süd|ES|28.0445|-16.5725
TFN|Teneriffa Nord|ES|28.4827|-16.3415
ACE|Lanzarote|ES|28.9455|-13.6052
FUE|Fuerteventura|ES|28.4527|-13.8638
LIS|Lissabon|PT|38.7813|-9.1359
OPO|Porto|PT|41.2481|-8.6814
FAO|Faro|PT|37.0144|-7.9659
FNC|Madeira|PT|32.6979|-16.7745
PDL|Ponta Delgada|PT|37.7412|-25.6979
FCO|Rom Fiumicino|IT|41.8003|12.2389
CIA|Rom Ciampino|IT|41.7994|12.5949
MXP|Mailand Malpensa|IT|45.6306|8.7231
LIN|Mailand Linate|IT|45.4451|9.2767
BGY|Bergamo|IT|45.6739|9.7042
VCE|Venedig|IT|45.5053|12.3519
NAP|Neapel|IT|40.8860|14.2908
BLQ|Bologna|IT|44.5354|11.2887
FLR|Florenz|IT|43.8100|11.2051
PSA|Pisa|IT|43.6839|10.3927
VRN|Verona|IT|45.3957|10.8885
TRN|Turin|IT|45.2008|7.6496
CTA|Catania|IT|37.4668|15.0664
PMO|Palermo|IT|38.1760|13.0910
CAG|Cagliari|IT|39.2515|9.0543
OLB|Olbia|IT|40.8987|9.5176
BRI|Bari|IT|41.1389|16.7606
ATH|Athen|GR|37.9364|23.9445
SKG|Thessaloniki|GR|40.5197|22.9709
HER|Heraklion|GR|35.3397|25.1803
CHQ|Chania|GR|35.5317|24.1497
RHO|Rhodos|GR|36.4054|28.0862
KGS|Kos|GR|36.7933|27.0917
CFU|Korfu|GR|39.6019|19.9117
JTR|Santorini|GR|36.3992|25.4793
JMK|Mykonos|GR|37.4351|25.3481
ZTH|Zakynthos|GR|37.7509|20.8843
LCA|Larnaka|CY|34.8751|33.6249
PFO|Paphos|CY|34.7180|32.4857
MLA|Malta|MT|35.8575|14.4775
CPH|Kopenhagen|DK|55.6180|12.6560
BLL|Billund|DK|55.7403|9.1518
ARN|Stockholm|SE|59.6519|17.9186
GOT|Göteborg|SE|57.6628|12.2798
OSL|Oslo|NO|60.1939|11.1004
BGO|Bergen|NO|60.2934|5.2181
TOS|Tromsø|NO|69.6833|18.9189
HEL|Helsinki|FI|60.3172|24.9633
RVN|Rovaniemi|FI|66.5648|25.8304
KEF|Reykjavík|IS|63.9850|-22.6056
WAW|Warschau|PL|52.1657|20.9671
KRK|Krakau|PL|50.0777|19.7848
GDN|Danzig|PL|54.3776|18.4662
PRG|Prag|CZ|50.1008|14.2600
BUD|Budapest|HU|47.4369|19.2556
BTS|Bratislava|SK|48.1702|17.2127
OTP|Bukarest|RO|44.5711|26.0850
SOF|Sofia|BG|42.6967|23.4114
VAR|Varna|BG|43.2321|27.8251
BOJ|Burgas|BG|42.5696|27.5152
BEG|Belgrad|RS|44.8184|20.3091
ZAG|Zagreb|HR|45.7429|16.0688
SPU|Split|HR|43.5389|16.2980
DBV|Dubrovnik|HR|42.5614|18.2682
LJU|Ljubljana|SI|46.2237|14.4576
TGD|Podgorica|ME|42.3594|19.2519
TIA|Tirana|AL|41.4147|19.7206
SKP|Skopje|MK|41.9616|21.6214
RIX|Riga|LV|56.9236|23.9711
VNO|Vilnius|LT|54.6341|25.2858
TLL|Tallinn|EE|59.4133|24.8328
KBP|Kiew|UA|50.3450|30.8947
SVO|Moskau Scheremetjewo|RU|55.9726|37.4146
DME|Moskau Domodedowo|RU|55.4088|37.9063
LED|St. Petersburg|RU|59.8003|30.2625
IST|Istanbul|TR|41.2753|28.7519
SAW|Istanbul Sabiha Gökçen|TR|40.8986|29.3092
AYT|Antalya|TR|36.8987|30.8005
ESB|Ankara|TR|40.1281|32.9951
ADB|Izmir|TR|38.2924|27.1570
DLM|Dalaman|TR|36.7131|28.7925
BJV|Bodrum|TR|37.2506|27.6643
TBS|Tiflis|GE|41.6692|44.9547
EVN|Jerewan|AM|40.1473|44.3959
GYD|Baku|AZ|40.4675|50.0467
DXB|Dubai|AE|25.2528|55.3644
DWC|Dubai World Central|AE|24.8964|55.1614
AUH|Abu Dhabi|AE|24.4330|54.6511
DOH|Doha|QA|25.2731|51.6081
BAH|Bahrain|BH|26.2708|50.6336
MCT|Maskat|OM|23.5933|58.2844
KWI|Kuwait|KW|29.2266|47.9689
RUH|Riad|SA|24.9576|46.6988
JED|Dschidda|SA|21.6796|39.1565
AMM|Amman|JO|31.7226|35.9932
TLV|Tel Aviv|IL|32.0114|34.8867
BEY|Beirut|LB|33.8209|35.4884
IKA|Teheran|IR|35.4161|51.1522
CAI|Kairo|EG|30.1219|31.4056
HRG|Hurghada|EG|27.1783|33.7994
SSH|Scharm El-Scheich|EG|27.9773|34.3950
RMF|Marsa Alam|EG|25.5571|34.5837
TUN|Tunis|TN|36.8510|10.2272
DJE|Djerba|TN|33.8750|10.7755
NBE|Enfidha|TN|36.0758|10.4386
RAK|Marrakesch|MA|31.6069|-8.0363
CMN|Casablanca|MA|33.3675|-7.5900
AGA|Agadir|MA|30.3250|-9.4131
ALG|Algier|DZ|36.6910|3.2154
JNB|Johannesburg|ZA|-26.1392|28.2460
CPT|Kapstadt|ZA|-33.9648|18.6017
WDH|Windhoek|NA|-22.4799|17.4709
NBO|Nairobi|KE|-1.3192|36.9278
ADD|Addis Abeba|ET|8.9779|38.7993
JRO|Kilimandscharo|TZ|-3.4294|37.0745
DAR|Daressalam|TZ|-6.8781|39.2026
ZNZ|Sansibar|TZ|-6.2220|39.2249
KGL|Kigali|RW|-1.9686|30.1395
LOS|Lagos|NG|6.5774|3.3212
ACC|Accra|GH|5.6052|-0.1668
DSS|Dakar|SN|14.6700|-17.0733
SID|Sal|CV|16.7414|-22.9494
RAI|Praia|CV|14.9245|-23.4935
MRU|Mauritius|MU|-20.4302|57.6836
SEZ|Seychellen|SC|-4.6743|55.5218
DEL|Delhi|IN|28.5562|77.1000
BOM|Mumbai|IN|19.0896|72.8656
BLR|Bengaluru|IN|13.1986|77.7066
MAA|Chennai|IN|12.9941|80.1709
GOI|Goa|IN|15.3808|73.8314
KHI|Karatschi|PK|24.9065|67.1608
ISB|Islamabad|PK|33.5491|72.8257
CMB|Colombo|LK|7.1808|79.8841
MLE|Malé|MV|4.1918|73.5290
KTM|Kathmandu|NP|27.6966|85.3591
DAC|Dhaka|BD|23.8433|90.3978
TAS|Taschkent|UZ|41.2579|69.2812
ALA|Almaty|KZ|43.3521|77.0405
BKK|Bangkok Suvarnabhumi|TH|13.6900|100.7501
DMK|Bangkok Don Mueang|TH|13.9126|100.6070
HKT|Phuket|TH|8.1132|98.3169
USM|Koh Samui|TH|9.5478|100.0623
KBV|Krabi|TH|8.0992|98.9862
CNX|Chiang Mai|TH|18.7668|98.9626
SIN|Singapur|SG|1.3644|103.9915
KUL|Kuala Lumpur|MY|2.7456|101.7099
CGK|Jakarta|ID|-6.1256|106.6559
DPS|Bali|ID|-8.7482|115.1675
MNL|Manila|PH|14.5086|121.0194
CEB|Cebu|PH|10.3075|123.9794
SGN|Ho-Chi-Minh-Stadt|VN|10.8188|106.6520
HAN|Hanoi|VN|21.2212|105.8072
DAD|Da Nang|VN|16.0439|108.1990
PNH|Phnom Penh|KH|11.5466|104.8441
RGN|Yangon|MM|16.9073|96.1332
HKG|Hongkong|HK|22.3080|113.9185
MFM|Macau|MO|22.1496|113.5915
TPE|Taipeh|TW|25.0777|121.2328
PEK|Peking Capital|CN|40.0801|116.5846
PKX|Peking Daxing|CN|39.5098|116.4105
PVG|Shanghai Pudong|CN|31.1443|121.8083
SHA|Shanghai Hongqiao|CN|31.1979|121.3363
CAN|Guangzhou|CN|23.3924|113.2988
SZX|Shenzhen|CN|22.6393|113.8107
CTU|Chengdu|CN|30.5785|103.9471
ICN|Seoul Incheon|KR|37.4602|126.4407
GMP|Seoul Gimpo|KR|37.5583|126.7906
NRT|Tokio Narita|JP|35.7720|140.3929
HND|Tokio Haneda|JP|35.5494|139.7798
KIX|Osaka Kansai|JP|34.4347|135.2440
ITM|Osaka Itami|JP|34.7855|135.4382
NGO|Nagoya|JP|34.8584|136.8054
CTS|Sapporo|JP|42.7752|141.6923
FUK|Fukuoka|JP|33.5859|130.4510
OKA|Okinawa|JP|26.1958|127.6459
UBN|Ulaanbaatar|MN|47.6467|106.8195
SYD|Sydney|AU|-33.9399|151.1753
MEL|Melbourne|AU|-37.6690|144.8410
BNE|Brisbane|AU|-27.3842|153.1175
PER|Perth|AU|-31.9403|115.9669
ADL|Adelaide|AU|-34.9450|138.5306
CNS|Cairns|AU|-16.8858|145.7552
OOL|Gold Coast|AU|-28.1644|153.5047
AKL|Auckland|NZ|-37.0082|174.7850
CHC|Christchurch|NZ|-43.4894|172.5320
ZQN|Queenstown|NZ|-45.0211|168.7392
NAN|Nadi|FJ|-17.7554|177.4434
PPT|Papeete|PF|-17.5537|-149.6066
GUM|Guam|GU|13.4834|144.7960
HNL|Honolulu|US|21.3187|-157.9225
OGG|Maui|US|20.8986|-156.4305
JFK|New York JFK|US|40.6413|-73.7781
EWR|New York Newark|US|40.6895|-74.1745
LGA|New York LaGuardia|US|40.7769|-73.8740
BOS|Boston|US|42.3656|-71.0096
IAD|Washington Dulles|US|38.9531|-77.4565
DCA|Washington National|US|38.8512|-77.0402
BWI|Baltimore|US|39.1754|-76.6683
PHL|Philadelphia|US|39.8744|-75.2424
ATL|Atlanta|US|33.6407|-84.4277
MIA|Miami|US|25.7959|-80.2870
FLL|Fort Lauderdale|US|26.0742|-80.1506
MCO|Orlando|US|28.4312|-81.3081
TPA|Tampa|US|27.9755|-82.5332
CLT|Charlotte|US|35.2144|-80.9473
ORD|Chicago O'Hare|US|41.9742|-87.9073
DTW|Detroit|US|42.2162|-83.3554
MSP|Minneapolis|US|44.8848|-93.2223
DFW|Dallas/Fort Worth|US|32.8998|-97.0403
IAH|Houston|US|29.9902|-95.3368
AUS|Austin|US|30.1975|-97.6664
MSY|New Orleans|US|29.9934|-90.2580
BNA|Nashville|US|36.1263|-86.6774
DEN|Denver|US|39.8561|-104.6737
PHX|Phoenix|US|33.4352|-112.0101
LAS|Las Vegas|US|36.0840|-115.1537
SLC|Salt Lake City|US|40.7899|-111.9791
LAX|Los Angeles|US|33.9416|-118.4085
SAN|San Diego|US|32.7338|-117.1933
SFO|San Francisco|US|37.6213|-122.3790
SJC|San José|US|37.3639|-121.9289
SEA|Seattle|US|47.4502|-122.3088
PDX|Portland|US|45.5898|-122.5951
ANC|Anchorage|US|61.1743|-149.9962
SJU|San Juan|PR|18.4394|-66.0018
YYZ|Toronto|CA|43.6777|-79.6248
YUL|Montréal|CA|45.4706|-73.7408
YOW|Ottawa|CA|45.3225|-75.6692
YHZ|Halifax|CA|44.8808|-63.5086
YVR|Vancouver|CA|49.1967|-123.1815
YYC|Calgary|CA|51.1215|-114.0076
MEX|Mexiko-Stadt|MX|19.4361|-99.0719
CUN|Cancún|MX|21.0365|-86.8771
PVR|Puerto Vallarta|MX|20.6801|-105.2544
SJD|Los Cabos|MX|23.1518|-109.7215
HAV|Havanna|CU|22.9892|-82.4091
VRA|Varadero|CU|23.0344|-81.4353
PUJ|Punta Cana|DO|18.5674|-68.3634
SDQ|Santo Domingo|DO|18.4297|-69.6689
POP|Puerto Plata|DO|19.7579|-70.5700
MBJ|Montego Bay|JM|18.5037|-77.9134
NAS|Nassau|BS|25.0390|-77.4662
AUA|Aruba|AW|12.5014|-70.0152
CUR|Curaçao|CW|12.1889|-68.9598
BGI|Barbados|BB|13.0746|-59.4925
SXM|Sint Maarten|SX|18.0410|-63.1089
PTY|Panama-Stadt|PA|9.0714|-79.3835
SJO|San José (CR)|CR|9.9939|-84.2088
LIR|Liberia (CR)|CR|10.5933|-85.5444
BOG|Bogotá|CO|4.7016|-74.1469
MDE|Medellín|CO|6.1645|-75.4231
CTG|Cartagena|CO|10.4424|-75.5130
UIO|Quito|EC|-0.1292|-78.3575
GYE|Guayaquil|EC|-2.1574|-79.8836
CCS|Caracas|VE|10.6031|-66.9906
LIM|Lima|PE|-12.0219|-77.1143
CUZ|Cusco|PE|-13.5357|-71.9388
GRU|São Paulo|BR|-23.4356|-46.4731
GIG|Rio de Janeiro|BR|-22.8090|-43.2506
SSA|Salvador|BR|-12.9086|-38.3225
REC|Recife|BR|-8.1265|-34.9236
FOR|Fortaleza|BR|-3.7763|-38.5326
EZE|Buenos Aires Ezeiza|AR|-34.8222|-58.5358
AEP|Buenos Aires Aeroparque|AR|-34.5592|-58.4156
MVD|Montevideo|UY|-34.8384|-56.0308
SCL|Santiago de Chile|CL|-33.3930|-70.7858`;

const BASE_AP={};
AP_RAW.split("\n").forEach(l=>{const p=l.split("|");BASE_AP[p[0]]={code:p[0],city:p[1],cc:p[2],lat:+p[3],lon:+p[4]};});

function mount(host){
const R=host.shadowRoot||host.attachShadow({mode:"open"});
R.innerHTML="<style>"+MB_CSS+"</style><div class=\"mb-root\">"+MB_HTML+"</div>";
const th=document.documentElement.dataset.theme;if(th)host.dataset.theme=th;else delete host.dataset.theme;

// ---------- Speicher: Fernweh-Zustand statt claude.ai-Datenbank ----------
const DB={
  set(id,obj,quiet){
    state.flights||(state.flights=[]);
    const rec={...obj,kind:"flight",id,updatedAt:Date.now(),deleted:false};
    const i=state.flights.findIndex(f=>f.id===id);
    if(i>=0)state.flights[i]=rec;else state.flights.push(rec);
    save();if(!quiet){loadFromState();render();}else{clearTimeout(DB.t);DB.t=setTimeout(()=>{loadFromState();render();},50);}
  },
  del(id){const f=(state.flights||[]).find(f=>f.id===id);if(f){f.deleted=true;f.updatedAt=Date.now();save();loadFromState();render();}},
  settings(next){state.mbsettings=[{...next,kind:"settings",id:"mb-settings",updatedAt:Date.now()}];save();loadFromState();render();}
};
function loadFromState(){
  S.flights=(state.flights||[]).filter(f=>f&&!f.deleted);
  const st=(state.mbsettings||[]).find(x=>x.id==="mb-settings"&&!x.deleted);
  if(st){const {id,kind,updatedAt,...rest}=st;S.settings={unit:"km",goalMiles:0,goalPoints:0,customAirports:{},...rest};}
  S.loaded=true;S.canWrite=true;S.demo=S.flights.length===0;
  syncLabel();fillDatalists();
}
function syncLabel(){
  if(!R.getElementById("sync"))return;
  const s=!Sync.on?"wait":Sync.status==="ok"?"ok":Sync.status==="busy"?"saving":Sync.status==="err"?"off":"wait";
  setSync(s,!Sync.on?"Nur auf diesem Gerät":Sync.status==="ok"?"Synchronisiert":Sync.status==="busy"?"Speichere…":Sync.status==="err"?"Sync-Fehler":"Verbunden");
}
let regionNames=null;try{regionNames=new Intl.DisplayNames(["de"],{type:"region"});}catch(e){}
const countryName=cc=>{try{return (regionNames&&regionNames.of(cc))||cc;}catch(e){return cc;}};

// ---------- Beispieldaten (nur Anzeige, werden nie gespeichert) ----------
const DEMO=[
 {id:"d1",date:"2026-09-12",from:"FRA",to:"JFK",airline:"Lufthansa",flightNo:"LH400",cabin:"business",miles:11200,points:120,aircraft:"B747-8",program:"Miles & More"},
 {id:"d2",date:"2026-09-19",from:"JFK",to:"FRA",airline:"Lufthansa",flightNo:"LH401",cabin:"economy",miles:3100,points:40,aircraft:"B747-8",program:"Miles & More"},
 {id:"d3",date:"2026-06-03",from:"MUC",to:"BCN",airline:"Lufthansa",flightNo:"LH1810",cabin:"economy",miles:1000,points:10,program:"Miles & More"},
 {id:"d4",date:"2026-06-08",from:"BCN",to:"MUC",airline:"Lufthansa",flightNo:"LH1811",cabin:"economy",miles:1000,points:10,program:"Miles & More"},
 {id:"d5",date:"2026-02-14",from:"HAM",to:"DXB",airline:"Emirates",flightNo:"EK60",cabin:"premium",miles:4600,points:0,aircraft:"A380",program:"Skywards"},
 {id:"d6",date:"2026-02-24",from:"DXB",to:"HAM",airline:"Emirates",flightNo:"EK61",cabin:"premium",miles:4600,points:0,aircraft:"A380",program:"Skywards"},
 {id:"d7",date:"2025-11-02",from:"BER",to:"ZRH",airline:"Swiss",flightNo:"LX965",cabin:"economy",miles:700,points:8,program:"Miles & More"},
 {id:"d8",date:"2025-11-02",from:"ZRH",to:"SIN",airline:"Swiss",flightNo:"LX176",cabin:"business",miles:16800,points:180,aircraft:"B777-300ER",program:"Miles & More"},
 {id:"d9",date:"2025-11-20",from:"SIN",to:"FRA",airline:"Singapore Airlines",flightNo:"SQ26",cabin:"economy",miles:5100,points:45,aircraft:"A380",program:"Miles & More"},
 {id:"d10",date:"2025-07-18",from:"DUS",to:"PMI",airline:"Eurowings",flightNo:"EW9584",cabin:"economy",miles:500,points:0,program:"Miles & More"},
 {id:"d11",date:"2025-07-30",from:"PMI",to:"DUS",airline:"Eurowings",flightNo:"EW9585",cabin:"economy",miles:500,points:0,program:"Miles & More"}
];

// ---------- Zustand ----------
const S=S_keep||(S_keep={flights:[],settings:{unit:"km",goalMiles:0,goalPoints:0,customAirports:{}},settingsVersion:null,
  loaded:false,demo:false,canWrite:false,year:"all",yMetric:"dist",q:"",editId:null});

const KM_PER_MI=1.609344, EARTH_KM=40075;
const CABINS={economy:"Economy",premium:"Premium Eco",business:"Business",first:"First"};
const CAB_VAR={economy:"--c-eco",premium:"--c-pre",business:"--c-bus",first:"--c-fir"};

const $=id=>R.getElementById(id);
const fmt=n=>new Intl.NumberFormat("de-DE",{maximumFractionDigits:0}).format(Math.round(n||0));
const fmt1=n=>new Intl.NumberFormat("de-DE",{maximumFractionDigits:1,minimumFractionDigits:1}).format(n||0);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const svgEl=(tag,attrs)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;};


function airport(code){
  code=(code||"").toUpperCase();
  const c=S.settings.customAirports&&S.settings.customAirports[code];
  if(c&&isFinite(c.lat)&&isFinite(c.lon))return {code,city:c.city||code,cc:c.cc||"",lat:+c.lat,lon:+c.lon};
  return BASE_AP[code]||null;
}
function gcKm(a,b){
  const r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLon=(b.lon-a.lon)*r;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLon/2)**2;
  return 2*6371*Math.asin(Math.min(1,Math.sqrt(h)));
}
function flightKm(f){
  if(f.distanceKm>0)return +f.distanceKm;
  const a=airport(f.from),b=airport(f.to);
  return a&&b?gcKm(a,b):0;
}
const distU=km=>S.settings.unit==="mi"?km/KM_PER_MI:km;
const unitL=()=>S.settings.unit==="mi"?"mi":"km";
const estHours=km=>km>0?km/820+0.5:0;

function data(){return S.demo?DEMO:S.flights;}
function filtered(){
  let fs=data();
  if(S.year!=="all")fs=fs.filter(f=>(f.date||"").slice(0,4)===S.year);
  return fs;
}

// ---------- Rendern ----------
let renderQueued=false;
function render(){if(renderQueued)return;renderQueued=true;requestAnimationFrame(()=>{renderQueued=false;renderAll();});}
function renderAll(){
  $("demoBanner").hidden=!(S.loaded&&S.demo&&S.canWrite);
  renderYears();renderKpis();renderGoal();renderMap();renderYearChart();renderRanks();renderLog();
}

function renderYears(){
  const box=$("years");box.textContent="";
  const ys=[...new Set(data().map(f=>(f.date||"").slice(0,4)).filter(Boolean))].sort().reverse();
  if(S.year!=="all"&&!ys.includes(S.year))S.year="all";
  ["all",...ys].forEach(y=>{
    const b=el("button","chip",y==="all"?"Alle Jahre":y);b.type="button";
    b.setAttribute("aria-pressed",String(S.year===y));
    b.onclick=()=>{S.year=y;render();};box.appendChild(b);
  });
}

function stats(fs){
  let km=0,miles=0,pts=0,hrs=0;const aps=new Set(),ccs=new Set();
  fs.forEach(f=>{const k=flightKm(f);km+=k;hrs+=estHours(k);miles+=+f.miles||0;pts+=+f.points||0;
    [f.from,f.to].forEach(c=>{if(!c)return;aps.add(c);const a=airport(c);if(a&&a.cc)ccs.add(a.cc);});});
  return {n:fs.length,km,miles,pts,hrs,aps:aps.size,ccs:ccs.size};
}
function renderKpis(){
  const st=stats(filtered()),box=$("kpis");box.textContent="";
  const add=(lbl,val,unit,sub,hl)=>{const k=el("div","kpi"+(hl?" hl":""));k.appendChild(el("div","lbl",lbl));
    const v=el("div","val",val);if(unit){v.appendChild(el("small",null,unit));}k.appendChild(v);
    if(sub)k.appendChild(el("div","sub",sub));box.appendChild(k);};
  add("Flüge",fmt(st.n),"",st.n?"≈ "+fmt(st.hrs)+" h in der Luft":"noch keine");
  add("Distanz",fmt(distU(st.km)),unitL(),fmt1(st.km/EARTH_KM)+"× um die Erde");
  add("Prämienmeilen",fmt(st.miles),"",st.n?"Ø "+fmt(st.miles/st.n)+" pro Flug":"",true);
  add("Statuspunkte",fmt(st.pts),"",null);
  add("Flughäfen",fmt(st.aps),"",fmt(st.ccs)+" "+(st.ccs===1?"Land":"Länder"));
}
function renderGoal(){
  const g=+S.settings.goalMiles||0,gp=+S.settings.goalPoints||0,box=$("goal");
  if(!g&&!gp){box.hidden=true;return;}
  const y=S.year==="all"?String(new Date().getFullYear()):S.year;
  const st=stats(data().filter(f=>(f.date||"").slice(0,4)===y));
  const parts=[];let pct=0;
  if(g){parts.push(fmt(st.miles)+" / "+fmt(g)+" Meilen");pct=Math.max(pct,st.miles/g);}
  if(gp){parts.push(fmt(st.pts)+" / "+fmt(gp)+" Punkte");pct=g?pct:st.pts/gp;}
  $("goalL").textContent="Jahresziel "+y+": "+parts.join(" · ");
  const p=g?st.miles/g:st.pts/gp;
  $("goalR").textContent=p>=1?"Ziel erreicht":fmt(Math.min(100,p*100))+" %";
  $("goalBar").style.width=Math.min(100,p*100)+"%";
  box.hidden=false;
}

// ---------- Weltkarte (d3-geo + Natural-Earth-Länder, lokal im Repo, bei Bedarf geladen) ----------
const GEO=window.__mbGeo||(window.__mbGeo={libs:null,data:{},feat:{},failed:false});
function loadLibs(){return window.loadGeoLibs();}
function loadWorld(res){
  return GEO.data[res]||(GEO.data[res]=loadLibs().then(()=>fetch("geo/countries-"+res+".json")).then(r=>{if(!r.ok)throw new Error();return r.json();})
    .then(t=>{GEO.feat[res]=topojson.feature(t,t.objects.countries);render();})
    .catch(()=>{GEO.failed=true;render();}));
}

function mapRoutes(){
  const routes=new Map(),apCount=new Map(),apDest=new Map();let unknown=0;
  filtered().forEach(f=>{const a=airport(f.from),b=airport(f.to);if(!a||!b){unknown++;return;}
    const [p,q]=[a,b].sort((x,y)=>x.code.localeCompare(y.code));const key=p.code+"–"+q.code;
    const r=routes.get(key)||{key,a:p,b:q,n:0};r.n++;routes.set(key,r);
    [[a,b],[b,a]].forEach(([x,y])=>{apCount.set(x.code,(apCount.get(x.code)||0)+1);(apDest.get(x.code)||apDest.set(x.code,new Set()).get(x.code)).add(y.code);});});
  return {routes,apCount,apDest,unknown};
}

function renderMap(){
  const box=$("mapBox");
  R.querySelectorAll("[data-mv]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mv===S.mapView)));
  const M=mapRoutes();S.mapData=M;
  const ccs=new Set([...M.apCount.keys()].map(c=>(airport(c)||{}).cc).filter(Boolean));
  $("mapSub").textContent=M.routes.size?fmt(M.routes.size)+" Strecken · "+fmt(M.apCount.size)+" Flughäfen · "+fmt(ccs.size)+" "+(ccs.size===1?"Land":"Länder")+(M.unknown?" · "+M.unknown+" ohne Koordinaten":""):"";
  if(S.mapSel&&!(S.mapSel.t==="r"?M.routes.has(S.mapSel.k):M.apCount.has(S.mapSel.k)))S.mapSel=null;
  box.textContent="";
  if(!M.routes.size){box.appendChild(el("div","map-load","Trage einen Flug ein, um dein Streckennetz zu sehen."));renderMapInfo();renderChips();return;}
  const world=S.mapView==="world",res=world?"110m":"50m";
  const land=GEO.feat[res];
  if(!land&&!GEO.failed){box.appendChild(el("div","map-load","Karte wird geladen …"));loadWorld(res);renderMapInfo();renderChips();return;}
  const W=Math.round(box.clientWidth)||600,H=Math.round(box.clientHeight)||Math.round(W*.62);
  // Projektion: Welt = Natural Earth, Region = Mercator auf die geflogenen Flughäfen zugeschnitten
  let project,pathOf=null;
  const aps=[...M.apCount.keys()].map(airport);
  if(window.d3&&d3.geoMercator){
    let proj;
    if(world){proj=d3.geoNaturalEarth1().fitExtent([[6,6],[W-6,H-6]],{type:"Sphere"});}
    else{
      let lo0=180,lo1=-180,la0=90,la1=-90;aps.forEach(a=>{lo0=Math.min(lo0,a.lon);lo1=Math.max(lo1,a.lon);la0=Math.min(la0,a.lat);la1=Math.max(la1,a.lat);});
      const sx=Math.max(lo1-lo0,6),sy=Math.max(la1-la0,4),cx=(lo0+lo1)/2,cy=(la0+la1)/2;
      const px=sx*.5+1.5,py=sy*.5+1.5;
      const pts=[[cx-px*1.0,cy-py],[cx+px,cy+py],[cx-px,cy+py],[cx+px,cy-py]].map(([x,y])=>[Math.max(-179.9,Math.min(179.9,x)),Math.max(-80,Math.min(84,y))]);
      proj=d3.geoMercator().fitExtent([[50,34],[W-50,H-30]],{type:"MultiPoint",coordinates:pts});
    }
    proj.clipExtent([[-2,-2],[W+2,H+2]]);
    project=p=>proj([p.lon,p.lat]);pathOf=d3.geoPath(proj);
  }else{ // Fallback ohne Kartenbibliothek
    project=p=>[(p.lon+180)/360*W,(90-p.lat)/180*H];
  }
  const svg=svgEl("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"Karte der geflogenen Strecken"});
  svg.appendChild(svgEl("rect",{class:"sea",x:0,y:0,width:W,height:H}));
  if(pathOf){
    svg.appendChild(svgEl("path",{class:"grat",d:pathOf(d3.geoGraticule10())}));
    if(land)svg.appendChild(svgEl("path",{class:"land",d:pathOf(land)}));
  }
  svg.addEventListener("click",e=>{if(e.target===svg||e.target.classList.contains("sea")||e.target.classList.contains("land")){S.mapSel=null;applySel();}});
  // Strecken als sanfte Bögen
  const rs=[...M.routes.values()].sort((a,b)=>a.n-b.n);
  const maxN=Math.max(...rs.map(r=>r.n));
  const gC=svgEl("g",{}),gA=svgEl("g",{}),gH=svgEl("g",{});
  rs.forEach(r=>{
    let d;
    const p1=project(r.a),p2=project(r.b);if(!p1||!p2)return;
    const longHaul=world&&gcKm(r.a,r.b)>3000&&pathOf;
    if(longHaul)d=pathOf({type:"LineString",coordinates:[[r.a.lon,r.a.lat],[r.b.lon,r.b.lat]]});
    else{const dx=p2[0]-p1[0],dy=p2[1]-p1[1],L=Math.hypot(dx,dy)||1;
      let nx=-dy/L,ny=dx/L;if(ny>0){nx=-nx;ny=-ny;} // Bogen immer nach oben
      const k=Math.min(.22,.12+30/L),mx=(p1[0]+p2[0])/2+nx*L*k,my=(p1[1]+p2[1])/2+ny*L*k;
      d=`M${p1[0].toFixed(1)},${p1[1].toFixed(1)}Q${mx.toFixed(1)},${my.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;}
    if(!d)return;
    const sw=1.4+3.6*Math.sqrt(r.n/maxN);
    gC.appendChild(svgEl("path",{class:"casing",d,"stroke-width":sw+2.5}));
    gA.appendChild(svgEl("path",{class:"arc","data-k":r.key,d,"stroke-width":sw}));
    const hit=svgEl("path",{class:"hit",d});hit.addEventListener("click",e=>{e.stopPropagation();S.mapSel=S.mapSel&&S.mapSel.k===r.key?null:{t:"r",k:r.key};applySel();});
    gH.appendChild(hit);
  });
  svg.appendChild(gC);svg.appendChild(gA);svg.appendChild(gH);
  // Flughäfen + Beschriftung ohne Überlappung
  const sorted=[...M.apCount.entries()].sort((a,b)=>b[1]-a[1]);
  const top=sorted[0][1],total=sorted.reduce((s,x)=>s+x[1],0);
  const gP=svgEl("g",{}),gL=svgEl("g",{});const boxes=[];
  const nodes=sorted.map(([c,n],i)=>{const a=airport(c),p=project(a);if(!p)return null;
    return {c,n,a,x:p[0],y:p[1],r:(world?.55:1)*(3.2+4.8*Math.sqrt(n/top)),hub:i===0&&n/total>=.2};}).filter(Boolean);
  nodes.forEach(o=>boxes.push([o.x-o.r,o.y-o.r,o.x+o.r,o.y+o.r]));
  const hitBox=b=>boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]);
  nodes.forEach((o,i)=>{
    if(o.x<-10||o.y<-10||o.x>W+10||o.y>H+10)return;
    if(o.hub)gP.appendChild(svgEl("circle",{class:"halo",cx:o.x,cy:o.y,r:o.r*2.3}));
    const ci=svgEl("circle",{class:"ap"+(o.hub?" hub":""),"data-c":o.c,cx:o.x,cy:o.y,r:o.r});
    ci.addEventListener("click",e=>{e.stopPropagation();S.mapSel=S.mapSel&&S.mapSel.k===o.c?null:{t:"a",k:o.c};applySel();});
    gP.appendChild(ci);
    const fs=o.hub?13:11,w=o.c.length*fs*.62+4,h=fs+2,g=o.r+4;
    const cand=[[o.x+g,o.y+fs*.35,"start"],[o.x-g,o.y+fs*.35,"end"],[o.x,o.y-g-1,"middle"],[o.x,o.y+g+fs-1,"middle"],[o.x+g*.8,o.y-g*.6,"start"],[o.x-g*.8,o.y+g+fs*.6,"end"]];
    let pick=null;
    for(const [x,y,an] of cand){const x0=an==="start"?x:an==="end"?x-w:x-w/2;const b=[x0,y-fs+1,x0+w,y+2];
      if(b[0]<2||b[2]>W-2||b[1]<2||b[3]>H-2)continue;if(!hitBox(b)){pick=[x,y,an,b];break;}}
    if(!pick&&i<3&&!world){const [x,y,an]=cand[0];pick=[x,y,an,null];}
    if(!pick)return;
    if(pick[3])boxes.push(pick[3]);
    const t=svgEl("text",{class:"lab"+(o.hub?" hub":""),"data-c":o.c,x:pick[0],y:pick[1],"text-anchor":pick[2]});t.textContent=o.c;gL.appendChild(t);
  });
  svg.appendChild(gP);svg.appendChild(gL);
  box.appendChild(svg);
  applySel(true);
}
function applySel(skipChips){
  const svg=$("mapBox").querySelector("svg"),s=S.mapSel,M=S.mapData;
  if(svg){
    svg.classList.toggle("focus",!!s);
    svg.querySelectorAll(".on").forEach(n=>n.classList.remove("on"));
    if(s){
      const keys=s.t==="r"?[s.k]:[...M.routes.keys()].filter(k=>k.split("–").includes(s.k));
      const codes=new Set();keys.forEach(k=>{k.split("–").forEach(c=>codes.add(c));const a=svg.querySelector(`.arc[data-k="${k}"]`);if(a){a.classList.add("on");a.parentNode.appendChild(a);}});
      codes.forEach(c=>svg.querySelectorAll(`[data-c="${c}"]`).forEach(n=>n.classList.add("on")));
    }
  }
  renderMapInfo();renderChips();
}
function renderMapInfo(){
  const box=$("mapInfo"),M=S.mapData,s=S.mapSel;box.textContent="";
  if(!M||!M.routes.size){box.hidden=true;return;}box.hidden=false;
  if(!s){box.appendChild(el("span","muted","Tippe auf eine Strecke, einen Flughafen oder unten auf eine Top-Strecke."));return;}
  if(s.t==="r"){const r=M.routes.get(s.k);
    box.appendChild(el("b",null,r.a.code+" ⇄ "+r.b.code));
    box.appendChild(el("span",null,r.a.city+" – "+r.b.city));
    box.appendChild(el("span","muted",r.n+"× geflogen · "+fmt(distU(gcKm(r.a,r.b)))+" "+unitL()));
  }else{const a=airport(s.k),n=M.apCount.get(s.k),d=M.apDest.get(s.k);
    box.appendChild(el("b",null,s.k));
    box.appendChild(el("span",null,a.city+", "+countryName(a.cc)));
    box.appendChild(el("span","muted",n+" Starts/Landungen · "+d.size+" "+(d.size===1?"Ziel":"Ziele")));}
  const x=el("button","btn small x","Alle zeigen");x.type="button";x.onclick=()=>{S.mapSel=null;applySel();};box.appendChild(x);
}
function renderChips(){
  const box=$("rChips"),M=S.mapData;box.textContent="";
  if(!M||!M.routes.size)return;
  [...M.routes.values()].sort((a,b)=>b.n-a.n||a.key.localeCompare(b.key)).slice(0,10).forEach(r=>{
    const b=el("button","rchip");b.type="button";b.appendChild(document.createTextNode(r.key));b.appendChild(el("em",null,r.n+"×"));
    b.setAttribute("aria-pressed",String(!!(S.mapSel&&S.mapSel.k===r.key)));
    b.onclick=()=>{S.mapSel=S.mapSel&&S.mapSel.k===r.key?null:{t:"r",k:r.key};applySel();};box.appendChild(b);});
}

function renderYearChart(){
  const box=$("yearBox");box.textContent="";
  R.querySelectorAll("[data-ym]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ym===S.yMetric)));
  const by=new Map();
  data().forEach(f=>{const y=(f.date||"").slice(0,4);if(!y)return;const o=by.get(y)||{flights:0,km:0,miles:0};o.flights++;o.km+=flightKm(f);o.miles+=+f.miles||0;by.set(y,o);});
  const ys=[...by.keys()].sort();
  if(!ys.length){box.appendChild(el("div","empty-note","Noch keine Flüge."));return;}
  const val=o=>S.yMetric==="flights"?o.flights:S.yMetric==="miles"?o.miles:distU(o.km);
  const W=Math.max(240,box.clientWidth||300),H=200,ml=8,mr=8,mt=22,mb=24;
  const max=Math.max(...ys.map(y=>val(by.get(y))))||1;
  const bw=Math.min(56,(W-ml-mr)/ys.length*0.7),gap=(W-ml-mr)/ys.length;
  const svg=svgEl("svg",{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:"img","aria-label":"Werte pro Jahr"});
  svg.appendChild(svgEl("line",{class:"axis",x1:ml,x2:W-mr,y1:H-mb+.5,y2:H-mb+.5}));
  const short=v=>v>=10000?fmt1(v/1000).replace(",0","")+"k":fmt(v);
  ys.forEach((y,i)=>{const o=by.get(y),v=val(o),bh=(H-mt-mb)*(v/max),x=ml+gap*i+(gap-bw)/2;
    const r=svgEl("rect",{class:"bar"+(S.year===y?" sel":""),x,y:H-mb-bh,width:bw,height:Math.max(bh,1),rx:3});
    tipOn(r,()=>`${y}\n${fmt(o.flights)} Flüge\n${fmt(distU(o.km))} ${unitL()}\n${fmt(o.miles)} Prämienmeilen`);
    r.addEventListener("click",()=>{S.year=S.year===y?"all":y;render();});svg.appendChild(r);
    const vl=svgEl("text",{class:"vl",x:x+bw/2,y:H-mb-bh-6,"text-anchor":"middle"});vl.textContent=short(v);svg.appendChild(vl);
    if(ys.length<=14||i%2===0){const t=svgEl("text",{x:x+bw/2,y:H-6,"text-anchor":"middle"});t.textContent=y;svg.appendChild(t);}
  });
  box.appendChild(svg);
}

function rankList(ul,items,fmtName){
  ul.textContent="";
  if(!items.length){ul.appendChild(el("li","empty-note","—"));return;}
  const max=items[0][1];
  items.slice(0,6).forEach(([k,n],ix)=>{const li=el("li");li.appendChild(el("span","pos",String(ix+1)));const nm=el("span","nm");fmtName(nm,k);li.appendChild(nm);
    li.appendChild(el("span","ct",fmt(n)+"×"));const rb=el("span","rb"),i=el("i");i.style.width=(n/max*100)+"%";rb.appendChild(i);li.appendChild(rb);ul.appendChild(li);});
}
function renderRanks(){
  const fs=filtered(),ap=new Map(),rt=new Map(),al=new Map(),cab={economy:0,premium:0,business:0,first:0};
  fs.forEach(f=>{[f.from,f.to].forEach(c=>c&&ap.set(c,(ap.get(c)||0)+1));
    if(f.from&&f.to){const k=[f.from,f.to].sort().join("–");rt.set(k,(rt.get(k)||0)+1);}
    if(f.airline)al.set(f.airline,(al.get(f.airline)||0)+1);
    cab[f.cabin in cab?f.cabin:"economy"]++;});
  const srt=m=>[...m.entries()].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(b[0]));
  rankList($("rkAp"),srt(ap),(n,c)=>{n.appendChild(el("b",null,c));const a=airport(c);n.appendChild(document.createTextNode(a?a.city:"unbekannt"));});
  rankList($("rkRt"),srt(rt),(n,k)=>{n.appendChild(el("b",null,k));const [x,y]=k.split("–").map(airport);if(x&&y)n.appendChild(document.createTextNode(fmt(distU(gcKm(x,y)))+" "+unitL()));});
  rankList($("rkAl"),srt(al),(n,k)=>{n.textContent=k;});
  const bar=$("cabBar"),leg=$("cabLeg");bar.textContent="";leg.textContent="";const tot=fs.length||1;
  Object.keys(cab).forEach(k=>{if(cab[k]){const i=el("i");i.style.width=(cab[k]/tot*100)+"%";i.style.background=`var(${CAB_VAR[k]})`;tipOn(i,()=>`${CABINS[k]}: ${cab[k]} Flüge`);bar.appendChild(i);}
    const s=el("span");const d=el("i");d.style.background=`var(${CAB_VAR[k]})`;s.appendChild(d);s.appendChild(document.createTextNode(CABINS[k]+" "+cab[k]));leg.appendChild(s);});
}

function renderLog(){
  const box=$("logList");box.textContent="";
  const q=S.q.trim().toLowerCase();
  let fs=filtered().slice();
  if(q)fs=fs.filter(f=>[f.from,f.to,f.airline,f.flightNo,f.aircraft,f.note,f.program,(airport(f.from)||{}).city,(airport(f.to)||{}).city].some(v=>v&&String(v).toLowerCase().includes(q)));
  fs.sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.createdAt||0)-(a.createdAt||0));
  $("logSub").textContent=fs.length+(fs.length===1?" Flug":" Flüge");
  if(!S.loaded){box.appendChild(el("div","empty-note","Lade deine Flüge…"));return;}
  if(!fs.length){box.appendChild(el("div","empty-note",q?"Keine Flüge passen zur Suche.":"Noch keine Flüge in diesem Zeitraum. Tippe auf „+ Flug“."));return;}
  const LIMIT=8,all=fs.length;if(!q&&!S.logAll&&all>LIMIT)fs=fs.slice(0,LIMIT);
  let curY=null;
  fs.forEach(f=>{
    const y=(f.date||"").slice(0,4);
    if(y!==curY){curY=y;const st=stats(filtered().filter(x=>(x.date||"").slice(0,4)===y));const h=el("div","yearhd",y||"ohne Datum");
      h.appendChild(el("span",null,st.n+" Flüge · "+fmt(distU(st.km))+" "+unitL()+" · "+fmt(st.miles)+" Meilen"));box.appendChild(h);}
    const b=el("button","pass");b.type="button";
    const d=f.date?new Date(f.date+"T12:00:00"):null;
    const dt=el("div","dt");dt.appendChild(el("b",null,d?String(d.getDate()):"—"));
    dt.appendChild(el("span",null,d?d.toLocaleDateString("de-DE",{month:"short"}).replace(".",""):""));b.appendChild(dt);
    const rt=el("div","rt"),codes=el("div","codes");
    codes.appendChild(el("span",null,f.from||"???"));codes.appendChild(el("span","pl","✈"));codes.appendChild(el("span",null,f.to||"???"));
    const cb=el("span","cab "+(CABINS[f.cabin]?f.cabin:"economy"),CABINS[f.cabin]||"Economy");codes.appendChild(cb);
    if(S.demo)codes.appendChild(el("span","demo-tag","Beispiel"));
    rt.appendChild(codes);
    const a=airport(f.from),bb=airport(f.to);
    const meta=[a&&bb?a.city+" – "+bb.city:null,[f.airline,f.flightNo].filter(Boolean).join(" "),f.aircraft].filter(Boolean).join(" · ");
    rt.appendChild(el("div","meta",meta||" "));b.appendChild(rt);
    const nums=el("div","nums num");const km=flightKm(f);
    nums.appendChild(el("b",null,fmt(distU(km))+" "+unitL()));nums.appendChild(el("br"));
    nums.appendChild(document.createTextNode(+f.miles?fmt(f.miles)+" Meilen":(f.date?new Date(f.date+"T12:00:00").toLocaleDateString("de-DE",{weekday:"short"}):"")));
    b.appendChild(nums);
    b.onclick=()=>openForm(S.demo?null:f, S.demo?f:null);
    box.appendChild(b);
  });
  if(!q&&all>LIMIT){const m=el("div","more"),bt=el("button","btn",S.logAll?"Weniger anzeigen":"Alle "+all+" Flüge anzeigen");bt.type="button";
    bt.onclick=()=>{S.logAll=!S.logAll;render();};m.appendChild(bt);box.appendChild(m);}
}

// ---------- Tooltip ----------
const tip=$("tip");
function tipOn(node,fn){
  const show=e=>{tip.textContent="";fn().split("\n").forEach((l,i)=>{if(i)tip.appendChild(el("br"));tip.appendChild(document.createTextNode(l));});tip.hidden=false;move(e);};
  const move=e=>{const pt=e.touches?e.touches[0]:e;const r=tip.getBoundingClientRect();
    let x=pt.clientX+12,y=pt.clientY+12;if(x+r.width>innerWidth-8)x=pt.clientX-r.width-12;if(y+r.height>innerHeight-8)y=pt.clientY-r.height-12;
    tip.style.left=Math.max(8,x)+"px";tip.style.top=Math.max(8,y)+"px";};
  node.addEventListener("pointerenter",show);node.addEventListener("pointermove",move);
  node.addEventListener("pointerleave",()=>{tip.hidden=true;});
  node.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"){show(e);clearTimeout(node._t);node._t=setTimeout(()=>tip.hidden=true,2500);}});
}

// ---------- Formular ----------
function fillDatalists(){
  const dl=$("apList");dl.textContent="";
  const all={...BASE_AP};Object.keys(S.settings.customAirports||{}).forEach(c=>{all[c]=airport(c);});
  Object.values(all).sort((a,b)=>a.code.localeCompare(b.code)).forEach(a=>{const o=el("option");o.value=a.code;o.label=a.city+(a.cc?", "+countryName(a.cc):"");dl.appendChild(o);});
  const al=$("alList");al.textContent="";const pr=$("progList");pr.textContent="";
  const als=new Set(["Lufthansa","Eurowings","Condor","Swiss","Austrian","Brussels Airlines","Discover","Ryanair","easyJet","KLM","Air France","British Airways","Iberia","TAP","ITA Airways","SAS","Finnair","Turkish Airlines","Pegasus","Emirates","Qatar Airways","Etihad","Singapore Airlines","Cathay Pacific","Thai Airways","United","Delta","American Airlines","Air Canada","LATAM","Qantas","TUIfly","Wizz Air"]);
  const prs=new Set(["Miles & More","Flying Blue","Avios","Skywards","Privilege Club","KrisFlyer","Miles&Smiles","MileagePlus","SkyMiles","AAdvantage","Aeroplan"]);
  S.flights.forEach(f=>{if(f.airline)als.add(f.airline);if(f.program)prs.add(f.program);});
  [...als].sort().forEach(v=>{const o=el("option");o.value=v;al.appendChild(o);});
  [...prs].sort().forEach(v=>{const o=el("option");o.value=v;pr.appendChild(o);});
}
let distTouched=false;
function updateApHints(){
  const fc=$("fFrom").value.trim().toUpperCase(),tc=$("fTo").value.trim().toUpperCase();
  const a=airport(fc),b=airport(tc);
  const hint=(id,c,ap)=>{const h=$(id);h.classList.toggle("warn",c.length===3&&!ap);h.textContent=!c?" ":ap?ap.city+(ap.cc?", "+countryName(ap.cc):""):c.length===3?"Unbekannt – Koordinaten unten eintragen":"3-Letter-Code";};
  hint("hFrom",fc,a);hint("hTo",tc,b);
  const box=$("customAp");box.textContent="";
  const unknown=[fc,tc].filter((c,i,arr)=>/^[A-Z]{3}$/.test(c)&&!airport(c)&&arr.indexOf(c)===i);
  box.hidden=!unknown.length;
  unknown.forEach(c=>{
    box.appendChild(el("div","hint","Flughafen "+c+" ist nicht in der Liste. Mit Stadt und Koordinaten (z. B. aus Wikipedia) berechnet das Meilenbuch die Distanz und zeigt ihn auf der Karte."));
    const row=el("div","row");
    [["city","Stadt","text"],["lat","Breite","number"],["lon","Länge","number"]].forEach(([k,l,t])=>{const lb=el("label","f",l);const i=el("input");i.type=t;if(t==="number"){i.step="any";i.inputMode="decimal";}i.id="cap_"+c+"_"+k;lb.appendChild(i);row.appendChild(lb);
      i.addEventListener("input",updateDist);});
    box.appendChild(row);
  });
  updateDist();
}
function pendingAirport(c){
  const ap=airport(c);if(ap)return ap;
  const city=$("cap_"+c+"_city"),lat=$("cap_"+c+"_lat"),lon=$("cap_"+c+"_lon");
  if(lat&&lon&&lat.value!==""&&lon.value!==""&&isFinite(+lat.value)&&isFinite(+lon.value))return {code:c,city:(city&&city.value.trim())||c,cc:"",lat:+lat.value,lon:+lon.value};
  return null;
}
function updateDist(){
  const a=pendingAirport($("fFrom").value.trim().toUpperCase()),b=pendingAirport($("fTo").value.trim().toUpperCase());
  const auto=a&&b?Math.round(gcKm(a,b)):null;
  if(!distTouched){$("fDist").value=auto!=null?auto:"";}
  $("hDist").textContent=auto!=null?(distTouched&&+$("fDist").value!==auto?"manuell · berechnet wären "+fmt(auto)+" km":"Großkreis-Distanz, "+fmt(auto/KM_PER_MI)+" mi"):"wird aus den Flughäfen berechnet";
}
function openForm(f,demoPreview){
  if(!S.canWrite){toast("Speichern ist hier nicht möglich. Öffne das Meilenbuch angemeldet auf claude.ai.");return;}
  S.editId=f?f.id:null;distTouched=false;
  const src=f||demoPreview||{};
  $("formTitle").textContent=f?"Flug bearbeiten":"Flug eintragen";
  $("fDate").value=f?src.date||"":new Date().toISOString().slice(0,10);
  $("fNo").value=f?src.flightNo||"":"";$("fFrom").value=f?src.from||"":"";$("fTo").value=f?src.to||"":"";
  $("fAirline").value=f?src.airline||"":"";$("fCabin").value=f&&CABINS[src.cabin]?src.cabin:"economy";
  $("fAc").value=f?src.aircraft||"":"";$("fMiles").value=f&&src.miles?src.miles:"";$("fPts").value=f&&src.points?src.points:"";
  $("fProg").value=f?src.program||"":(S.flights.length?(S.flights[S.flights.length-1].program||""):"");
  $("fSeat").value=f?src.seat||"":"";$("fNote").value=f?src.note||"":"";
  if(f&&src.distanceKm>0){distTouched=true;$("fDist").value=Math.round(src.distanceKm);}
  $("retWrap").hidden=!!f;$("fRet").checked=false;$("retDateL").hidden=true;$("fRetDate").value="";
  $("delWrap").hidden=!f;$("delConfirm").hidden=true;$("btnDel").hidden=false;
  $("fErr").hidden=true;
  updateApHints();
  $("sheet").hidden=false;setTimeout(()=>$(f?"fDate":"fFrom").focus(),30);
}
function closeForm(){$("sheet").hidden=true;S.editId=null;}

function newId(){return "f"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function cleanNum(v){const n=parseFloat(String(v).replace(",","."));return isFinite(n)&&n>0?Math.round(n):0;}

async function saveSettings(patch){
  const next={...S.settings,...patch,kind:"settings",updatedAt:Date.now()};
  DB.settings(next);
}

$("form").addEventListener("submit",async e=>{
  e.preventDefault();
  const err=$("fErr");err.hidden=true;
  const from=$("fFrom").value.trim().toUpperCase(),to=$("fTo").value.trim().toUpperCase(),date=$("fDate").value;
  const problems=[];
  if(!date)problems.push("Datum fehlt.");
  if(!/^[A-Z]{3}$/.test(from)||!/^[A-Z]{3}$/.test(to))problems.push("Von und Nach brauchen einen 3-stelligen IATA-Code, z. B. FRA.");
  if(from&&from===to)problems.push("Start und Ziel sind gleich.");
  if($("fRet").checked&&!$("fRetDate").value)problems.push("Datum für den Rückflug fehlt.");
  if(problems.length){err.textContent=problems.join(" ");err.hidden=false;return;}
  // Unbekannte Flughäfen mit Koordinaten merken
  const newAps={};
  [from,to].forEach(c=>{if(!airport(c)){const p=pendingAirport(c);if(p)newAps[c]={city:p.city,lat:p.lat,lon:p.lon,cc:""};}});
  const autoKm=(()=>{const a=pendingAirport(from),b=pendingAirport(to);return a&&b?gcKm(a,b):0;})();
  const distIn=cleanNum($("fDist").value);
  const manual=distTouched&&distIn>0&&Math.abs(distIn-autoKm)>1?distIn:(!autoKm&&distIn>0?distIn:0);
  const base={kind:"flight",date,from,to,flightNo:$("fNo").value.trim().toUpperCase(),airline:$("fAirline").value.trim(),
    cabin:$("fCabin").value,aircraft:$("fAc").value.trim(),miles:cleanNum($("fMiles").value),points:cleanNum($("fPts").value),
    program:$("fProg").value.trim(),seat:$("fSeat").value.trim(),note:$("fNote").value.trim(),distanceKm:manual,updatedAt:Date.now()};
  const btn=$("btnSave");btn.disabled=true;
  try{
    if(Object.keys(newAps).length)await saveSettings({customAirports:{...(S.settings.customAirports||{}),...newAps}});
    if(S.editId){const old=S.flights.find(x=>x.id===S.editId)||{};DB.set(S.editId,{...base,createdAt:old.createdAt||Date.now()});}
    else{
      DB.set(newId(),{...base,createdAt:Date.now()});
      if($("fRet").checked){DB.set(newId(),{...base,date:$("fRetDate").value,from:to,to:from,flightNo:"",seat:"",note:"",createdAt:Date.now()+1});}
    }
    closeForm();toast(S.editId?"Flug gespeichert":"Flug eingetragen");
  }catch(ex){err.textContent=dbMsg(ex);err.hidden=false;}
  finally{btn.disabled=false;}
});
function dbMsg(ex){
  const c=ex&&ex.code;
  if(c==="quota_exceeded")return "Der Speicher ist voll. Lösche alte Einträge oder exportiere sie und versuche es erneut.";
  if(c==="invalid_argument")return "Speichern abgelehnt: Du hast in dieser Ansicht keine Schreibrechte.";
  if(c==="resource_exhausted")return "Zu viele Änderungen auf einmal. Warte kurz und versuche es erneut.";
  return "Speichern fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.";
}
$("btnCancel").onclick=closeForm;
$("sheet").addEventListener("click",e=>{if(e.target===$("sheet"))closeForm();});
$("setSheet").addEventListener("click",e=>{if(e.target===$("setSheet"))$("setSheet").hidden=true;});
R.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("sheet").hidden)closeForm();$("setSheet").hidden=true;}});
["fFrom","fTo"].forEach(id=>$(id).addEventListener("input",updateApHints));
$("fDist").addEventListener("input",()=>{distTouched=$("fDist").value!=="";updateDist();});
$("fRet").addEventListener("change",()=>{$("retDateL").hidden=!$("fRet").checked;});
$("btnDel").onclick=()=>{$("btnDel").hidden=true;$("delConfirm").hidden=false;};
$("btnDelYes").onclick=async()=>{
  if(!S.editId)return;
  try{DB.del(S.editId);closeForm();toast("Flug gelöscht");}catch(ex){$("fErr").textContent=dbMsg(ex);$("fErr").hidden=false;}
};
$("btnAdd").onclick=()=>openForm(null);$("btnAdd2").onclick=()=>openForm(null);
$("q").addEventListener("input",e=>{S.q=e.target.value;render();});
R.querySelectorAll("[data-ym]").forEach(b=>b.onclick=()=>{S.yMetric=b.dataset.ym;render();});
R.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{S.mapView=b.dataset.mv;S.mapSel=null;render();});
if(!S.mapView)S.mapView="fit";

// ---------- Einstellungen, Export, Import ----------
$("btnSettings").onclick=()=>{
  $("sUnit").value=S.settings.unit||"km";$("sGoal").value=S.settings.goalMiles||"";$("sGoalPts").value=S.settings.goalPoints||"";
  $("impMsg").textContent="";
  const can=S.canWrite;["sSave","btnExpJson","btnExpCsv"].forEach(id=>$(id).disabled=!can&&id==="sSave");
  $("setSheet").hidden=false;
};
$("sCancel").onclick=()=>{$("setSheet").hidden=true;};
$("sSave").onclick=async()=>{
  const patch={unit:$("sUnit").value,goalMiles:cleanNum($("sGoal").value),goalPoints:cleanNum($("sGoalPts").value)};
  if(!S.canWrite){S.settings={...S.settings,...patch};render();$("setSheet").hidden=true;return;}
  try{await saveSettings(patch);$("setSheet").hidden=true;toast("Einstellungen gespeichert");}catch(ex){$("impMsg").textContent=dbMsg(ex);}
};
const CSV_COLS=["datum","von","nach","airline","flugnummer","klasse","meilen","punkte","distanz_km","flugzeug","programm","sitz","notiz"];
const CSV_MAP={datum:"date",von:"from",nach:"to",airline:"airline",flugnummer:"flightNo",klasse:"cabin",meilen:"miles",punkte:"points",distanz_km:"distanceKm",flugzeug:"aircraft",programm:"program",sitz:"seat",notiz:"note"};
async function doSave(filename,dataStr){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([dataStr],{type:filename.endsWith(".csv")?"text/csv":"application/json"}));
  a.download=filename;document.body.appendChild(a);a.click();a.remove();$("impMsg").textContent=filename+" heruntergeladen.";
}
const stamp=()=>new Date().toISOString().slice(0,10);
$("btnExpJson").onclick=()=>{
  const out={app:"Meilenbuch",exportedAt:new Date().toISOString(),settings:S.settings,flights:S.flights.map(({id,...r})=>({id,...r}))};
  doSave("meilenbuch-"+stamp()+".json",JSON.stringify(out,null,2));
};
$("btnExpCsv").onclick=()=>{
  const esc=v=>{v=v==null?"":String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
  const rows=[CSV_COLS.join(";")].concat(S.flights.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(f=>CSV_COLS.map(c=>c==="distanz_km"?Math.round(flightKm(f)):esc(f[CSV_MAP[c]])).join(";")));
  doSave("meilenbuch-"+stamp()+".csv","﻿"+rows.join("\n"));
};
function parseCsv(text){
  text=text.replace(/^﻿/,"");const first=text.split(/\r?\n/)[0]||"";
  const sep=(first.match(/;/g)||[]).length>=(first.match(/,/g)||[]).length?";":",";
  const rows=[];let row=[],cur="",q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];
    if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
    else if(ch==='"')q=true;else if(ch===sep){row.push(cur);cur="";}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cur);rows.push(row);row=[];cur="";}
    else cur+=ch;}
  if(cur||row.length){row.push(cur);rows.push(row);}
  const head=(rows.shift()||[]).map(h=>h.trim().toLowerCase());
  const alias={date:"datum",from:"von",to:"nach",flightno:"flugnummer",flight:"flugnummer",cabin:"klasse",class:"klasse",miles:"meilen",points:"punkte",distance_km:"distanz_km",aircraft:"flugzeug",program:"programm",seat:"sitz",note:"notiz"};
  const keys=head.map(h=>CSV_MAP[h]||CSV_MAP[alias[h]]||null);
  return rows.filter(r=>r.some(c=>c.trim())).map(r=>{const o={};keys.forEach((k,i)=>{if(k)o[k]=(r[i]||"").trim();});return o;});
}
function normDate(s){s=(s||"").trim();let m;
  if((m=s.match(/^(\d{4})-(\d{2})-(\d{2})/)))return m[0].slice(0,10);
  if((m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)))return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  return "";}
function normCabin(s){s=(s||"").toLowerCase();if(s.startsWith("prem"))return "premium";if(s.startsWith("bus"))return "business";if(s.startsWith("fir")||s.startsWith("ers"))return "first";return "economy";}
$("impFile").addEventListener("change",async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  const msg=$("impMsg");
  if(!S.canWrite){msg.textContent="Import braucht Schreibrechte. Öffne das Meilenbuch angemeldet auf claude.ai.";return;}
  let rows=[];
  try{const text=await file.text();
    if(/\.json$/i.test(file.name)||text.trim().startsWith("{")){const j=JSON.parse(text);rows=(j.flights||[]);}
    else rows=parseCsv(text);
  }catch(ex){msg.textContent="Die Datei konnte nicht gelesen werden. Erwartet wird ein JSON-Export aus dem Meilenbuch oder eine CSV-Datei.";return;}
  const existing=new Set(S.flights.map(f=>[f.date,f.from,f.to,f.flightNo||""].join("|")));
  const ids=new Set(S.flights.map(f=>f.id));
  let ok=0,skip=0,bad=0;
  for(let i=0;i<rows.length;i++){
    const r=rows[i];const f={kind:"flight",date:normDate(r.date),from:String(r.from||"").toUpperCase().trim(),to:String(r.to||"").toUpperCase().trim(),
      flightNo:String(r.flightNo||"").toUpperCase().trim(),airline:String(r.airline||"").trim(),cabin:normCabin(r.cabin),
      miles:cleanNum(r.miles),points:cleanNum(r.points),aircraft:String(r.aircraft||"").trim(),program:String(r.program||"").trim(),
      seat:String(r.seat||"").trim(),note:String(r.note||"").trim(),createdAt:+r.createdAt||Date.now()+i,updatedAt:Date.now()};
    if(!f.date||!/^[A-Z]{3}$/.test(f.from)||!/^[A-Z]{3}$/.test(f.to)){bad++;continue;}
    const dk=cleanNum(r.distanceKm);const a=airport(f.from),b=airport(f.to);
    f.distanceKm=dk&&(!a||!b||Math.abs(dk-gcKm(a,b))>5)?dk:0;
    const key=[f.date,f.from,f.to,f.flightNo].join("|");
    if(existing.has(key)||(r.id&&ids.has(r.id))){skip++;continue;}
    msg.textContent="Importiere "+(i+1)+" / "+rows.length+"…";
    try{DB.set(/^[A-Za-z0-9_-]{1,60}$/.test(r.id||"")?r.id:newId(),f,true);existing.add(key);ok++;}
    catch(ex){msg.textContent=dbMsg(ex)+" Bisher importiert: "+ok+".";return;}
  }
  msg.textContent=`${ok} Flüge importiert`+(skip?`, ${skip} schon vorhanden`:"")+(bad?`, ${bad} Zeilen ohne gültiges Datum oder IATA-Code übersprungen`:"")+".";
});

// ---------- Toast & Sync-Anzeige ----------
function toast(t){window.toast(t);}
function setSync(s,txt){const n=$("sync");n.dataset.s=s;n.lastElementChild.textContent=txt;}

// ---------- Start ----------
let ro;try{let lw=0;ro=new ResizeObserver(()=>{const w=$("mapBox").clientWidth;if(w!==lw){lw=w;render();}});ro.observe($("mapBox"));}catch(e){}
loadFromState();render();
return {refresh(){loadFromState();render();},syncChanged:syncLabel};
}
/** Länder aller Flughäfen im Flugbuch (für die Länderkarte) */
function flightCountries(){
  const st=(state.mbsettings||[]).find(x=>x.id==="mb-settings"&&!x.deleted)||{};const cus=st.customAirports||{};
  const out={};
  (state.flights||[]).filter(f=>f&&!f.deleted).forEach(f=>[f.from,f.to].forEach(c=>{const a=BASE_AP[c]||cus[c];if(a&&a.cc){(out[a.cc]||(out[a.cc]=new Set())).add(c);}}));
  return out;
}
window.Meilen={mount,flightCountries};
})();
