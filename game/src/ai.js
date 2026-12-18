// ai.js — the Keeper of the Ninth Stall: readable intent, counterable plans.
// Her hand is face-up and her intended suit is announced, so every move she
// makes can be read in advance and answered — that is the heart of the duel.
import { LANE_CAP, lanePower } from './state.js';

// The suit she holds most of (weighted by value) is what she intends to push.
export function keeperIntent(state) {
  const weight = {};
  for (const card of state.keeper.hand) weight[card.suit] = (weight[card.suit] || 0) + card.value;
  let best = state.trump;
  let bestWeight = -1;
  for (const [suit, total] of Object.entries(weight)) {
    if (total > bestWeight) { best = suit; bestWeight = total; }
  }
  return best;
}

// Score one hypothetical play: lane swing it creates, per lantern spent.
function evaluatePlay(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const before = lanePower(lane.keeper, lane.key, state.trump).total
    - lanePower(lane.player, lane.key, state.trump).total;
  const after = lanePower([...lane.keeper, card], lane.key, state.trump).total
    - lanePower(lane.player, lane.key, state.trump).total;
  let score = (after - before) * 2 - card.cost;
  if (before <= 0 && after > 0) score += 6;          // flipping a lane is prized
  if (after > 7) score += 2;                          // press a crushing lead
  if (card.suit === state.intent) score += 2.5;       // she honours her announced intent
  if (lane.player.length === 0 && lane.keeper.length === 0) score -= 1; // wary of empty lanes
  return score;
}

// Plan her whole turn greedily: best swing first until lanterns or slots run out.
export function planKeeperTurn(state) {
  const plan = [];
  const hand = state.keeper.hand.map((card, index) => ({ card, index }));
  let energy = state.keeper.energy;
  const laneLoad = state.lanes.map((lane) => lane.keeper.length);
  const staged = state.lanes.map((lane) => [...lane.keeper]);

  for (let step = 0; step < 6; step++) {
    let bestMove = null;
    for (const entry of hand) {
      if (entry.card.cost > energy) continue;
      for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
        if (laneLoad[laneIndex] >= LANE_CAP) continue;
        const probe = { ...state, lanes: state.lanes.map((lane, i) => ({ ...lane, keeper: staged[i] })) };
        const score = evaluatePlay(probe, entry.card, laneIndex);
        if (!bestMove || score > bestMove.score) bestMove = { ...entry, laneIndex, score };
      }
    }
    if (!bestMove || bestMove.score < 1) break;
    plan.push({ cardId: bestMove.card.id, laneIndex: bestMove.laneIndex });
    energy -= bestMove.card.cost;
    laneLoad[bestMove.laneIndex] += 1;
    staged[bestMove.laneIndex].push(bestMove.card);
    hand.splice(hand.findIndex((e) => e.card.id === bestMove.card.id), 1);
  }
  return plan;
}

// A line of table talk for the message bar, matched to what she just did.
export function keeperQuip(state, results) {
  const won = results.filter((r) => r.winner === 'keeper').length;
  const lost = results.filter((r) => r.winner === 'player').length;
  if (state.keeper.life <= 5) return 'The Keeper\'s lanterns gutter — finish her!';
  if (won >= 2) return '“The Ninth Stall always collects,” she smiles.';
  if (lost >= 2) return 'The Keeper frowns at the crowd. “Again, then.”';
  return 'Lanterns sway. The bazaar holds its breath.';
}
