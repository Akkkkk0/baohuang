import {names} from './art.js';
import {KING, GUARD, PEOPLE, SPY, royal} from './round.js';

// Each opener travels with its comeback. @ is the other speaker's name.
const lines = {
  abandoned: [
    ['队友咧？队友咧？','在呢，正给陛下找台阶下。'],
    ['朕的保子是按时辰上班的？','对，您驾崩那会儿刚下班。'],
    ['@，你保的是对面吧？','臣尽力了，您是真扶不起来。'],
    ['保子出来走两步，朕看看活的。','走两步可以，背您走真不行。']
  ],
  unanswered: [
    ['@，朕喊救命的时候你开免打扰了？','听见了，你那牌得喊华佗。'],
    ['朕都喊救驾了，还要预约？','您前面还有八位，叫号没听见？'],
    ['喊护驾喊到嗓子都哑了！','喊得挺响，牌是一张没大。']
  ],
  hopeless: [
    ['这废物皇帝，保了个寂寞！','保了个寂寞？朕看你就保了自己！'],
    ['陛下，下把咱俩换个工位吧。','行，你当皇帝，朕也在边上看。'],
    ['我能保驾，没说我能改命啊！','朕下把先改个保子。'],
    ['别人保皇，我搁这儿扶贫呢。','扶贫没看见，补刀倒挺熟练。']
  ],
  loyal: [
    ['@，这把救驾有功，封个侯！','侯先放着，贡牌分我两张。'],
    ['这保子好使，下把还点你！','加钱！陪陛下打牌太费心了。'],
    ['护驾的留下，今晚加鸡腿。','臣想要两只，另一只压压惊。']
  ],
  credit: [
    ['陛下，夸我，趁热！','爱卿好手段，邀功比出牌还快。'],
    ['这皇位少说有我半个屁股！','龙椅坐不下，赐你个小板凳。'],
    ['陛下，记得给个五星好评。','五星，附评一句，嘴有点碎。']
  ],
  clumsy: [
    ['@，你连自己人都关啊？','我本来想给你垫个脚，踩重了。'],
    ['自己人关自己人，家教真严。','大水冲了龙王庙，我的我的。'],
    ['@，我那张 3 是碍着你了？','手比脑子快了，给你磕一个。']
  ],
  locked: [
    ['@，关我的时候笑挺大声啊！','你那张 3 在门缝里我都看见了。'],
    ['@，关我这事我记小本上了。','记全点，落款写上我大名。'],
    ['我都摸到门把了，你给我关了？','顺手还反锁了，不用谢。']
  ],
  disguise: [
    ['@，你刚才还说自己是平民！','对啊，我说的时候自己都信了。'],
    ['@，说好的老百姓呢？','体验一下民间生活，怎么了？'],
    ['@，假扮平民，演技可以啊！','谢邀，下部戏缺个搭档，来吗？']
  ],
  undercover: [
    ['@，你是保子还压朕？','臣不压两手，平民能拉我进群？'],
    ['压朕还挺起劲，原来是自己人！','演得真吧？差点给自己演信了。'],
    ['@，你那手压朕是几个意思？','骗过对面之前，得先骗过您呀。']
  ],
  fakeLoyal: [
    ['@，刚谁说要护驾来着？','我就喊了一嗓子，还真要干活啊？'],
    ['好一个假保子，朕差点信了！','差点？看来下回还得喊大声点。'],
    ['@，朕差点把你当忠臣了！','差点就领到俸禄了，可惜可惜。']
  ],
  caught: [
    ['@，我是不是早猜中你了？','猜中了还问，等我给你颁奖？'],
    ['看吧，@的身份我说对了！','就你眼尖，下把给你蒙上。']
  ],
  wrong: [
    ['@，我竟然把你身份猜反了！','我本来挺慌的，你一猜我就稳了。'],
    ['@，你也太能演了，我都猜错了。','别硬夸，你自己脑补的戏更多。']
  ],
  sweep: [
    ['通吃！都别走，排队上贡！','还排队？你怎么不发个号呢！'],
    ['开个收贡群，麻烦各位进一下。','能退群吗？我跟群主不熟。'],
    ['这一桌的贡牌，我全包了！','吃这么多，下把撑得走不动！'],
    ['诸位打得好啊，全给我打工了。','工资呢？还得倒贴你一张？']
  ],
  robbed: [
    ['@，你一个内奸吃一整桌？','没办法，诸位太热情了，非要请。'],
    ['@，能不能给我免个贡？','能啊，下把你也拿个第一。'],
    ['@，跑这么快，鞋都掉了！','没事，拿第一就行，鞋送你了。']
  ],
  asleep: [
    ['@，说好的盯内奸呢？','盯了，眼睁睁看他拿的第一。'],
    ['都在抓内奸，谁抓到了？','我抓到了，刚加上他收贡的群。'],
    ['内奸跑了，咱俩还搁这儿研究呢。','研究明白了，得上贡。'],
    ['刚才谁给内奸放的行？','你别翻牌谱，咱有话好好说。'],
    ['我交的这叫贡？这叫学费！','同学，往边上坐坐，我也报了。'],
    ['这局唯一的默契就是一起输。','下局继续默契，先逮内奸。'],
    ['咱这一桌，凑不出一只拦路虎？','能，刚好都在给内奸让路。'],
    ['大家把锅分一分，别挤。','我拿锅铲，锅你留着。'],
    ['内奸吃席，咱俩坐小孩那桌？','小孩那桌好歹有菜，咱俩是菜。'],
    ['@，刚才还在内斗，好玩吧？','好玩，内奸都看乐了。'],
    ['咱们再吵两句，内奸都到家了。','到家了也得回来，贡还没收呢。'],
    ['我宣布，抓内奸小队就地解散！','别散啊，改名叫送贡小队。']
  ],
  spyWin: [
    ['我只要跑赢皇帝，嘿嘿。','你倒是会挑对手啊！'],
    ['皇帝还在后头，我先领分了。','一分而已，看把你美的。'],
    ['赢了皇帝，这一分我就笑纳了。','下把把你名字写大点，全桌盯着。'],
    ['皇帝排我后面，这趟没白来！','记住你了，下回先查你身份。']
  ],
  spyLoss: [
    ['千算万算，让皇帝跑前头了。','算漏一条，皇帝也长腿了。'],
    ['我这内奸当得像个编外保子。','那你去问问，能领俸禄不？'],
    ['早知道就盯死皇帝了！','来晚了，下把请早点排队。']
  ],
  outrun: [
    ['逮着内奸了，皇帝比你快！','别催，已经在练起跑了。'],
    ['@，内奸当得挺忠心啊。','下把我争取当个叛逆的。'],
    ['内奸倒挺懂规矩，皇帝先请？','下回不讲礼数了，你等着。']
  ],
  escaped: [
    ['@，你啥时候溜到皇帝前头的？','就趁你们互相瞪眼那会儿。'],
    ['还真让内奸赢了皇帝！','嘘，低调，我还想再来一把。'],
    ['@，下把开局就查你。','随便查，身份又得重新发。']
  ],
  draw: [
    ['得，忙活半天，零分下班。','往好处想，明儿不用上贡。'],
    ['平局！我这一身汗算谁的？','算锻炼身体，血赚。'],
    ['牌打了，分没动，主打陪伴。','谢谢陪伴，下回陪个赢的。'],
    ['打了个平手，要不给我算赢？','行，嘴上这局你赢了。']
  ],
  edge: [
    ['同样是平局，我多捞了半分！','半分也得瑟？我给你鼓半个掌。'],
    ['平民打平，皇保还有半分拿。','行，那你去找内奸要贡。'],
    ['咱俩打平，内奸送了我半分。','这人情你可得记好了。'],
    ['我赚了半分，你们呢？','我们赚了个清静，不收也不交。']
  ],
  short: [
    ['明明打平，我还得倒贴半分！','内奸也得吃饭嘛。'],
    ['说好平手，怎么我还扣分？','这事儿你得找内奸算。'],
    ['你们平民真好，打平不扣分。','心动了？下把欢迎入伙。'],
    ['跟你们打平，半分丢给内奸了。','知足吧，没让人家通吃。']
  ],
  halfWin: [
    ['半分也是分，朕先收着！','赏钱不会也给我劈成两半吧？'],
    ['朕赢了半分，够不够摆酒？','够，给您倒半杯热水。']
  ],
  halfLoss: [
    ['朕就差这半分的面子啊！','给您留了半张，先凑合用吧。'],
    ['扣了半分，谁来背这半口锅？','臣只背锅盖，剩下您拿好。']
  ],
  brag: [
    ['赢了不嘲讽，那不白赢了？','台词背这么熟，憋了几把啊？'],
    ['@，菜就多练。','在练了，拿你当陪练。'],
    ['这把有难度吗？我问真的。','有，忍住不怼你挺难的。'],
    ['@，下把上贡记得挑张大的。','挑好了，专挑你最不缺的。'],
    ['赢得太轻松，差点睡着了。','睡吧，梦里你还能连赢十把。'],
    ['@，这波怎么说，服不服？','服了，尤其是你这张嘴。'],
    ['不好意思，这分烫手，我先收了。','怕烫就放下，我手凉。']
  ],
  salty: [
    ['@，有本事下把还坐这儿！','坐着呢，等你上贡。'],
    ['这把不算，刚才在调座椅。','椅子没问题，建议换个人坐。'],
    ['我差一点，就差那么一点！','对，就差赢了。'],
    ['@，你等我拿副好牌试试！','行，顺便拿个好点的借口。'],
    ['重开！这副牌跟我八字不合。','怪牌之前，咱先看看牌谱？'],
    ['@，赢一次够你吹一年了吧？','一年哪够，我准备写进族谱。']
  ],
  teammates: [
    ['@，这局的锅你扫码自取吧。','我扫了，上面写的你名字。'],
    ['@，你到底哪头的啊？','跟你一头的，倒霉那头。'],
    ['@，你演对面演得太像了！','你倒没演，菜得特别真诚。'],
    ['咱俩配合得真好，下把别配了。','巧了，我也想给对面上点强度。'],
    ['@，这把你是来凑人数的？','凑两个人一起挨骂，你不孤单。']
  ],
  gloat: [
    ['对面，菜就多练！','小点声，真练会了咱俩赢谁去？'],
    ['对面这把谁是最佳队友？','都挺好，少一个咱都赢不了。'],
    ['咱俩赢了，对面在分锅呢。','让他们快点，咱俩还等着分贡。'],
    ['对面打得挺好，下次还来啊！','对，下把也请保持这个水平。']
  ],
  celebrate: [
    ['@，咱俩这配合值几分？','十分！给你一分，剩下归我。'],
    ['这把我带飞，没意见吧？','没意见，你飞，我在底下扛着。'],
    ['@，谁说咱俩没默契的？','就是，连抢功都同一时间。'],
    ['咱这边赢了，谁请客？','你请，谁让你先开口的。']
  ]
};

// A few character-specific boasts can replace the usual winner's taunt.
const boasts = {
  1:['过五关斩六将，顺路赢把牌。','关将军，您把走麦城那段也讲讲？'],
  2:['说曹操曹操到，说上贡呢？','说上贡，曹操嘴都笑歪了。'],
  3:['这就输了呀？我还没玩够呢。','那你把分还我，咱再玩一次。'],
  4:['亮掐指一算，你得上贡。','这还用算？结算上都写着呢！'],
  5:['还有谁！站出来跟俺再来一局！','你先把嗓门调小点，我没聋。'],
  6:['这一桌，子龙还能再赢七回！','先别七进七出了，坐下发牌。'],
  7:['江东父老等着看我收贡呢。','收一张牌，至于惊动整个江东？'],
  8:['赢都赢了，我就不笑你了。','那你嘴角倒是往下压一压呀！']
};

function shuffled(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}

function exchanges({players, result, log}, random, previous) {
  const {delta, sweep, spyWins, points} = result;
  const seats = players.map((_, i) => i);
  const roles = players.map(p => p.role);
  const options = [];
  function offer(a, b, theme, weight) {
    options.push({a,b,theme,priority:weight + random() * 4});
  }
  const king = roles.indexOf(KING);
  const help = log.some(e => e.intent === 'help' && e.seat === king);
  const pretending = new Set(log.filter(e => e.intent === 'common' && roles[e.seat] !== PEOPLE).map(e => e.seat));
  const challenged = new Set(log.filter(e => e.type === 'play' && e.over === king).map(e => e.seat));
  const claims = {spy:SPY, guard:GUARD, people:PEOPLE};
  for (const e of log) {
    if (e.type === 'closed') {
      const same = royal(roles[e.seat]) ? royal(roles[e.by]) : roles[e.seat] === roles[e.by];
      offer(e.seat,e.by,same ? 'clumsy' : 'locked',same ? 10 : 5);
    }
    if (e.intent === 'loyal' && !royal(roles[e.seat])) offer(king,e.seat,'fakeLoyal',5);
    if (e.type === 'say' && claims[e.intent] && e.target != null && e.seat !== e.target) {
      offer(e.seat,e.target,roles[e.target] === claims[e.intent] ? 'caught' : 'wrong',3);
    }
  }
  for (const a of seats) for (const b of seats) {
    if (a === b) continue;
    const role = roles[a], other = roles[b], win = delta[a] > 0;
    if (pretending.has(b)) offer(a,b,'disguise',4);
    if (role === SPY) {
      offer(a,b,sweep ? 'sweep' : spyWins ? 'spyWin' : 'spyLoss',sweep ? 13 : other === KING ? 7 : 6);
    } else if (other === SPY) {
      offer(a,b,sweep ? 'robbed' : spyWins ? 'escaped' : 'outrun',role === KING ? 4 : 1);
    } else if (sweep) {
      offer(a,b,'asleep',2);
    } else if (delta[a] === 0) {
      offer(a,b,'draw',2);
    } else if (role === KING && other === GUARD) {
      if (challenged.has(b)) offer(a,b,'undercover',5);
      if (!win && help) offer(a,b,'unanswered',9);
      if (Math.abs(delta[a]) === .5) offer(a,b,win ? 'halfWin' : 'halfLoss',6);
      offer(a,b,win ? 'loyal' : 'abandoned',win ? 4 : 7);
    } else if (role === GUARD && other === KING) {
      offer(a,b,win ? 'credit' : 'hopeless',win ? 6 : 9);
    } else if (role === other) {
      if (win) offer(a,b,random() < .5 ? 'gloat' : 'celebrate',1);
      else offer(a,b,'teammates',points[b] < points[a] ? 4 : 2);
    } else if (delta[b] === 0) {
      offer(a,b,win ? 'edge' : 'short',0);
    } else {
      offer(a,b,win ? 'brag' : 'salty',win ? 4 : 1);
    }
  }

  // Match each speaker to a different respondent. With two pairs left,
  // never leave a player as their own only possible respondent.
  const openers = new Set(seats), responders = new Set(seats);
  const pairs = [], used = new Set();
  for (const {a,b,theme} of options.sort((x,y) => y.priority - x.priority)) {
    if (!openers.has(a) || !responders.has(b)) continue;
    if (openers.size === 2 && [...openers].some(i => i !== a && i !== b && responders.has(i))) continue;
    const choices = lines[theme].filter(pair => !used.has(pair));
    if (!choices.length) continue;
    // The comeback contains no name substitution, so it also identifies the
    // same joke if the seats changed between games.
    const fresh = choices.filter(pair => !previous.has(pair[1]));
    const pool = fresh.length ? fresh : choices;
    const boast = theme === 'brag' && boasts[a];
    const pair = boast && !previous.has(boast[1]) && random() < .35 ? boast : pool[Math.floor(random() * pool.length)];
    used.add(pair);
    pairs.push({a,b,pair});
    openers.delete(a);
    responders.delete(b);
    if (!openers.size) break;
  }
  return pairs;
}

export function banter(view, random = Math.random, last = []) {
  if (!view.result) return [];
  const pairs = exchanges(view,random,new Set(last.map(line => line.text)));
  const first = shuffled(pairs,random);
  const second = shuffled(pairs,random);
  // A single avatar shouldn't deliver two consecutive lines across the cut.
  if (random() < .55) {
    // Let the last remark start a direct back-and-forth across the two waves.
    const last = second.indexOf(first.at(-1));
    [second[0],second[last]] = [second[last],second[0]];
  } else if (second[0].b === first.at(-1).a) second.push(second.shift());
  function line(wave,seat,target,phrase) {
    const text = phrase.replaceAll('@',target === 0 ? '你' : names[target]).replace(/^你，/,'');
    return {wave,seat,target,text};
  }
  return [
    ...first.map(({a,b,pair}) => line(1,a,b,pair[0])),
    ...second.map(({a,b,pair}) => line(2,b,a,pair[1]))
  ];
}
