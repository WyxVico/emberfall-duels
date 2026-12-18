// main.js — Emberfall Duels wiring: input (mouse, touch, keyboard), the
// animated turn loop against Captain Mara, effects, and deterministic
// screenshot states (?shot=title|play|win|loss) of the real game.

import { CARDS } from "./cards.js";
import {
  attack, canAfford, castSpell, drawCards, endTurn, newGame, playCreature,
  pushLog, spellTargets,
} from "./state.js";
import { maraNextAction } from "./ai.js";
import { renderEnd, renderMulligan, renderTable, renderTitle, targetsForSelection } from "./render.js";
import { isMuted, setMuted, sfx, startMusic } from "./audio.js";

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let deckKey = "ember";
let difficulty = "standard";
let score = { you: 0, mara: 0 };
let state = null;
let busy = false; // true while Mara's turn animates
let dealtMark = null;

// ---------- ambient embers ----------
function seedEmbers() {
  const layer = $("embers");
  for (let i = 0; i < 26; i++) {
    const ember = document.createElement("i");
    const size = 4 + Math.random() * 9;
    ember.style.width = ember.style.height = `${size}px`;
    ember.style.left = `${Math.random() * 100}%`;
    ember.style.animationDuration = `${7 + Math.random() * 9}s`;
    ember.style.animationDelay = `${-Math.random() * 12}s`;
    layer.appendChild(ember);
  }
}

// ---------- effects from rule events ----------
function slotCenter(side, lane) {
  const el = lane === null
    ? $(side === "player" ? "player-hero" : "enemy-hero")
    : document.querySelector(`[data-slot="${side}-${lane}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const app = $("app").getBoundingClientRect();
  return { x: rect.left - app.left + rect.width / 2, y: rect.top - app.top + rect.height / 2 };
}

function floatText(side, lane, text, cls) {
  const pos = slotCenter(side, lane);
  if (!pos) return;
  const el = document.createElement("div");
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y}px`;
  $("fx-layer").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function confetti() {
  const colors = ["#f2b64f", "#e85d2a", "#2a9fd8", "#58b368", "#b07fe8", "#ffd98a"];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${2.2 + Math.random() * 2.2}s`;
    piece.style.animationDelay = `${Math.random() * 0.7}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    $("fx-layer").appendChild(piece);
    setTimeout(() => piece.remove(), 5200);
  }
}

let toastTimer = null;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2100);
}

function playEvents(events) {
  for (const event of events) {
    if (event.type === "sfx") sfx[event.name]?.();
    else if (event.type === "float") floatText(event.side, event.lane, event.text, event.cls);
    else if (event.type === "lunge" || event.type === "shake") {
      const card = document.querySelector(`[data-slot="${event.side}-${event.lane}"] .card`);
      if (card) {
        const cls = event.type === "shake" ? "shake" : (event.side === "player" ? "lunge-up" : "lunge-down");
        card.classList.remove(cls);
        void card.offsetWidth;
        card.classList.add(cls);
      }
    } else if (event.type === "dealt") {
      dealtMark = { side: event.side, lane: event.lane };
    }
  }
}

// ---------- rendering ----------
function hintText() {
  if (!state) return "";
  if (state.winner) return state.winner === "player" ? "The harbour lanterns are yours." : "Shuffle up and take it back.";
  if (state.turn !== "player") return "Mara is playing… watch her lanes.";
  if (state.selected !== null) {
    const card = CARDS[state.player.hand[state.selected].cardId];
    if (card.kind === "creature") return `Play ${card.name} into a glowing lane (Q / W / E), or press Esc.`;
    if (card.target === "none") return `Click ${card.name} again to cast it, or press Esc.`;
    return `Choose a target for ${card.name} — glowing cards and Mara herself.`;
  }
  const ready = state.player.lanes.some((c) => c && c.ready);
  if (ready) return "Glowing creatures can attack — click one. Then play cards, then End Turn.";
  return "Pick a glowing card (1–7), then a lane. Second of an element costs 1 less.";
}

function render() {
  if (!state) return;
  const selectedCard = state.selected !== null ? CARDS[state.player.hand[state.selected]?.cardId] : null;
  renderTable(state, {
    selected: state.selected,
    selectedKind: selectedCard?.kind,
    targets: targetsForSelection(state),
    dealt: dealtMark,
    hint: hintText(),
  });
  dealtMark = null;
}

function afterAction(events) {
  render();
  playEvents(events);
  if (state.winner) {
    setTimeout(() => {
      renderEnd(state);
      $("end-screen").hidden = false;
      if (state.winner === "player") confetti();
    }, 900);
  }
}

// ---------- player actions ----------
function selectHand(index) {
  if (busy || !state || state.turn !== "player" || state.winner) return;
  const held = state.player.hand[index];
  if (!held) return;
  const card = CARDS[held.cardId];
  if (!canAfford(state, "player", index)) {
    sfx.error();
    toast(`Not enough energy for ${card.name} yet.`);
    return;
  }
  if (state.selected === index && card.kind === "spell" && card.target === "none") {
    const events = [];
    castSpell(state, "player", index, null, events);
    afterAction(events);
    return;
  }
  if (card.kind === "creature" && !state.player.lanes.some((l) => !l)) {
    sfx.error();
    toast("All three lanes are full — attack to make room.");
    return;
  }
  if (card.kind === "spell" && card.target !== "none" && spellTargets(state, "player", held.cardId).length === 0) {
    sfx.error();
    toast(`${card.name} has no target right now.`);
    return;
  }
  state.selected = state.selected === index ? null : index;
  sfx.click();
  render();
}

function clickLane(side, lane) {
  if (busy || !state || state.turn !== "player" || state.winner) return;
  // Casting at a creature?
  if (state.selected !== null) {
    const held = state.player.hand[state.selected];
    const card = CARDS[held.cardId];
    if (card.kind === "creature" && side === "player") {
      if (state.player.lanes[lane]) { sfx.error(); toast("That lane is occupied."); return; }
      const events = [];
      playCreature(state, "player", state.selected, lane, events);
      afterAction(events);
      return;
    }
    if (card.kind === "spell") {
      const target = { type: "creature", side, lane };
      if (spellTargets(state, "player", held.cardId).some((t) => t.type === "creature" && t.side === side && t.lane === lane)) {
        const events = [];
        castSpell(state, "player", state.selected, target, events);
        afterAction(events);
        return;
      }
    }
  }
  // Attacking with a ready creature?
  if (side === "player") {
    const creature = state.player.lanes[lane];
    if (creature && creature.ready) {
      const events = [];
      attack(state, "player", lane, events);
      afterAction(events);
    } else if (creature && creature.frozen) {
      toast(`${CARDS[creature.cardId].name} is Frozen this round.`);
      sfx.error();
    } else if (creature) {
      toast(`${CARDS[creature.cardId].name} is still gathering itself — ready next round.`);
      sfx.error();
    }
  }
}

async function runMaraTurn() {
  busy = true;
  render();
  await sleep(750);
  let guard = 0;
  while (!state.winner && state.turn === "enemy" && guard++ < 24) {
    const action = maraNextAction(state);
    if (action.kind === "end") break;
    const events = [];
    if (action.kind === "play") playCreature(state, "enemy", action.handIndex, action.lane, events);
    else if (action.kind === "spell") castSpell(state, "enemy", action.handIndex, action.target, events);
    else if (action.kind === "attack") attack(state, "enemy", action.lane, events);
    afterAction(events);
    await sleep(action.kind === "attack" ? 820 : 680);
  }
  if (!state.winner) {
    const events = [];
    endTurn(state, events);
    afterAction(events);
    toast(`Round ${state.round} — your turn`);
  }
  busy = false;
  render();
}

function playerEndTurn() {
  if (busy || !state || state.turn !== "player" || state.winner) return;
  state.selected = null;
  const events = [];
  endTurn(state, events);
  afterAction(events);
  runMaraTurn();
}

// ---------- game flow ----------
function startDuel({ mulligan = true } = {}) {
  state = newGame(deckKey, difficulty, score);
  $("title-screen").hidden = true;
  $("end-screen").hidden = true;
  render();
  if (mulligan) {
    renderMulligan(state);
    $("mulligan").hidden = false;
  } else {
    $("mulligan").hidden = true;
  }
  startMusic();
}

function showTitle() {
  $("end-screen").hidden = true;
  $("mulligan").hidden = true;
  renderTitle(deckKey, difficulty);
  $("title-screen").hidden = false;
}

// ---------- deterministic screenshot states (real game, seeded board) ----------
function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shotGame(kind) {
  deckKey = "ember";
  difficulty = "standard";
  score = { you: 1, mara: 1 };
  state = newGame(deckKey, difficulty, score, seededRng(20261218));
  $("title-screen").hidden = true;
  $("mulligan").hidden = true;

  const put = (side, lane, cardId, { atk = null, hp = null, ready = false, frozen = false, shieldUp = null } = {}) => {
    const card = CARDS[cardId];
    state[side].lanes[lane] = {
      uid: 9000 + lane + (side === "enemy" ? 100 : 0), cardId,
      atk: atk ?? card.atk, hp: hp ?? card.hp, maxHp: card.hp,
      keys: [...(card.keys || [])], ready, frozen,
      shieldUp: shieldUp ?? (card.keys || []).includes("Shield"),
    };
  };

  // A rich mid-duel: both heroes hurt, five creatures down, hands full.
  state.round = 5;
  state.player.hp = 24; state.enemy.hp = 17;
  state.player.energy = 5; state.player.maxEnergy = 7;
  state.player.playedElements = ["ember"];
  state.player.hand = ["ash_phoenix", "flame_lance", "cinder_fox", "second_dawn", "lantern_knight"]
    .map((cardId, i) => ({ uid: 8000 + i, cardId }));
  state.enemy.hand = ["starfall", "magma_golem", "stillwater", "comet_archer"]
    .map((cardId, i) => ({ uid: 8100 + i, cardId }));
  state.player.deck = state.player.deck.slice(0, 13);
  state.enemy.deck = state.enemy.deck.slice(0, 12);
  put("enemy", 0, "magma_golem", { hp: 5 });
  put("enemy", 1, "wave_serpent", { hp: 3 });
  put("enemy", 2, "pearl_oracle", { frozen: true });
  put("player", 0, "elder_stag", { atk: 5, hp: 7, ready: true });
  put("player", 1, "lantern_knight", { hp: 4, ready: true });
  state.log = [
    { text: "Captain Mara plays <b>Magma Golem</b> (5/7) in the West Lane.", cls: "bad" },
    { text: "<b>Elder Stag</b> grows to 5/7 and is ready to strike.", cls: "good" },
    { text: "You cast <b>Flame Lance</b> — <b>Resonance!</b> Wave Serpent takes 3.", cls: "good" },
    { text: "<b>Pearl Oracle</b> is <b>Frozen</b> by Stillwater.", cls: "" },
    { text: "<b>Round 5 — your turn.</b> East Lane is open: a Swift fox would hit Mara herself.", cls: "good" },
  ];
  state.stats = { played: 9, damageDealt: 13, damageTaken: 6, kills: 3, lost: 2 };
  state.selected = 2; // Cinder Fox picked, East Lane glowing
  render();

  if (kind === "win" || kind === "loss") {
    state.selected = null;
    state.winner = kind === "win" ? "player" : "enemy";
    state.turn = "over";
    if (kind === "win") { state.enemy.hp = 0; state.player.hp = 14; score = { you: 2, mara: 1 }; }
    else { state.player.hp = 0; state.enemy.hp = 9; score = { you: 1, mara: 2 }; }
    state.score = score;
    render();
    renderEnd(state);
    $("end-screen").hidden = false;
  }
}

// ---------- input wiring ----------
function wire() {
  document.addEventListener("click", (event) => {
    const handEl = event.target.closest("[data-hand]");
    if (handEl) { selectHand(Number(handEl.dataset.hand)); return; }
    const slotEl = event.target.closest("[data-slot]");
    if (slotEl) {
      const [side, lane] = slotEl.dataset.slot.split("-");
      clickLane(side, Number(lane));
      return;
    }
    if (event.target.closest("#enemy-hero") && state?.selected !== null) {
      const held = state.player.hand[state.selected];
      if (held && spellTargets(state, "player", held.cardId).some((t) => t.type === "hero")) {
        const events = [];
        castSpell(state, "player", state.selected, { type: "hero", side: "enemy" }, events);
        afterAction(events);
      }
      return;
    }
    const deckBtn = event.target.closest("[data-deck]");
    if (deckBtn) { deckKey = deckBtn.dataset.deck; sfx.click(); renderTitle(deckKey, difficulty); return; }
    const diffBtn = event.target.closest("[data-difficulty]");
    if (diffBtn) { difficulty = diffBtn.dataset.difficulty; sfx.click(); renderTitle(deckKey, difficulty); }
  });

  $("start-btn").addEventListener("click", () => { sfx.play(); startDuel(); });
  $("end-turn").addEventListener("click", playerEndTurn);
  $("mulligan-keep").addEventListener("click", () => {
    $("mulligan").hidden = true;
    pushLog(state, "You keep your opening hand.", "good");
    sfx.turn();
    render();
  });
  $("mulligan-redraw").addEventListener("click", () => {
    if (state.mulliganUsed) return;
    state.mulliganUsed = true;
    state.player.deck.push(...state.player.hand.map((h) => h.cardId));
    state.player.hand = [];
    // Reshuffle the returned cards in, then draw five fresh.
    for (let i = state.player.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.player.deck[i], state.player.deck[j]] = [state.player.deck[j], state.player.deck[i]];
    }
    const events = [];
    drawCards(state, "player", 5, events);
    $("mulligan").hidden = true;
    pushLog(state, "You shuffle back and draw a fresh hand.", "good");
    render();
    playEvents(events);
  });
  $("help-btn").addEventListener("click", () => { $("help").hidden = false; sfx.click(); });
  $("help-close").addEventListener("click", () => { $("help").hidden = true; });
  $("mute-btn").addEventListener("click", () => {
    const muted = setMuted(!isMuted());
    $("mute-btn").innerHTML = muted ? "✕" : "♬";
    toast(muted ? "Sound off" : "Sound on");
  });
  $("restart-btn").addEventListener("click", () => { if (state) { sfx.click(); startDuel({ mulligan: false }); } });
  $("rematch-btn").addEventListener("click", () => { sfx.play(); startDuel(); });
  $("change-deck-btn").addEventListener("click", showTitle);

  document.addEventListener("keydown", (event) => {
    if (event.key === "h" || event.key === "H") { $("help").hidden = !$("help").hidden; return; }
    if (event.key === "m" || event.key === "M") { $("mute-btn").click(); return; }
    if (!$("title-screen").hidden && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault(); sfx.play(); startDuel(); return;
    }
    if (!state || busy) return;
    if (event.key >= "1" && event.key <= "7") selectHand(Number(event.key) - 1);
    else if (["q", "w", "e"].includes(event.key.toLowerCase())) {
      clickLane("player", "qwe".indexOf(event.key.toLowerCase()));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!$("mulligan").hidden) $("mulligan-keep").click();
      else playerEndTurn();
    } else if (event.key === "Escape") {
      state.selected = null;
      $("help").hidden = true;
      render();
    } else if (event.key === "r" || event.key === "R") {
      startDuel({ mulligan: false });
    }
  });
}

// ---------- boot ----------
seedEmbers();
wire();
if (shot === "title") {
  state = newGame(deckKey, difficulty, score, seededRng(7));
  render();
  showTitle();
} else if (shot === "play" || shot === "win" || shot === "loss") {
  shotGame(shot);
} else {
  state = newGame(deckKey, difficulty, score, seededRng(7));
  render();
  showTitle();
}
