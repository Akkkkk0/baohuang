import {analyse} from './strategy.js';
import {search} from './search.js';
import {describe, ranksOf} from './rules.js';
import {botLine} from './dialogue.js';

export function decide(view, options = {}, random = Math.random) {
  const ctx = analyse(view,random), {t, intent, ranked, critical, hunt} = ctx;
  const {pick, trials} = search(ctx,random,{
    budget:options.budget ?? (critical ? 75 : 26),
    samples:options.samples ?? (critical ? 42 : 18)
  });
  const play = pick.move ? ranksOf(pick.move) : null;
  const line = botLine(ctx,pick,options.chatter,random);
  const {move, waiting} = pick;
  let plan = intent.plan;
  if (hunt?.strike && play) plan = '试关皇帝';
  else if (pick.bait) plan = '引皇帝出牌';
  else if (waiting) plan = '留大牌等皇帝';
  else if (move && !pick.remaining && move.n >= 5) plan = move.big || move.small ? '大组带王收尾' : '整组收尾';
  else if (hunt && pick.remaining && !(pick.last === 1 && pick.hold === 1)) plan = '盯住皇帝';
  // Stored separately from public history. A short decision trace becomes
  // available only after settlement and cannot influence the next actor.
  const review = {
    plan, trials, revised:ranked[0] !== pick, split:!!pick.split,
    reserve:pick.reserve ? describe(ctx.finish.move) : '', bait:!!pick.bait, waiting:!!waiting,
    safe:pick.hold === 1, mask:!!(intent.disguise && play && pick.remaining), blocked:intent.intercept > .6 && !!play,
    help:intent.help, canPlay:ranked.some(a => a.move),
    risk:Math.round(100 * t.exposure)
  };
  return {play,line,review};
}
