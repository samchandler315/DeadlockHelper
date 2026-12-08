/* =========================================================================
   HERO COUNTERS — tab switching, hero grid and the counter pop-up.
   ========================================================================= */

(() => {
  const VIEW_KEY = "deadlockHelper.view";
  const byId = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const filter = { text: "", dmg: "all" };

  /* --------------------- Your hero + per-hero notes -------------------- */
  const MY_KEY = "deadlockHelper.myHero";
  const NOTES_KEY = "deadlockHelper.notes";
  const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
  let myHero = HEROES.find((h) => h.name === load(MY_KEY, "")) || null;
  const notes = load(NOTES_KEY, {});

  /* Counter items that work off your own damage type, and what to buy
     instead when your hero deals the other kind. */
  const NEEDS = {
    "Toxic Bullets": { dmg: "weapon", swap: "Healbane" },
    "Inhibitor": { dmg: "weapon", swap: "Decay" },
    "Silencer": { dmg: "weapon", swap: "Cursed Relic" },
    "Monster Rounds": { dmg: "weapon", swap: null },
    "Healbane": { dmg: "spirit", swap: "Toxic Bullets" },
  };
  function buildNote(name) {
    const n = NEEDS[name];
    if (!myHero || !n || myHero.dmg === "hybrid" || myHero.dmg === n.dmg) return "";
    const works = n.dmg === "weapon" ? "your bullets" : "your spirit damage";
    return `<p class="item-swap">Works off ${works} — weaker on ${esc(myHero.name)}.` +
      (n.swap ? ` Try <button class="item-link inline" data-item="${esc(n.swap)}">${esc(n.swap)}</button> instead.` : "") + `</p>`;
  }

  const FARM_TIP = {
    spirit: "Clear camps with your area ability, then finish them with gun and melee. Keep your big cooldowns for fights when an objective is up.",
    weapon: "Clear camps with your gun — headshots and light melee speed it up. Your weapon items scale your farm, so keep buying them.",
    hybrid: "Open big packs with an ability and finish with your gun, so neither runs dry between camps.",
  };
  function renderMyHero() {
    const sel = byId("myHero");
    sel.value = myHero ? myHero.name : "";
    const tip = byId("myHeroTip");
    tip.classList.toggle("empty", !myHero);
    if (!myHero) tip.innerHTML = `<p>Playing a hero? <button class="link-btn" id="pickMyHero">Pick them under Counters</button> for farming tips and builds that fit them.</p>`;
    else {
      tip.style.setProperty("--c", DAMAGE_TYPES[myHero.dmg].color);
      tip.innerHTML = `${portrait(myHero.name)}<div><span class="label">Farming as ${esc(myHero.name)}</span><p>${esc(FARM_TIP[myHero.dmg])}</p></div>`;
    }
  }
  document.addEventListener("click", (e) => {
    if (e.target.id !== "pickMyHero") return;
    setView("counters");
    byId("myHero").focus();
  });
  let openIndex = -1;
  let lastFocus = null;

  /* Two-letter monogram: "Lady Geist" → LG, "The Doorman" → DO, "Abrams" → AB.
     Heroes whose first two letters clash get a hand-picked pair. */
  const MONO = {
    Paradox: "PX", Mirage: "MR", Victor: "VC", Vindicta: "VN", Violet: "VL", Viscous: "VS",
    Sinclair: "SC", Billy: "BL", Infernus: "IF",
  };
  function monogram(name) {
    if (MONO[name]) return MONO[name];
    const words = name.replace(/^The /, "").split(/[\s&]+/).filter(Boolean);
    return words.length > 1 ? words.map((w) => w[0]).join("").slice(0, 2) : words[0].slice(0, 2);
  }

  /* Portrait saved in assets/heroes ("Lady Geist" → lady-geist.png, from deadlock.wiki).
     If it can't load, the image removes itself and the monogram underneath shows. */
  const PORTRAIT_BASE = "assets/heroes/";
  function portrait(name, big = false) {
    const url = PORTRAIT_BASE + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".png";
    return `<span class="hero-portrait${big ? " big" : ""}">` +
      `<span class="mono">${esc(monogram(name))}</span>` +
      `<img src="${url}" alt="" loading="lazy" onerror="this.remove()">` +
      `</span>`;
  }

  /* ----------------------------- Views -------------------------------- */
  const VIEWS = {
    routes: ["mapArea", "routesPanel"],
    counters: ["countersArea", "countersPanel"],
    macro: ["macroArea", "macroPanel"],
  };
  function setView(view) {
    if (!VIEWS[view]) view = "routes";
    document.body.classList.remove("compact");
    for (const [v, ids] of Object.entries(VIEWS)) {
      ids.forEach((id) => (byId(id).hidden = v !== view));
      document.body.classList.toggle(`view-${v}`, v === view);
    }
    if (view === "macro" && window.renderMacroNow) window.renderMacroNow();
    document.querySelectorAll("#viewTabs button").forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
    });
    try { localStorage.setItem(VIEW_KEY, view); } catch { /* storage blocked */ }
    setHash(view);
  }
  document.querySelectorAll("#viewTabs button").forEach((b) => (b.onclick = () => setView(b.dataset.view)));

  /* Shareable links: #routes, #counters and #hero-lady-geist open that view. */
  const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function setHash(h) {
    if (location.hash !== `#${h}`) history.replaceState(null, "", `#${h}`);
  }
  function fromHash() {
    const h = location.hash.slice(1);
    if (h.startsWith("hero-")) {
      const i = HEROES.findIndex((x) => slug(x.name) === h.slice(5));
      if (i >= 0) { setView("counters"); openHero(i); return true; }
    }
    if (h.startsWith("item-")) {
      const name = Object.keys(ITEMS).find((n) => slug(n) === h.slice(5));
      if (name) { setView("counters"); openItem(name); return true; }
    }
    if (VIEWS[h]) { setView(h); return true; }
    if (h === "game") { setCompact(true); return true; }
    return false;
  }
  window.addEventListener("hashchange", fromHash);

  /* Second-screen mode (#game): just the big clock, next spawn and route steps. */
  function setCompact(on) {
    setView("routes");
    document.body.classList.toggle("compact", on);
    setHash(on ? "game" : "routes");
    window.scrollTo(0, 0);
  }
  window.setCompact = setCompact;
  byId("compactBtn").onclick = () => setCompact(true);
  byId("compactExit").onclick = () => setCompact(false);

  /* ----------------------------- Grid --------------------------------- */
  function matches(h) {
    if (filter.dmg !== "all" && h.dmg !== filter.dmg) return false;
    if (!filter.text) return true;
    const q = filter.text.toLowerCase();
    // Match the start of any word, so "vi" finds Victor and Violet but not Kelvin.
    const words = `${h.name} ${h.role}`.toLowerCase().split(/[\s&/-]+/);
    return words.some((w) => w.startsWith(q)) || h.name.toLowerCase().startsWith(q);
  }

  function renderGrid() {
    const grid = byId("heroGrid");
    let shown = 0;
    grid.innerHTML = "";
    HEROES.forEach((h, i) => {
      if (!matches(h)) return;
      shown++;
      const cell = document.createElement("div");
      cell.className = "hero-cell";
      const b = document.createElement("button");
      b.className = "hero-card";
      b.style.setProperty("--c", DAMAGE_TYPES[h.dmg].color);
      b.innerHTML =
        portrait(h.name) +
        `<span class="hero-name">${esc(h.name)}</span>` +
        `<span class="hero-role">${esc(h.role)}</span>` +
        (notes[h.name] ? `<span class="note-mark" title="You have notes on ${esc(h.name)}">✎</span>` : "");
      b.onclick = () => openHero(i);
      const picked = team.includes(h.name);
      const add = document.createElement("button");
      add.className = "pick-btn" + (picked ? " on" : "");
      add.textContent = picked ? "✓" : "+";
      add.title = picked ? `Remove ${h.name} from the enemy team` : `Add ${h.name} to the enemy team`;
      add.setAttribute("aria-label", add.title);
      add.disabled = !picked && team.length >= TEAM_SIZE;
      add.onclick = () => togglePick(h.name);
      cell.append(b, add);
      grid.appendChild(cell);
    });
    byId("heroEmpty").hidden = shown > 0;
  }

  /* ------------------------- Enemy team planner ----------------------- */
  const TEAM_KEY = "deadlockHelper.enemyTeam";
  const TEAM_SIZE = 6;
  let team = [];
  try { team = JSON.parse(localStorage.getItem(TEAM_KEY) || "[]").filter((n) => HEROES.some((h) => h.name === n)).slice(0, TEAM_SIZE); } catch { team = []; }

  function togglePick(name) {
    setTeam(team.includes(name) ? team.filter((n) => n !== name) : [...team, name].slice(0, TEAM_SIZE));
  }

  function setTeam(next) {
    team = next;
    try { localStorage.setItem(TEAM_KEY, JSON.stringify(team)); } catch { /* storage blocked */ }
    renderGrid();
    renderTeam();
  }

  /* Each hero's list is ranked, so item #1 scores highest. Summing the scores
     across the team finds the items that answer the most threats at once. */
  function teamBuild(heroes) {
    const score = {};
    for (const h of heroes) {
      h.items.forEach(([name], k) => {
        const s = (score[name] = score[name] || { name, points: 0, vs: [] });
        s.points += h.items.length - k;
        s.vs.push(h.name);
      });
    }
    return Object.values(score)
      .sort((a, b) => b.points - a.points || b.vs.length - a.vs.length || ITEMS[a.name].cost - ITEMS[b.name].cost)
      .slice(0, 6);
  }

  function damageAdvice(spirit, weapon) {
    const total = spirit + weapon;
    const s = spirit / total;
    if (s >= 0.65) return "Spirit-heavy team. Spirit Shielding early, then Spirit Resilience or Counterspell — bullet resist matters much less.";
    if (s <= 0.35) return "Gun-heavy team. Weapon Shielding early, then Metal Skin and Plated Armor — skip most spirit resist.";
    return "Mixed damage. Split your resists: a shield of each type early, then build toward whichever carry is fed.";
  }

  function renderTeam() {
    const heroes = team.map((n) => HEROES.find((h) => h.name === n));
    byId("teamClear").hidden = !team.length;
    byId("teamHint").textContent = team.length
      ? `${team.length} of ${TEAM_SIZE} picked. Click a portrait to remove it.`
      : "Add up to 6 heroes to get one build that answers their whole team.";

    const slots = byId("teamSlots");
    slots.innerHTML = "";
    for (let k = 0; k < TEAM_SIZE; k++) {
      const h = heroes[k];
      const b = document.createElement("button");
      b.className = "team-slot" + (h ? " filled" : "");
      if (h) {
        b.style.setProperty("--c", DAMAGE_TYPES[h.dmg].color);
        b.innerHTML = portrait(h.name) + `<span>${esc(h.name)}</span>`;
        b.title = `Remove ${h.name}`;
        b.onclick = () => togglePick(h.name);
      } else {
        b.innerHTML = `<span class="slot-empty">+</span>`;
        b.tabIndex = -1;
        b.setAttribute("aria-hidden", "true");
        b.onclick = () => byId("heroSearch").focus();
      }
      slots.appendChild(b);
    }

    byId("teamBuild").hidden = !team.length;
    if (!team.length) return;

    let spirit = 0, weapon = 0;
    for (const h of heroes) {
      if (h.dmg === "spirit") spirit++;
      else if (h.dmg === "weapon") weapon++;
      else { spirit += 0.5; weapon += 0.5; }
    }
    const sp = Math.round((spirit / (spirit + weapon)) * 100);
    byId("dmgMix").innerHTML =
      `<span class="mix-spirit" style="width:${sp}%">${sp ? `Spirit ${sp}%` : ""}</span>` +
      `<span class="mix-weapon" style="width:${100 - sp}%">${sp < 100 ? `Weapon ${100 - sp}%` : ""}</span>`;
    byId("dmgAdvice").textContent = damageAdvice(spirit, weapon);
    byId("teamItems").innerHTML = teamBuild(heroes)
      .map((s, k) => itemCard([s.name, `Counters ${s.vs.join(", ")}.`], k + 1))
      .join("");
    // One line per enemy on what to play around (their first tip).
    byId("teamThreats").innerHTML = heroes.map((h) => `
      <li style="--c:${DAMAGE_TYPES[h.dmg].color}">
        <button class="threat-row" data-hero="${HEROES.indexOf(h)}">${portrait(h.name)}
          <span><strong>${esc(h.name)}</strong> ${esc(h.tips[0])}</span>
        </button>
      </li>`).join("");
    byId("teamThreats").querySelectorAll("[data-hero]").forEach((b) => (b.onclick = () => openHero(Number(b.dataset.hero))));
  }

  byId("teamClear").onclick = () => setTeam([]);

  function renderFilters() {
    const wrap = byId("dmgFilter");
    wrap.innerHTML = "";
    const opts = { all: { label: "All", color: "var(--gold)" }, ...DAMAGE_TYPES };
    for (const [key, o] of Object.entries(opts)) {
      const b = document.createElement("button");
      b.className = "dmg-btn" + (filter.dmg === key ? " active" : "");
      b.style.setProperty("--c", o.color);
      b.textContent = o.label;
      b.onclick = () => { filter.dmg = key; renderFilters(); renderGrid(); };
      wrap.appendChild(b);
    }
  }

  byId("heroSearch").addEventListener("input", (e) => {
    filter.text = e.target.value.trim();
    renderGrid();
  });

  byId("counterTips").innerHTML = COUNTER_TIPS.map((t) => `<li>${esc(t)}</li>`).join("");

  /* ----------------------------- Pop-up ------------------------------- */
  function itemCard([name, why], rank) {
    const it = ITEMS[name];
    if (!it) {
      console.warn(`Counter item "${name}" is missing from ITEMS`);
      return "";
    }
    return `<li class="item cat-${it.cat}">
        <span class="item-rank">${rank}</span>
        <div class="item-body">
          <div class="item-top"><button class="item-link" data-item="${esc(name)}" title="Which heroes does ${esc(name)} counter?">${esc(name)}</button><span class="item-cost">${it.cost.toLocaleString()}</span></div>
          <p class="item-why">${esc(why)}</p>
          <p class="item-effect">${esc(it.effect)}</p>
          ${buildNote(name)}
        </div>
      </li>`;
  }

  function openHero(i) {
    const h = HEROES[i];
    openIndex = i;
    const dt = DAMAGE_TYPES[h.dmg];
    const resist = h.dmg === "spirit" ? "spirit resist" : h.dmg === "weapon" ? "bullet resist" : "a mix of bullet and spirit resist";
    byId("modalBody").innerHTML = `
      <header class="modal-head" style="--c:${dt.color}">
        ${portrait(h.name, true)}
        <div>
          <h2 id="modalName">${esc(h.name)}</h2>
          <div class="modal-tags"><span>${esc(h.role)}</span><span class="dmg-tag">${dt.label} damage</span></div>
        </div>
      </header>
      <p class="modal-threat">${esc(h.threat)}</p>
      <h3 class="label">Buy these</h3>
      <ol class="items">${h.items.map((it, k) => itemCard(it, k + 1)).join("")}</ol>
      <p class="modal-note">Mostly ${dt.label.toLowerCase()} damage — lean on ${resist}.</p>
      <h3 class="label">Playing against ${esc(h.name)}</h3>
      <ul class="tips">${h.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <h3 class="label"><label for="heroNotes">Your notes</label></h3>
      <textarea id="heroNotes" class="notes" rows="3" placeholder="What worked against ${esc(h.name)}? Saved in this browser."></textarea>
      <nav class="modal-nav">
        <button class="btn ghost" data-step="-1">‹ ${esc(HEROES[(i + HEROES.length - 1) % HEROES.length].name)}</button>
        <button class="btn${team.includes(h.name) ? " picked" : ""}" id="modalPick"${!team.includes(h.name) && team.length >= TEAM_SIZE ? " disabled" : ""}>${team.includes(h.name) ? "✓ On enemy team" : "+ Enemy team"}</button>
        <button class="btn ghost" data-step="1">${esc(HEROES[(i + 1) % HEROES.length].name)} ›</button>
      </nav>`;
    byId("modalBody").querySelectorAll("[data-step]").forEach((b) =>
      (b.onclick = () => openHero((openIndex + Number(b.dataset.step) + HEROES.length) % HEROES.length)));
    byId("modalPick").onclick = () => { togglePick(h.name); openHero(i); byId("modalPick").focus(); };
    const ta = byId("heroNotes");
    ta.value = notes[h.name] || "";
    ta.oninput = () => {
      if (ta.value.trim()) notes[h.name] = ta.value; else delete notes[h.name];
      store(NOTES_KEY, notes);
    };
    ta.onchange = renderGrid; // show or hide the note marker on the card
    setHash(`hero-${slug(h.name)}`);
    const modal = byId("heroModal");
    if (modal.hidden) lastFocus = document.activeElement;
    modal.hidden = false;
    modal.querySelector(".modal-card").scrollTop = 0;
    byId("modalClose").focus();
  }

  /* ---------------------------- Item lookup --------------------------- */
  const CAT_LABEL = { weapon: "Weapon", vitality: "Vitality", spirit: "Spirit" };

  // Every hero that lists the item, best rank first.
  function heroesCounteredBy(name) {
    const out = [];
    HEROES.forEach((h, i) => {
      const k = h.items.findIndex(([n]) => n === name);
      if (k >= 0) out.push({ h, i, rank: k + 1, why: h.items[k][1] });
    });
    return out.sort((a, b) => a.rank - b.rank || a.h.name.localeCompare(b.h.name));
  }

  function openItem(name) {
    const it = ITEMS[name];
    if (!it) return;
    const from = openIndex >= 0 ? openIndex : -1;
    openIndex = -1;
    const list = heroesCounteredBy(name);
    byId("modalBody").innerHTML = `
      <header class="modal-head item-head cat-${it.cat}">
        <span class="item-badge"><span>${esc(name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2))}</span></span>
        <div>
          <h2 id="modalName">${esc(name)}</h2>
          <div class="modal-tags"><span class="cat-tag">${CAT_LABEL[it.cat]} item</span><span class="item-cost">${it.cost.toLocaleString()}</span></div>
        </div>
      </header>
      <p class="modal-threat">${esc(it.effect)}</p>
      <h3 class="label">Counters ${list.length} hero${list.length === 1 ? "" : "es"}</h3>
      <ul class="countered">${list.map((x) => `
        <li><button class="countered-row" data-hero="${x.i}" style="--c:${DAMAGE_TYPES[x.h.dmg].color}">
          ${portrait(x.h.name)}
          <span class="countered-text"><strong>${esc(x.h.name)}</strong><span>${esc(x.why)}</span></span>
          <span class="countered-rank" title="Where it ranks in ${esc(x.h.name)}'s counter list">#${x.rank}</span>
        </button></li>`).join("")}</ul>
      ${from >= 0 ? `<nav class="modal-nav"><button class="btn ghost" data-back="${from}">‹ Back to ${esc(HEROES[from].name)}</button></nav>` : ""}`;
    byId("modalBody").querySelectorAll("[data-hero]").forEach((b) => (b.onclick = () => openHero(Number(b.dataset.hero))));
    const back = byId("modalBody").querySelector("[data-back]");
    if (back) back.onclick = () => openHero(from);
    setHash(`item-${slug(name)}`);
    const modal = byId("heroModal");
    if (modal.hidden) lastFocus = document.activeElement;
    modal.hidden = false;
    modal.querySelector(".modal-card").scrollTop = 0;
    byId("modalClose").focus();
  }

  // Item names are buttons in every item card (pop-up and team planner).
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".item-link, .item-chip");
    if (b) openItem(b.dataset.item);
  });

  // Sidebar: every item, grouped by shop category.
  byId("itemChips").innerHTML = Object.keys(CAT_LABEL).map((cat) => {
    const names = Object.keys(ITEMS).filter((n) => ITEMS[n].cat === cat).sort((a, b) => ITEMS[a].cost - ITEMS[b].cost || a.localeCompare(b));
    return `<div class="chip-group cat-${cat}">${names.map((n) =>
      `<button class="item-chip" data-item="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
  }).join("");

  function closeHero() {
    byId("heroModal").hidden = true;
    openIndex = -1;
    setHash("counters");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  byId("modalClose").onclick = closeHero;
  byId("heroModal").addEventListener("click", (e) => { if (e.target.id === "heroModal") closeHero(); });
  document.addEventListener("keydown", (e) => {
    if (byId("heroModal").hidden) return;
    if (e.key === "Escape") closeHero();
    if (e.target.closest("textarea, input")) return; // typing a note
    if (openIndex < 0) return; // item view: no hero to step through
    if (e.key === "ArrowRight") openHero((openIndex + 1) % HEROES.length);
    if (e.key === "ArrowLeft") openHero((openIndex - 1 + HEROES.length) % HEROES.length);
  });

  /* ----------------------------- Boot --------------------------------- */
  byId("myHero").innerHTML = `<option value="">Not set</option>` +
    HEROES.map((h) => `<option value="${esc(h.name)}">${esc(h.name)}</option>`).join("");
  byId("myHero").onchange = (e) => {
    myHero = HEROES.find((h) => h.name === e.target.value) || null;
    store(MY_KEY, myHero ? myHero.name : "");
    renderMyHero();
    renderTeam();
  };
  renderMyHero();
  renderFilters();
  renderGrid();
  renderTeam();
  if (matchMedia("(max-width: 960px)").matches) byId("counterBasics").open = byId("itemLookup").open = false;
  if (!fromHash()) {
    let last = "routes";
    try { last = localStorage.getItem(VIEW_KEY) || "routes"; } catch { /* storage blocked */ }
    setView(last);
  }
})();
