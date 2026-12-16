import {BIG, SMALL, TWO} from './rules.js';
import {KING, GUARD, PEOPLE, SPY, rolesFor, royal} from './round.js';

export const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));

// Variation is independent of the deal. A saved game keeps the same cast.
const styles = [
  ['均衡', .50,.48,.50,.50], ['沉稳', .39,.68,.80,.34], ['多疑', .58,.80,.45,.56],
  ['灵巧', .42,.77,.59,.72], ['隐忍', .28,.86,.64,.41], ['豪爽', .82,.18,.70,.83],
  ['仗义', .62,.33,.86,.39], ['谨慎', .34,.64,.56,.45], ['善辩', .54,.78,.48,.87]
];
export function character(view) {
  const [name, ...traits] = styles[view.me];
  let x = ((view.cast ?? 1) + (view.me + 1) * 8243 + view.number * 653) >>> 0;
  const [bold, bluff, loyal, talk] = traits.map(t => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return clamp(t + (x / 4294967296 - .5) * .34, .05, .95);
  });
  return {name, bold, bluff, loyal, talk};
}

// Cache the legal assignments, never players' actual roles or private beliefs.
const assignments = new Map();
export function possibilities(size, king) {
  const key = size * 10 + king;
  if (assignments.has(key)) return assignments.get(key);
  const roles = rolesFor(size), rows = [];
  const row = Array(size).fill(PEOPLE);
  row[king] = KING;
  function put(start, guards) {
    if (!guards) {
      rows.push(row.slice());
      return;
    }
    for (let i = start; i < size; i++) {
      if (row[i] !== PEOPLE) continue;
      row[i] = GUARD;
      put(i + 1, guards - 1);
      row[i] = PEOPLE;
    }
  }
  const count = roles.filter(r => r === GUARD).length;
  for (let i = 0; i < size; i++) {
    if (i === king) continue;
    row[i] = SPY;
    put(0, count);
    row[i] = PEOPLE;
  }
  assignments.set(key, rows);
  return rows;
}

// Relative log likelihoods are heuristics. Normalize over whole assignments so
// the expected number of spies, guards and commoners always matches the table.
function infer(view, king, affinity, suspicion) {
  const {players, me} = view, role = players[me].role;
  const p = players.map(() => ({[KING]:0,[GUARD]:0,[PEOPLE]:0,[SPY]:0}));
  const likelihood = affinity.map((a, i) => ({
    [KING]:1, [GUARD]:Math.exp(a * 1.9), [PEOPLE]:Math.exp(-a * 1.05),
    [SPY]:Math.exp(clamp(suspicion[i] - a * .35, -2, 3))
  }));
  let sum = 0, publicTotal = 0, mine = 0;
  const worlds = [];
  // Exits are public facts. Apply them to everyone's possibilities before
  // conditioning on the observer's still-private identity.
  const shown = players.flatMap((p,i) => p.role && p.status !== 'active' ? [i] : []);
  for (const row of possibilities(players.length, king)) {
    if (shown.some(i => row[i] !== players[i].role)) continue;
    let w = 1;
    for (let i = 0; i < players.length; i++) w *= likelihood[i][row[i]];
    publicTotal += w;
    if (row[me] !== role) continue;
    mine += w;
    sum += w;
    worlds.push({row, ceiling:sum});
    for (let i = 0; i < players.length; i++) p[i][row[i]] += w;
  }
  for (const odds of p) for (const r in odds) odds[r] /= sum;
  for (const world of worlds) world.ceiling /= sum;
  return {p, worlds, exposure:mine / publicTotal};
}

export function readTable(view) {
  const {players, log, hand} = view, size = players.length;
  const king = players.findIndex(p => p.role === KING);
  const zeros = () => Array(size).fill(0);
  const affinity = zeros(), played = zeros(), leads = zeros(), suspicion = zeros();
  const lastPlay = zeros(), lastTarget = zeros(), calls = zeros(), pressure = zeros();
  const claim = zeros(), contradiction = zeros(), revealed = zeros();
  const unseen = Array.from({length:BIG + 1}, (_, r) => r < 4 ? 0 : (size-1) * (r > TWO ? 1 : 4));
  for (const c of hand) if (c.rank > 3) unseen[c.rank]--;
  const out = [], closed = [], speech = [];
  affinity[king] = 1;
  let leader = null, actions = 0, lastHelp = -100, stop = null, cover = null;
  const lean = (seat, delta) => {
    if (seat !== king) affinity[seat] = clamp(affinity[seat] + delta, -1.5, 1.5);
  };
  for (const event of log) {
    const {type, seat, over, move, by, intent, target} = event;
    if (type === 'say') {
      speech.push({event, at:actions});
      if (intent === 'help' && seat === king) lastHelp = actions;
      if (['stop','spy','deflect'].includes(intent)) stop = {seat, target, at:actions};
      if (intent === 'yield' || intent === 'spare') cover = {seat, target, at:actions};
      // Cheap talk is weak evidence. Repeated accusations cannot stack indefinitely.
      if (target != null && ['spy','deflect','guard','people','stop','thanks'].includes(intent) && calls[seat]++ < 3) {
        if (intent === 'spy' || intent === 'deflect') suspicion[target] += .26;
        if (intent === 'guard') lean(target,.12);
        if (intent === 'people') lean(target,-.10);
        if (intent === 'stop' && target === king) lean(seat,-.19);
        if (intent === 'thanks') lean(seat, affinity[target] * .13);
      }
      if (intent === 'rescue') revealed[seat] = 1;
      if (intent === 'rescue' || intent === 'loyal') {
        if (claim[seat] !== 1) lean(seat,intent === 'rescue' ? .31 : .12);
        claim[seat] = 1;
      }
      if (intent === 'common' || intent === 'together') {
        if (claim[seat] !== -1) lean(seat,-.08);
        claim[seat] = -1;
      }
    } else if (type === 'play') {
      actions++;
      const high = move.big + move.small + move.triples > 0 || move.rank === TWO;
      const used = move.n + move.small + move.big + 3 * move.triples;
      if (move.n) unseen[move.rank] -= move.n;
      unseen[SMALL] -= move.small;
      unseen[BIG] -= move.big;
      unseen[TWO] -= move.triples * 3;
      if (over != null) {
        lean(seat, -affinity[over] * (high ? .57 : .26));
        if (over === king) {
          lastTarget[seat] = actions;
          suspicion[seat] += high ? .12 : .035;
          if (claim[seat] === 1) {
            suspicion[seat] += high ? .53 : .23;
            contradiction[seat] = actions;
            claim[seat] = 0;
          }
        }
        pressure[over] = Math.min(5, pressure[over] + (high ? 1.25 : .85));
      } else {
        if (seat === king) lastHelp = -100;
        leads[seat]++;
        pressure[seat] = Math.max(0, pressure[seat] - 2.3);
      }
      played[seat] += used;
      lastPlay[seat] = actions;
      leader = seat;
    } else if (type === 'pass') {
      actions++;
      if (leader !== null) lean(seat, affinity[leader] * .036);
    } else if (type === 'closed') {
      lean(by,-affinity[seat] * .94);
      closed.push(seat);
    } else if (type === 'out') {
      out.push(seat);
      leader = null;
    }
  }
  const average = played.reduce((a,b) => a+b, 0) / size;
  const initial = (size-1) * 50 / size;
  // Estimate non-3 cards from public plays and only the tribute we witnessed.
  // Buying a 3 exchanges cards one for one. Other tribute and the uneven
  // final circuit of a deal are unknown, so these are never exact hand sizes.
  const estimate = played.map(n => initial - n);
  for (const x of view.transfers) if (x.type === 'tribute') {
    estimate[x.from]--;
    estimate[x.to]++;
  }
  const near = estimate.map((n,i) => players[i].status === 'active' ? clamp((13 - n) / 12) : 0);
  for (let i = 0; i < size; i++) {
    suspicion[i] += clamp((played[i] - average) * .092 + leads[i] * .045, -.8, 1.95);
  }
  const beliefs = infer(view, king, affinity, suspicion);
  const help = actions - lastHelp <= size * 2;
  const distress = players[king].status === 'active' ?
    clamp(pressure[king] * .15 + clamp((actions - lastPlay[king] - size) / (size * 3)) * .35 +
      (help ? .5 : 0) + Math.max(...near) * .24) : 0;
  const heat = stop && actions - stop.at <= size + 2 ? stop : null;
  const request = cover && actions - cover.at <= size ? cover : null;
  return {...beliefs, king, affinity, played, near, pressure, lastTarget, out, closed,
    initial, estimate, actions, speech, help, distress, heat, request, revealed, contradiction,
    unseen:unseen.map(n => Math.max(n,0))};
}

// Each seat estimates others' allegiances independently. A spy ceases to be a
// sweep threat once somebody has actually gone out.
export function intentions(view, t, groups, random) {
  const {me, players, table, hand} = view, role = players[me].role;
  const {king, p, near, distress, exposure, out, played} = t;
  const style = character(view);
  const racing = !out.length;
  const emperorIn = players[king].status === 'active';
  const late = groups <= 3 || hand.length < 9;
  const covers = role === GUARD && emperorIn;
  const help = covers && (distress >= .74 - style.loyal * .35 || (t.help && style.loyal > .42));
  const hide = !late && !help && !t.revealed[me] && exposure < .68 && emperorIn && played[me] < t.initial * .65;
  const rival = p.map((odds, i) => {
    if (i === me) return -1;
    if (role === SPY) return i === king ? 1 : racing ? near[i] * .92 : -.08;
    const side = odds[KING] + odds[GUARD] - odds[PEOPLE];
    return (royal(role) ? -side : side) + odds[SPY] * (royal(role) ? .85 : racing ? near[i] : -.35);
  });
  const danger = p.map((odds, i) => {
    const sweep = role !== SPY && racing ? odds[SPY] * 1.5 : 0;
    return near[i] * clamp(Math.max(rival[i], sweep, .12) + .18);
  });
  const target = table?.seat;
  const called = t.heat && t.heat.target === target && t.heat.seat !== me;
  const warning = called ? .21 * (1 - rival[t.heat.seat]) : 0;
  const intercept = table ? clamp(danger[target] + warning + (help && target !== king ?
    distress * clamp(.5 + rival[target] * .65 + (t.lastTarget[target] ? .25 : 0)) : 0)) : 0;
  const disguise = covers && hide && target === king && !near[king] &&
    random() < (.08 + style.bluff * .25);
  const lurk = role === SPY && racing && hide &&
    (played[me] > Math.max(4, ...played.filter((_,i) => i !== me)) || exposure > .38);
  const plan = help ? '护驾' : covers && hide ? '藏身' : covers && t.revealed[me] ? '明保' : role === SPY ?
    (!racing ? '抢在皇帝前' : late ? '冲刺' : lurk ? '放慢节奏' : '潜伏') :
    (intercept > .64 ? '拦截' : late ? '收尾' : '控牌');
  return {role,style,rival,danger,intercept,help,hide,disguise,lurk,late,plan};
}
