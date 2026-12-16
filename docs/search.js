import {TWO, BIG, SMALL, counts, legalMoves, ranksOf} from './rules.js';
import {SPY, GUARD, PEOPLE, act, royal, ranks} from './round.js';
import {groupCount} from './strategy.js';

function shuffle(a, random) {
  for (let i = a.length-1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}

// Reconstruct a possible deal from the observer's information set. The same
// sample is shared by every candidate. Never use the actual opponents' cards.
export function sample(view, t, random) {
  const {players, me, table} = view;
  const draw = random();
  const roles = (t.worlds.find(w => w.ceiling >= draw) ?? t.worlds.at(-1)).row;
  const cards = [];
  for (let r = 4; r <= BIG; r++) {
    for (let k = 0; k < t.unseen[r]; k++) cards.push({rank:r, suit:k%4});
  }
  shuffle(cards,random);
  const seats = [], sizes = [], floor = [];
  const hands = players.map(({status}, i) => {
    if (i === me) return view.hand;
    if (status === 'out') return [];
    if (status === 'active') {
      seats.push(i);
      // Only the last person to play can be holding just the 3.
      floor[i] = table?.seat === i ? 0 : 1;
      sizes[i] = Math.max(floor[i], Math.floor(t.estimate[i] + random()));
    }
    return [{rank:3,suit:0}];
  });
  if (!seats.length || cards.length < seats.reduce((s,i) => s + floor[i],0)) return null;
  let gap = cards.length - seats.reduce((s,i) => s + sizes[i],0);
  shuffle(seats,random);
  // A deal may have an uneven last circuit, and tribute changes hand sizes.
  for (let j = 0; gap; j++) {
    const i = seats[j % seats.length];
    if (gap < 0 && sizes[i] <= floor[i]) continue;
    sizes[i] += Math.sign(gap);
    gap -= Math.sign(gap);
  }
  // Cards paid by this observer remain known until the recipient could have
  // played them. Other people's transfers have never entered this view.
  for (const x of view.transfers) {
    if (x.from !== me || !sizes[x.to]) continue;
    if (view.log.some(e => e.type === 'play' && e.seat === x.to && ranksOf(e.move).includes(x.rank))) continue;
    const k = cards.findIndex(c => c.rank === x.rank);
    if (k !== -1) {
      hands[x.to].push(cards.splice(k,1)[0]);
      sizes[x.to]--;
    }
  }
  for (const seat of seats) for (let j = 0; j < sizes[seat]; j++) hands[seat].push(cards.pop());
  return {roles,hands,turn:me,table,scores:players.map(p => p.score),out:t.out,closed:t.closed};
}

// Cheap opponent policy for rollouts. Each actor gets its OWN hand and role,
// the public emperor and the public table, even in a hypothetical world.
function reply(hand, role, table, king, threat, plan) {
  const nums = ranks(hand);
  const pool = counts(nums);
  const options = legalMoves(nums, table?.move);
  if (!options.length || (table?.seat === king && role === GUARD)) return null;
  const late = hand.length <= 9;
  const urgent = threat || (role === SPY && table?.seat === king);
  let best = null, bestValue = table ? 0 : -Infinity;
  for (const m of options) {
    const {rank,n,small,big,triples} = m;
    const length = n + small + big + triples * 3;
    const split = rank && pool[rank] > n + (rank === TWO ? triples * 3 : 0);
    const reserve = big * 6 + small * 4.5 + triples * 6 + (rank === TWO ? 3 + n : 0);
    const cost = reserve * (urgent || late ? .21 : 1);
    let value = 4.8 - (split ? 3.35 : 0) + n * .31 - (rank || 16) * (table ? .15 : .47) - cost;
    if (urgent) value += 5;
    // The observer's own follow-up should not immediately undo its plan.
    // Other simulated seats never receive that plan.
    if (!urgent && plan) {
      const keep = plan.finish?.move;
      if (keep && pool[keep.rank] >= keep.n && (rank === keep.rank ||
          pool[SMALL]-small < keep.small || pool[BIG]-big < keep.big)) value -= 6;
      if (plan.hunt && table && reserve) value -= 5;
    }
    if (length === nums.length - 1) value = 50;
    if (value > bestValue) { best = m; bestValue = value; }
  }
  return best ? ranksOf(best) : null;
}

function progress(hand) {
  const pool = counts(ranks(hand));
  const groups = groupCount(pool);
  // A short rollout can reward winning one trick at the cost of having no
  // control left. Value intact counter-jokers and a defensible final group.
  const reserve = Math.min(pool[TWO],4) * .31 + (pool[TWO] >= 3 ? .52 : 0) +
    pool[SMALL] * .71 + pool[BIG] * .93;
  let finish = 0;
  if (groups === 1) {
    const r = pool.findIndex((n,i) => i >= 4 && n);
    finish = Math.min(1.8, (r - 12) * .34 + (hand.length - 3) * .34 +
      (pool[BIG] + pool[SMALL] ? 1.2 : 0));
  }
  return -groups * .95 - hand.length * .083 + reserve + finish;
}

function reward(game, base, ctx) {
  const {me} = ctx.view, {king} = ctx.t, {role} = ctx.intent;
  const spy = game.roles.indexOf(SPY);
  if (game.out[0] === spy) return role === SPY ? 17 : -14;
  if (role === SPY && ctx.view.players[king].status === 'active') {
    // The first exit in this duel decides it: leaving wins, being closed
    // loses. A later closure of the spy cannot undo an earlier royal one.
    const duel = game.log.find(e => (e.type === 'out' || e.type === 'closed') &&
      (e.seat === me || e.seat === king));
    if (duel) {
      if (duel.type === 'out') return duel.seat === me ? 14 : -14;
      return duel.seat === me ? -14 : duel.by === me ? 15 : 14;
    }
  }
  if (game.result) return game.result.delta[me] * 14;
  let value = 0;
  for (let i = 0; i < base.length; i++) {
    if (base[i] === null) continue;
    let weight;
    if (i === me) weight = 1;
    else if (role === SPY) weight = i === king ? -.93 : game.out.length ? 0 : -.12;
    else if (i === spy) weight = role === PEOPLE ? (game.out.length ? 0 : -.23) : -.39;
    else weight = (royal(game.roles[i]) === royal(role) ? 1 : -1) * (i === king ? .72 : .48);
    const initiative = !game.table && game.turn === i ? .85 : game.table?.seat === i ? .28 : 0;
    const change = game.closed.includes(i) ? -10 : game.out.includes(i) ? 9 :
      progress(game.hands[i]) - base[i] + initiative;
    value += weight * change;
  }
  return value;
}

function rollout(deal, base, action, ctx, depth) {
  // act replaces hands, so untouched hands can be shared between branches.
  const game = {...deal,hands:deal.hands.slice(),log:[],out:deal.out.slice(),closed:deal.closed.slice()};
  const left = ctx.t.estimate.slice();
  if (action) left[game.turn] -= action.length;
  act(game, game.turn, action);
  for (let i = 0; i < depth + deal.roles.length && !game.result; i++) {
    // Let the referee resolve a pending last group at the horizon. Replies
    // use only the cards played in public, never this private stopping test.
    if (i >= depth && (!game.table || game.hands[game.table.seat].length !== 1)) break;
    const s = game.turn;
    const threat = game.table && left[game.table.seat] <= 5;
    const plan = s === ctx.view.me ? ctx : null;
    const play = reply(game.hands[s], game.roles[s], game.table, ctx.t.king, threat, plan);
    if (play) left[s] -= play.length;
    act(game,s,play);
  }
  return reward(game,base,ctx);
}

// Root Monte Carlo with a fixed heuristic prior. Only compare complete batches,
// so a slow device never gives the first legal move more samples than its rivals.
export function search(ctx, random, {budget = 35, samples = 24} = {}) {
  const {ranked, intent, view, t, critical} = ctx;
  const pick = ranked[0];
  const fallback = {pick, trials:0};
  if (!samples || budget <= 0 || ranked.length < 2 || pick.score >= 30 ||
      (intent.role === GUARD && view.table?.seat === t.king)) return fallback;
  const shortlist = ranked.filter(a => a.score >= pick.score - (critical ? 9 : 5)).slice(0,4);
  // Passing, preserving a long group, and splitting one should all be considered.
  for (const alternative of [ranked.find(a => !a.move), ranked.find(a => a.move && a.split !== pick.split)]) {
    if (alternative && !shortlist.includes(alternative) && alternative.score >= pick.score - 7) shortlist.push(alternative);
  }
  if (shortlist.length < 2) return fallback;
  const end = performance.now() + budget, values = shortlist.map(() => 0);
  const actions = shortlist.map(a => a.move ? ranksOf(a.move) : null);
  const depth = critical ? Math.min(28,3 * (ctx.opponents + 1) + 5) : ctx.opponents + 3;
  let trials = 0;
  for (;trials < samples && performance.now() < end; trials++) {
    const deal = sample(view,t,random);
    if (!deal) break;
    const base = deal.hands.map((h,i) => view.players[i].status === 'active' ? progress(h) : null);
    for (let j = 0; j < actions.length; j++) values[j] += rollout(deal,base,actions[j],ctx,depth);
  }
  if (trials < 3) return fallback;
  const boost = (critical ? .98 : .52) * trials / (trials + 5);
  let best = -Infinity, winner = pick;
  for (let j = 0; j < shortlist.length; j++) {
    const score = shortlist[j].score + values[j] / trials * boost;
    if (score > best) { best = score; winner = shortlist[j]; }
  }
  return {pick:winner, trials};
}
