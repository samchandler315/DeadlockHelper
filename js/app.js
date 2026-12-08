/* =========================================================================
   DEADLOCK HELPER — APP LOGIC
   ========================================================================= */

const SVG_NS = "http://www.w3.org/2000/svg";
const STORAGE_KEY = "deadlockHelper.v3"; // v3 = 1024 map grid (older saves are ignored)
const CENTER = MAP_SIZE / 2;
const MIN_ZOOM = 160; // smallest viewBox width when zoomed in
const BADGE_SCALE = 0.55; // size of the numbered route badges
const $ = (id) => document.getElementById(id);

/* ----------------------------- State ---------------------------------- */
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { /* corrupt save */ }

const DEFAULT_LAYERS = {
  camps: true, sinners: true, crates: true, statues: true, shops: true,
  events: true, movement: false, objectives: true, lanes: true,
};

const state = {
  team: TEAMS[saved.team] ? saved.team : "hiddenking",
  lane: LANES[saved.lane] ? saved.lane : "yellow",
  time: typeof saved.time === "number" ? saved.time : 4,
  layers: Object.assign({}, DEFAULT_LAYERS, saved.layers || {}),
  overrides: Object.assign({}, POSITION_OVERRIDES, saved.overrides || {}),
  edit: false,
  view: { x: 0, y: 0, w: MAP_SIZE, h: MAP_SIZE },
};

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    team: state.team, lane: state.lane, time: state.time,
    layers: state.layers, overrides: state.overrides,
  }));
}

/* ----------------------------- Helpers -------------------------------- */
const enemyOf = (team) => (team === "hiddenking" ? "archmother" : "hiddenking");
const flipped = () => state.team === "archmother";
const fmt = (m) => {
  const total = Math.round(m * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const centroid = (pts) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

/** Smooth path through points (Catmull-Rom → cubic Bézier). */
function smoothPath(pts, tension = 0.5) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const t = tension / 3;
    d += ` C ${p1[0] + (p2[0] - p0[0]) * t} ${p1[1] + (p2[1] - p0[1]) * t},` +
      ` ${p2[0] - (p3[0] - p1[0]) * t} ${p2[1] - (p3[1] - p1[1]) * t}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/* --------------------------- Map objects ------------------------------ */
function buildObjects() {
  const list = [];
  const add = (o) => list.push(o);

  for (const team of Object.keys(TEAMS)) {
    const s = STRUCTURES[team];
    add({ id: `${team}_patron`, kind: "patron", team, p: s.patron });
    s.shrine.forEach((p, i) => add({ id: `${team}_shrine${i}`, kind: "shrine", team, p }));
    for (const lane of Object.keys(LANES)) {
      const l = s[lane];
      add({ id: `${team}_${lane}_guardian`, kind: "guardian", team, lane, p: l.guardian });
      add({ id: `${team}_${lane}_walker`, kind: "walker", team, lane, p: l.walker });
      l.baseguard.forEach((p, i) => add({ id: `${team}_${lane}_baseguard${i}`, kind: "baseguard", team, lane, p }));
      add({ id: `${team}_${lane}_shop`, kind: "shop", team, lane, p: l.shop });
    }
  }

  for (const tier of [1, 2, 3]) CAMPS[tier].forEach((p, i) => add({ id: `camp${tier}_${i}`, kind: `camp${tier}`, p }));
  SINNERS.forEach((p, i) => add({ id: `sinner${i}`, kind: "sinner", p }));
  CRATES.forEach((p, i) => add({ id: `crate${i}`, kind: "crate", p }));
  TOUGH_CRATES.forEach((p, i) => add({ id: `tough${i}`, kind: "tough", p }));
  STATUES.forEach((p, i) => add({ id: `statue${i}`, kind: "statue", p }));
  SHOPS_SECRET.forEach((p, i) => add({ id: `secret${i}`, kind: "secretshop", p }));
  URNS.forEach((p, i) => add({ id: `urn${i}`, kind: "urn", p }));
  BRIDGE_BUFFS.forEach((p, i) => add({ id: `bridge${i}`, kind: "bridgebuff", p }));
  RIFTS.forEach((p, i) => add({ id: `rift${i}`, kind: "rift", p }));
  add({ id: "midboss", kind: "midboss", p: MIDBOSS });
  TELEPORTER_PAIRS.forEach((pair, i) =>
    pair.forEach((p, j) => add({ id: `tele${i}_${j}`, kind: "teleporter", pair: i, p })));
  BOUNCE_PADS.forEach((d, i) => {
    const [, x, y] = d.match(/^M\s*([\d.]+)[\s,]+([\d.]+)/);
    add({ id: `bounce${i}`, kind: "bounce", p: [Number(x), Number(y)], arc: d });
  });
  VENTS.forEach((p, i) => add({ id: `vent${i}`, kind: "vent", p }));
  return list;
}

const OBJECTS = buildObjects();
const BY_ID = Object.fromEntries(OBJECTS.map((o) => [o.id, o]));

function pos(o) {
  return state.overrides[o.id] || o.p;
}

/** True if a neutral object sits on the enemy's half from your point of view. */
function onEnemyHalf(o) {
  const y = pos(o)[1];
  return flipped() ? y > CENTER + 20 : y < CENTER - 20;
}

function isUp(o) {
  const t = TIMERS[o.kind];
  return !t || state.time >= t.first;
}

function describe(o) {
  const kind = KINDS[o.kind];
  if (o.team) {
    const prefix = o.team === state.team ? "Your" : "Enemy";
    if (o.lane) return `${prefix} ${LANES[o.lane].name} ${kind.label.toLowerCase()}`;
    return `${prefix} ${kind.label.toLowerCase()}`;
  }
  return kind.label;
}

/* ----------------------------- Routes --------------------------------- */
const KIND_MATCH = {
  camp: ["camp1", "camp2", "camp3"],
  sinner: ["sinner"], crate: ["crate"], tough: ["tough"], statue: ["statue"],
  urn: ["urn"], midboss: ["midboss"], teleporter: ["teleporter"],
  bridgebuff: ["bridgebuff"], rift: ["rift"], secretshop: ["secretshop"],
};

function nearest(kindKey, p) {
  const kinds = KIND_MATCH[kindKey] || [kindKey];
  let best = null, bestD = Infinity;
  for (const o of OBJECTS) {
    if (!kinds.includes(o.kind)) continue;
    const d = dist2(pos(o), p);
    if (d < bestD) { bestD = d; best = o; }
  }
  return best;
}

/** Turns a recommended crate run into stops: nearby boxes become one stop. */
function crateRunStops() {
  const run = CRATE_RUNS[state.team][state.lane];
  const groups = [];
  for (const [x, y, tough] of run) {
    const g = groups[groups.length - 1];
    if (g && dist2(centroid(g.pts), [x, y]) < 24 * 24) {
      g.pts.push([x, y]);
      g.tough += tough ? 1 : 0;
    } else {
      groups.push({ pts: [[x, y]], tough: tough ? 1 : 0 });
    }
  }
  const stops = groups.map((g) => {
    const n = g.pts.length;
    const c = centroid(g.pts);
    const plain = n - g.tough;
    let title, text;
    if (g.tough) {
      title = g.tough > 1 ? `Tough crates ×${g.tough}` : "Tough crate";
      if (plain) title += ` + ${plain} crate${plain > 1 ? "s" : ""}`;
      text = "Heavy melee the tough crate — it always drops souls.";
    } else {
      title = n > 1 ? `Crates ×${n}` : "Crate";
      text = n > 1 ? "Light melee each box on the way past." : "";
    }
    return { obj: nearest(g.tough ? "tough" : "crate", c), p: c, title, text };
  });
  stops.push({ obj: BY_ID[`${state.team}_${state.lane}_guardian`], text: "Back to the wave before it reaches your guardian." });
  return stops;
}

function currentRoute() {
  const src = ROUTES[state.team][state.lane];
  const resolve = (s) => ({
    obj: s.own ? BY_ID[`${state.team}_${state.lane}_${s.own}`] : nearest(s.k, s.at),
    text: s.text,
  });
  return {
    summary: src.summary,
    phases: PHASES.map((ph) => ({
      ...ph,
      stops: ph.key === "crates" ? crateRunStops() : src[ph.key].map(resolve),
    })),
  };
}

function phaseIndex(route) {
  const i = route.phases.findIndex((p) => state.time >= p.from && state.time < p.to);
  return i === -1 ? route.phases.length - 1 : i;
}

const stopPos = (s) => s.p || pos(s.obj);

const DEFAULT_TEXT = {
  camp1: "Quick clear between waves.",
  camp2: "Clear it while the next wave walks to you.",
  camp3: "Big payout — go in healthy.",
  sinner: "Shoot or melee it until it breaks. Heavy melee pays double.",
  crate: "Break it on the way past.",
  tough: "Heavy melee it — always drops souls.",
  statue: "Break it — 50% chance at a permanent buff.",
  guardian: "Back to the wave.",
  shop: "Spend your souls.",
  urn: "Urn drop-off.",
  midboss: "Mid Boss.",
};

/* ----------------------------- Render: map ---------------------------- */
function upright() {
  return flipped() ? " rotate(180)" : "";
}

function renderScene() {
  $("scene").setAttribute("transform", flipped() ? `rotate(180 ${CENTER} ${CENTER})` : "");
}

function renderLanes() {
  const layer = $("lanesLayer");
  layer.innerHTML = "";
  if (!state.layers.lanes) return;
  // Draw the selected lane last so it sits on top.
  const order = Object.keys(LANES).sort((a, b) => (a === state.lane) - (b === state.lane));
  for (const lane of order) {
    el("path", {
      d: LANE_PATHS[lane],
      class: "lane-line" + (lane === state.lane ? " active" : ""),
      stroke: LANES[lane].color,
    }, layer);
  }
}

function structureColor(o) {
  if (o.team !== state.team) return ENEMY_COLOR;
  if (o.lane) return LANES[o.lane].color;
  return TEAMS[o.team].color;
}

/* Bigger icons first so small ones (crates, statues) stay clickable on top. */
const DRAW_ORDER = ["patron", "walker", "midboss", "shrine", "guardian", "baseguard", "urn", "rift", "bridgebuff",
  "teleporter", "bounce", "vent", "shop", "secretshop", "camp3", "camp2", "camp1", "sinner", "statue", "tough", "crate"];

function renderMarkers() {
  const layer = $("markerLayer");
  const routeIds = new Set(currentPhase().stops.map((s) => s.obj && s.obj.id));
  let html = "";

  // Movement links (under the icons)
  if (state.layers.movement) {
    for (const [a, b] of TELEPORTER_PAIRS) {
      html += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="tele-link"/>`;
    }
    for (const o of OBJECTS) {
      if (o.kind === "bounce") html += `<path d="${o.arc}" class="bounce-arc"/>`;
    }
  }

  const sorted = [...OBJECTS].sort((a, b) => DRAW_ORDER.indexOf(a.kind) - DRAW_ORDER.indexOf(b.kind));
  for (const o of sorted) {
    const kind = KINDS[o.kind];
    if (!state.layers[kind.group]) continue;
    if (o.kind === "shop" && o.team !== state.team) continue; // enemy shops aren't usable
    const [x, y] = pos(o);
    const cls = ["marker", `kind-${o.kind}`];
    if (routeIds.has(o.id)) cls.push("on-route");
    if (!isUp(o)) cls.push("not-up");
    if (!o.team && onEnemyHalf(o)) cls.push("far");
    if (o.team && o.team !== state.team) cls.push("enemy");

    let icon, rot;
    if (o.kind === "patron") {
      // Not counter-rotated: the arc always points away from the map centre.
      icon = Icons.patron(structureColor(o), o.team === "hiddenking");
      rot = "";
    } else {
      icon = Icons[o.kind](o.team ? structureColor(o) : null);
      rot = upright();
    }
    html += `<g class="${cls.join(" ")}" data-id="${o.id}" transform="translate(${x} ${y})${rot} scale(${kind.size})">` +
      `<circle r="30" class="hit"/><g class="icon">${icon}</g></g>`;
  }
  layer.innerHTML = html;
}

let _route = null;
function currentPhase() {
  _route = _route || currentRoute();
  return _route.phases[phaseIndex(_route)];
}

function renderRoute() {
  const routeLayer = $("routeLayer");
  const stopLayer = $("stopLayer");
  routeLayer.innerHTML = "";
  stopLayer.innerHTML = "";

  const phase = currentPhase();
  const color = LANES[state.lane].color;
  const pts = phase.stops.map(stopPos);
  const d = smoothPath(pts, phase.key === "crates" ? 0.3 : 0.55);

  el("path", { d, class: "route-shadow" }, routeLayer);
  el("path", { d, class: "route-line", stroke: color }, routeLayer);
  el("path", { d, class: "route-flow" }, routeLayer);

  // One badge per spot; a spot visited twice shows both numbers.
  const spots = [];
  phase.stops.forEach((s, i) => {
    const p = stopPos(s);
    const hit = spots.find((sp) => dist2(sp.p, p) < 4);
    if (hit) hit.idxs.push(i);
    else spots.push({ p, idxs: [i], up: isUp(s.obj) });
  });
  for (const { p, idxs, up } of spots) {
    const label = idxs.map((i) => i + 1).join("·");
    const w = Math.max(40, 18 + label.length * 15);
    const g = el("g", {
      class: "stop" + (up ? "" : " stop-late"),
      "data-stops": idxs.join(","),
      transform: `translate(${p[0]} ${p[1]})${upright()} scale(${BADGE_SCALE}) translate(30 -30)`,
    }, stopLayer);
    el("circle", { r: 42, cx: -30, cy: 30, class: "stop-ring", stroke: color }, g);
    el("rect", { x: -w / 2, y: -19, width: w, height: 38, rx: 6, fill: color, class: "stop-pill" }, g);
    const t = el("text", { class: "stop-num", "text-anchor": "middle", y: 8 }, g);
    t.textContent = label;
  }
}

/* --------------------------- Render: sidebar -------------------------- */
function renderTeamPicker() {
  const wrap = $("teamPicker");
  wrap.innerHTML = "";
  for (const [key, t] of Object.entries(TEAMS)) {
    const b = document.createElement("button");
    b.className = "team-btn" + (state.team === key ? " active" : "");
    b.style.setProperty("--c", t.color);
    b.innerHTML = `<span class="team-gem"></span><span>${t.name}</span>`;
    b.onclick = () => { state.team = key; refresh(); };
    wrap.appendChild(b);
  }
}

function renderLanePicker() {
  const wrap = $("lanePicker");
  wrap.innerHTML = "";
  // Order lanes as they appear on screen for your team.
  const order = flipped() ? ["green", "blue", "yellow"] : ["yellow", "blue", "green"];
  const sides = ["Left", "Mid", "Right"];
  order.forEach((key, i) => {
    const l = LANES[key];
    const b = document.createElement("button");
    b.className = "lane-btn" + (state.lane === key ? " active" : "");
    b.style.setProperty("--c", l.color);
    b.innerHTML = `<span class="lane-gem"></span><strong>${l.name}</strong><small>${sides[i]} lane</small>`;
    b.onclick = () => { state.lane = key; refresh(); };
    wrap.appendChild(b);
  });
}

function goToPhase(p) {
  state.time = p.from === 0 ? 1 : p.from;
  refresh();
}

function renderTimeline(route) {
  const max = 30;
  const pct = (t) => `${(Math.min(t, max) / max) * 100}%`;
  const track = $("timelineTrack");
  track.innerHTML = "";
  const pi = phaseIndex(route);
  route.phases.forEach((p, i) => {
    const band = document.createElement("button");
    band.className = "tl-band" + (i === pi ? " active" : "");
    band.style.left = pct(p.from);
    band.style.width = `calc(${pct(p.to)} - ${pct(p.from)})`;
    band.title = `${p.name} · ${fmt(p.from)}–${p.to >= max ? "end" : fmt(p.to)}`;
    band.onclick = () => goToPhase(p);
    track.appendChild(band);
  });
  for (const e of EVENTS) {
    const tick = document.createElement("div");
    tick.className = "tl-tick" + (state.time >= e.t ? " passed" : "");
    tick.style.left = pct(e.t);
    tick.title = `${fmt(e.t)} — ${e.label}`;
    track.appendChild(tick);
  }
  $("timeSlider").value = state.time;
  $("clock").textContent = fmt(state.time);

  const next = SCHEDULE.find((e) => e.t > state.time);
  $("nextEvent").innerHTML = next
    ? `Next: <strong>${next.label}</strong> at ${fmt(next.t)}<span class="countdown">in ${fmt(next.t - state.time)}</span>`
    : "Urns every 5:00 · Rift about every 7:00";
}

function renderPhase(route) {
  const pi = phaseIndex(route);
  const phase = route.phases[pi];

  const tabs = $("phaseTabs");
  tabs.innerHTML = "";
  route.phases.forEach((p, i) => {
    const b = document.createElement("button");
    b.className = "tab" + (i === pi ? " active" : "");
    b.innerHTML = `${p.name}<small>${fmt(p.from)}${p.to >= 30 ? "+" : "–" + fmt(p.to)}</small>`;
    b.onclick = () => goToPhase(p);
    tabs.appendChild(b);
  });

  $("phaseGoal").textContent = phase.goal;
  $("laneSummary").textContent = route.summary;
  const district = DISTRICTS[state.team][state.lane];
  const laneName = LANES[state.lane].name;
  $("laneTitle").textContent = district === laneName ? `${laneName} · Mid lane` : `${laneName} · ${district}`;

  const list = $("steps");
  list.innerHTML = "";
  const done = doneFor(pi);
  phase.stops.forEach((s, i) => {
    const o = s.obj;
    const timer = TIMERS[o.kind];
    const up = isUp(o);
    let chip = "";
    if (timer) {
      chip = up
        ? `<span class="chip-time">${fmt(timer.first)}+</span>`
        : `<span class="chip-time late">spawns ${fmt(timer.first)}</span>`;
    }
    const li = document.createElement("li");
    if (!up) li.classList.add("late");
    li.innerHTML = `
      <span class="step-num">${i + 1}</span>
      <div class="step-body">
        <div class="step-title">${s.title || describe(o)} ${chip}</div>
        <div class="step-text">${s.text || DEFAULT_TEXT[o.kind] || ""}</div>
      </div>`;
    li.classList.toggle("done", done.has(i));
    li.tabIndex = 0;
    li.title = "Click to tick off";
    li.onclick = () => toggleStep(pi, i);
    li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleStep(pi, i); } };
    li.onmouseenter = () => highlight(o.id, i, true);
    li.onmouseleave = () => highlight(o.id, i, false);
    list.appendChild(li);
  });
  renderProgress(phase, done);
}


/* ---------------------- Ticking off route steps ----------------------- */
// Ticked steps per team / lane / phase. Kept for this visit only: a new
// game starts clean.
const doneSteps = {};
const doneFor = (pi) => (doneSteps[`${state.team}|${state.lane}|${pi}`] ||= new Set());

function toggleStep(pi, i) {
  const done = doneFor(pi);
  done.has(i) ? done.delete(i) : done.add(i);
  renderPhase(currentRoute());
  applyDone();
  const li = $("steps").children[i];
  if (li) li.focus();
}

function renderProgress(phase, done) {
  const n = phase.stops.length;
  const k = [...done].filter((i) => i < n).length;
  const box = $("stepProgress");
  box.hidden = n === 0;
  box.innerHTML = `<span class="bar"><span style="width:${n ? (k / n) * 100 : 0}%"></span></span>` +
    `<span>${k === n && n ? "Route done — back to the wave" : `${k} / ${n} done`}</span>` +
    (k ? `<button class="link-btn" id="stepReset">Reset</button>` : "");
  if (k) $("stepReset").onclick = () => { done.clear(); renderPhase(currentRoute()); applyDone(); };
}

// Dim map badges whose steps are all ticked.
function applyDone() {
  const done = doneFor(phaseIndex(currentRoute()));
  document.querySelectorAll(".stop").forEach((s) => {
    const idxs = s.dataset.stops.split(",").map(Number);
    s.classList.toggle("done", idxs.every((i) => done.has(i)));
  });
}
function highlight(id, index, on) {
  document.querySelectorAll(`.marker[data-id="${id}"]`).forEach((m) => m.classList.toggle("hl", on));
  document.querySelectorAll(".stop").forEach((s) => {
    const idxs = s.dataset.stops.split(",").map(Number);
    s.classList.toggle("hl", on && idxs.includes(index));
  });
}

function renderToggles() {
  const wrap = $("layerToggles");
  wrap.innerHTML = "";
  const items = { ...GROUPS, lanes: "Lane lines" };
  for (const [key, label] of Object.entries(items)) {
    const l = document.createElement("label");
    l.className = "chip" + (state.layers[key] ? " on" : "");
    l.innerHTML = `<input type="checkbox" ${state.layers[key] ? "checked" : ""}>${label}`;
    l.querySelector("input").onchange = (e) => {
      state.layers[key] = e.target.checked;
      save();
      renderToggles();
      renderLanes();
      renderMarkers();
    };
    wrap.appendChild(l);
  }
}

function renderBadges() {
  const ally = TEAMS[state.team];
  const enemy = TEAMS[enemyOf(state.team)];
  $("enemyBadge").innerHTML = `<span class="gem" style="--c:${ENEMY_COLOR}"></span>Enemy · ${enemy.name}`;
  $("allyBadge").innerHTML = `<span class="gem" style="--c:${ally.color}"></span>You · ${ally.name}`;
  document.documentElement.style.setProperty("--team", ally.color);
  document.documentElement.style.setProperty("--lane", LANES[state.lane].color);
}

function renderTips() {
  $("tips").innerHTML = GENERAL_TIPS.map((t) => `<li>${t}</li>`).join("");
}

/** Re-render everything. */
function refresh() {
  _route = null; // the phase depends on team, lane and time, so always rebuild (cheap)
  const route = (_route = currentRoute());
  save();
  renderTeamPicker();
  renderLanePicker();
  renderBadges();
  renderTimeline(route);
  renderPhase(route);
  renderScene();
  renderLanes();
  renderMarkers();
  renderRoute();
  applyDone();
}

/* ------------------------- Time slider -------------------------------- */
$("timeSlider").addEventListener("input", (e) => {
  state.time = Number(e.target.value);
  refresh();
});

/* ------------------------- Tooltip ------------------------------------ */
const tooltip = $("tooltip");
const svg = $("map");
let dragging = null;

svg.addEventListener("mousemove", (e) => {
  const m = e.target.closest(".marker");
  if (!m || dragging) { tooltip.hidden = true; return; }
  const o = BY_ID[m.dataset.id];
  const frame = $("mapFrame").getBoundingClientRect();
  const timer = TIMERS[o.kind];
  const status = timer && !isUp(o) ? `<em>Not up yet — spawns at ${fmt(timer.first)}</em>` : "";
  tooltip.innerHTML = `<strong>${describe(o)}</strong><span>${KINDS[o.kind].desc}</span>${status}`;
  tooltip.hidden = false;
  let x = e.clientX - frame.left + 16;
  let y = e.clientY - frame.top + 16;
  if (x + 270 > frame.width) x -= 290;
  if (y + 120 > frame.height) y -= 130;
  tooltip.style.left = x + "px";
  tooltip.style.top = y + "px";
});
svg.addEventListener("mouseleave", () => (tooltip.hidden = true));

/* ------------------------- Zoom & pan --------------------------------- */
function applyView() {
  const v = state.view;
  svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
}
function clampView() {
  const v = state.view;
  v.x = Math.min(Math.max(v.x, 0), MAP_SIZE - v.w);
  v.y = Math.min(Math.max(v.y, 0), MAP_SIZE - v.h);
}
function toPoint(target, clientX, clientY) {
  const pt = svg.createSVGPoint();
  pt.x = clientX; pt.y = clientY;
  return pt.matrixTransform(target.getScreenCTM().inverse());
}

svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  const p = toPoint(svg, e.clientX, e.clientY);
  const v = state.view;
  const w = Math.min(MAP_SIZE, Math.max(MIN_ZOOM, v.w * (e.deltaY > 0 ? 1.15 : 1 / 1.15)));
  const k = w / v.w;
  v.x = p.x - (p.x - v.x) * k;
  v.y = p.y - (p.y - v.y) * k;
  v.w = v.h = w;
  clampView();
  applyView();
}, { passive: false });

svg.addEventListener("dblclick", () => {
  state.view = { x: 0, y: 0, w: MAP_SIZE, h: MAP_SIZE };
  applyView();
});

svg.addEventListener("pointerdown", (e) => {
  const marker = e.target.closest(".marker");
  if (state.edit && marker) {
    dragging = { type: "marker", id: marker.dataset.id };
  } else {
    dragging = { type: "pan", start: toPoint(svg, e.clientX, e.clientY) };
    svg.classList.add("panning");
  }
  svg.setPointerCapture(e.pointerId);
});

svg.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  if (dragging.type === "pan") {
    const p = toPoint(svg, e.clientX, e.clientY);
    state.view.x -= p.x - dragging.start.x;
    state.view.y -= p.y - dragging.start.y;
    clampView();
    applyView();
  } else {
    const p = toPoint($("scene"), e.clientX, e.clientY);
    state.overrides[dragging.id] = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10];
    _route = null;
    renderMarkers();
    renderRoute();
  }
});

function endDrag() {
  if (dragging && dragging.type === "marker") refresh();
  dragging = null;
  svg.classList.remove("panning");
}
svg.addEventListener("pointerup", endDrag);
svg.addEventListener("pointercancel", endDrag);

/* ------------------------- Edit mode ---------------------------------- */
$("editToggle").addEventListener("change", (e) => {
  state.edit = e.target.checked;
  document.body.classList.toggle("editing", state.edit);
});

$("copyPositions").addEventListener("click", async () => {
  const text = "const POSITION_OVERRIDES = " + JSON.stringify(state.overrides) + ";";
  try {
    await navigator.clipboard.writeText(text);
    const b = $("copyPositions");
    b.textContent = "Copied!";
    setTimeout(() => (b.textContent = "Copy positions"), 1200);
  } catch {
    window.prompt("Copy this into js/data.js:", text);
  }
});

$("resetPositions").addEventListener("click", () => {
  if (!confirm("Reset all marker positions to the defaults?")) return;
  state.overrides = Object.assign({}, POSITION_OVERRIDES);
  refresh();
});

/* ------------------------------ Boot ---------------------------------- */
renderToggles();
renderTips();
refresh();
