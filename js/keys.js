/* =========================================================================
   KEYBOARD SHORTCUTS — press ? on the page for the list.
   Uses `state`, `refresh`, `enemyOf` and `$` from app.js.
   ========================================================================= */

(() => {
  const modal = $("keysModal");
  let lastFocus = null;

  function openKeys() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    $("keysClose").focus();
  }
  function closeKeys() {
    modal.hidden = true;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  $("keysBtn").onclick = openKeys;
  $("keysClose").onclick = closeKeys;
  modal.addEventListener("click", (e) => { if (e.target === modal) closeKeys(); });

  const view = (v) => document.querySelector(`#viewTabs [data-view="${v}"]`).click();
  const onRoutes = () => !$("mapArea").hidden;
  const lanes = Object.keys(LANES);

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!modal.hidden) { if (e.key === "Escape" || e.key === "?") closeKeys(); return; }
    // Leave typing and the hero pop-up (it has its own keys) alone.
    if (e.target.closest("input, textarea, select") || !$("heroModal").hidden) return;

    const k = e.key.toLowerCase();
    const compact = document.body.classList.contains("compact");
    if (compact && e.key === "Escape") return window.setCompact(false);
    if (k === "f") return window.setCompact(!compact);
    if (e.key === "?") openKeys();
    else if (k === "r") view("routes");
    else if (k === "c") view("counters");
    else if (k === "m") view("macro");
    else if (e.key === "/") { e.preventDefault(); view("counters"); $("heroSearch").focus(); }
    else if (onRoutes() && /^[123]$/.test(e.key)) { state.lane = lanes[Number(e.key) - 1]; refresh(); }
    else if (onRoutes() && k === "t") { state.team = enemyOf(state.team); refresh(); }
    else if (onRoutes() && k === "s") $("liveBtn").click();
    else if (onRoutes() && e.key === "[") $("liveMinus").click();
    else if (onRoutes() && e.key === "]") $("livePlus").click();
  });
})();
