import {TWO, BIG, counts, judge} from './rules.js';

export const KING = '皇帝', GUARD = '保子', PEOPLE = '平民', SPY = '内奸';
export const royal = role => role === KING || role === GUARD;
export const ranks = hand => hand.map(card => card.rank);

export function rolesFor(size) {
  if (!Number.isInteger(size) || size < 5 || size > 9) throw new RangeError('支持 5 至 9 人');
  const people = Math.ceil((size - 1) / 2);
  return [KING, SPY, ...Array(size - people - 2).fill(GUARD), ...Array(people).fill(PEOPLE)];
}

export function placePoints(size) {
  const m = size - 1, half = Math.floor(m / 2);
  return Array.from({length: m}, (_, i) => half - i - Number(m % 2 === 0 && i >= half));
}

// In a sweep, unranked seats occupy the gap between the winner and the
// already closed seats. Their display order has no scoring significance.
export function settle(roles, order, unfinished = []) {
  const spy = roles.indexOf(SPY), king = roles.indexOf(KING);
  const sweep = order[0] === spy;
  const spyWins = order.indexOf(spy) < order.indexOf(king);
  const points = Array(roles.length).fill(null);
  const scale = placePoints(roles.length);
  let total = 0, next = 0;
  for (const seat of order) {
    if (seat === spy) continue;
    const value = scale[next++];
    if (unfinished.includes(seat)) continue;
    points[seat] = value;
    if (royal(roles[seat])) total += points[seat];
  }
  const result = Math.sign(total);
  const royalScore = spyWins ? [-1, -0.5, 0.5][result + 1] : [-0.5, 0.5, 1][result + 1];
  const delta = roles.map((role, seat) => {
    if (seat === spy) return spyWins ? 1 : -1;
    if (sweep) return -1;
    return royal(role) ? royalScore : total === 0 ? 0 : -result;
  });
  return {order, points, total:unfinished.length ? null : total, spyWins, sweep, delta, unfinished};
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function deal(size, random) {
  const deck = [];
  for (let d = 0; d < size - 1; d++) {
    for (let rank = 4; rank <= BIG; rank++) {
      for (let suit = 0; suit < (rank > TWO ? 1 : 4); suit++) deck.push({rank, suit});
    }
  }
  for (let i = 0; i < size; i++) deck.push({rank: 3, suit: i % 4});
  const hands = Array.from({length: size}, () => []);
  const offset = Math.floor(random() * size);
  shuffle(deck, random).forEach((card, i) => hands[(i + offset) % size].push(card));
  return hands;
}

function transfer(hands, from, to, rank) {
  const source = hands[from];
  const index = source.findIndex(card => card.rank === rank);
  if (index < 0) throw new Error('缺少交换用牌');
  hands[to].push(source.splice(index, 1)[0]);
}

// Transfers are recorded separately so an observer cannot read other hands.
export function exchange(hands, previous = []) {
  const records = [];
  function pay(from, to, type) {
    const rank = hands[from].reduce((best, card) =>
      card.rank <= TWO && card.rank > best ? card.rank : best, 3);
    if (rank === 3) throw new Error('缺少可用于上贡或买 3 的普通牌');
    transfer(hands, from, to, rank);
    records.push({type, from, to, rank});
  }
  previous.forEach((delta, from) => {
    if (delta < 0) previous.forEach((gain, to) => {
      if (gain > 0) pay(from, to, 'tribute');
    });
  });
  const threes = hands.map(hand => hand.filter(c => c.rank === 3).length);
  threes.forEach((n, buyer) => {
    if (n !== 0) return;
    const seller = threes.findIndex(value => value > 1);
    pay(buyer, seller, 'buy');
    transfer(hands, seller, buyer, 3);
    threes[seller]--;
    threes[buyer]++;
  });
  for (const hand of hands) hand.sort((a, b) => a.rank - b.rank || a.suit - b.suit);
  return records;
}

export function newRound(size = 5, previous = null, random = Math.random) {
  const roles = shuffle(rolesFor(size), random);
  if (previous && (!previous.result || previous.roles.length !== size)) {
    throw new Error('请先完成上一局并保持人数一致');
  }
  const hands = deal(size, random);
  const transfers = exchange(hands, previous?.result.delta);
  return {
    number: (previous?.number ?? 0) + 1, roles, hands, transfers,
    scores: previous ? [...previous.scores] : Array(size).fill(0),
    turn: roles.indexOf(KING), table: null, log: [], out: [], closed: [], result: null
  };
}

function nextSeat(game, seat) {
  do {
    seat = (seat + 1) % game.roles.length;
  } while (game.closed.includes(seat) || game.out.includes(seat));
  return seat;
}

function goOut(game, seat) {
  game.hands[seat] = [];
  game.out.push(seat);
  game.log.push({type: 'out', seat});
}

// Also used when resuming an older save that continued past a spy sweep.
export function finishIfDecided(game) {
  if (game.result) return false;
  const {out, closed, roles} = game;
  const sweep = roles[out[0]] === SPY;
  if (!sweep && out.length + closed.length < roles.length - 1) return false;
  const unfinished = roles.map((_,i) => i).filter(i => !out.includes(i) && !closed.includes(i));
  if (!sweep && unfinished.length === 1) {
    // With no opponents the remaining player can lead every group, then the 3.
    goOut(game, unfinished.pop());
  }
  game.result = settle(roles, [...out, ...unfinished, ...closed.slice().reverse()], unfinished);
  game.scores = game.scores.map((score, i) => score + game.result.delta[i]);
  game.turn = null;
  game.table = null;
  return true;
}

function advance(game, seat) {
  if (finishIfDecided(game)) return;
  game.turn = nextSeat(game, seat);
  if (game.table?.seat === game.turn) {
    game.table = null;
    if (game.hands[game.turn].length === 1) {
      // The last 3 is played automatically. Keep its public face for the UI.
      const last = {seat: game.turn, cards: game.hands[game.turn], move: null};
      goOut(game, game.turn);
      advance(game, game.turn);
      return last;
    }
  }
}

// Return the play even if the trick or round ends on this action.
export function act(game, seat, selected) {
  if (game.result || game.turn !== seat) throw new Error('还没轮到该座位');
  let played = null;
  if (selected === null) {
    if (!game.table) throw new Error('首出不能过牌');
    game.log.push({type: 'pass', seat});
  } else {
    const move = judge(selected, game.table?.move);
    if (move.error) throw new Error(move.error);
    const wanted = counts(selected);
    const cards = [], left = [];
    for (const card of game.hands[seat]) {
      if (wanted[card.rank] > 0) {
        cards.push(card);
        wanted[card.rank]--;
      } else left.push(card);
    }
    if (cards.length !== selected.length) throw new Error('没有这些手牌');
    game.hands[seat] = left;
    const prev = game.table?.seat;
    played = game.table = {seat, move, cards};
    game.log.push({type: 'play', seat, move, over: prev ?? null});
    if (prev !== undefined && game.hands[prev].length === 1) {
      game.closed.push(prev);
      game.log.push({type: 'closed', seat: prev, by: seat});
    }
  }
  return advance(game, seat) ?? played;
}

// UI and bots receive the same public facts plus the observer's own cards.
export function viewFor(game, me) {
  const {roles, turn, number, scores, out, closed, table, log, result} = game;
  const players = roles.map((role, i) => {
    const status = out.includes(i) ? 'out' : closed.includes(i) ? 'closed' :
      result?.unfinished?.includes(i) ? 'unfinished' : 'active';
    return {role: result || status !== 'active' || i === me || role === KING ? role : null,
      status, score:scores[i]};
  });
  const transfers = game.transfers.filter(t => t.from === me || t.to === me);
  return {me, number, players, turn, hand: game.hands[me], table, log, result, transfers, cast:game.cast,
    banter:result ? game.banter : undefined};
}
