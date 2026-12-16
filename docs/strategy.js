import {BIG, SMALL, TWO, counts, legalMoves, ranksOf} from './rules.js';
import {GUARD, SPY, ranks} from './round.js';
import {clamp, readTable, intentions} from './beliefs.js';

export {readTable};

// Approximate the chance one opponent has at least k of a given rank.
// Cache one binomial tail per count, never a player's hidden cards.
const tails = [];
function atLeast(size, available, k) {
  if (k <= 0) return 1;
  if (k > available) return 0;
  if (size === 1) return 1;
  const rows = tails[size] ??= [[1]];
  while (rows.length <= available) {
    const before = rows.at(-1), row = [1];
    for (let i = 1; i <= rows.length; i++) {
      row.push((before[i] || 0) * (1 - 1/size) + before[i-1] / size);
    }
    rows.push(row);
  }
  return rows[available][k];
}

// A value of 1 requires a proof even if all unseen cards were in one hand.
// Other values approximate the chance nobody has a legal reply. Actual
// opponents need not have equally many cards; sampled deals refine this.
export function control(m, unseen, opponents) {
  const {n, rank, big, small, triples} = m;
  const size = Math.max(1, opponents);
  const kings = unseen[BIG] + unseen[SMALL];
  const chained = big + small + triples > 0;
  const twos = big * 3, jokers = small + triples * 3;
  if (unseen[TWO] < twos || unseen[BIG] < small || kings < jokers) return 1;
  let best = 0;
  for (let r = rank+1; n && r <= TWO; r++) {
    best = Math.max(best, unseen[r] - (r === TWO ? twos : 0));
  }
  if (n > best + (chained ? 0 : kings)) return 1;

  // Natural twos can be part of a higher group only AFTER paying for
  // every big joker. Twos already used for that payment cannot count twice.
  function higher(need) {
    const enough = atLeast(size,unseen[TWO],twos);
    if (need <= 0) return enough;
    if (need > best) return 0;
    let miss = 1;
    for (let r = rank+1; r < TWO; r++) miss *= 1 - atLeast(size,unseen[r],need);
    return (1 - miss) * enough + miss * atLeast(size,unseen[TWO],need + twos);
  }
  let answer = 0;
  if (!chained) {
    // Against a plain group the opponent may fill any gaps with jokers.
    answer = atLeast(size,kings,n);
    for (let j = Math.max(0,n-best); j < n && j <= kings; j++) {
      const exactly = atLeast(size,kings,j) - atLeast(size,kings,j+1);
      answer += exactly * higher(n-j);
    }
  } else {
    // Each small joker requires a big joker. A 222 response accepts any
    // three jokers, in addition to the big jokers already required.
    let cover = atLeast(size,unseen[BIG],jokers);
    for (let b = small; b < jokers && b <= unseen[BIG]; b++) {
      const exactly = atLeast(size,unseen[BIG],b) - atLeast(size,unseen[BIG],b+1);
      cover += exactly * atLeast(size,unseen[SMALL],jokers-b);
    }
    answer = higher(n) * cover;
  }
  return clamp((1 - clamp(answer)) ** size,.04,.99);
}

export function groupCount(pool) {
  let n = 0;
  for (let r = 4; r <= TWO; r++) if (pool[r]) n++;
  return n || Number(pool[BIG] + pool[SMALL] > 0);
}

function lastGroup(pool) {
  const rank = pool.findIndex((n, r) => r >= 4 && r <= TWO && n > 0);
  return {rank:Math.max(0,rank), n:pool[rank] || 0, small:pool[SMALL], big:pool[BIG], triples:0};
}

// Prefer an intact long group when it can actually hold. Try either joker
// separately: scarce big jokers can make a small joker the better escort.
function planFinish(pool, strength, unseen, opponents) {
  let plan = null;
  for (let rank = 4; rank <= TWO; rank++) {
    const n = pool[rank];
    if (n < 5) continue;
    let move = {rank,n,small:0,big:0,triples:0}, hold = strength[rank];
    for (const joker of [SMALL,BIG]) {
      if (!pool[joker] || hold === 1) continue;
      const candidate = {rank,n,small:+(joker === SMALL),big:+(joker === BIG),triples:0};
      const secured = control(candidate,unseen,opponents);
      if (secured > hold + .05 || secured === 1) {
        move = candidate;
        hold = secured;
      }
    }
    if (hold >= .58 && (!plan || hold > plan.hold)) plan = {move,hold};
  }
  return plan;
}

// The cost of spending a prospective finish falls away if the remainder
// is equally strong or a rival must be stopped right now.
function finishCost(ctx, next, remaining, last) {
  const {finish, t, opponents, intent, view} = ctx;
  const {rank} = finish.move;
  let alternative = last;
  if (remaining > 1 && next[rank]) {
    const n = next[rank];
    alternative = control({rank,n,big:0,small:0,triples:0},t.unseen,opponents);
    if (next[BIG]) alternative = Math.max(alternative,control({rank,n,big:1,small:0,triples:0},t.unseen,opponents));
    if (next[SMALL]) alternative = Math.max(alternative,control({rank,n,big:0,small:1,triples:0},t.unseen,opponents));
  }
  const flexible = remaining > 1 && next[TWO] && (next[SMALL] || next[BIG]);
  const loss = Math.max(0,finish.hold - alternative);
  return loss * (view.table ? 7 : 10) * (flexible ? .55 : 1) * (1 - intent.intercept);
}

// Once the emperor is close, a well-equipped spy can play for the duel.
// A possible sweep still takes precedence over waiting for the emperor.
function ambush(view, t, intent, pool) {
  if (intent.role !== SPY || view.players[t.king].status !== 'active') return null;
  const againstKing = view.table?.seat === t.king;
  const left = t.estimate[t.king];
  // On the opening deal even the smaller starting hand is known. On later
  // deals allow a margin for tribute between two other players.
  if (againstKing && left < (view.number === 1 ? 1 : 2)) return {strike:true};
  if (left > (t.out.length ? 12 : 8)) return null;
  if (!t.out.length && t.near.some((n,i) => n > .63 && i !== t.king && i !== view.me)) return null;
  const high = pool[TWO] + pool[SMALL] + pool[BIG];
  const strength = high + Math.min(pool[14],3) * .35 + (pool[TWO] >= 3 ? .6 : 0);
  if (high < 2 || strength < 3.8 - intent.style.bluff) return null;
  const width = Math.max(1,Math.round(left));
  return {strike:false, width:width <= Math.min(5,high) ? width : 0};
}

// Compare the groups left AFTER the play. A six-card stopper cannot be
// replaced by a weak four-card remainder just because both take one turn.
function weigh(ctx, move) {
  const {view, pool, t, intent, groups, opponents, strength, hunt} = ctx;
  const {table, hand} = view;
  const {style, role, intercept, help, late, lurk, disguise, rival} = intent;
  const {rank, n, big, small, triples} = move;
  const used = n + big + small + triples * 3;
  const left = hand.length - 1 - used;
  const enemy = table ? rival[table.seat] : 0;
  const twos = (rank === TWO ? n : 0) + triples * 3;
  const expensive = twos + big + small > 0;
  const hold = control(move, t.unseen, opponents);
  const next = pool.slice();
  next[rank] -= n;
  next[TWO] -= 3 * triples;
  next[BIG] -= big;
  next[SMALL] -= small;
  const remaining = groupCount(next);
  const split = n > 0 && next[rank] > 0;
  const last = remaining === 1 ? control(lastGroup(next), t.unseen, opponents) : 0;
  const lead = !table;
  const scoreRisk = clamp((groups - 1) / 5) * (1 - intercept);
  const keep = ctx.finish?.move;
  const reserve = keep && next[keep.rank] >= keep.n && next[BIG] >= keep.big && next[SMALL] >= keep.small;
  const reason = {hold, split, remaining, expensive, last, reserve};
  const breaksTriple = twos && pool[TWO] >= 3 && next[TWO] < 3 && t.unseen[BIG];
  const certainRun = hold === 1 && last === 1;
  if (hunt && !hunt.strike && table && expensive && !certainRun) {
    // Sometimes even the emperor's *penultimate* play is worth passing.
    // Avoid using our last 222, big joker or matching group too soon.
    const short = hunt.width && next[TWO] + next[SMALL] + next[BIG] < hunt.width;
    const lastBig = big && !next[BIG] && t.unseen[SMALL];
    reason.wait = table.seat !== t.king || !!(hunt.width && (breaksTriple || short || lastBig));
  }
  if (!left) {
    if (reason.wait && hold < .65) {
      return {move, ...reason, score:-10};
    }
    const risk = hold < .5 && table && t.near[table.seat] < .5;
    return {move, ...reason, score:risk ? (hold - .3) * 21 + intercept * 7 : 35 + hold * 14};
  }
  // Eliminate weak groups, not merely as many physical cards as possible.
  let score = (groups - remaining) * 3.3 + Math.min(n, 6) * .19;
  if (lead) {
    score += (15 - (rank || 16)) * .46 + Math.min(n,6) * .13;
    if (help) score += n <= 2 && rank < 10 ? 2.6 : -1;
    if (lurk && n >= 5) score -= 2;
    if (split) score -= 4;
  } else {
    score += 1.05 + style.bold * 1.15 - (rank || 16) * .092;
    score += enemy * 1.72 + intercept * (6.5 + hold * 6);
    score += (hold - .45) * (late ? 4 : 1.35);
    if (lurk && table.seat !== t.king) score -= 2.8 + hold;
    if (role === SPY && table.seat === t.king) score += 1.9;
    if (enemy < -.28) score -= 4 * -enemy;
    if (t.request?.seat === table.seat && (t.request.target == null || t.request.target === view.me))
      score -= 2.7 * clamp(.5 - enemy);
    if (rank >= 13) score -= (rank - 12) * .55 * scoreRisk;
  }
  if (split) {
    const after = control({rank,n:next[rank],small:0,big:0,triples:0}, t.unseen, opponents);
    const loss = Math.max(0, strength[rank] - after);
    score -= .7 + loss * 4.9 + (next[rank] === 1 ? 1.5 : 0);
    if (next[rank] >= 4) score += .7;
  }
  // Keep the last answer to a big joker. If every other 2 has gone,
  // spending a big joker may instead secure the entire endgame.
  const cost = (twos ? 3.4 + twos * 1.25 : 0) + big * 7.2 + small * 5.6 +
    (breaksTriple ? 2 : 0);
  score -= cost * (.18 + scoreRisk * .91) * (1.15 - style.bold * .26);
  if (remaining === 1) {
    // If both groups are weak, waiting won't make a better last group.
    score += (last - .5) * (hold < .15 ? 7 : 12) + (hold - .5) * 5;
    if (last === 1 && hold === 1) score += 27;
  }
  if (keep && !reserve) score -= finishCost(ctx,next,remaining,last);
  if (hunt && !hunt.strike && !certainRun) {
    // Invite the emperor to play out onto a low group of the right width.
    // Keep enough high cards to answer a higher natural group afterwards.
    if (lead && !expensive && rank <= 11 && n === hunt.width) {
      reason.bait = true;
      score += 10;
    }
    if (reason.wait) score -= table.seat === t.king ? 15 : 9;
  }
  if (groups > 2 && !split && n && strength[rank] > .6) score -= strength[rank] * 2.5 * scoreRisk;
  if (table?.seat === t.king && role === GUARD) {
    score = disguise && !expensive && rank < 11 && !split ? 3 - rank * .17 : -50;
  }
  return {move, ...reason, score};
}

export function analyse(view, random = Math.random) {
  const hand = ranks(view.hand), pool = counts(hand);
  const groups = groupCount(pool);
  const t = readTable(view);
  const intent = intentions(view, t, groups, random);
  const opponents = view.players.filter(p => p.status === 'active').length - 1;
  const strength = pool.map((n, rank) => n && rank >= 4 && rank <= TWO ?
    control({rank,n,small:0,big:0,triples:0},t.unseen,opponents) : 0);
  const finish = groups > 1 && !intent.help && intent.intercept <= .65 ?
    planFinish(pool,strength,t.unseen,opponents) : null;
  const hunt = ambush(view,t,intent,pool);
  const critical = intent.late || intent.intercept > .55 || !!hunt || (!!finish && groups <= 4);
  const ctx = {view,pool,t,intent,groups,opponents,strength,finish,hunt,critical};
  const ranked = legalMoves(hand,view.table?.move).map(m => weigh(ctx,m));
  if (view.table) {
    const protecting = intent.role === GUARD && view.table.seat === t.king &&
      (t.near[t.king] > .25 || intent.help);
    const reserve = !!finish && !protecting && ranked.some(a => !a.reserve);
    const waiting = !!hunt && ranked.some(a => a.wait);
    ranked.push({move:null,score:protecting ? 100 : hunt?.strike ? -100 : 0,reserve,waiting});
  }
  ranked.sort((a,b) => b.score - a.score);
  return {...ctx, ranked};
}

export function suggestions(view) {
  return analyse(view, () => .5).ranked.filter(a => a.move).map(a => a.move);
}

// The bounded search refines this baseline on ordinary turns. Also used for
// instant round completion, very fast play and browsers without workers.
export function choose(view, random = Math.random) {
  const option = analyse(view, random).ranked[0];
  return option?.move ? ranksOf(option.move) : null;
}
