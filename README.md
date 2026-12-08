# Deadlock Helper

### [▶ Open the live site](https://samchandler315.github.io/DeadlockHelper/)

Deadlock-styled map tool for macro. Pick your team (Hidden King / Archmother) and lane (York / Broadway / Greenwich), drag the game clock, and it draws the best farm route for that point in the match — crate runs, camps and Sinner's Sacrifice — with step-by-step instructions.

- Picking Archmother rotates the map so **your base is always at the bottom**, like the in-game minimap. York is Hidden King's left lane and Archmother's right lane.
- Your lane structures are in lane colour, your base in team colour, and **enemy structures in red**.
- Each route has five phases: **Lane (0–3)**, **Crate run (3–5)**, **Jungle (5–8)**, **Full loop (8–15)** and **Late (15+)**.
- Anything not spawned yet at the chosen time is greyed out.
- **Live game clock**: set the slider to the in-game time and press *Start game clock*. It runs in real time, shows a countdown to the next spawn, and (with *Alerts* on) pops up and chimes 15 seconds before each spawn and again when it's up. Use ±10s to stay in sync.
- **Hero counters** tab: all 44 heroes — click one for the items that counter them, why each works, and tips for playing against them.
- **Enemy team planner**: press **+** on up to 6 heroes and it ranks the items that answer the most of them at once, with their spirit/weapon damage split and which resist to build.
- **Second screen** (`#game`, or press `F`): just the big game clock, next spawn and your route steps — for a second monitor or your phone.
- **Macro** tab: what to prioritise in laning, mid game and late game, every objective with its timings and rewards, what to do after winning or losing a fight, and rules of thumb. It follows the game clock and highlights the phase you're in.
- **You're playing**: pick your hero under Counters for a farming tip on the routes tab, and counter items that don't fit your damage type get a swap suggestion (e.g. Toxic Bullets → Healbane on a spirit hero).
- **Your notes**: every hero pop-up has a notes box, saved in your browser; heroes with notes get a ✎ on their card.
- **Tick off route steps**: click a step when you've done it. The map badge dims and a progress bar shows how much of the route is left.
- **Item lookup**: click any item name (or pick one under *Look up an item*) to see every hero it counters, best match first.
- **Watch out for**: the team planner also lists the one thing to play around for each enemy.
- **Shareable links**: `#routes`, `#counters`, `#hero-lady-geist` (any hero) and `#item-healbane` (any item) open straight to that view.
- **Keyboard shortcuts**: press `?` on the page for the list (R / C / M views, F second screen, 1–3 lanes, T team, S game clock, / search).
- Layers: camps, Sinner's Sacrifice, crates and tough crates, Golden Statues, shops, urn/rift/bridge buffs, teleporters, bounce pads and steam vents, objectives, lane lines.

## Run it

Option A — VS Code: install the **Live Server** extension, right-click `index.html` → *Open with Live Server*.

Option B — PowerShell (no installs):

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open http://localhost:5500.

## Editing

- `js/data.js` — positions (on a 1024 × 1024 grid, Hidden King at the bottom), timers, routes, crate runs and tips. Each team has its own routes because the two halves of the map are not mirror images.
- `js/icons.js` — the map icons.
- `js/keys.js` — keyboard shortcuts.
- `js/macro.js` — the Macro tab (phases, objectives, after-a-fight and rules are plain lists at the top of the file).
- `js/live.js` — the live game clock and spawn alerts (the spawn list is `SCHEDULE` in `js/data.js`).
- `js/counters.js` — hero counter items and tips (`js/counters-ui.js` draws the tab and pop-up).
- `css/style.css` — the look.

If an icon is off, open **Adjust markers**, turn on Edit mode, drag it, then **Copy positions** and paste into `POSITION_OVERRIDES` in `js/data.js`.

## Credits

Marker positions and recommended crate runs: the [Deadlock Labs](https://deadlocklabs.gg) interactive map. Timers: deadlock.wiki and deadlockhandbook.com (Nov 2026 patch). Fan-made, not affiliated with Valve. Hero portraits in `assets/heroes` are from deadlock.wiki; hero art © Valve.
