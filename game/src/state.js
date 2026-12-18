// state.js — game state, lane power, combos, and round resolution rules.
import { SUITS, SUIT_KEYS, buildDeck, shuffleDeck } from './deck.js';

export const LANES = [
  { key: 'dawn',   label: 'DAWN LANE',   icon: '🌅', hint: '◆ Ember home' },
  { key: 'market', label: 'MARKET LANE', icon: '🏮', hint: '♣ Leaf home' },
  { key: 'night',  label: 'NIGHT LANE',  icon: '🌙', hint: '☾ Moon home' },
];
export const MAX_ROUNDS = 8;
export const START_LIFE = 20;
export const HAND_SIZE = 7;
export const LANE_CAP = 3;
export const DAMAGE_CAP = 4;

// Lanterns available in a round: the purse grows as the night deepens.
export function energyForRound(round) {
  return Math.min(5 + round, 9);
}

// Trump rotates deterministically so both duelists can plan around it.
export function trumpForRound(round) {
  return SUIT_KEYS[(round - 1) % SUIT_KEYS.length];
}

// Fresh duel: shuffled decks, opening hands, round one, Moon trump.
export function createGame(random = Math.random) {
  const playerDeck = shuffleDeck(buildDeck(), random);
  const keeperDeck = shuffleDeck(buildDeck(), random);
  const state = {
    phase: 'title', // title | player | keeper | resolve | over
    round: 1,
    trump: trumpForRound(1),
    player: { life: START_LIFE, score: 0, hand: [], deck: playerDeck, energy: energyForRound(1), maxEnergy: energyForRound(1) },
    keeper: { life: START_LIFE, score: 0, hand: [], deck: keeperDeck, energy: Math.max(4, energyForRound(1) - 1), maxEnergy: Math.max(4, energyForRound(1) - 1) },
    lanes: LANES.map((lane) => ({ ...lane, player: [], keeper: [] })),
    discard: [],
    selected: -1,
    focusedLane: 1,
    intent: 'ember',
    message: 'Pick a card, then a lane. Trump cards gain +2 power.',
    lastResult: null,
    winner: null,
    paused: false,
  };
  drawUpTo(state.player, HAND_SIZE);
  drawUpTo(state.keeper, HAND_SIZE);
  return state;
}

// Draw until the hand is full or the deck runs dry (reshuffling nothing — 36 is plenty).
export function drawUpTo(side, size) {
  while (side.hand.length < size && side.deck.length > 0) side.hand.push(side.deck.pop());
}

// Bonus one card earns from trump and from fighting in its home lane.
export function cardBonus(card, laneKey, trump) {
  let bonus = 0;
  if (card.suit === trump) bonus += 2;
  const home = SUITS[card.suit].home;
  if (home === laneKey) bonus += 2;
  else if (home === 'any') bonus += 1;
  return bonus;
}

// Combo bonuses for one side of a lane, with the names shown on the table.
export function laneCombos(cards) {
  const combos = [];
  const suitCounts = {};
  for (const card of cards) suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  if (Object.values(suitCounts).some((n) => n >= 2)) combos.push({ name: 'Matching Pair', points: 2 });
  if (Object.keys(suitCounts).length >= 3) combos.push({ name: 'Bazaar Trio', points: 3 });
  const values = [...new Set(cards.map((c) => c.value))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < values.length; i++) {
    if (values[i + 1] === values[i] + 1 && values[i + 2] === values[i] + 2) {
      combos.push({ name: 'Lantern Chain', points: 4 });
      break;
    }
  }
  return combos;
}

// Total power of one side of a lane: values + trump/home bonuses + combos.
export function lanePower(cards, laneKey, trump) {
  const base = cards.reduce((sum, card) => sum + card.value + cardBonus(card, laneKey, trump), 0);
  const comboPoints = laneCombos(cards).reduce((sum, combo) => sum + combo.points, 0);
  return { total: base + comboPoints, combos: laneCombos(cards) };
}

// Can this side legally play this card into this lane right now?
export function canPlay(state, sideKey, card, laneIndex) {
  const side = state[sideKey];
  return state.phase === sideKey
    && card.cost <= side.energy
    && state.lanes[laneIndex][sideKey].length < LANE_CAP;
}

// Move a card from hand to lane and pay its lantern cost.
export function playCard(state, sideKey, handIndex, laneIndex) {
  const side = state[sideKey];
  const card = side.hand[handIndex];
  if (!card || !canPlay(state, sideKey, card, laneIndex)) return null;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  state.lanes[laneIndex][sideKey].push(card);
  return card;
}

// Resolve all three lanes: damage and score from the power gap in each.
export function resolveRound(state) {
  const results = state.lanes.map((lane) => {
    const mine = lanePower(lane.player, lane.key, state.trump);
    const theirs = lanePower(lane.keeper, lane.key, state.trump);
    const gap = Math.abs(mine.total - theirs.total);
    const damage = Math.min(gap, DAMAGE_CAP);
    let winner = 'draw';
    if (mine.total > theirs.total) winner = 'player';
    if (theirs.total > mine.total) winner = 'keeper';
    const points = Math.min(gap, 5) + 2;
    if (winner === 'player') { state.keeper.life -= damage; state.player.score += points; }
    if (winner === 'keeper') { state.player.life -= damage; state.keeper.score += points; }
    if (winner === 'draw' && mine.total > 0) { state.player.score += 1; state.keeper.score += 1; }
    return { lane: lane.key, label: lane.label, mine: mine.total, theirs: theirs.total, winner, damage, gap };
  });
  state.player.life = Math.max(0, state.player.life);
  state.keeper.life = Math.max(0, state.keeper.life);
  state.lastResult = results;
  return results;
}

// Clear lanes to the discard, advance the round, refill hands and lanterns.
export function startNextRound(state) {
  for (const lane of state.lanes) {
    state.discard.push(...lane.player, ...lane.keeper);
    lane.player = [];
    lane.keeper = [];
  }
  state.round += 1;
  state.trump = trumpForRound(state.round);
  for (const side of [state.player, state.keeper]) {
    side.maxEnergy = energyForRound(state.round);
    side.energy = side.maxEnergy;
    drawUpTo(side, HAND_SIZE);
  }
  // The Keeper answers with full information, so her purse runs one lantern
  // lighter — reading her intent and outspending her is the player's edge.
  state.keeper.maxEnergy = Math.max(4, state.keeper.maxEnergy - 1);
  state.keeper.energy = state.keeper.maxEnergy;
  state.selected = -1;
  state.phase = 'player';
}

// Decide the duel: a life at zero ends it, else score after the final round.
export function checkWinner(state) {
  if (state.keeper.life <= 0 && state.player.life > 0) return 'player';
  if (state.player.life <= 0 && state.keeper.life > 0) return 'keeper';
  if (state.round >= MAX_ROUNDS && state.phase === 'resolve') {
    if (state.player.score !== state.keeper.score) return state.player.score > state.keeper.score ? 'player' : 'keeper';
    if (state.player.life !== state.keeper.life) return state.player.life > state.keeper.life ? 'player' : 'keeper';
    return 'player'; // the challenger takes a dead-even night
  }
  return null;
}
