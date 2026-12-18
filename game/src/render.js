// render.js — draws the whole table from state: heroes, hands, lanes, log,
// energy, and the title / mulligan / end screens. No game rules live here.

import { CARDS, DECKS, ELEMENTS, cardArt } from "./cards.js";
import { DIFFICULTIES, effectiveCost, hasResonance, intentText, spellTargets } from "./state.js";

const $ = (id) => document.getElementById(id);
const LANE_NAMES = ["West Lane", "Centre Lane", "East Lane"];
const LANE_KEYS = ["Q", "W", "E"];

export function cardHTML(cardId, { cost = null, discounted = false, creature = null, extraClass = "" } = {}) {
  const card = CARDS[cardId];
  const el = ELEMENTS[card.el];
  const shownCost = cost === null ? card.cost : cost;
  const badges = [];
  if (creature) {
    if (creature.frozen) badges.push('<span class="badge frozen">FROZEN</span>');
    if (creature.shieldUp) badges.push('<span class="badge shield">SHIELD</span>');
    if (creature.ready) badges.push('<span class="badge ready">READY</span>');
    for (const key of creature.keys) {
      if (["Guard", "Thorns", "Grow", "Drain", "Splash"].includes(key)) {
        badges.push(`<span class="badge">${key.toUpperCase()}</span>`);
      }
    }
  }
  const atk = creature ? creature.atk : card.atk;
  const hp = creature ? creature.hp : card.hp;
  const hurt = creature && creature.hp < creature.maxHp;
  const stats = card.kind === "creature"
    ? `<span class="stat atk" title="Attack">⚔ ${atk}</span><span class="stat hp${hurt ? " hurt" : ""}" title="Health">♥ ${hp}</span>`
    : `<span class="stat spell">✦ SPELL</span><span class="stat spell">${el.label.toUpperCase()}</span>`;
  return `<article class="card ${card.el} ${extraClass}" data-card="${cardId}">
    <span class="cost${discounted ? " discounted" : ""}" title="Energy cost">${shownCost}</span>
    <span class="suit ${card.el}" title="${el.label}">${el.glyph}</span>
    <div class="art">${cardArt(cardId)}</div>
    <div class="name">${card.name}</div>
    <div class="kind">${el.label} ${card.kind}</div>
    <p class="text">${card.text}</p>
    ${badges.length ? `<div class="badges">${badges.join("")}</div>` : ""}
    <div class="stats">${stats}</div>
  </article>`;
}

function creatureSlot(state, side, lane, ui) {
  const creature = state[side].lanes[lane];
  if (!creature) {
    const playable = side === "player" && ui.selected !== null && ui.selectedKind === "creature" && state.turn === "player";
    return `<div class="slot empty${playable ? " playable" : ""}" data-slot="${side}-${lane}" ${playable ? `title="Play here (${LANE_KEYS[lane]})"` : ""}>${playable ? "＋" : "·"}</div>`;
  }
  const classes = ["board-card"];
  if (side === "player" && creature.ready && state.turn === "player" && !state.winner) classes.push("ready");
  if (!creature.ready && !creature.frozen) classes.push("sleeping");
  if (ui.targets?.some((t) => t.type === "creature" && t.side === side && t.lane === lane)) {
    classes.push(side === "enemy" ? "targetable" : "friendly-target");
  }
  if (ui.dealt?.side === side && ui.dealt?.lane === lane) classes.push("dealt");
  return `<div class="slot" data-slot="${side}-${lane}">${cardHTML(creature.cardId, { creature, extraClass: classes.join(" ") })}</div>`;
}

export function renderTable(state, ui = {}) {
  // Heroes and life totals.
  $("enemy-hp").textContent = state.enemy.hp;
  $("player-hp").textContent = state.player.hp;
  $("enemy-hp-fill").style.width = `${(state.enemy.hp / state.enemy.maxHp) * 100}%`;
  $("player-hp-fill").style.width = `${(state.player.hp / state.player.maxHp) * 100}%`;
  $("enemy-intent").textContent = intentText(state);
  $("deck-tag").textContent = DECKS[state.deckKey].tag;
  $("player-stats").innerHTML = `Damage dealt <b>${state.stats.damageDealt}</b> · creatures felled <b>${state.stats.kills}</b> · cards played <b>${state.stats.played}</b>`;
  $("round-num").textContent = state.round;
  $("score-line").textContent = `You ${state.score.you} · Mara ${state.score.mara}`;
  $("enemy-deck-count").textContent = `Deck ${state.enemy.deck.length}`;
  $("player-deck-count").textContent = `Deck ${state.player.deck.length}`;
  $("enemy-hero").classList.toggle("targetable", !!ui.targets?.some((t) => t.type === "hero" && t.side === "enemy"));

  // Energy gems.
  const gems = Array.from({ length: state.player.maxEnergy }, (_, i) =>
    `<span class="gem${i < state.player.energy ? " on" : ""}"></span>`).join("");
  $("energy-row").innerHTML = `${gems}<span class="energy-label">Energy <b>${state.player.energy}/${state.player.maxEnergy}</b></span>`;

  // Opponent hand: fanned card backs, count readable at a glance.
  const enemyCount = state.enemy.hand.length;
  $("enemy-hand").innerHTML = state.enemy.hand.map((_, i) => {
    const rot = (i - (enemyCount - 1) / 2) * 7;
    const lift = Math.abs(i - (enemyCount - 1) / 2) * 3;
    return `<div class="card-back" style="transform: rotate(${rot}deg) translateY(${lift}px)"></div>`;
  }).join("");
  $("enemy-hand-caption").textContent = `Mara's hand · ${enemyCount} card${enemyCount === 1 ? "" : "s"}`;

  // Lanes.
  $("lanes").innerHTML = [0, 1, 2].map((lane) => `
    <section class="lane" data-lane="${lane}">
      ${creatureSlot(state, "enemy", lane, ui)}
      <div class="lane-label"><b>${LANE_KEYS[lane]}</b> · ${LANE_NAMES[lane]}</div>
      ${creatureSlot(state, "player", lane, ui)}
    </section>`).join("");

  // Player hand: fan, playable glow, Resonance discount in green.
  const hand = state.player.hand;
  $("player-hand").innerHTML = hand.map((held, i) => {
    const card = CARDS[held.cardId];
    const cost = effectiveCost(state, "player", held.cardId);
    const playable = state.turn === "player" && !state.winner && cost <= state.player.energy
      && (card.kind === "spell" || state.player.lanes.some((l) => !l) || card.target !== undefined);
    const rot = (i - (hand.length - 1) / 2) * 4.5;
    const lift = Math.abs(i - (hand.length - 1) / 2) * 3;
    return `<div class="hand-card ${playable ? "playable" : "unplayable"}${ui.selected === i ? " selected" : ""}"
        data-hand="${i}" style="transform: rotate(${rot}deg) translateY(${lift}px); z-index:${ui.selected === i ? 9 : i + 1}"
        title="${card.name} — ${cost} energy">
      ${cardHTML(held.cardId, { cost, discounted: hasResonance(state, "player", held.cardId) })}
      <span class="hand-key">${i + 1}</span>
    </div>`;
  }).join("");

  // Log (latest at the bottom) and Resonance reminder.
  $("log").innerHTML = state.log.slice(-7).map((entry) => `<li class="${entry.cls}">${entry.text}</li>`).join("");
  const played = state.player.playedElements.filter((e) => !e.endsWith(":spent"));
  $("resonance-text").innerHTML = played.length
    ? `You played <b>${played.map((e) => ELEMENTS[e].label).join(", ")}</b> this turn — another of that element costs <b>1 less</b>.`
    : "Play two cards of one element in a turn: the second costs <b>1 less</b>.";

  // Turn controls.
  const myTurn = state.turn === "player" && !state.winner;
  $("end-turn").disabled = !myTurn;
  $("turn-banner").textContent = state.winner
    ? (state.winner === "player" ? "Victory!" : "Defeat")
    : myTurn ? "Your turn" : "Mara's turn…";
  if (ui.hint) $("hint-bar").textContent = ui.hint;
}

export function renderTitle(deckKey, difficulty) {
  const heroes = ["ash_phoenix", "wave_serpent", "ancient_oak", "lantern_knight", "cinder_fox"];
  $("title-cards").innerHTML = heroes.map((id, i) => {
    const rot = (i - 2) * 8;
    const lift = Math.abs(i - 2) * 12;
    return `<div style="transform: rotate(${rot}deg) translateY(${lift}px)">${cardHTML(id)}</div>`;
  }).join("");
  $("deck-choices").innerHTML = Object.entries(DECKS).map(([key, deck]) => `
    <button class="choice${key === deckKey ? " picked" : ""}" data-deck="${key}">
      <b>${deck.label}</b><span>${deck.blurb}</span>
    </button>`).join("");
  $("difficulty-choices").innerHTML = Object.entries(DIFFICULTIES).map(([key, diff]) => `
    <button class="choice${key === difficulty ? " picked" : ""}" data-difficulty="${key}">
      <b>${diff.label}</b><span>${diff.blurb}</span>
    </button>`).join("");
}

export function renderMulligan(state) {
  $("mulligan-cards").innerHTML = state.player.hand.map((held, i) => {
    const rot = (i - 2) * 5;
    return `<div style="transform: rotate(${rot}deg)">${cardHTML(held.cardId)}</div>`;
  }).join("");
}

export function renderEnd(state) {
  const won = state.winner === "player";
  const panel = document.querySelector(".end-panel");
  panel.classList.toggle("lost", !won);
  $("end-kicker").textContent = won ? "THE LANTERN FALLS" : "THE LANTERN GUTTERS";
  $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  const stars = won
    ? (state.player.hp >= 20 ? 3 : state.player.hp >= 10 ? 2 : 1)
    : 0;
  $("end-stars").innerHTML = [1, 2, 3].map((n) => `<span class="${n <= stars ? "" : "off"}">★</span>`).join("");
  $("end-text").textContent = won
    ? `Captain Mara's lantern goes out in round ${state.round}. She tips her hat: “Again, then — the tide always returns.”`
    : `Your lantern dies in round ${state.round} with Mara at ${state.enemy.hp} life. Shuffle up — read her intent, guard the open lane, and take it back.`;
  $("end-stats").innerHTML = [
    [state.round, "Rounds"],
    [state.stats.damageDealt, "Damage dealt"],
    [state.stats.kills, "Creatures felled"],
    [state.stats.played, "Cards played"],
    [`${state.score.you}–${state.score.mara}`, "Match score"],
  ].map(([value, label]) => `<div class="stat-box"><b>${value}</b><span>${label}</span></div>`).join("");
}

export function targetsForSelection(state) {
  if (state.selected === null) return null;
  const held = state.player.hand[state.selected];
  if (!held) return null;
  return spellTargets(state, "player", held.cardId);
}
