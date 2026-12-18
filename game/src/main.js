// main.js — controller: input, turn flow, Keeper animation, screens, shot modes.
import { SUITS, buildDeck, pickCard, seededRandom } from './deck.js';
import { MAX_ROUNDS, checkWinner, createGame, lanePower, playCard, resolveRound, startNextRound } from './state.js';
import { keeperIntent, keeperQuip, planKeeperTurn } from './ai.js';
import { floatText, renderAll, shakePanel } from './render.js';
import { isMuted, playCardSound, playClick, playCombo, playDamage, playDeal, playKeeperCard, playLose, playSelect, playWin, setMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
let state = createGame();
let busy = false;

const handlers = { onSelectCard: selectCard, onPlayToLane: playSelectedToLane };
function refresh() { renderAll(state, handlers); }
function say(text) { state.message = text; refresh(); }

// ---- player actions -------------------------------------------------------
function selectCard(index) {
  if (state.phase !== 'player' || state.paused || busy) return;
  state.selected = state.selected === index ? -1 : index;
  const card = state.player.hand[index];
  if (card) {
    playSelect();
    say(`${card.name} (${card.value}${card.glyph}, 🏮${card.cost}) — now click a lane, or ←/→ + Enter.`);
  } else refresh();
}

function playSelectedToLane(laneIndex) {
  if (state.phase !== 'player' || state.paused || busy) return;
  state.focusedLane = laneIndex;
  if (state.selected < 0) { say('Select a card from your hand first (click or keys 1–7).'); return; }
  const card = state.player.hand[state.selected];
  const played = playCard(state, 'player', state.selected, laneIndex);
  if (!played) {
    say(card && card.cost > state.player.energy
      ? `Not enough lanterns for ${card.name} (needs 🏮${card.cost}).`
      : 'That lane is full (3 cards max).');
    return;
  }
  state.selected = -1;
  playCardSound();
  const lane = state.lanes[laneIndex];
  const combos = lanePower(lane.player, lane.key, state.trump).combos;
  if (combos.length) playCombo();
  say(`${played.name} claims the ${lane.label.toLowerCase()}${combos.length ? ` — ${combos.map((c) => c.name).join(' + ')}!` : '.'} ${state.player.energy} lanterns left.`);
}

function endTurn() {
  if (state.phase !== 'player' || state.paused || busy) return;
  busy = true;
  state.phase = 'keeper';
  state.selected = -1;
  say('The Keeper studies your lanes… she answers now.');
  const plan = planKeeperTurn(state);
  let step = 0;
  const playNext = () => {
    if (step >= plan.length) { setTimeout(resolveAndAdvance, 650); return; }
    const move = plan[step++];
    const handIndex = state.keeper.hand.findIndex((c) => c.id === move.cardId);
    const card = playCard(state, 'keeper', handIndex, move.laneIndex);
    if (card) {
      playKeeperCard();
      say(`Keeper plays ${card.name} (${card.value}${card.glyph}) into the ${state.lanes[move.laneIndex].label.toLowerCase()}.`);
    }
    setTimeout(playNext, 620);
  };
  setTimeout(playNext, 550);
}

// ---- resolution -----------------------------------------------------------
function resolveAndAdvance() {
  state.phase = 'resolve';
  const results = resolveRound(state);
  const hurt = results.filter((r) => r.damage > 0);
  if (hurt.length) playDamage();
  results.forEach((r, i) => {
    if (r.winner === 'player') floatText(`+${Math.min(r.gap, 5) + 2} score · -${r.damage}♥ Keeper`, 'good', 250 + i * 330, 330);
    if (r.winner === 'keeper') floatText(`-${r.damage}♥ You · Keeper +${Math.min(r.gap, 5) + 2}`, 'bad', 250 + i * 330, 330);
    if (r.winner === 'draw' && r.mine > 0) floatText('Drawn lane +1 each', 'neutral', 300 + i * 330, 330);
  });
  if (results.some((r) => r.winner === 'keeper' && r.damage > 0)) shakePanel('playerPanel');
  if (results.some((r) => r.winner === 'player' && r.damage > 0)) shakePanel('keeperPanel');
  const summary = results.map((r) => `${r.label.split(' ')[0]} ${r.mine}–${r.theirs}`).join(' · ');
  say(`Round ${state.round}: ${summary}. ${keeperQuip(state, results)}`);
  const winner = checkWinner(state);
  setTimeout(() => {
    busy = false;
    if (winner) return showEnd(winner);
    startNextRound(state);
    state.intent = keeperIntent(state);
    playDeal();
    say(`Round ${state.round} — trump is now ${SUITS[state.trump].glyph} ${SUITS[state.trump].label}. Keeper intends ${SUITS[state.intent].glyph} ${SUITS[state.intent].label}.`);
  }, 2100);
}

// ---- screens --------------------------------------------------------------
function startDuel() {
  state = createGame();
  state.phase = 'player';
  state.intent = keeperIntent(state);
  busy = false;
  $('titleScreen').classList.add('hidden');
  $('endScreen').classList.add('hidden');
  playDeal();
  say(`Round 1 — trump ${SUITS[state.trump].glyph} ${SUITS[state.trump].label}. Keeper intends ${SUITS[state.intent].glyph} ${SUITS[state.intent].label}. Pick a card, then a lane.`);
}

function showEnd(winner) {
  state.phase = 'over';
  state.winner = winner;
  const won = winner === 'player';
  $('endEyebrow').textContent = won ? 'THE BAZAAR LIGHTS UP FOR YOU' : 'THE LANTERNS DIM';
  $('endTitle').textContent = won ? '🏮 You Win!' : 'The Keeper Wins';
  $('endText').textContent = won
    ? 'The Ninth Stall is yours tonight — the crowd chants your name.'
    : '“Come back when your lanterns burn brighter,” she says.';
  $('finalPlayer').textContent = state.player.score;
  $('finalKeeper').textContent = state.keeper.score;
  $('finalPlayerLife').textContent = `♥ ${state.player.life} life`;
  $('finalKeeperLife').textContent = `♥ ${state.keeper.life} life`;
  $('againBtn').textContent = won ? '↻  Play Again' : '↻  Try Again';
  $('endScreen').classList.toggle('loss', !won);
  $('endLanterns').innerHTML = won
    ? Array.from({ length: 26 }, (_, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.22}s">🏮</span>`).join('')
    : '';
  $('endScreen').classList.remove('hidden');
  if (won) playWin(); else playLose();
  refresh();
}

// ---- deterministic screenshot staging (real renders of the real game) -----
function stageShot(kind) {
  const random = seededRandom(20261218);
  state = createGame(random);
  state.phase = 'player';
  if (kind === 'title') { state.phase = 'title'; refresh(); return; }
  // Build a rich round-3 table from named cards so every suit/combo shows.
  const pool = buildDeck();
  const take = (suit, value) => pickCard(pool, suit, value);
  state.round = 3;
  state.trump = 'leaf';
  state.player.life = 14; state.keeper.life = 11;
  state.player.score = 23; state.keeper.score = 18;
  state.player.hand = [take('moon', 9), take('ember', 7), take('leaf', 8), take('wave', 6), take('moon', 5), take('ember', 3), take('leaf', 4)];
  state.keeper.hand = [take('ember', 9), take('ember', 6), take('wave', 8), take('moon', 7), take('leaf', 5), take('wave', 4), take('moon', 3)];
  state.lanes[0].player = [take('ember', 8), take('ember', 2)]; // Matching Pair, Ember at home in Dawn
  state.lanes[0].keeper = [take('leaf', 9)];
  state.lanes[1].player = [take('leaf', 6), take('wave', 7), take('moon', 8)]; // Bazaar Trio + Lantern Chain 6-7-8
  state.lanes[1].keeper = [take('moon', 4), take('ember', 4)];
  state.lanes[2].player = [take('moon', 6)]; // Moon at home in Night
  state.lanes[2].keeper = [take('ember', 5), take('leaf', 3)];
  state.player.energy = 4; state.player.maxEnergy = 8;
  state.keeper.energy = 8; state.keeper.maxEnergy = 8;
  state.player.deck = buildDeck().slice(0, 18);
  state.keeper.deck = buildDeck().slice(0, 17);
  state.discard = buildDeck().slice(0, 12);
  state.intent = 'ember';
  state.selected = 0;
  state.focusedLane = 2;
  state.message = 'Round 3 — Lantern Chain + Bazaar Trio in Market! Keeper intends ◆ Ember: counter Dawn or press Night.';
  $('titleScreen').classList.add('hidden');
  if (kind === 'win' || kind === 'loss') {
    state.round = 6;
    if (kind === 'win') { state.player.score = 47; state.keeper.score = 31; state.player.life = 12; state.keeper.life = 0; }
    else { state.player.score = 28; state.keeper.score = 44; state.player.life = 0; state.keeper.life = 9; }
    refresh();
    showEnd(kind === 'win' ? 'player' : 'keeper');
    return;
  }
  refresh();
}

// ---- wiring ---------------------------------------------------------------
$('playBtn').addEventListener('click', () => { playClick(); startDuel(); });
$('againBtn').addEventListener('click', () => { playClick(); startDuel(); });
$('endTurnBtn').addEventListener('click', endTurn);
$('restartBtn').addEventListener('click', () => { playClick(); startDuel(); });
$('helpBtn').addEventListener('click', () => $('helpOverlay').classList.remove('hidden'));
$('closeHelpBtn').addEventListener('click', () => $('helpOverlay').classList.add('hidden'));
$('muteBtn').addEventListener('click', () => {
  setMuted(!isMuted());
  $('muteBtn').textContent = isMuted() ? '♪ Muted' : '♪ Sound';
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { $('helpOverlay').classList.toggle('hidden'); return; }
  if (key === 'r') { startDuel(); return; }
  if (key === 'p') { state.paused = !state.paused; refresh(); return; }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startDuel(); return; }
  if (state.phase !== 'player' || state.paused) return;
  if (/^[1-7]$/.test(key)) selectCard(Number(key) - 1);
  else if (key === 'arrowleft') { state.focusedLane = Math.max(0, state.focusedLane - 1); refresh(); }
  else if (key === 'arrowright') { state.focusedLane = Math.min(2, state.focusedLane + 1); refresh(); }
  else if (key === 'enter') playSelectedToLane(state.focusedLane);
  else if (key === ' ' || key === 'e') { event.preventDefault(); endTurn(); }
});

// Boot: title screen by default, staged tables for screenshots.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else { state.intent = keeperIntent(state); refresh(); }
