/* =========================================================================
   LIVE GAME CLOCK — runs the timeline in real time while you play, and
   warns you 15 seconds before each spawn (pop-up + short chime).
   Uses `state`, `refresh`, `fmt` and `$` from app.js.
   ========================================================================= */

(() => {
  const ALERT_KEY = "deadlockHelper.alerts";
  const WARN_SECONDS = 15;
  const BASE_TITLE = document.title;
  const live = { running: false, startReal: 0, startGame: 0, lastStep: -1 };
  const fired = new Set();
  let timer = null;
  let audio = null;

  let alertsOn = true;
  try { alertsOn = localStorage.getItem(ALERT_KEY) !== "off"; } catch { /* storage blocked */ }
  $("alertToggle").checked = alertsOn;
  $("alertToggle").onchange = (e) => {
    alertsOn = e.target.checked;
    try { localStorage.setItem(ALERT_KEY, alertsOn ? "on" : "off"); } catch { /* ignore */ }
  };

  const gameNow = () => live.startGame + (performance.now() - live.startReal) / 60000;

  /* Mark every spawn before `t` as already announced, so jumping the clock
     forward doesn't fire a burst of stale alerts. */
  function primeAlerts(t) {
    fired.clear();
    for (const e of SCHEDULE) {
      if (e.t - WARN_SECONDS / 60 <= t) fired.add(`warn${e.t}`);
      if (e.t <= t) fired.add(`up${e.t}`);
    }
  }

  function chime(high) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = "triangle";
      o.frequency.value = high ? 880 : 587;
      g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.6);
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.65);
    } catch { /* no audio available */ }
  }

  function toast(title, body, soon) {
    const wrap = $("toasts");
    const t = document.createElement("div");
    t.className = "toast" + (soon ? " soon" : "");
    const h = document.createElement("strong");
    h.textContent = title;
    const p = document.createElement("span");
    p.textContent = body;
    t.append(h, p);
    wrap.appendChild(t);
    while (wrap.children.length > 3) wrap.firstChild.remove();
    setTimeout(() => t.classList.add("out"), 6000);
    setTimeout(() => t.remove(), 6500);
  }

  function checkAlerts(t) {
    for (const e of SCHEDULE) {
      const warnKey = `warn${e.t}`;
      const upKey = `up${e.t}`;
      if (!fired.has(warnKey) && t >= e.t - WARN_SECONDS / 60 && t < e.t) {
        fired.add(warnKey);
        if (alertsOn) { toast(`${e.label} in ${WARN_SECONDS}s`, `Spawns at ${fmt(e.t)} — start moving.`, true); chime(false); }
      }
      if (!fired.has(upKey) && t >= e.t) {
        fired.add(upKey);
        fired.add(warnKey);
        if (alertsOn) { toast(`${e.label} up`, `${fmt(e.t)}`, false); chime(true); }
      }
    }
  }

  function tick() {
    const t = gameNow();
    state.time = t;
    // Full redraw every half game-minute (the slider's step); just the clock text otherwise.
    const step = Math.floor(t * 2);
    if (step !== live.lastStep) {
      live.lastStep = step;
      refresh();
    } else {
      $("clock").textContent = fmt(t);
      const cd = document.querySelector("#nextEvent .countdown");
      const next = SCHEDULE.find((e) => e.t > t);
      if (cd && next) cd.textContent = `in ${fmt(next.t - t)}`;
    }
    document.title = `${fmt(t)} · Deadlock Helper`;
    checkAlerts(t);
  }

  function render() {
    $("liveBtn").classList.toggle("on", live.running);
    $("liveBtn").setAttribute("aria-pressed", live.running);
    $("liveLabel").textContent = live.running ? "Pause clock" : "Start game clock";
    document.body.classList.toggle("is-live", live.running);
  }

  function start() {
    live.running = true;
    live.startGame = state.time;
    live.startReal = performance.now();
    live.lastStep = -1;
    primeAlerts(state.time);
    chime(true); // also unlocks audio, which browsers only allow after a click
    timer = setInterval(tick, 250);
    tick();
    render();
  }

  function stop() {
    live.running = false;
    clearInterval(timer);
    state.time = Math.round(state.time * 60) / 60; // keep whole seconds
    document.title = BASE_TITLE;
    refresh();
    render();
  }

  function nudge(seconds) {
    if (live.running) {
      live.startGame += seconds / 60;
      primeAlerts(gameNow());
      tick();
    } else {
      state.time = Math.max(0, state.time + seconds / 60);
      refresh();
    }
  }

  // Picking a phase to look ahead pauses the clock instead of being snapped back.
  const jump = window.goToPhase;
  window.goToPhase = (p) => { if (live.running) stop(); jump(p); };

  $("liveBtn").onclick = () => (live.running ? stop() : start());
  $("liveMinus").onclick = () => nudge(-10);
  $("livePlus").onclick = () => nudge(10);

  // Dragging the slider while the clock runs re-syncs it to the new time.
  $("timeSlider").addEventListener("input", () => {
    if (!live.running) return;
    live.startGame = state.time;
    live.startReal = performance.now();
    primeAlerts(state.time);
  });

  render();
})();
