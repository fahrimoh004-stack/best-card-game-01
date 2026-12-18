// render.js — builds the bazaar table DOM from state: cards, lanes, panels.
// Pure presentation: it reads state and emits clicks through handlers.
import { SUITS } from './deck.js';
import { MAX_ROUNDS, cardBonus, lanePower } from './state.js';

const $ = (id) => document.getElementById(id);

// One card element: big value + glyph corners, lantern cost, art, name, effect.
export function cardElement(card, options = {}) {
  const el = document.createElement(options.button ? 'button' : 'div');
  el.className = `card suit-${card.suit}${options.mini ? ' mini' : ''}${options.small ? ' small' : ''}`;
  if (options.button) el.type = 'button';
  if (options.selected) el.classList.add('selected');
  if (options.unaffordable) el.classList.add('unaffordable');
  if (options.intent) el.classList.add('intent-card');
  if (options.trump) el.classList.add('is-trump');
  if (options.dealDelay !== undefined) el.style.animationDelay = `${options.dealDelay}ms`;
  const bonus = options.bonus ? `<span class="bonus-chip">+${options.bonus}</span>` : '';
  el.innerHTML = `
    <span class="corner tl"><b>${card.value}</b><i>${card.glyph}</i></span>
    <span class="cost" title="Lantern cost">${'🏮'.repeat(1)}<b>${card.cost}</b></span>
    <span class="card-art"><span class="art-glyph">${card.glyph}</span><span class="art-ring"></span></span>
    <span class="card-name">${card.name}</span>
    <span class="card-effect">${card.glyph} ${card.effect}</span>
    <span class="corner br"><b>${card.value}</b><i>${card.glyph}</i></span>${bonus}`;
  el.title = `${card.name} — value ${card.value}, cost ${card.cost} lanterns, ${card.effect}`;
  return el;
}

// Keeper's face-up hand across the top; intent-suit cards glow.
export function renderKeeperHand(state) {
  const wrap = $('keeperHand');
  wrap.innerHTML = '';
  state.keeper.hand.forEach((card, i) => {
    const el = cardElement(card, { small: true, intent: card.suit === state.intent, trump: card.suit === state.trump, dealDelay: i * 60 });
    wrap.appendChild(el);
  });
  if (state.keeper.hand.length === 0) wrap.innerHTML = '<div class="empty-hand">Keeper hand empty</div>';
}

// Player's large hand; selected lifts, unaffordable dims, number keys shown.
export function renderPlayerHand(state, handlers) {
  const wrap = $('playerHand');
  wrap.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, {
      button: true,
      selected: state.selected === i,
      unaffordable: card.cost > state.player.energy || state.phase !== 'player',
      trump: card.suit === state.trump,
      dealDelay: i * 60,
    });
    el.insertAdjacentHTML('beforeend', `<span class="key-chip">${i + 1}</span>`);
    el.addEventListener('click', () => handlers.onSelectCard(i));
    wrap.appendChild(el);
  });
  if (state.player.hand.length === 0) wrap.innerHTML = '<div class="empty-hand">No cards — end the turn</div>';
}

// One lane column: keeper cards, power duel strip, player cards, combo tags.
export function laneElement(state, lane, laneIndex, handlers) {
  const mine = lanePower(lane.player, lane.key, state.trump);
  const theirs = lanePower(lane.keeper, lane.key, state.trump);
  const el = document.createElement('div');
  el.className = 'lane' + (state.focusedLane === laneIndex && state.phase === 'player' ? ' focused' : '');
  el.dataset.lane = lane.key;
  const result = state.lastResult?.find((r) => r.lane === lane.key);
  if (state.phase === 'resolve' && result) el.classList.add(`won-${result.winner}`);
  const comboTags = (combos, cls) => combos.map((c) => `<span class="combo-tag ${cls}">✦ ${c.name} +${c.points}</span>`).join('');
  el.innerHTML = `
    <button type="button" class="lane-head" title="Play selected card here">
      <span>${lane.icon} ${lane.label}</span><small>${lane.hint}</small>
    </button>
    <div class="lane-side keeper-side"></div>
    <div class="power-strip">
      <span class="power theirs">${theirs.total}</span>
      <span class="power-label">KEEPER ⚔ YOU</span>
      <span class="power mine">${mine.total}</span>
    </div>
    <div class="combo-row">${comboTags(theirs.combos, 'theirs')}${comboTags(mine.combos, 'mine')}</div>
    <div class="lane-side player-side"></div>`;
  el.querySelector('.lane-head').addEventListener('click', () => handlers.onPlayToLane(laneIndex));
  el.addEventListener('click', (event) => { if (event.target === el) handlers.onPlayToLane(laneIndex); });
  const keeperSide = el.querySelector('.keeper-side');
  const playerSide = el.querySelector('.player-side');
  lane.keeper.forEach((card) => keeperSide.appendChild(cardElement(card, { mini: true, bonus: cardBonus(card, lane.key, state.trump) })));
  lane.player.forEach((card) => playerSide.appendChild(cardElement(card, { mini: true, bonus: cardBonus(card, lane.key, state.trump) })));
  if (lane.keeper.length === 0) keeperSide.innerHTML = '<span class="lane-empty">— empty —</span>';
  if (lane.player.length === 0) playerSide.innerHTML = '<span class="lane-empty">click lane to play here</span>';
  return el;
}

// All three lanes in Dawn / Market / Night order.
export function renderLanes(state, handlers) {
  const wrap = $('lanes');
  wrap.innerHTML = '';
  state.lanes.forEach((lane, i) => wrap.appendChild(laneElement(state, lane, i, handlers)));
}

// Header badges, life bars, scores, intent, energy pips, piles, message.
export function renderPanels(state) {
  $('roundBadge').textContent = `ROUND ${Math.min(state.round, MAX_ROUNDS)} / ${MAX_ROUNDS}`;
  const trump = SUITS[state.trump];
  $('trumpBadge').textContent = `TRUMP ${trump.glyph} ${trump.label.toUpperCase()} +2`;
  $('trumpBadge').className = `badge trump suit-${state.trump}`;
  $('keeperLife').textContent = state.keeper.life;
  $('playerLife').textContent = state.player.life;
  $('keeperScore').textContent = state.keeper.score;
  $('playerScore').textContent = state.player.score;
  $('keeperLifeBar').style.width = `${state.keeper.life * 5}%`;
  $('playerLifeBar').style.width = `${state.player.life * 5}%`;
  const intent = SUITS[state.intent];
  $('intentSuit').textContent = `${intent.glyph} ${intent.label.toUpperCase()}`;
  $('intentSuit').className = `suit-text-${state.intent}`;
  $('keeperDeck').textContent = state.keeper.deck.length;
  $('playerDeck').textContent = state.player.deck.length;
  $('discardCount').textContent = state.discard.length;
  $('energyText').textContent = `${state.player.energy} / ${state.player.maxEnergy}`;
  $('energyPips').innerHTML = Array.from({ length: state.player.maxEnergy }, (_, i) =>
    `<span class="pip${i < state.player.energy ? ' lit' : ''}">🏮</span>`).join('');
  $('messageBar').textContent = state.message;
  $('endTurnBtn').disabled = state.phase !== 'player' || state.paused;
  $('pauseBadge').classList.toggle('hidden', !state.paused);
}

// Floating +score / -damage numbers over a panel or lane.
export function floatText(text, className, x, y) {
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('floatLayer').appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

// Shake a panel when its owner takes lane damage.
export function shakePanel(id) {
  const el = $(id);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

// Full table refresh used after every state change.
export function renderAll(state, handlers) {
  renderPanels(state);
  renderKeeperHand(state);
  renderLanes(state, handlers);
  renderPlayerHand(state, handlers);
}
