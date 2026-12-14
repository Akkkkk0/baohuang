import {BIG, SMALL, TWO, counts, legalMoves, ranksOf} from './rules.js';
import {KING, GUARD, SPY, ranks, royal} from './round.js';

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));

// Public evidence only. Positive affinity means likely to help the emperor.
// Passing is weak evidence: a player might simply have no legal response.
export function readTable(view) {
  const king = view.players.findIndex(p => p.role === KING);
  const affinity = view.players.map((_, i) => i === king ? 1 : 0);
  const played = view.players.map(() => 0);
  let leader = null;
  for (const event of view.log) {
    const {type, seat, over, move, by} = event;
    if (type === 'play') {
      if (seat !== king && over !== null) {
        const costly = move.big || move.triples || move.rank === TWO;
        affinity[seat] -= affinity[over] * (costly ? .42 : .25);
        affinity[seat] = clamp(affinity[seat], -1, 1);
      }
      played[seat] += move.n + move.small + move.big + move.triples * 3;
      leader = seat;
    } else if (type === 'pass' && leader !== null && seat !== king) {
      affinity[seat] = clamp(affinity[seat] + affinity[leader] * .075, -1, 1);
    } else if (type === 'closed' && by !== king) {
      affinity[by] = clamp(affinity[by] - affinity[seat] * .7, -1, 1);
    } else if (type === 'out') leader = null;
  }
  return {affinity, played, king};
}

// Lower is better. Prefer keeping groups intact, unloading low ranks, and
// keeping jokers for later. Protect a final group that would be easy to cover.
function evaluate(move, pool, handSize, responding) {
  const {rank, n, small, big, triples} = move;
  const cost = small * 10 + big * 14 + triples * 18;
  const used = n + small + big + triples * 3;
  const left = handSize - used;
  const strength = (rank || SMALL) + (small + big + triples) * 3 + used * 1.25;
  if (left === 0) return -100 - strength;
  const rest = rank ? pool[rank] - n - (rank === TWO ? 3 * triples : 0) : 0;
  const split = rest > 0 ? 5 + (rest === 1 ? 2 : 0) : 0;
  const weakLast = left === 1 && strength < 15 ? 6 : 0;
  return (rank || 16) * .85 + cost + split + weakLast - (responding ? 0 : n * 1.85);
}

export function suggestions(view) {
  const hand = ranks(view.hand);
  const pool = counts(hand);
  const moves = legalMoves(hand, view.table?.move);
  return moves.map(move => ({
    move, cost: evaluate(move, pool, hand.length - 1, !!view.table)
  })).sort((a,b) => a.cost - b.cost).map(entry => entry.move);
}

export function choose(view, random = Math.random) {
  const options = suggestions(view);
  if (!options.length) return null;
  const best = options[0];
  const selected = ranksOf(best);
  const {me, players, table, hand} = view;
  const role = players[me].role;
  const canFinish = selected.length === hand.length - 1;
  if (canFinish && !table) return selected;
  const {affinity, played, king} = readTable(view);
  if (canFinish) {
    if (role === GUARD && table.seat === king && played[king] >= 32) return null;
    return selected;
  }
  if (!table) {
    // Sometimes mix a joker into a vulnerable group in the endgame.
    if (hand.length <= 8 && best.rank && best.rank < 13 && random() < .55) {
      const guarded = options.find(m => m.rank === best.rank && m.n === best.n && m.small + m.big === 1);
      if (guarded) return ranksOf(guarded);
    }
    return selected;
  }
  const target = table.seat;
  const late = played[target] >= 32 || hand.length < 9;
  const mask = !late && played[me] < 14;
  const costly = selected.some(r => r >= TWO);
  if (target === king) {
    if (role === GUARD) {
      // A cheap early overcall can conceal loyalty. Never risk it late.
      return mask && !costly && random() < .13 ? selected : null;
    }
    if (role === SPY || late) return selected;
  }
  const ally = role === SPY ? 0 : affinity[target] * (royal(role) ? 1 : -1);
  if (ally > .2 && random() < clamp(.43 + ally * .43 + (late ? .16 : 0), 0, .98)) return null;
  if (ally < -.3 && late) return selected;
  if (costly && !late) {
    const conserve = selected.includes(BIG) ? .65 : selected.includes(SMALL) ? .48 : .29;
    if (random() < conserve + ally * .25) return null;
  }
  if (role === SPY && target !== king && players[king].status === 'active' && !late && random() < .25) return null;
  return selected;
}
