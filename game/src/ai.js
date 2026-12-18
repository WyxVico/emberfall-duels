// ai.js — Captain Mara. She reads the board like a player: lethal first,
// removal for real threats, creatures into the lanes that matter, favourable
// trades, and Resonance when two of an element sit in her hand. One action
// per call, so the table can animate her turn step by step.

import { CARDS } from "./cards.js";
import { canAfford, effectiveCost, guardLane } from "./state.js";

function creatureValue(c) {
  if (!c) return 0;
  let v = c.atk * 1.15 + c.hp;
  if (c.keys.includes("Guard")) v += 2;
  if (c.keys.includes("Shield") && c.shieldUp) v += 1.6;
  if (c.keys.includes("Grow")) v += 1.8;
  if (c.keys.includes("Swift")) v += 0.8;
  if (c.keys.includes("Drain")) v += 1.2;
  if (c.keys.includes("Splash")) v += 1;
  if (c.keys.includes("Thorns")) v += 0.8;
  if (c.frozen) v -= 1.5;
  return v;
}

function handValue(cardId) {
  const c = CARDS[cardId];
  if (c.kind === "spell") return c.cost * 1.7;
  return creatureValue({ atk: c.atk, hp: c.hp, keys: c.keys || [], shieldUp: (c.keys || []).includes("Shield") });
}

// The lane Mara wants a new creature in: block the biggest ready threat,
// else take an open lane for face damage, else develop anywhere free.
function bestLane(state, card) {
  const free = [0, 1, 2].filter((l) => !state.enemy.lanes[l]);
  if (!free.length) return -1;
  let best = free[0], bestScore = -Infinity;
  for (const lane of free) {
    const opposite = state.player.lanes[lane];
    let score = 0;
    if (!opposite) score += 3 + card.atk * 0.4;                 // open lane = hero damage
    else {
      score += creatureValue(opposite) * 0.55;                  // contest a threat
      if (card.atk >= opposite.hp) score += 2.2;                // can trade up next round
      if (opposite.ready && opposite.atk >= 4) score += 2.6;    // block the big swing
      if ((card.keys || []).includes("Guard")) score += opposite.atk * 0.5;
    }
    if (lane === 1) score += 0.35;                              // centre splashes both ways
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

function spellAction(state, handIndex) {
  const held = state.enemy.hand[handIndex];
  const card = CARDS[held.cardId];
  const playerCreatures = state.player.lanes
    .map((c, lane) => ({ c, lane })).filter((x) => x.c)
    .sort((a, b) => creatureValue(b.c) - creatureValue(a.c));
  const biggest = playerCreatures[0];

  switch (held.cardId) {
    case "flame_lance":
    case "starfall": {
      const dmg = held.cardId === "flame_lance" ? 3 : 4;
      if (state.player.hp <= dmg) return { kind: "spell", handIndex, target: { type: "hero", side: "player" } };
      if (biggest && biggest.c.hp <= dmg && creatureValue(biggest.c) >= 6.5 && !biggest.c.shieldUp) {
        return { kind: "spell", handIndex, target: { type: "creature", side: "player", lane: biggest.lane } };
      }
      return null;
    }
    case "stillwater":
    case "root_snare": {
      const ready = playerCreatures.find((x) => x.c.ready && x.c.atk >= 4);
      const killable = playerCreatures.find((x) => x.c.hp <= (held.cardId === "root_snare" ? 2 : 1) && creatureValue(x.c) >= 5);
      const pick = ready || killable;
      return pick ? { kind: "spell", handIndex, target: { type: "creature", side: "player", lane: pick.lane } } : null;
    }
    case "riptide": {
      const kills = playerCreatures.filter((x) => x.c.hp <= 2 && !x.c.shieldUp).length;
      if (playerCreatures.length >= 2 && (kills >= 1 || playerCreatures.length === 3)) {
        return { kind: "spell", handIndex, target: null };
      }
      return null;
    }
    case "forge_heart": {
      const mine = state.enemy.lanes.map((c, lane) => ({ c, lane })).filter((x) => x.c)
        .sort((a, b) => creatureValue(b.c) - creatureValue(a.c))[0];
      if (mine && (mine.c.ready || state.player.hp <= mine.c.atk + 2)) {
        return { kind: "spell", handIndex, target: { type: "creature", side: "enemy", lane: mine.lane } };
      }
      return null;
    }
    case "pollen_burst":
      return state.enemy.hp <= state.enemy.maxHp - 3 || state.enemy.hand.length <= 2
        ? { kind: "spell", handIndex, target: null } : null;
    case "second_dawn":
      return state.enemy.hand.length <= 3 ? { kind: "spell", handIndex, target: null } : null;
    default:
      return null;
  }
}

function attackAction(state) {
  const guard = guardLane(state, "player");
  const ready = state.enemy.lanes.map((c, lane) => ({ c, lane })).filter((x) => x.c && x.c.ready);
  if (!ready.length) return null;

  // Lethal: every ready creature swings.
  const faceDamage = ready.reduce((sum, x) => sum + (state.player.lanes[x.lane] || guard >= 0 ? 0 : x.c.atk), 0);
  const anySwing = ready[0];

  // Score each possible attack; take the best if it is not a blunder.
  let best = null, bestScore = -Infinity;
  for (const { c: attacker, lane } of ready) {
    let defender = state.player.lanes[lane];
    let targetLane = lane;
    if (!defender && guard >= 0) { defender = state.player.lanes[guard]; targetLane = guard; }
    let score;
    if (!defender) {
      score = 4 + attacker.atk * 1.3;                            // face damage is king
      if (faceDamage >= state.player.hp) score += 100;
    } else {
      const kills = !defender.shieldUp && attacker.atk >= defender.hp;
      const dies = defender.atk + (defender.keys.includes("Thorns") ? 1 : 0) >= attacker.hp && !attacker.shieldUp;
      score = (kills ? creatureValue(defender) : attacker.atk * 0.5)
            - (dies ? creatureValue(attacker) * 0.9 : defender.atk * 0.35);
      if (defender.keys.includes("Guard")) score += 1.4;         // opening the hero matters
      if (defender.ready && defender.atk >= 5) score += 1.2;     // stop the big swing
      if (attacker.keys.includes("Drain")) score += 1;
      void targetLane;
    }
    if (score > bestScore) { bestScore = score; best = { kind: "attack", lane }; }
  }
  // Mara holds a creature back rather than feeding it to a wall for nothing,
  // unless the round is late and she needs the damage race.
  if (bestScore < -1.5 && state.round < 9) return null;
  return best || { kind: "attack", lane: anySwing.lane };
}

export function maraNextAction(state) {
  if (state.winner || state.turn !== "enemy") return { kind: "end" };
  const hand = state.enemy.hand;

  // 1. Lethal / premium removal spells.
  for (let i = 0; i < hand.length; i++) {
    if (CARDS[hand[i].cardId].kind === "spell" && canAfford(state, "enemy", i)) {
      const action = spellAction(state, i);
      if (action && (action.target?.type === "hero" || hand[i].cardId === "riptide")) return action;
    }
  }

  // 2. Develop the best affordable creature, preferring a Resonance pair:
  //    if two cards share an element and both fit, play the pricier first.
  const playable = hand.map((h, i) => ({ h, i, card: CARDS[h.cardId] }))
    .filter((x) => x.card.kind === "creature" && canAfford(state, "enemy", x.i))
    .filter(() => state.enemy.lanes.some((l) => !l));
  if (playable.length) {
    playable.sort((a, b) => {
      const pairA = hand.some((h, j) => j !== a.i && CARDS[h.cardId].el === a.card.el) ? 1.2 : 0;
      const pairB = hand.some((h, j) => j !== b.i && CARDS[h.cardId].el === b.card.el) ? 1.2 : 0;
      return (handValue(b.h.cardId) + pairB - effectiveCost(state, "enemy", b.h.cardId) * 0.35)
           - (handValue(a.h.cardId) + pairA - effectiveCost(state, "enemy", a.h.cardId) * 0.35);
    });
    const pick = playable[0];
    // Hold a lone expensive creature for a better lane only very early.
    const lane = bestLane(state, pick.card);
    if (lane >= 0) return { kind: "play", handIndex: pick.i, lane };
  }

  // 3. Other worthwhile spells (removal, buffs, draw, heal).
  for (let i = 0; i < hand.length; i++) {
    if (CARDS[hand[i].cardId].kind === "spell" && canAfford(state, "enemy", i)) {
      const action = spellAction(state, i);
      if (action) return action;
    }
  }

  // 4. Attack with anything that trades well or goes face.
  const attack = attackAction(state);
  if (attack) return attack;

  // 5. Spend leftover energy on any spell that does something, then end.
  for (let i = 0; i < hand.length; i++) {
    const card = CARDS[hand[i].cardId];
    if (card.kind === "spell" && card.target === "none" && canAfford(state, "enemy", i)
        && state.enemy.energy >= card.cost && state.round >= 4) {
      return { kind: "spell", handIndex: i, target: null };
    }
  }
  return { kind: "end" };
}
