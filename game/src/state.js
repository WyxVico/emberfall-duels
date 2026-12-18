// state.js — Emberfall Duels rules: energy, Resonance, lanes, keywords,
// combat, spells, fatigue and the win/loss check. Pure state in, events out;
// rendering and sound live elsewhere and consume the event list.

import { CARDS, DECKS, MARA_DECK, shuffled } from "./cards.js";

let nextUid = 1;
const uid = () => nextUid++;

export const DIFFICULTIES = {
  casual:   { label: "Casual",   maraHp: 26, blurb: "Mara at 26 life, gentle hand" },
  standard: { label: "Standard", maraHp: 30, blurb: "Mara at 30 life, full deck" },
  expert:   { label: "Expert",   maraHp: 34, blurb: "Mara at 34 life, +1 energy" },
};

function makeSide(deckIds, hp, rng) {
  return {
    hp, maxHp: hp, energy: 0, maxEnergy: 0,
    deck: shuffled(deckIds, rng), hand: [], lanes: [null, null, null],
    playedElements: [], fatigue: 0,
  };
}

export function newGame(deckKey = "ember", difficulty = "standard", score = { you: 0, mara: 0 }, rng = Math.random) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.standard;
  const state = {
    deckKey, difficulty, round: 1, turn: "player", winner: null,
    player: makeSide(DECKS[deckKey].cards, 30, rng),
    enemy: makeSide(MARA_DECK, diff.maraHp, rng),
    selected: null, mulliganUsed: false, score,
    log: [], stats: { played: 0, damageDealt: 0, damageTaken: 0, kills: 0, lost: 0 },
  };
  drawCards(state, "player", 5, []);
  drawCards(state, "enemy", 5, []);
  beginTurn(state, "player", [], { opening: true });
  pushLog(state, `The duel begins. <b>${DECKS[deckKey].label}</b> against Captain Mara.`, "good");
  pushLog(state, "Play a creature into a lane, or save energy for Resonance.", "");
  return state;
}

export function pushLog(state, text, cls = "") {
  state.log.push({ text, cls });
  if (state.log.length > 40) state.log.shift();
}

export function other(side) { return side === "player" ? "enemy" : "player"; }
export function heroName(side) { return side === "player" ? "You" : "Captain Mara"; }

// Resonance: the second card of an element each turn costs 1 less.
export function effectiveCost(state, side, cardId) {
  const card = CARDS[cardId];
  const played = state[side].playedElements;
  const discount = played.includes(card.el) && !played.includes(card.el + ":spent") ? 1 : 0;
  return Math.max(0, card.cost - discount);
}
export function hasResonance(state, side, cardId) {
  return effectiveCost(state, side, cardId) < CARDS[cardId].cost;
}

export function drawCards(state, side, count, events) {
  const s = state[side];
  for (let i = 0; i < count; i++) {
    if (s.hand.length >= 7) { pushLog(state, `${heroName(side)}'s hand is full — a card burns away.`, "bad"); continue; }
    if (s.deck.length === 0) {
      s.fatigue += 1;
      damageHero(state, side, s.fatigue, events, "fatigue");
      pushLog(state, `${heroName(side)} is out of cards! Fatigue bites for <b>${s.fatigue}</b>.`, "bad");
      continue;
    }
    s.hand.push({ uid: uid(), cardId: s.deck.pop() });
    if (side === "player") events.push({ type: "sfx", name: "draw" });
  }
}

export function beginTurn(state, side, events, { opening = false } = {}) {
  const s = state[side];
  state.turn = side;
  state.selected = null;
  s.playedElements = [];
  const bonus = side === "enemy" && state.difficulty === "expert" ? 1 : 0;
  s.maxEnergy = Math.min(8, 2 + state.round + bonus);
  s.energy = s.maxEnergy;
  for (const creature of s.lanes) {
    if (!creature) continue;
    if (creature.frozen) {
      creature.frozen = false;
      creature.ready = false;
      pushLog(state, `<b>${CARDS[creature.cardId].name}</b> thaws, too stiff to attack.`, "");
    } else {
      creature.ready = true;
    }
    if (creature.keys.includes("Grow")) {
      creature.atk += 1; creature.hp += 1; creature.maxHp += 1;
      events.push({ type: "float", side, lane: s.lanes.indexOf(creature), text: "+1/+1", cls: "info" });
    }
  }
  if (!opening) drawCards(state, side, 1, events);
  if (side === "enemy" && state.round === 1 && !opening) drawCards(state, side, 1, events); // second-player card
}

export function endTurn(state, events) {
  if (state.winner) return;
  const next = other(state.turn);
  if (next === "player") state.round += 1;
  beginTurn(state, next, events);
  pushLog(state, next === "player" ? `<b>Round ${state.round} — your turn.</b>` : "Captain Mara takes the table…", next === "player" ? "good" : "");
  events.push({ type: "sfx", name: "turn" });
}

function spendAndTrack(state, side, cardId) {
  const s = state[side];
  const cost = effectiveCost(state, side, cardId);
  s.energy -= cost;
  const el = CARDS[cardId].el;
  if (s.playedElements.includes(el) && !s.playedElements.includes(el + ":spent")) {
    s.playedElements.push(el + ":spent");
    return { cost, resonance: true };
  }
  if (!s.playedElements.includes(el)) s.playedElements.push(el);
  return { cost, resonance: false };
}

export function canAfford(state, side, handIndex) {
  const held = state[side].hand[handIndex];
  return held && effectiveCost(state, side, held.cardId) <= state[side].energy;
}

export function playCreature(state, side, handIndex, lane, events) {
  const s = state[side];
  const held = s.hand[handIndex];
  if (!held || s.lanes[lane] || !canAfford(state, side, handIndex)) return false;
  const card = CARDS[held.cardId];
  if (card.kind !== "creature") return false;
  const { resonance } = spendAndTrack(state, side, held.cardId);
  s.hand.splice(handIndex, 1);
  const creature = {
    uid: uid(), cardId: held.cardId, atk: card.atk, hp: card.hp, maxHp: card.hp,
    keys: [...(card.keys || [])], ready: (card.keys || []).includes("Swift"),
    frozen: false, shieldUp: (card.keys || []).includes("Shield"),
  };
  s.lanes[lane] = creature;
  if (side === "player") state.stats.played += 1;
  pushLog(state, `${heroName(side)} play${side === "player" ? "" : "s"} <b>${card.name}</b> (${card.atk}/${card.hp})${resonance ? " — <b>Resonance!</b>" : ""}.`, side === "player" ? "good" : "bad");
  events.push({ type: "sfx", name: "play" }, { type: "dealt", side, lane });
  if (creature.keys.includes("Draw")) drawCards(state, side, 1, events);
  if (creature.keys.includes("Mend")) healHero(state, side, card.el === "tide" ? 3 : 2, events);
  state.selected = null;
  return true;
}

export function spellTargets(state, side, cardId) {
  const card = CARDS[cardId];
  const foe = other(side);
  const targets = [];
  if (card.target === "enemy" || card.target === "enemy-creature") {
    state[foe].lanes.forEach((c, lane) => { if (c) targets.push({ type: "creature", side: foe, lane }); });
    if (card.target === "enemy") targets.push({ type: "hero", side: foe });
  }
  if (card.target === "friendly") {
    state[side].lanes.forEach((c, lane) => { if (c) targets.push({ type: "creature", side, lane }); });
  }
  return targets;
}

export function castSpell(state, side, handIndex, target, events) {
  const s = state[side];
  const held = s.hand[handIndex];
  if (!held || !canAfford(state, side, handIndex)) return false;
  const card = CARDS[held.cardId];
  if (card.kind !== "spell") return false;
  if (card.target !== "none" && !target) return false;
  const { resonance } = spendAndTrack(state, side, held.cardId);
  s.hand.splice(handIndex, 1);
  if (side === "player") state.stats.played += 1;
  pushLog(state, `${heroName(side)} cast${side === "player" ? "" : "s"} <b>${card.name}</b>${resonance ? " — <b>Resonance!</b>" : ""}.`, side === "player" ? "good" : "bad");
  events.push({ type: "sfx", name: "spell" });

  const foe = other(side);
  const hitTarget = (amount) => {
    if (!target) return;
    if (target.type === "hero") damageHero(state, target.side, amount, events, side);
    else damageCreature(state, target.side, target.lane, amount, events, side);
  };
  switch (held.cardId) {
    case "flame_lance": hitTarget(3); break;
    case "starfall": hitTarget(4); break;
    case "stillwater":
      hitTarget(1);
      if (target && state[target.side].lanes[target.lane]) freezeCreature(state, target.side, target.lane, events);
      break;
    case "root_snare":
      hitTarget(2);
      if (target && state[target.side].lanes[target.lane]) freezeCreature(state, target.side, target.lane, events);
      break;
    case "riptide":
      state[foe].lanes.forEach((c, lane) => { if (c) damageCreature(state, foe, lane, 2, events, side); });
      break;
    case "forge_heart": {
      const c = target && state[target.side].lanes[target.lane];
      if (c) {
        c.atk += 2; c.hp += 2; c.maxHp += 2;
        if (!c.keys.includes("Swift")) c.keys.push("Swift");
        c.ready = true;
        events.push({ type: "float", side: target.side, lane: target.lane, text: "+2/+2", cls: "heal" });
      }
      break;
    }
    case "pollen_burst": healHero(state, side, 4, events); drawCards(state, side, 1, events); break;
    case "second_dawn": drawCards(state, side, 2, events); healHero(state, side, 2, events); break;
    default: break;
  }
  sweepDeaths(state, events);
  state.selected = null;
  return true;
}

export function freezeCreature(state, side, lane, events) {
  const c = state[side].lanes[lane];
  if (!c) return;
  c.frozen = true;
  c.ready = false;
  pushLog(state, `<b>${CARDS[c.cardId].name}</b> is <b>Frozen</b>.`, "");
  events.push({ type: "sfx", name: "freeze" }, { type: "float", side, lane, text: "FROZEN", cls: "info" });
}

export function damageCreature(state, side, lane, amount, events, sourceSide = null) {
  const c = state[side].lanes[lane];
  if (!c || amount <= 0) return 0;
  if (c.shieldUp) {
    c.shieldUp = false;
    pushLog(state, `<b>${CARDS[c.cardId].name}</b>'s Shield eats the hit.`, "");
    events.push({ type: "float", side, lane, text: "SHIELD", cls: "info" }, { type: "sfx", name: "hit" });
    return 0;
  }
  const dealt = Math.min(amount, c.hp);
  c.hp -= amount;
  events.push({ type: "float", side, lane, text: `-${amount}`, cls: "dmg" }, { type: "shake", side, lane }, { type: "sfx", name: "hit" });
  return dealt;
}

export function damageHero(state, side, amount, events, sourceSide = null) {
  if (amount <= 0 || state.winner) return 0;
  const s = state[side];
  const dealt = Math.min(amount, s.hp);
  s.hp = Math.max(0, s.hp - amount);
  if (sourceSide === "player" && side === "enemy") state.stats.damageDealt += dealt;
  if (side === "player") state.stats.damageTaken += dealt;
  events.push({ type: "float", side, lane: null, text: `-${amount}`, cls: "dmg" }, { type: "sfx", name: "hit" });
  if (s.hp <= 0) finishGame(state, other(side), events);
  return dealt;
}

export function healHero(state, side, amount, events) {
  const s = state[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  if (healed <= 0) return;
  s.hp += healed;
  pushLog(state, `${heroName(side)} heal${side === "player" ? "" : "s"} <b>${healed}</b> life.`, side === "player" ? "good" : "bad");
  events.push({ type: "float", side, lane: null, text: `+${healed}`, cls: "heal" }, { type: "sfx", name: "heal" });
}

export function guardLane(state, side) {
  return state[side].lanes.findIndex((c) => c && c.keys.includes("Guard"));
}

// A ready creature strikes the creature opposite it; if that lane is open it
// strikes the hero — unless a Guard stands anywhere, who steps in instead.
export function attack(state, side, lane, events) {
  const s = state[side];
  const foe = other(side);
  const attacker = s.lanes[lane];
  if (!attacker || !attacker.ready || state.winner) return false;
  attacker.ready = false;
  events.push({ type: "lunge", side, lane }, { type: "sfx", name: "attack" });

  let targetLane = lane;
  let defender = state[foe].lanes[lane];
  if (!defender) {
    const g = guardLane(state, foe);
    if (g >= 0) { targetLane = g; defender = state[foe].lanes[g]; }
  }

  if (defender) {
    pushLog(state, `<b>${CARDS[attacker.cardId].name}</b> attacks <b>${CARDS[defender.cardId].name}</b>.`, side === "player" ? "good" : "bad");
    const dealt = damageCreature(state, foe, targetLane, attacker.atk, events, side);
    if (attacker.keys.includes("Drain") && dealt > 0) healHero(state, side, dealt, events);
    if (attacker.keys.includes("Splash")) {
      [targetLane - 1, targetLane + 1].forEach((adj) => {
        if (adj >= 0 && adj < 3 && state[foe].lanes[adj]) damageCreature(state, foe, adj, 1, events, side);
      });
    }
    // The defender strikes back, and Thorns bite on top.
    if (defender.hp > 0 || true) damageCreature(state, side, lane, defender.atk, events, foe);
    if (defender.keys.includes("Thorns")) damageCreature(state, side, lane, 1, events, foe);
  } else {
    pushLog(state, `<b>${CARDS[attacker.cardId].name}</b> strikes ${foe === "player" ? "you" : "Captain Mara"} for <b>${attacker.atk}</b>!`, side === "player" ? "good" : "bad");
    const dealt = damageHero(state, foe, attacker.atk, events, side);
    if (attacker.keys.includes("Drain") && dealt > 0) healHero(state, side, dealt, events);
    if (attacker.keys.includes("Splash")) {
      [lane - 1, lane + 1].forEach((adj) => {
        if (adj >= 0 && adj < 3 && state[foe].lanes[adj]) damageCreature(state, foe, adj, 1, events, side);
      });
    }
  }
  sweepDeaths(state, events);
  return true;
}

export function sweepDeaths(state, events) {
  for (const side of ["player", "enemy"]) {
    state[side].lanes.forEach((c, lane) => {
      if (c && c.hp <= 0) {
        pushLog(state, `<b>${CARDS[c.cardId].name}</b> falls.`, side === "enemy" ? "good" : "bad");
        if (side === "enemy") state.stats.kills += 1; else state.stats.lost += 1;
        events.push({ type: "death", side, lane }, { type: "sfx", name: "death" });
        state[side].lanes[lane] = null;
      }
    });
  }
}

export function finishGame(state, winner, events) {
  if (state.winner) return;
  state.winner = winner;
  state.turn = "over";
  if (winner === "player") state.score.you += 1; else state.score.mara += 1;
  pushLog(state, winner === "player" ? "<b>Captain Mara's lantern goes out. Victory!</b>" : "<b>Your lantern gutters and dies…</b>", winner === "player" ? "good" : "bad");
  events.push({ type: "sfx", name: winner === "player" ? "win" : "lose" });
}

// What Mara telegraphs: readable pressure the player can counter.
export function intentText(state) {
  if (state.winner) return state.winner === "player" ? "Mara tips her hat to you." : "Mara smiles over the wreckage.";
  const readyDamage = state.enemy.lanes.reduce((sum, c) => sum + (c && c.ready ? c.atk : 0), 0);
  const openLanes = state.player.lanes.filter((c) => !c).length;
  const guardUp = guardLane(state, "player") >= 0;
  if (readyDamage >= state.player.hp && !guardUp) return `Mara can strike for ${readyDamage} — lethal is on the table!`;
  if (readyDamage >= 6) return `Mara's lanes threaten ${readyDamage} damage. Guard or trade!`;
  const hand = state.enemy.hand.map((h) => CARDS[h.cardId]);
  if (hand.some((c) => c.kind === "spell" && (c.target === "enemy" || c.target === "enemy-creature"))) {
    return "Mara is fingering a spell card… expect removal.";
  }
  if (hand.some((c) => c.kind === "creature" && c.cost >= 5) && openLanes > 0) {
    return "Something heavy is coming to an open lane.";
  }
  if (state.enemy.hp <= 10) return "Mara is bleeding light — press the open lane!";
  if (state.player.hp <= 10) return "Mara smells the finish. Heal or block, quickly.";
  return "Mara is studying your lanes…";
}

export function readyAttackers(state, side) {
  return state[side].lanes.map((c, lane) => (c && c.ready ? lane : -1)).filter((l) => l >= 0);
}
