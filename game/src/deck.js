// deck.js — the four bazaar suits, card names, costs and deck building.
// Every card is original to Lantern Bazaar Duel: Moon, Ember, Leaf, Wave.

export const SUITS = {
  moon:  { key: 'moon',  label: 'Moon',  glyph: '☾', home: 'night',  homeLabel: 'Night +2',  blurb: 'Grows bold after dark' },
  ember: { key: 'ember', label: 'Ember', glyph: '◆', home: 'dawn',   homeLabel: 'Dawn +2',   blurb: 'First light, first strike' },
  leaf:  { key: 'leaf',  label: 'Leaf',  glyph: '♣', home: 'market', homeLabel: 'Market +2', blurb: 'Thrives in the crowd' },
  wave:  { key: 'wave',  label: 'Wave',  glyph: '≈', home: 'any',    homeLabel: 'Any lane +1', blurb: 'At home everywhere' },
};
export const SUIT_KEYS = ['moon', 'ember', 'leaf', 'wave'];

// One original name per suit and value 1..9, humble stall goods to legends.
const NAMES = {
  moon:  ['Moon Pebble', 'Moon Moth', 'Moon Teacup', 'Moon Ribbon', 'Moon Lantern', 'Moon Mirror', 'Moon Dancer', 'Moon Oracle', 'Moon Sovereign'],
  ember: ['Ember Spark', 'Ember Kite', 'Ember Pepper', 'Ember Bell', 'Ember Lantern', 'Ember Fox', 'Ember Dancer', 'Ember Phoenix', 'Ember Sovereign'],
  leaf:  ['Leaf Sprout', 'Leaf Button', 'Leaf Parasol', 'Leaf Ribbon', 'Leaf Lantern', 'Leaf Cat', 'Leaf Dancer', 'Leaf Elder', 'Leaf Sovereign'],
  wave:  ['Wave Drop', 'Wave Shell', 'Wave Teacup', 'Wave Ribbon', 'Wave Lantern', 'Wave Otter', 'Wave Singer', 'Wave Leviathan', 'Wave Sovereign'],
};

// Lantern cost by value: cheap cards fill lanes, legends demand a full purse.
export function costForValue(value) {
  if (value <= 2) return 1;
  if (value <= 5) return 2;
  if (value <= 8) return 3;
  return 4;
}

// A single bazaar card with everything the table renders.
export function makeCard(suitKey, value, serial) {
  const suit = SUITS[suitKey];
  return {
    id: `${suitKey}-${value}-${serial}`,
    suit: suitKey,
    glyph: suit.glyph,
    suitLabel: suit.label,
    value,
    cost: costForValue(value),
    name: NAMES[suitKey][value - 1],
    effect: suit.homeLabel,
    blurb: suit.blurb,
  };
}

// The full 36-card bazaar deck: four suits, values 1..9.
export function buildDeck() {
  const deck = [];
  let serial = 0;
  for (const suitKey of SUIT_KEYS) {
    for (let value = 1; value <= 9; value++) deck.push(makeCard(suitKey, value, serial++));
  }
  return deck;
}

// Fisher-Yates shuffle driven by an injectable random source (seedable for shots).
export function shuffleDeck(deck, random = Math.random) {
  const cards = [...deck];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Small deterministic PRNG so screenshot states and tests are reproducible.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Find a named card in a deck list (used to stage rich screenshot tables).
export function pickCard(deck, suitKey, value) {
  const index = deck.findIndex((c) => c.suit === suitKey && c.value === value);
  return index >= 0 ? deck.splice(index, 1)[0] : null;
}
