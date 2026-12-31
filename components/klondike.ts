// Piles 0..6 are columns, 7..10 are foundations, 11 is the waste.
// The last element of a pile is always the accessible card.
export const WASTE = 11;
export const HOME = [7, 8, 9, 10];
export const suits = ['spades', 'hearts', 'clubs', 'diamonds'];
export const rank = (id: number) => (id % 13) + 1;
export const suit = (id: number) => Math.floor(id / 13);
export const red = (id: number) => suit(id) % 2 === 1;
export const label = (id: number) =>
  ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][rank(id) - 1];
export const nameOf = (id: number) => label(id) + ' of ' + suits[suit(id)];
export type Options = {
  draw: 1 | 3;
  scoring: 'Standard' | 'Vegas' | 'None';
  timed: boolean;
  bar: boolean;
  olive: boolean;
  keep: boolean;
};
export const defaults: Options = {
  draw: 3,
  scoring: 'Standard',
  timed: true,
  bar: true,
  olive: false,
  keep: false,
};
export type State = {
  piles: number[][];
  stock: number[];
  hidden: number[];
  packet: number;
  passes: number;
  score: number;
};
export type Source = { pile: number; index: number };
export function deal(options: Options, balance = 0): State {
  const stock = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [stock[i], stock[j]] = [stock[j], stock[i]];
  }
  const piles = Array.from({ length: 12 }, (): number[] => []);
  for (let row = 0; row < 7; row++) for (let col = row; col < 7; col++) piles[col].push(stock.pop()!);
  return {
    stock,
    piles,
    hidden: [0, 1, 2, 3, 4, 5, 6],
    packet: 0,
    passes: 0,
    score: options.scoring === 'Vegas' ? balance - 52 : 0,
  };
}
export function won(g: State) {
  return HOME.reduce((n, i) => n + g.piles[i].length, 0) === 52;
}
export function canRecycle(g: State, o: Options) {
  return !!g.piles[WASTE].length && (o.scoring !== 'Vegas' || g.passes < o.draw - 1);
}
export function points(g: State, o: Options, standard: number, vegas = 0) {
  return o.scoring === 'Vegas' ? g.score + vegas : o.scoring === 'Standard' ? Math.max(0, g.score + standard) : 0;
}
export function draw(g: State, o: Options): State | null {
  const piles = g.piles.slice();
  if (!g.stock.length) {
    if (!canRecycle(g, o)) return null;
    const stock = piles[WASTE].slice().reverse();
    piles[WASTE] = [];
    return {
      ...g,
      piles,
      stock,
      packet: 0,
      passes: g.passes + 1,
      score: points(g, o, o.draw === 1 ? -100 : g.passes >= 2 ? -20 : 0),
    };
  }
  const stock = g.stock.slice(),
    cards = stock.splice(-o.draw).reverse();
  piles[WASTE] = piles[WASTE].concat(cards);
  return { ...g, piles, stock, packet: cards.length };
}
export function flip(g: State, o: Options, col: number): State | null {
  if (!g.hidden[col] || g.hidden[col] !== g.piles[col].length) return null;
  const hidden = g.hidden.slice();
  hidden[col]--;
  return { ...g, hidden, score: points(g, o, 5) };
}
export function canMove(g: State, src: Source, dest: number) {
  const { pile, index } = src,
    from = g.piles[pile],
    to = g.piles[dest];
  if (!from || !to || pile === dest || dest === WASTE || index < 0 || index >= from.length) return false;
  if (pile < 7 ? index < g.hidden[pile] : index !== from.length - 1) return false;
  const card = from[index],
    top = to.at(-1);
  if (dest >= 7)
    return (
      !HOME.includes(pile) &&
      index === from.length - 1 &&
      (top === undefined ? rank(card) === 1 : suit(card) === suit(top) && rank(card) === rank(top) + 1)
    );
  if (top === undefined) return rank(card) === 13;
  return to.length > g.hidden[dest] && red(card) !== red(top) && rank(card) === rank(top) - 1;
}
export function move(g: State, o: Options, src: Source, dest: number): State | null {
  if (!canMove(g, src, dest)) return null;
  const { pile, index } = src,
    piles = g.piles.slice();
  piles[dest] = piles[dest].concat(piles[pile].slice(index));
  piles[pile] = piles[pile].slice(0, index);
  const packet = pile === WASTE ? Math.min(piles[pile].length, Math.max(1, g.packet - 1)) : g.packet;
  const score = points(
    g,
    o,
    dest >= 7 ? 10 : pile === WASTE ? 5 : pile >= 7 ? -15 : 0,
    dest >= 7 ? 5 : HOME.includes(pile) ? -5 : 0,
  );
  return { ...g, piles, packet, score };
}
