import {names} from './art.js';
import {KING, GUARD, PEOPLE, SPY} from './round.js';
import {faces, TWO} from './rules.js';
import {character} from './beliefs.js';

// A public event describes the claim, never the speaker's actual motive.
// '@' is always resolved relative to the addressee, including the human seat.
const phrases = {
  help: ['我的保子呢？快来救驾！','救救我啊，我被打惨了！','谁替朕挡一手？','再不出手，朕就要交代了！','护驾！让我出一回牌！'],
  yield: ['这圈能不能让让我？','都高抬贵手啊。','借我一回牌权，行不行？','别压了，给条活路吧！'],
  boast: ['还有谁！','这手牌，漂亮吧？','这回总该轮到我了吧！','我可太会打了！','承让，承让！'],
  common: ['咱就是个老百姓。','自己人，别打错了！','我站平民这边。','我跟皇帝可没交情。'],
  loyal: ['陛下，信我一回。','这圈我帮皇帝。','谁还敢动陛下？','我看谁敢欺负陛下！'],
  wait: ['先别急着交大牌。','王先留着，后面有用。','再看看，别急着站队。','等一下，看谁先忍不住。'],
  rush: ['再不拦，有人要溜了！','当心内奸拿头名！','都盯紧了，别让人通吃！','有人跑得太快了吧？'],
  together: ['咱们先把皇帝拦住！','平民们，该出手了！','别让皇帝连着出！','先压皇帝，其他的待会说。'],
  deny: ['别瞎猜，看看牌谱再说。','我倒想听听你怎么猜的。','冤枉啊！我只是牌顺。','真要是我，能让你看出来？'],
  guard: ['@，你就是保子吧？','@，别装了，你想护驾吧！','@，你站皇帝那边的吧？','我看@像个暗保。'],
  spy: ['@，你是内奸吧！','我怀疑@想通吃。','盯紧@，像是内奸。','@，你藏得够深啊，内奸？'],
  people: ['@，我猜你是平民。','@，咱老百姓得互相照应。','@像是平民，别打错人。'],
  stop: ['谁来拦住@？','别让@再出一轮！','@要跑，快压住！','大牌呢？该拦@了！'],
  spare: ['@，这手放我过吧。','@，留点情面啊！','@，让我走，记你个人情。'],
  thanks: ['@，这份人情我记住了！','谢了，@！','@，够意思！','@，这波帮得漂亮！'],
  praise: ['@，漂亮！','@，还真有你的。','@，这牌藏得够好！','@，好手段！'],
  challenge: ['@，敢不敢再来？','@，就等你了。','@，大牌别藏着了！'],
  rescue: ['陛下莫慌，我来挡！','不装了，这手我来拦。','这次我保陛下！','臣来迟了！'],
  deflect: ['你们倒是看看@啊！','盯我干吗？@更可疑。','别光问我，问问@嘛。'],
  suspect: ['@，你刚才可不是这么说的。','@，这就换边了？','@，说一套，打一套啊！'],
  blocked: ['刚说完就压我啊？','好好好，这一下我记住了。','怎么又是我挨打！'],
  mock: ['陛下，保子还没睡醒？','保子该不会也在看戏吧？','陛下这回得自己想办法了。'],
  promise: ['我看看，能帮就帮。','别催，等个合适的机会。','先撑一下，别把底牌交了。'],
  refuse: ['放你走？想得美！','不能放，你跑得太快了。','看情况，别想哄我。'],
  agree: ['有道理，我盯着呢。','我也觉得不对劲。','好，先看他怎么出。'],
  laugh: ['别得意，牌还没打完呢。','先赢了再吹吧！','行，算你有一手。'],
  welcome: ['举手之劳。','下回可得还我啊。','好说，记得让我一回。'],
  lucky: ['手气不错，先走一步。','借个路，各位。','这手有人能接吗？'],
  hidden: ['这么早就交王了？','先看戏，别算上我。','我可没说过自己是哪边的。'],
  bait: ['小牌探探路。','先来点小的。','谁来接这一手？'],
  crush: ['这手我非接不可。','压住了，别急着走！','等了半天，就是现在。'],
  tease: ['就这？我还以为多大呢！','想溜？先问问我。','这手我可不让！','你出得挺好，轮到我了。','都别动，我来管！','不好意思，借个道！'],
  watch: ['我先看看谁敢接。','这手交给后面的。','先放你一马。','你们打，我看戏。','有本事再来一手。','有人接吗？我先过。','这轮不跟你争。','行，算你狠。'],
  lead: ['这回我先来。','换个花样，接好了！','轮到我做主了。','各位，接招吧！','这一手，谁来管？','都看仔细了啊。'],
  retort: ['这笔账我记下了！','你还真是一点不让啊！','专挑我下手是吧？','等我拿回牌权的！'],
  nudge: ['@，你倒是说句话呀。','@，你在等什么？','@，还藏着大牌吧？','@，别光看热闹啊！']
};

const signatures = {
  1:{promise:'且慢，容关某看清局势。',rescue:'关某在此，谁敢再压？',boast:'过五关，也不过如此。'},
  2:{deny:'宁可信牌，也别信嘴。',wait:'莫急，看看谁先沉不住气。',boast:'这把牌，尽在掌握。'},
  3:{deny:'又猜我？这回你可猜错了。',lucky:'借过啦，我先溜一步。',praise:'@，这手真漂亮呀！'},
  4:{deflect:'依我看，倒该问问@。',wait:'再等一轮，自有分晓。',bait:'抛砖引玉，诸位请。'},
  5:{boast:'哈哈！还有谁敢接！',help:'人呢！快来帮俺一把！',crush:'吃俺这一手！'},
  6:{rescue:'末将来迟，替陛下挡一手！',promise:'这手我记下了。',crush:'这一路，我来守。'},
  7:{wait:'先别急，手里的王留一留。',yield:'让东吴先行一步如何？'},
  8:{deny:'猜来猜去，怎么又是我呀？',deflect:'都别看我了，看看@吧。',laugh:'话可别说得太满呀。'}
};

// A hidden spy may still bluff, but a revealed spy rules out a second one.
const spyShown = view => view.players.some(p => p.role === SPY && p.status !== 'active');

export function topics(view, target = null) {
  const role = view.players[view.me].role;
  if (target != null) {
    if (target === view.me || view.players[target]?.status !== 'active') return [];
    return [
      ...(view.players[target].role === KING ? [] :
        [['guard','怀疑保子'],...(!spyShown(view) ? [['spy','怀疑内奸']] : []),['people','猜是平民']]),
      ['stop','请大家拦住'], ['spare','求放过'], ['thanks','道谢'], ['praise','夸一手'], ['challenge','挑衅']
    ];
  }
  const crown = view.players.some(p => p.role === KING && p.status === 'active');
  const first = !spyShown(view) && !view.players.some(p => p.status === 'out');
  return [
    ...(role === KING ? [['help','救命']] : crown ? [['loyal','声援皇帝'],['together','联手压皇帝']] : []),
    ['yield','求让牌'], ...(first ? [['rush','当心通吃']] : []),
    ['boast','自夸'],['wait','稳一稳'],['deny','辩解'],
    ...(role === KING ? [] : [['common','自称平民']])
  ];
}

function phrase(view, intent, target, random, extra = []) {
  const {me, log} = view;
  const who = target === 0 ? '你' : names[target];
  const signature = signatures[me]?.[intent];
  if (signature) extra = [...extra,signature];
  const lines = intent === 'stop' && target === 0 ?
    ['你跑这么快，得拦一下！','休想再让你领一轮！','可不能让你就这么溜了。'] : phrases[intent];
  const choices = [...extra, ...lines].map(line => line.replaceAll('@',who).replace(/^你，/,''));
  const recent = [];
  for (let i = log.length - 1; i >= 0 && recent.length < 18; i--)
    if (log[i].type === 'say') recent.push(log[i].text);
  const fresh = choices.filter(line => !recent.includes(line));
  const pool = fresh.length ? fresh : choices.sort((a,b) => recent.indexOf(b) - recent.indexOf(a)).slice(0,2);
  let text = pool[Math.floor(random() * pool.length)] ?? choices[0];
  if (extra.length && fresh.includes(choices[0]) && random() < .7) text = choices[0];
  return {type:'say',seat:me,intent,target,text};
}

export function speak(view, intent, target = null, random = Math.random) {
  if (view.result || view.players[view.me].status !== 'active' ||
      !topics(view,target).some(([key]) => key === intent)) return null;
  const extra = [];
  if (intent === 'help' && view.log.some(e => e.intent === 'help')) extra.push('我这把真有保子吗？');
  if (intent === 'stop' && view.table?.seat === target) extra.push('就这手，别让@拿到牌权！');
  if (intent === 'boast' && view.table?.seat === view.me) extra.push('这手够不够大？');
  if (intent === 'guard' && view.log.some(e => e.seat === target && e.intent === 'common')) extra.push('@，真平民会这么护驾？');
  return phrase(view,intent,target,random,extra);
}

export function answer(view, message, random = Math.random) {
  const {me, players, log} = view, {intent, seat, target} = message;
  if (view.result || me === seat || !me || players[me].status !== 'active' ||
      (target != null && target !== me)) return null;
  const role = players[me].role, style = character(view);
  const king = players.findIndex(p => p.role === KING);
  let kind, to = seat, extra = [];
  if (['guard','spy','people'].includes(intent)) {
    kind = 'deny';
    if (intent === 'guard' && log.some(e => e.seat === me && e.over === king))
      extra.push('刚才我还压了皇帝呢！');
    else if (intent === 'people') extra.push('猜对了又怎样？');
    else if (intent === 'spy') {
      const plays = log.filter(e => e.type === 'play' && e.seat === me);
      const count = plays.reduce((n,e) => n + e.move.n + e.move.small + e.move.big + e.move.triples * 3,0);
      extra.push(!count ? '我还没出牌呢，就成内奸了？' :
        count < 7 ? '我才出了 ' + count + ' 张，就盯上我了？' : '走得快就是内奸吗？');
    }
    if (!extra.length && random() < style.bluff) {
      const rivals = players.map((p,i) => i).filter(i => i !== me && i !== king && i !== seat && players[i].status === 'active');
      if (rivals.length) {
        kind = 'deflect';
        to = rivals[Math.floor(random()*rivals.length)];
      }
    }
  } else if (intent === 'help') kind = role === GUARD && random() < style.loyal ? 'promise' :
    (random() < .6 ? 'mock' : 'promise');
  else if (intent === 'thanks' || intent === 'praise') kind = 'welcome';
  else if (intent === 'stop' || intent === 'challenge') kind = 'deny';
  else if (intent === 'spare' || intent === 'yield') kind = random() < style.bold ? 'refuse' : 'promise';
  else if (intent === 'boast') kind = 'laugh';
  else if (intent === 'rush' || intent === 'wait') kind = 'agree';
  else if (intent === 'common') kind = 'guard';
  else if (intent === 'loyal') kind = spyShown(view) ? 'suspect' : 'spy';
  else if (intent === 'together') kind = role === KING ? 'blocked' : 'agree';
  if (!kind) return null;
  return phrase(view,kind,to,random,extra);
}

// One circuit starts at the emperor's original seat. Passing counts as a
// turn, changing the trick does not restart it. Recover the boundary from
// public history so reopening a save needs no extra counters.
function shouldSpeak(ctx, chatter, notable, random) {
  const {t,view,intent} = ctx;
  const {players,me,log} = view;
  const order = seat => (seat + players.length - t.king) % players.length;
  const here = order(me);
  let start = t.actions;
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i];
    if (e.type !== 'play' && e.type !== 'pass') continue;
    if (order(e.seat) >= here) break;
    start--;
  }
  const heard = new Set();
  for (let i = t.speech.length - 1; i >= 0 && t.speech[i].at > start; i--) {
    const seat = t.speech[i].event.seat;
    if (seat && players[seat].status === 'active') heard.add(seat);
  }
  if (heard.has(me)) return false;
  const active = players.flatMap((p,i) => p.status === 'active' ? [i] : []);
  const remaining = active.filter(i => i && order(i) >= here && !heard.has(i)).length;
  const lively = chatter === 'often';
  const goal = Math.ceil(active.length / 2) + Number(lively && active.length >= 6);
  const needed = goal - heard.size;
  if (needed >= remaining) return true;
  if (needed <= 0) return random() < (lively ? .44 : .04) + (notable ? .24 : 0);

  // Give talkative characters and dramatic turns the first chance. Invite
  // quieter players next time rather than always filling from the same seats.
  const mine = t.speech.findLast(s => s.event.seat === me);
  const recent = mine && t.actions - mine.at < active.length;
  const backToBack = t.speech.at(-1)?.at === t.actions;
  const chance = needed / remaining + (intent.style.talk - .5) * .38 +
    (notable ? .22 : 0) + (recent ? -.13 : .08) - (backToBack ? .13 : 0);
  return random() < chance + (lively ? .17 : 0);
}

export function botLine(ctx, pick, chatter, random) {
  const {view, t, intent} = ctx, {me, players, table} = view;
  if (!me || chatter === 'off' || view.result || players[me].status !== 'active') return null;
  const {role, style, help, hide, lurk, intercept} = intent;
  const {move} = pick;
  const latest = t.speech.at(-1);
  const quiet = latest ? t.actions - latest.at : Infinity;
  const say = (key, target = null, extra = []) => phrase(view,key,target,random,extra);
  const lastTopics = t.speech.slice(-4);
  const recent = key => lastTopics.some(s => s.event.intent === key);
  const call = role === KING && t.distress >= .39 && !t.help && !move && !recent('help');
  const addressed = latest?.event.seat && quiet <= 1 && latest.event.target === me &&
    ['spy','guard','stop','challenge'].includes(latest.event.intent);
  const dramatic = addressed || intercept > .62 || pick.expensive || move?.n >= 5;
  if (!shouldSpeak(ctx,chatter,dramatic || call || help,random)) return null;
  if (call) return speak(view,'help',null,random);
  if (help && table && move && (pick.expensive || intercept > .65) && !t.revealed[me]) return say('rescue');
  if (move && !pick.remaining) return say('lucky');
  if (latest?.event.seat && latest.event.seat !== me && quiet <= 1 &&
      players[latest.event.seat].status === 'active' &&
      (addressed || (['help','boast','common'].includes(latest.event.intent) && random() < .65))) {
    const reply = answer(view,latest.event,random);
    if (reply) return reply;
  }
  if (latest?.event.seat && quiet <= 1 && latest.event.intent === 'yield' && table?.seat === latest.event.seat)
    return say(move ? 'refuse' : 'promise',table.seat,move ? [] : ['行，这手让你。']);
  const active = players.map((_,i) => i).filter(i => players[i].status === 'active' && i !== me && i !== t.king);
  const fast = active.sort((a,b) => t.played[b] - t.played[a])[0];
  if (lurk && fast != null && !recent('deflect')) return say('deflect',fast,t.played[fast]>=7 ? ['@才是悄悄跑的那个。'] : []);
  if (table && !recent('suspect') && t.contradiction[table.seat] && t.actions - t.contradiction[table.seat] <= players.length)
    return say('suspect',table.seat,['@，刚还说要保皇帝呢！']);
  if (fast != null && !t.out.length && !recent('spy') && !recent('stop') &&
      (t.near[fast] > .55 || t.p[fast][SPY] > .61))
    return say(t.p[fast][SPY] > .5 ? 'spy' : 'stop',fast);
  if (hide && role === GUARD && table?.seat === t.king && move) return say('common');
  if (role === SPY && hide && !move && !recent('together') && random() < .3) return say('together');
  if (move && pick.expensive && table && !recent('crush')) return say('crush',null,
    move.triples ? ['三个 2，专等你的大王！'] : move.big && table.move.small ? ['小王？我有大王！'] : []);
  if (move && move.n >= 5 && !recent('boast')) return say('boast',null,[move.n + ' 个 ' + faces[move.rank] + '，接得住吗？']);
  if (move && !table && move.rank && move.rank <= 8 && !recent('bait')) return say('bait');
  if (table && !move && table.move.big && role !== KING && hide && !recent('hidden')) return say('hidden');
  if (table && !move && (table.move.big || table.move.rank === TWO) && !recent('praise')) return say('praise',table.seat);
  if (table && !move && t.pressure[me] > 1 && !recent('yield') && random() < .35) return say('yield');
  if (role === PEOPLE && fast != null && t.p[fast][GUARD] > .53 && !recent('guard')) return say('guard',fast);
  if (table && !move && t.affinity[table.seat] > .55 && table.seat !== t.king && role !== GUARD && !recent('guard'))
    return say('guard',table.seat);
  if (move && !table) return say(recent('lead') ? 'yield' : 'lead');
  if (move) return say('tease',null,move.rank && move.rank === table.move.rank + 1 ?
    ['巧了，刚好大你一点！'] : []);
  if (table && view.log.findLast(e => e.type === 'play')?.over === me) return say('retort');
  if (t.lastTarget[me] && role !== KING && hide && !recent('common')) return say('common');
  if (active.length && !recent('nudge') && random() < .15 + style.talk * .18)
    return say('nudge',active[Math.floor(random() * active.length)]);
  return say(!recent('wait') && random() < .38 ? 'wait' : 'watch');
}
