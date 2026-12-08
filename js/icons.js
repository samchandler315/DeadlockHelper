/* =========================================================================
   ICONS — minimap-style glyphs. Each returns SVG markup centred on (0, 0).
   They are drawn at a "design" scale (~50 units across for a guardian)
   and shrunk on the map by KINDS[kind].size.
   ========================================================================= */

const ICON_COLORS = {
  camp: "#d8ccb0",
  crateFill: "#7a4a22",
  crateEdge: "#c48a4e",
  toughEdge: "#f59e0b",
  steel: "#3a3631",
  gold: "#e6bb55",
  sinner: "#e9dcc0",
  shop: "#5fd9a0",
  secret: "#b78cf0",
  teleport: "#d9c9a6",
  bounce: "#9be26a",
  vent: "#b9c7cf",
  urn: "#38d4ef",
  rift: "#c06cf0",
  midboss: "#f2c230",
};

const OUTLINE = 'stroke="rgba(0,0,0,.65)" stroke-width="5"';

const diamond = (s, fill, extra = "") =>
  `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.06}" transform="rotate(45)" fill="${fill}" ${extra}/>`;

const Icons = {
  /* ---------- Structures (colour = lane / team / enemy red) ---------- */
  guardian: (c) => diamond(50, c, OUTLINE),
  walker: (c) => diamond(80, c, OUTLINE) + diamond(32, "rgba(0,0,0,.6)"),
  baseguard: (c) => diamond(46, c, OUTLINE),
  shrine: (c) =>
    `<rect x="-22" y="-22" width="44" height="44" transform="rotate(45)" fill="rgba(0,0,0,.65)" stroke="${c}" stroke-width="8"/>` +
    diamond(14, c),
  /* Patron: diamond with a health arc. `outwardDown` points the arc down
     (used for the Hidden King base, which sits at the bottom of the map) so
     it always faces away from the map instead of over the base. */
  patron: (c, outwardDown) =>
    `<g transform="${outwardDown ? "rotate(180)" : ""}">` +
    `<path d="M -150 28 A 150 150 0 0 1 150 28 L 102 28 A 102 102 0 0 0 -102 28 Z" fill="${c}" opacity=".85" stroke="rgba(0,0,0,.5)" stroke-width="4"/>` +
    `</g>` +
    diamond(62, c, OUTLINE),

  /* ---------- Camps: triangle + tier bars, as on the minimap ---------- */
  camp(tier) {
    const c = ICON_COLORS.camp;
    let out = `<path d="M 0 -24 L 16 1 L -16 1 Z" fill="${c}" stroke="rgba(0,0,0,.6)" stroke-width="4" paint-order="stroke"/>`;
    for (let i = 0; i < tier - 1; i++) {
      out += `<rect x="-16" y="${6 + i * 9}" width="32" height="5.5" rx="1.5" fill="${c}" stroke="rgba(0,0,0,.6)" stroke-width="2" paint-order="stroke"/>`;
    }
    return out;
  },
  camp1: () => Icons.camp(1),
  camp2: () => Icons.camp(2),
  camp3: () => Icons.camp(3),

  /* ---------- Crates ---------- */
  crate: () =>
    `<rect x="-8" y="-8" width="16" height="16" rx="1.5" fill="${ICON_COLORS.crateFill}" stroke="${ICON_COLORS.crateEdge}" stroke-width="2.5"/>` +
    `<path d="M -8 -8 L 8 8 M -8 0 L 8 0" stroke="${ICON_COLORS.crateEdge}" stroke-width="1.6" opacity=".85"/>`,
  /* Tough crate: bigger, steel-banded, orange rim */
  tough: () =>
    `<rect x="-11" y="-11" width="22" height="22" rx="2" fill="${ICON_COLORS.crateFill}" stroke="${ICON_COLORS.toughEdge}" stroke-width="3"/>` +
    `<rect x="-11" y="-4" width="22" height="8" fill="${ICON_COLORS.steel}"/>` +
    `<circle cx="-6" cy="0" r="1.8" fill="${ICON_COLORS.toughEdge}"/><circle cx="6" cy="0" r="1.8" fill="${ICON_COLORS.toughEdge}"/>`,

  /* Golden Statue: little gilded bust on a plinth */
  statue() {
    const g = ICON_COLORS.gold;
    return `<g stroke="rgba(0,0,0,.65)" stroke-width="3" paint-order="stroke">` +
      `<rect x="-11" y="8" width="22" height="6" rx="1" fill="${g}"/>` +
      `<path d="M -9 8 C -9 -1 -5 -3 0 -3 C 5 -3 9 -1 9 8 Z" fill="${g}"/>` +
      `<circle cx="0" cy="-10" r="6" fill="${g}"/>` +
      `</g>`;
  },

  /* Sinner's Sacrifice: soul slot machine */
  sinner() {
    const c = ICON_COLORS.sinner;
    const g = ICON_COLORS.gold;
    return `<rect x="-19" y="-22" width="38" height="44" rx="6" fill="#1b1611" stroke="${c}" stroke-width="4"/>` +
      `<rect x="-12" y="-14" width="24" height="12" rx="2" fill="${g}"/>` +
      `<path d="M -4 -14 V -2 M 4 -14 V -2" stroke="#1b1611" stroke-width="2"/>` +
      `<rect x="-8" y="6" width="16" height="4" rx="2" fill="${c}"/>` +
      `<path d="M 19 -6 H 26 V -20" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` +
      `<circle cx="26" cy="-22" r="4" fill="${g}"/>`;
  },

  /* ---------- Shops ---------- */
  shop: () => Icons._shop(ICON_COLORS.shop, `<rect x="-13" y="2" width="26" height="7" fill="rgba(0,0,0,.55)"/>`),
  secretshop: () => Icons._shop(ICON_COLORS.secret, `<circle cx="0" cy="5" r="3.5" fill="rgba(0,0,0,.6)"/>`),
  _shop: (c, inner) =>
    `<g stroke="rgba(0,0,0,.65)" stroke-width="4" paint-order="stroke">` +
    `<path d="M -24 12 L 24 12 L 20 -2 L -20 -2 Z" fill="${c}"/>` +
    `<rect x="-14" y="-15" width="28" height="12" rx="5" fill="${c}"/>` +
    `</g>` + inner,

  /* ---------- Movement ---------- */
  teleporter() {
    const c = ICON_COLORS.teleport;
    return `<circle r="26" fill="rgba(18,16,13,.9)" stroke="${c}" stroke-width="4"/>` +
      `<path d="M 2 18 V -14 Q 2 -18 6 -18 H 14 Q 18 -18 18 -14 V 18" fill="none" stroke="${c}" stroke-width="3.5"/>` +
      `<circle cx="-8" cy="-10" r="4.5" fill="${c}"/>` +
      `<path d="M -14 16 L -9 -3 L -3 -3 L 2 4 M -9 5 L -4 16" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  },
  bounce() {
    const c = ICON_COLORS.bounce;
    return `<circle r="22" fill="rgba(18,16,13,.9)" stroke="${c}" stroke-width="4"/>` +
      `<path d="M -10 2 L 0 -8 L 10 2 M -10 12 L 0 2 L 10 12" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  },
  vent() {
    const c = ICON_COLORS.vent;
    return `<circle r="22" fill="rgba(18,16,13,.85)" stroke="${c}" stroke-width="3" opacity=".95"/>` +
      `<path d="M -8 12 C -14 4 -2 -2 -8 -12 M 1 12 C -5 4 7 -2 1 -12 M 10 12 C 4 4 16 -2 10 -12" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`;
  },

  /* ---------- Objectives & events ---------- */
  urn() {
    const c = ICON_COLORS.urn;
    return `<g filter="url(#glow)"><path d="M -9 -26 L 9 -26 L 11 -19 C 23 -12 23 19 11 26 L -11 26 C -23 19 -23 -12 -11 -19 Z" fill="${c}" stroke="rgba(0,0,0,.5)" stroke-width="3"/></g>` +
      `<rect x="-12" y="-5" width="24" height="3.5" fill="rgba(0,0,0,.35)"/>`;
  },
  bridgebuff() {
    const g = ICON_COLORS.gold;
    return `<g filter="url(#glow)">` + diamond(34, g, OUTLINE) + `</g>` +
      `<path d="M 0 -9 V 9 M -9 0 H 9" stroke="#1b1611" stroke-width="4" stroke-linecap="round"/>`;
  },
  rift() {
    const c = ICON_COLORS.rift;
    return `<g filter="url(#glow)"><circle r="20" fill="rgba(20,10,28,.9)" stroke="${c}" stroke-width="4"/></g>` +
      `<path d="M 0 -12 C 12 -12 12 4 0 4 C -6 4 -6 -4 0 -4" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>` +
      `<path d="M 0 12 C -12 12 -12 -2 -2 -2" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`;
  },
  midboss() {
    const c = ICON_COLORS.midboss;
    return `<g filter="url(#glow)">` +
      `<path d="M 0 -16 L 56 -8 L 17 6 L 8 40 L 0 54 L -8 40 L -17 6 L -56 -8 Z" fill="${c}" stroke="rgba(0,0,0,.5)" stroke-width="3"/>` +
      `<circle cx="0" cy="-30" r="13" fill="none" stroke="${c}" stroke-width="6"/>` +
      `</g>`;
  },
};
