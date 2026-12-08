/* =========================================================================
   MACRO — what matters at each point of the game.
   Objective facts are from deadlock.wiki (checked 8 Dec 2026). The phase
   priorities, "take it when" lines and rules are general strategy advice.
   Uses `state`, `fmt` and `Icons` from the other scripts.
   ========================================================================= */

const MACRO_PHASES = [
  {
    name: "Laning",
    from: 0,
    to: 10,
    goal: "Win your lane's souls, then spend the gaps between waves farming.",
    do: [
      "Last-hit troopers and deny theirs — lane souls are most of your early income.",
      "Push the wave before you leave lane, so you don't lose souls while you farm.",
      "Small camps from 2:00, crates and Golden Statues from 3:00, medium camps from 5:00. The Farm routes tab has the order for your lane.",
      "Only gank another lane when your own wave is pushed and you're healthy.",
    ],
    avoid: "Fighting inside the enemy Guardian's range — its laser targets heroes too.",
  },
  {
    name: "Mid game",
    from: 10,
    to: 20,
    goal: "Turn your farm into objectives: Guardians, Walkers, the Urn and the Rift.",
    do: [
      "Soul Urn at 10:00, then every 5:00, alternating York and Greenwich. Grab it when your team can cover the delivery.",
      "Unstable Rift between 10:00 and 12:00, then every 6–8 minutes. Show up with your team: the winner gets Rift Troopers in that lane.",
      "Large camps and Sinner's Sacrifice are up from 8:00 — clear them between waves.",
      "When an enemy dies, push the lane with their weakest structure.",
    ],
    avoid: "Farming deep in the enemy jungle when you can't see most of their team on the map.",
  },
  {
    name: "Late game",
    from: 20,
    to: 999,
    goal: "Play as a group. One won fight should become a Walker, Midboss or Shrine.",
    do: [
      "Midboss pays 1,500 souls (+25 a minute), 2 permanent buffs each and up to 3 Rejuvenator credits. Start it after a won fight or when the enemy is seen far away.",
      "Rejuvenator credits let you revive in place for 3 minutes — that's your window to push their base.",
      "Each enemy Shrine you destroy turns your troopers from that lane into Super Troopers (+60% damage, +40% health).",
      "Push waves before you group, so the lanes keep pressure on while you fight.",
    ],
    avoid: "Dying alone. Late respawns are long and every pick hands the enemy a free objective.",
  },
];

const OBJECTIVES = [
  {
    icon: "guardian", color: "#e6bb55", name: "Lane Guardian", when: "Start of game · 1 per lane",
    facts: [
      "First structure in each lane, 3 per team.",
      "Can't be damaged unless troopers or heroes are within 24m — bring a wave.",
      "Its laser targets heroes as well as troopers.",
    ],
    take: "Behind a big wave. Don't dive it alone early.",
  },
  {
    icon: "walker", color: "#e6bb55", name: "Walker", when: "After that lane's Guardian",
    facts: [
      "Second structure in each lane. 6,000 HP, rising to 9,000 and 12,000 as the other Walkers fall.",
      "Pays 3,675 souls: 25% to heroes nearby, the rest split across your whole team.",
      "Each Walker destroyed unlocks an extra item slot for your entire team.",
    ],
    take: "With a pushing wave and at least one enemy dead.",
  },
  {
    icon: "midboss", color: "#f2c230", name: "Midboss", when: "From the start · respawns 7 → 6 → 5 min",
    facts: [
      "In the sewers under Times Square, the middle of Broadway.",
      "Kill: 1,500 souls (+25 a minute) and 2 permanent buffs for each player.",
      "Drops 3 Rejuvenator crystals: heavy melee one for a team credit. With a credit you revive in place at full health after 3s; credits last 3 minutes.",
      "Respawns 7 minutes after its first death, 6 after its second, then every 5.",
    ],
    take: "After a won fight, or when 3+ enemies are seen far away.",
  },
  {
    icon: "urn", color: "#38d4ef", name: "Soul Urn", when: "10:00, then every 5:00",
    facts: [
      "Spawns by a bridge, alternating York and Greenwich (York first). Lands 12.5s after it appears.",
      "Carry it to the drop-off: 250 souls (+70 a minute) to the courier, plus 4 random permanent buffs.",
      "If the courier's team is behind, they get a comeback bonus.",
    ],
    take: "When your team is near that bridge and can protect the carrier.",
  },
  {
    icon: "rift", color: "#c06cf0", name: "Unstable Rift", when: "~11:00, then every ~7 min",
    facts: [
      "Appears on a random side lane's bridge. Announced 60s after the first visual, opens 20s later.",
      "12 seconds of standing in the circle to capture.",
      "Big soul bounty (scaling from 13:00) and Rift Troopers in that lane for the winners.",
    ],
    take: "As a team. A lost Rift fight costs more than skipping it.",
  },
  {
    icon: "baseguard", color: "#e6bb55", name: "Base Guardians", when: "Base entrances · 2 per lane",
    facts: [
      "Guard each base entrance with a laser that deals weapon damage — bullet resist helps.",
    ],
    take: "With 4+ teammates and a wave.",
  },
  {
    icon: "shrine", color: "#e6bb55", name: "Shrines", when: "Inside the base · 2 per team",
    facts: [
      "Destroying one makes your troopers from that lane Super Troopers: +60% damage and +40% health for the rest of the match.",
      "Both Shrines down makes the Patron vulnerable.",
    ],
    take: "Right after a won fight, or with Rejuvenator credits up.",
  },
  {
    icon: "patron", color: "#e6bb55", name: "Patron", when: "After both Shrines",
    facts: [
      "Destroy it to win.",
      "Its second phase is a Weakened orb that pulses damage at up to 3 nearby enemies.",
    ],
    take: "Commit everything — this is the game.",
  },
];

const AFTER_FIGHT = {
  won: [
    "Count who's dead and for how long before you move.",
    "1–2 dead: take the closest structure, Urn or Rift.",
    "3+ dead: Walker, Shrine or Midboss — whichever is closest.",
    "Low on health? Heal or shop first. A won fight isn't worth giving back.",
    "Push the waves on the way; they tank structure damage for you.",
  ],
  lost: [
    "Don't run back in one at a time — wait and regroup.",
    "Defend under your own structures; their lasers fight for you.",
    "Clear the waves near your base so they don't push in for free.",
    "Farm safe camps on your side while your team respawns.",
    "Spend your souls at a shop before the next fight.",
  ],
};

const MACRO_RULES = [
  "Waves first. A pushed wave is free pressure and covers you while you farm.",
  "Check the minimap before you commit: if you can't see 3+ enemies, assume they're near you.",
  "Trade objectives. If they take one, take one on the other side instead of a losing fight.",
  "Spread out early, group late.",
  "Shop every time you pass one — unspent souls don't fight.",
  "Know the next timer: Urn every 5:00 from 10:00, Rift every ~7 minutes, Midboss after it dies.",
];

/* ------------------------------ Rendering ------------------------------ */
(() => {
  const byId = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icon = (name, color) => `<svg viewBox="-55 -55 110 110" aria-hidden="true">${Icons[name](color)}</svg>`;
  const phaseAt = (t) => MACRO_PHASES.find((p) => t >= p.from && t < p.to) || MACRO_PHASES[MACRO_PHASES.length - 1];

  function renderNow() {
    const t = state.time;
    const p = phaseAt(t);
    const next = SCHEDULE.find((e) => e.t > t);
    byId("macroNow").innerHTML = `
      <div class="now-time"><span class="label">Game time</span><strong>${fmt(t)}</strong></div>
      <div class="now-body">
        <h3>${esc(p.name)}: ${esc(p.goal)}</h3>
        <p>${esc(p.do[0])}</p>
        ${next ? `<p class="now-next">Next: <b>${esc(next.label)}</b> at ${fmt(next.t)} · in ${fmt(next.t - t)}</p>` : ""}
      </div>`;
    document.querySelectorAll(".phase-card").forEach((c) => c.classList.toggle("now", c.dataset.phase === p.name));
    byId("macroClock").textContent = fmt(t);
  }

  byId("macroPhases").innerHTML = MACRO_PHASES.map((p) => `
    <article class="phase-card" data-phase="${esc(p.name)}">
      <header><h3>${esc(p.name)}</h3><span>${fmt(p.from)}${p.to > 100 ? "+" : "–" + fmt(p.to)}</span></header>
      <p class="phase-goal-text">${esc(p.goal)}</p>
      <ul class="tips">${p.do.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
      <p class="avoid"><b>Avoid:</b> ${esc(p.avoid)}</p>
    </article>`).join("");

  byId("macroObjectives").innerHTML = OBJECTIVES.map((o) => `
    <article class="obj-card" style="--c:${o.color}">
      <header>${icon(o.icon, o.color)}<div><h3>${esc(o.name)}</h3><span>${esc(o.when)}</span></div></header>
      <ul>${o.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <p class="take"><b>Take it:</b> ${esc(o.take)}</p>
    </article>`).join("");

  byId("macroWon").innerHTML = AFTER_FIGHT.won.map((x) => `<li>${esc(x)}</li>`).join("");
  byId("macroLost").innerHTML = AFTER_FIGHT.lost.map((x) => `<li>${esc(x)}</li>`).join("");
  byId("macroRules").innerHTML = MACRO_RULES.map((x) => `<li>${esc(x)}</li>`).join("");

  // Sidebar links scroll the macro page.
  document.querySelectorAll("#macroPanel [data-jump]").forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    byId(a.dataset.jump).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }));

  // Keep "Right now" in step with the game clock while the tab is open.
  let shown = -1;
  setInterval(() => {
    if (byId("macroArea").hidden || Math.floor(state.time * 60) === shown) return;
    shown = Math.floor(state.time * 60);
    renderNow();
  }, 1000);
  window.renderMacroNow = renderNow;
  renderNow();
})();
