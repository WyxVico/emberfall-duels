// cards.js — the Emberfall card pool: four elements, twenty original cards,
// three player decks, and the hand-drawn SVG art each card carries.

export const ELEMENTS = {
  ember: { label: "Ember", glyph: "▲", color: "#e85d2a", sky: ["#ffd9a0", "#e85d2a", "#7a2410"] },
  tide:  { label: "Tide",  glyph: "●", color: "#2a9fd8", sky: ["#cdeffd", "#2a9fd8", "#0f4d73"] },
  grove: { label: "Grove", glyph: "✿", color: "#58b368", sky: ["#eaffd8", "#7cc46a", "#24512a"] },
  star:  { label: "Star",  glyph: "✦", color: "#b07fe8", sky: ["#f0e2ff", "#8a5fd0", "#35205e"] },
};

// kind: "creature" fights in a lane; "spell" resolves at once.
// target: "enemy" | "friendly" | "any-hero-or-creature" | "none" (spells only).
export const CARDS = {
  coal_sprite:   { name: "Coal Sprite",   el: "ember", kind: "creature", cost: 1, atk: 2, hp: 1, art: "sprite",
                   keys: ["Swift"], text: "<b>Swift.</b> A spark with somewhere to be." },
  cinder_fox:    { name: "Cinder Fox",    el: "ember", kind: "creature", cost: 2, atk: 3, hp: 2, art: "fox",
                   keys: ["Swift"], text: "<b>Swift.</b> It steals warmth, never chickens." },
  magma_golem:   { name: "Magma Golem",   el: "ember", kind: "creature", cost: 5, atk: 5, hp: 7, art: "golem",
                   keys: ["Guard", "Thorns"], text: "<b>Guard. Thorns 1.</b> The lane ends here." },
  ash_phoenix:   { name: "Ash Phoenix",   el: "ember", kind: "creature", cost: 6, atk: 6, hp: 4, art: "phoenix",
                   keys: ["Splash"], text: "<b>Splash 1</b> to neighbouring lanes when it attacks." },
  flame_lance:   { name: "Flame Lance",   el: "ember", kind: "spell", cost: 2, art: "lance", target: "enemy",
                   text: "Deal <b>3 damage</b> to an enemy creature or Mara." },
  forge_heart:   { name: "Forge Heart",   el: "ember", kind: "spell", cost: 3, art: "heart", target: "friendly",
                   text: "Give a friendly creature <b>+2/+2</b> and <b>Swift</b>." },

  mist_turtle:   { name: "Mist Turtle",   el: "tide", kind: "creature", cost: 2, atk: 1, hp: 5, art: "turtle",
                   keys: ["Guard", "Shield"], text: "<b>Guard. Shield</b> eats the first hit." },
  pearl_oracle:  { name: "Pearl Oracle",  el: "tide", kind: "creature", cost: 3, atk: 2, hp: 3, art: "oracle",
                   keys: ["Draw"], text: "When played, <b>draw a card</b>. She saw this coming." },
  wave_serpent:  { name: "Wave Serpent",  el: "tide", kind: "creature", cost: 4, atk: 4, hp: 4, art: "serpent",
                   keys: ["Drain"], text: "<b>Drain.</b> Its damage heals your hero." },
  tidecaller:    { name: "Tidecaller",    el: "tide", kind: "creature", cost: 5, atk: 4, hp: 6, art: "whale",
                   keys: ["Mend"], text: "When played, <b>heal your hero 3</b>." },
  riptide:       { name: "Riptide",       el: "tide", kind: "spell", cost: 3, art: "wave", target: "none",
                   text: "Deal <b>2 damage</b> to every enemy creature." },
  stillwater:    { name: "Stillwater",    el: "tide", kind: "spell", cost: 2, art: "drop", target: "enemy-creature",
                   text: "Deal <b>1 damage</b> and <b>Freeze</b> an enemy creature." },

  thorn_cub:     { name: "Thorn Cub",     el: "grove", kind: "creature", cost: 1, atk: 1, hp: 3, art: "cub",
                   keys: ["Thorns"], text: "<b>Thorns 1.</b> Petting is discouraged." },
  bloom_sprite:  { name: "Bloom Sprite",  el: "grove", kind: "creature", cost: 2, atk: 2, hp: 2, art: "bloom",
                   keys: ["Mend"], text: "When played, <b>heal your hero 2</b>." },
  elder_stag:    { name: "Elder Stag",    el: "grove", kind: "creature", cost: 4, atk: 3, hp: 6, art: "stag",
                   keys: ["Grow"], text: "<b>Grow.</b> +1/+1 at the start of your round." },
  ancient_oak:   { name: "Ancient Oak",   el: "grove", kind: "creature", cost: 6, atk: 4, hp: 9, art: "oak",
                   keys: ["Guard", "Grow"], text: "<b>Guard. Grow.</b> Older than the harbour." },
  root_snare:    { name: "Root Snare",    el: "grove", kind: "spell", cost: 2, art: "roots", target: "enemy-creature",
                   text: "Deal <b>2 damage</b> and <b>Freeze</b> an enemy creature." },
  pollen_burst:  { name: "Pollen Burst",  el: "grove", kind: "spell", cost: 2, art: "pollen", target: "none",
                   text: "<b>Heal 4</b> and <b>draw a card</b>. Sneeze responsibly." },

  lantern_knight:{ name: "Lantern Knight", el: "star", kind: "creature", cost: 3, atk: 3, hp: 4, art: "knight",
                   keys: ["Shield"], text: "<b>Shield</b> eats the first hit. He carries the dawn." },
  comet_archer:  { name: "Comet Archer",  el: "star", kind: "creature", cost: 4, atk: 5, hp: 3, art: "archer",
                   keys: ["Swift"], text: "<b>Swift.</b> Aims where you will be." },
  starfall:      { name: "Starfall",      el: "star", kind: "spell", cost: 4, art: "comet", target: "enemy",
                   text: "Deal <b>4 damage</b> to an enemy creature or Mara." },
  second_dawn:   { name: "Second Dawn",   el: "star", kind: "spell", cost: 3, art: "dawn", target: "none",
                   text: "<b>Draw 2 cards</b> and <b>heal 2</b>." },
};

export const DECKS = {
  ember: {
    label: "▲ Ember Rush", tag: "Ember deck",
    blurb: "Swift sparks and burn. Win the race before Mara settles.",
    cards: ["coal_sprite","coal_sprite","cinder_fox","cinder_fox","flame_lance","flame_lance",
            "lantern_knight","forge_heart","magma_golem","magma_golem","ash_phoenix","comet_archer",
            "coal_sprite","cinder_fox","thorn_cub","bloom_sprite","starfall","second_dawn",
            "flame_lance","forge_heart","lantern_knight","comet_archer","ash_phoenix","magma_golem"],
  },
  tide: {
    label: "● Tide Control", tag: "Tide deck",
    blurb: "Walls, freezes and card draw. Drown her plan slowly.",
    cards: ["mist_turtle","mist_turtle","pearl_oracle","pearl_oracle","stillwater","stillwater",
            "wave_serpent","wave_serpent","riptide","riptide","tidecaller","tidecaller",
            "lantern_knight","second_dawn","second_dawn","starfall","thorn_cub","bloom_sprite",
            "mist_turtle","pearl_oracle","wave_serpent","riptide","tidecaller","lantern_knight"],
  },
  grove: {
    label: "✿ Grove Growth", tag: "Grove deck",
    blurb: "Small roots, huge trees. Every round your lanes swell.",
    cards: ["thorn_cub","thorn_cub","bloom_sprite","bloom_sprite","root_snare","root_snare",
            "elder_stag","elder_stag","pollen_burst","pollen_burst","ancient_oak","ancient_oak",
            "lantern_knight","cinder_fox","mist_turtle","second_dawn","starfall","forge_heart",
            "thorn_cub","bloom_sprite","elder_stag","root_snare","ancient_oak","pollen_burst"],
  },
};

// Captain Mara's deck: a bit of everything, weighted by difficulty in state.js.
export const MARA_DECK = [
  "coal_sprite","cinder_fox","thorn_cub","mist_turtle","bloom_sprite","flame_lance",
  "pearl_oracle","lantern_knight","stillwater","root_snare","wave_serpent","elder_stag",
  "comet_archer","forge_heart","riptide","pollen_burst","magma_golem","tidecaller",
  "lantern_knight","bloom_sprite","ash_phoenix","elder_stag","cinder_fox","wave_serpent",
];

// ---------- card art: one small hand-drawn SVG scene per card ----------
const SHAPES = {
  sprite: '<circle cx="80" cy="46" r="17" fill="#ffb37a"/><path d="M63 40 Q80 8 97 40 Q88 30 80 42 Q72 30 63 40Z" fill="#e85d2a"/><circle cx="73" cy="45" r="3" fill="#3c1630"/><circle cx="87" cy="45" r="3" fill="#3c1630"/><path d="M74 54 Q80 59 86 54" stroke="#3c1630" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  fox: '<path d="M48 78 Q44 40 66 30 L58 14 L76 26 Q92 18 104 30 L112 14 L106 36 Q118 52 108 78 Q80 92 48 78Z" fill="#e8702a"/><path d="M62 78 Q80 88 98 78 Q92 62 80 60 Q68 62 62 78Z" fill="#fff1dc"/><circle cx="68" cy="50" r="3.4" fill="#2c1a08"/><circle cx="94" cy="50" r="3.4" fill="#2c1a08"/><path d="M76 64 L84 64 L80 70Z" fill="#2c1a08"/>',
  golem: '<path d="M52 84 L56 44 L72 30 L94 32 L108 48 L106 84Z" fill="#6b4a3a"/><path d="M60 60 L76 52 L84 66 L70 76Z" fill="#ff8a3a"/><path d="M88 44 L100 52 L94 64 L84 56Z" fill="#ffb37a"/><circle cx="70" cy="42" r="3.4" fill="#ffd98a"/><circle cx="92" cy="42" r="3.4" fill="#ffd98a"/><path d="M44 84 L52 58 L60 84Z M100 84 L108 58 L116 84Z" fill="#54382a"/>',
  phoenix: '<path d="M80 30 Q60 6 34 14 Q54 26 58 44 Q40 38 30 50 Q52 56 64 68 L70 84 L80 72 L90 84 L96 68 Q108 56 130 50 Q120 38 102 44 Q106 26 126 14 Q100 6 80 30Z" fill="#e85d2a"/><path d="M80 34 Q68 52 74 70 Q80 78 86 70 Q92 52 80 34Z" fill="#ffb37a"/><circle cx="80" cy="42" r="3.2" fill="#3c1630"/>',
  lance: '<path d="M38 82 L104 20 L112 12 L118 18 L110 26 L48 90Z" fill="#f2b64f"/><path d="M104 20 Q92 34 96 48 Q82 40 74 50 Q88 58 90 70 L112 12Z" fill="#e85d2a"/><circle cx="52" cy="76" r="7" fill="#ffd98a"/>',
  heart: '<path d="M80 84 Q40 58 46 34 Q52 16 70 22 Q80 26 80 36 Q80 26 90 22 Q108 16 114 34 Q120 58 80 84Z" fill="#d63a1a"/><path d="M80 70 Q58 54 60 38 Q66 28 74 34 Q80 38 80 46 Q80 38 86 34 Q94 28 100 38 Q102 54 80 70Z" fill="#ffb37a"/>',
  turtle: '<ellipse cx="80" cy="58" rx="42" ry="27" fill="#2a7f6f"/><path d="M48 52 Q80 30 112 52 Q96 66 80 66 Q64 66 48 52Z" fill="#7cc4b2"/><circle cx="80" cy="50" r="11" fill="#2a7f6f" stroke="#cdeffd" stroke-width="2.5"/><circle cx="122" cy="54" r="9" fill="#7cc4b2"/><circle cx="125" cy="52" r="2" fill="#0f2d3a"/><path d="M52 82 L44 90 M108 82 L116 90" stroke="#2a7f6f" stroke-width="7" stroke-linecap="round"/>',
  oracle: '<circle cx="80" cy="52" r="24" fill="#eaf7ff"/><circle cx="80" cy="52" r="17" fill="#a5d8f2"/><path d="M66 44 Q80 32 94 44 Q86 40 80 48 Q74 40 66 44Z" fill="#fff"/><circle cx="80" cy="54" r="6" fill="#175f86"/><path d="M52 88 Q80 74 108 88 L104 94 L56 94Z" fill="#7a5a2a"/>',
  serpent: '<path d="M34 78 Q58 40 84 62 Q106 80 122 44" stroke="#2a9fd8" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M34 78 Q58 40 84 62 Q106 80 122 44" stroke="#7cc8ef" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="124" cy="40" r="11" fill="#2a9fd8"/><circle cx="128" cy="37" r="2.6" fill="#fff"/><path d="M118 30 L110 16 L126 24Z" fill="#bfe9ff"/>',
  whale: '<path d="M28 58 Q52 30 96 36 Q124 40 130 56 Q118 78 78 80 Q42 80 28 58Z" fill="#2a6fb8"/><path d="M36 66 Q78 84 122 62 Q112 80 78 80 Q48 80 36 66Z" fill="#cdeffd"/><path d="M126 52 L142 36 L140 62Z" fill="#2a6fb8"/><circle cx="52" cy="54" r="3.4" fill="#0f2d3a"/><path d="M70 30 Q74 16 84 12 M84 32 Q92 20 100 18" stroke="#bfe9ff" stroke-width="4" fill="none" stroke-linecap="round"/>',
  wave: '<path d="M14 84 Q40 30 84 34 Q122 38 128 66 Q104 52 88 66 Q104 78 96 90 L14 90Z" fill="#2a9fd8"/><path d="M14 84 Q40 30 84 34 Q110 37 122 56 Q96 44 78 58 Q48 76 30 90 L14 90Z" fill="#7cc8ef"/><circle cx="112" cy="30" r="5" fill="#cdeffd"/><circle cx="94" cy="20" r="4" fill="#cdeffd"/>',
  drop: '<path d="M80 12 Q108 48 108 66 Q108 88 80 88 Q52 88 52 66 Q52 48 80 12Z" fill="#2a9fd8"/><path d="M66 58 Q64 76 78 80" stroke="#cdeffd" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M80 34 L80 62 M66 48 L94 48 M70 38 L90 58 M90 38 L70 58" stroke="#eaf7ff" stroke-width="3" stroke-linecap="round"/>',
  cub: '<circle cx="80" cy="56" r="27" fill="#8a6a3a"/><circle cx="56" cy="36" r="11" fill="#8a6a3a"/><circle cx="104" cy="36" r="11" fill="#8a6a3a"/><circle cx="56" cy="36" r="5" fill="#e8cfa0"/><circle cx="104" cy="36" r="5" fill="#e8cfa0"/><ellipse cx="80" cy="66" rx="14" ry="10" fill="#e8cfa0"/><circle cx="69" cy="52" r="3.4" fill="#241708"/><circle cx="91" cy="52" r="3.4" fill="#241708"/><path d="M76 62 L84 62 L80 67Z" fill="#241708"/><path d="M48 44 L36 34 M112 44 L124 34 M52 74 L38 78 M108 74 L122 78" stroke="#356b2a" stroke-width="5" stroke-linecap="round"/>',
  bloom: '<circle cx="80" cy="30" r="13" fill="#f2a7c3"/><circle cx="58" cy="44" r="13" fill="#f2a7c3"/><circle cx="102" cy="44" r="13" fill="#f2a7c3"/><circle cx="66" cy="64" r="13" fill="#f7c3d8"/><circle cx="94" cy="64" r="13" fill="#f7c3d8"/><circle cx="80" cy="48" r="12" fill="#ffd98a"/><circle cx="75" cy="46" r="2.4" fill="#7a4a12"/><circle cx="85" cy="46" r="2.4" fill="#7a4a12"/><path d="M80 62 L80 90 M80 78 Q64 72 58 60 M80 82 Q96 76 102 64" stroke="#356b2a" stroke-width="5" fill="none" stroke-linecap="round"/>',
  stag: '<path d="M58 88 L64 52 Q80 40 96 52 L102 88Z" fill="#9a6a42"/><path d="M64 50 Q48 34 40 14 M52 36 L36 32 M56 26 L44 14 M96 50 Q112 34 120 14 M108 36 L124 32 M104 26 L116 14" stroke="#6b4423" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="71" cy="58" r="3.2" fill="#241708"/><circle cx="89" cy="58" r="3.2" fill="#241708"/><ellipse cx="80" cy="74" rx="9" ry="7" fill="#e8cfa0"/>',
  oak: '<path d="M70 92 L74 58 L62 44 M86 58 L90 92 L82 62" stroke="#6b4423" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="56" cy="38" r="22" fill="#3f7d33"/><circle cx="104" cy="38" r="22" fill="#3f7d33"/><circle cx="80" cy="26" r="26" fill="#58b368"/><circle cx="70" cy="66" r="3" fill="#ffd98a"/><circle cx="90" cy="66" r="3" fill="#ffd98a"/><path d="M72 78 Q80 83 88 78" stroke="#3c2410" stroke-width="3" fill="none" stroke-linecap="round"/>',
  roots: '<path d="M80 90 Q76 60 52 46 M80 90 Q84 56 110 42 M80 90 Q80 64 80 38" stroke="#6b4423" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M52 46 Q40 44 34 32 M110 42 Q122 40 128 28 M80 38 Q70 28 58 28 M80 38 Q92 26 104 28" stroke="#58b368" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="80" cy="90" r="7" fill="#8a5a24"/>',
  pollen: '<circle cx="52" cy="34" r="9" fill="#ffd98a"/><circle cx="86" cy="24" r="7" fill="#f2b64f"/><circle cx="112" cy="44" r="10" fill="#ffd98a"/><circle cx="66" cy="62" r="8" fill="#f7c3d8"/><circle cx="100" cy="74" r="7" fill="#ffd98a"/><circle cx="40" cy="70" r="6" fill="#f2b64f"/><path d="M30 90 Q80 74 130 90" stroke="#58b368" stroke-width="7" fill="none" stroke-linecap="round"/>',
  knight: '<path d="M56 90 L60 48 L80 36 L100 48 L104 90Z" fill="#8a93a8"/><path d="M62 48 Q80 34 98 48 L96 62 L64 62Z" fill="#c8d2e8"/><rect x="70" y="52" width="20" height="5" rx="2.5" fill="#35205e"/><path d="M80 36 L80 18" stroke="#f2b64f" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="14" r="6" fill="#ffd98a"/><rect x="108" y="52" width="18" height="26" rx="5" fill="#5b3486" stroke="#f2b64f" stroke-width="3"/><circle cx="117" cy="65" r="6" fill="#ffd98a"/>',
  archer: '<circle cx="66" cy="34" r="13" fill="#e8cfa0"/><path d="M54 30 Q66 14 80 28 L74 34 Q66 26 58 36Z" fill="#35205e"/><path d="M58 90 L64 52 L84 46 L92 90Z" fill="#5b3486"/><path d="M104 22 Q128 52 104 84" stroke="#f2b64f" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M104 22 L104 84 M66 54 L118 54" stroke="#eaf7ff" stroke-width="3"/><path d="M118 54 L108 48 L108 60Z" fill="#ffd98a"/>',
  comet: '<circle cx="106" cy="30" r="15" fill="#ffd98a"/><path d="M96 40 L34 84 L52 84 L88 52 M88 26 L28 58 L46 62 L92 40 M104 44 L58 92 L72 90 L104 56" fill="#b07fe8" opacity=".85"/><path d="M106 18 L110 28 L120 30 L112 37 L115 47 L106 41 L97 47 L100 37 L92 30 L102 28Z" fill="#fff3d0"/>',
  dawn: '<circle cx="80" cy="66" r="24" fill="#ffd98a"/><path d="M80 26 L80 38 M44 40 L52 50 M116 40 L108 50 M28 66 L42 66 M118 66 L132 66" stroke="#f2b64f" stroke-width="6" stroke-linecap="round"/><path d="M14 90 Q48 76 80 86 Q112 76 146 90 L146 96 L14 96Z" fill="#35205e"/>',
};

export function cardArt(cardId) {
  const card = CARDS[cardId];
  const [light, mid, deep] = ELEMENTS[card.el].sky;
  const uid = cardId + Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/>
    </linearGradient></defs>
    <rect width="160" height="96" fill="url(#g${uid})"/>
    <circle cx="132" cy="18" r="11" fill="rgba(255,247,232,.85)"/>
    <path d="M0 78 L34 52 L62 72 L96 48 L126 70 L160 54 L160 96 L0 96Z" fill="rgba(10,26,30,.34)"/>
    <path d="M0 88 Q40 76 80 86 Q120 76 160 88 L160 96 L0 96Z" fill="rgba(10,26,30,.5)"/>
    ${SHAPES[card.art] || SHAPES.sprite}
  </svg>`;
}

export function shuffled(ids, rng = Math.random) {
  const deck = [...ids];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
