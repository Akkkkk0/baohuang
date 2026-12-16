import {faces, describe} from './rules.js';
import {KING, GUARD, PEOPLE, SPY, rolesFor, placePoints} from './round.js';
import {badge, score, chinese, outcome} from './table.js';
import {icon, names, portrait} from './art.js';
import {topics} from './dialogue.js';
import {character} from './beliefs.js';

const button = (action, text, primary = false) =>
  '<button class="action ' + (primary ? 'primary' : '') + '" data-action="' + action + '">' + text + '</button>';
const row = (label, text) => '<div class="line"><span>' + label + '</span><strong>' + text + '</strong></div>';
const tip = text => '<p class="tip">' + text + '</p>';
const who = i => i === 0 ? '你' : names[i];
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function frame(title, body, footer = '', more = '') {
  return '<div class="sheet ' + more + '"><div class="panel-top"><h2 id="panel-title">' + title +
    '</h2><button aria-label="关闭" data-action="close">' + icon('close') + '</button></div>' +
    '<div class="panel-body">' + body + '</div>' + (footer ? '<div class="panel-bottom">' + footer + '</div>' : '') + '</div>';
}

export function lineup(n) {
  const roles = rolesFor(n);
  return [KING, GUARD, PEOPLE, SPY].map(role =>
    '<span>' + badge(role) + ' × ' + roles.filter(r => r === role).length + '</span>').join('');
}

export function rulesPanel(n) {
  const deals = (n - 1) * 50 + n;
  return frame('游戏规则',
    '<h3>一桌三方</h3>' +
    '<p>当前 ' + n + ' 人桌使用 ' + (n-1) + ' 副牌，移除所有 3 再加回 ' + n + ' 张 3，共 ' + deals + ' 张。随机起座依次发完。每局重新分配身份，皇帝先出，按顺时针轮转。开局只有皇帝公开。每人走掉或被关时立即亮明身份。点身份未明的头像可私下标记猜测。</p>' +
    '<div class="roles">' + lineup(n) + '</div>' +
    '<p>皇帝与保子同阵营，平民自成一方。两方比名次分总和。内奸单独对比皇帝的最终名次，力争全场第一。</p>' +
    '<h3>发言与猜身份</h3><p>点「发言」向全桌喊话，也可以先选头像，再点一句话的主题。皇帝可以求救，其他人可以冒充平民、假意护驾。电脑会听牌桌上的话，也可能骗你。结算前，全桌亮明身份，分两轮斗嘴，你的角色也会自动接话。点「查看结算」可跳过，点「回放斗嘴」可重看。所有发言都可在牌谱回看。点头像做的身份标记仅自己可见。</p>' +
    '<h3>出牌与接牌</h3>' +
    '<p>大王 ＞ 小王 ＞ 2 ＞ A ＞ K ＞ Q ＞ J ＞ 10 … 4。一次出任意张同点牌。接普通牌须同张数且点数更大，可混用大小王补足张数。例：4 张 8 加 2 张小王可以压 6 张 5。</p>' +
    '<p>对方用了王，普通牌部分必须同张数、点数更大，不能用王替代。其他部分同时逐一对应。</p>' +
    row('对方每张小王', '接一张大王') + row('对方每张大王', '接三张 2') + row('对方每组压王的 222', '接任意三个王') +
    tip('6 张 5 ＋ 小王 ＋ 大王，可用 6 张 7 ＋ 大王 ＋ 三张 2 接。再接可用 6 张 8 ＋ 三张 2 ＋ 任意三个王。普通三张 2 仍按三张同点牌处理。') +
    '<p>点一叠中的第几张就选几张，点最下方选整叠，再点取消。牌多时可点击「共几张」挑选准确张数。连续点「提示」可切换合法出法。「不出」只跳过本次。其他在场玩家都不接时，由最后出牌者重新领出。</p>' +
    '<h3>走掉与被关</h3>' +
    '<p>3 只能留到最后。只剩 3 时，最后一手若被接，立即被关。若没人接，自动出 3 走掉，由下一家领出。最后只剩一人在场时自动走完。无人能直接看到别人的手牌数。</p>' +
    '<h3>名次与积分</h3><p>先走的名次高，先被关的名次低。内奸不占名次分，本桌的名次分从高到低为 ' +
    placePoints(n).map(score).join('、') + '。名次分用于判定阵营胜负，累计积分另算。</p>' +
    row('皇保胜出', '赢内奸 +1，输内奸 +0.5') +
    row('皇保战平', '赢内奸 +0.5，输内奸 -0.5') +
    row('皇保落败', '赢内奸 -0.5，输内奸 -1') +
    row('平民', '胜 +1，平 0，负 -1') + row('内奸对皇帝', '胜 +1，负 -1') +
    tip('内奸第一个打出 3 走掉时，立即通吃并结束本局。内奸 +1，其他人各 -1，下一局都向内奸上贡。') +
    '<h3>下一局</h3><p>先上贡再买 3。上一局每位扣分者给每位得分者一张牌，0 分者不参与。没拿到 3 的玩家再向有多张 3 的玩家换一张。两种支付都从 2、A、K 依次往下，不动王和 3。牌谱只显示与你相关的交换。</p>',
    button('close','知道了',true));
}

export function quantityPanel(rank, total, current) {
  const buttons = Array.from({length:total + 1}, (_,n) =>
    '<button data-action="setCount" data-rank="' + rank + '" data-n="' + n + '" aria-pressed="' +
    (n === current) + '">' + (n === 0 ? '清除' : n) + '</button>');
  return frame('选择 ' + faces[rank] + ' 的张数', '<div class="number-list">' + buttons.join('') + '</div>', '', 'small');
}

export function markPanel(view, i, mark) {
  const role = view.players[i].role;
  const choices = [GUARD, PEOPLE, SPY, '未知'];
  const body = '<div class="mark-head">' + portrait(i) + '<strong>' + names[i] + '</strong></div>' +
    (role ? '<p class="center">公开身份　' + badge(role) + '</p>' :
      '<p class="center">你的猜测只有自己能看到</p><div class="mark-list">' +
      choices.map(r => '<button data-action="guess" data-seat="' + i + '" data-guess="' + r + '" aria-pressed="' +
        ((mark || '未知') === r) + '">' + badge(r) + '</button>').join('') + '</div>');
  const canTalk = !view.result && view.players[0].status === 'active' && view.players[i].status === 'active';
  return frame('身份标记', body, canTalk ? '<button class="action" data-action="chat" data-seat="' + i +
    '">' + icon('chat') + '对' + names[i] + '发言</button>' : '', 'small');
}

export function chatPanel(view, target = null) {
  const seats = view.players.map((p,i) => i).filter(i => i && view.players[i].status === 'active');
  const faces = [null,...seats].map(i => '<button data-action="address" data-seat="' + (i ?? '') +
    '" aria-pressed="' + (i === target) + '">' +
    (i ? portrait(i) + names[i] : '<span class="all-talk">' + icon('chat') + '</span>全桌') + '</button>');
  const options = topics(view,target).map(([key,label]) => '<button data-action="say" data-intent="' + key +
    '" data-seat="' + (target ?? '') + '">' + label + '</button>');
  return frame('牌桌发言','<div class="audience">' + faces.join('') + '</div>' +
    '<div class="to-whom">' + (target ? '对' + names[target] + '说' : '对全桌说') + '</div>' +
    '<div class="topics">' + options.join('') + '</div>' +
    '<p class="public-note">点主题即发言，所有人都能听到。</p>', '', 'chat-panel');
}

export function transferText(t) {
  const fromMe = t.from === 0;
  const name = who(fromMe ? t.to : t.from);
  const card = faces[t.rank];
  if (t.type === 'tribute') return fromMe ? '你向' + name + '上贡 ' + card : name + '向你上贡 ' + card;
  return fromMe ? '你用 ' + card + ' 向' + name + '买 3' : name + '用 ' + card + ' 向你买 3';
}

// Keep the exchanges together without renumbering moves in the public log.
function banterLog(view, expanded) {
  if (!view.result || !view.banter?.length) return '';
  const lines = view.banter;
  const replies = new Map(lines.filter(e => e.wave === 2).map(e => [e.target,e]));
  const say = e => '<div><b>' + names[e.seat] + '</b>' + badge(view.players[e.seat].role) +
    '<span>' + escape(e.text) + '</span></div>';
  return '<details class="banter-log"' + (expanded ? ' open' : '') + '><summary>赛后斗嘴 · ' +
    replies.size + ' 组对话</summary>' + lines.filter(e => e.wave === 1).map(e =>
    '<div class="exchange">' + say(e) + say(replies.get(e.seat)) + '</div>').join('') + '</details>';
}

export function logPanel(view, speechOnly = false) {
  const lines = view.log.map((ev, i) => {
    if (speechOnly && ev.type !== 'say') return '';
    const action = ev.type === 'say' ? '「' + escape(ev.text) + '」' : ev.type === 'play' ? describe(ev.move) :
      ev.type === 'pass' ? '不出' : ev.type === 'out' ? '打出 3，走掉' : '被' + who(ev.by) + '关了';
    const reveal = ev.type === 'out' || ev.type === 'closed' ? ' ' + badge(view.players[ev.seat].role) : '';
    return '<div class="event ' + ev.type + '"><small>' + (i + 1) + '</small><b>' + names[ev.seat] +
      '</b><span>' + action + reveal + '</span></div>';
  }).filter(Boolean);
  return frame('第 ' + view.number + ' 局牌谱',
    (!speechOnly && view.transfers.length ? tip(view.transfers.map(transferText).join('<br>')) : '') +
    banterLog(view,speechOnly) +
    (lines.length ? lines.reverse().join('') : view.banter?.length ? '' : '<p class="center">' + (speechOnly ? '还没有人发言' : '等待第一手出牌') + '</p>'),
    button(speechOnly ? 'log' : 'speeches',speechOnly ? '完整牌谱' : '只看发言') +
    (view.result ? button('result','回到结算',true) : button('close','继续对局',true)));
}

export function statsPanel(stats, view) {
  return frame('我的战绩',
    '<div class="stat-box">' + [['已完成',stats.rounds],['得分局',stats.wins],['累计积分',score(stats.points)]]
      .map(([label,value]) => '<div><b>' + value + '</b>' + label + '</div>').join('') + '</div>' +
    (view ? '<h3>本桌积分</h3>' + view.players.map((p, i) => row(names[i], score(p.score))).join('') : '') +
    '<h3>最近对局</h3>' + (stats.recent.map(r =>
      row(chinese[r.size] + '人桌　' + badge(r.role), (r.place == null ? '内奸通吃' : '第 ' + r.place + ' 名') + '　' + score(r.delta))).join('') || '<p>还没有完成的对局。</p>') +
    tip('战绩和当前对局只保存在此浏览器。积分只用于记录游戏结果。'));
}

export function settingsPanel(n, prefs) {
  const option = (value, label, current) => '<option value="' + value + '"' + (value === current ? ' selected' : '') + '>' + label + '</option>';
  const speeds = [[1500,'慢速'],[850,'常速'],[380,'快速'],[80,'极速']];
  const sound = '<select id="volume" aria-label="音效">' + option('on','开',prefs.sound ? 'on':'off') + option('off','关',prefs.sound ? 'on':'off') + '</select>';
  const controls = row('音效',sound) + row('电脑发言','<select id="chatter" aria-label="电脑发言">' +
    [['normal','适中'],['often','热闹'],['off','关闭']].map(([v,k]) => option(v,k,prefs.chatter ?? 'normal')).join('') + '</select>') +
    row('电脑出牌速度','<select id="speed" aria-label="电脑出牌速度">' + speeds.map(([v,k]) => option(v,k,prefs.speed)).join('') + '</select>');
  if (!n) return frame('游戏设置',controls,button('close','完成',true),'small');
  return frame('对局设置',controls +
    '<h3>另开一桌</h3>' +
    row('桌上人数','<select id="size" aria-label="桌上人数">' + [5,6,7,8,9].map(v => option(v,chinese[v] + '人桌',n)).join('') + '</select>') +
    tip('另开一桌会结束当前对局、重置本桌积分与上贡关系。已完成的战绩仍会保留。'),
    button('restart','另开一桌') + button('close','继续游戏',true), 'small');
}

export function confirmPanel(n, home = false) {
  return frame('另开' + chinese[n] + '人桌', '<p>新牌桌会替换原有进度，重置本桌积分和上贡关系，保留历史战绩。确定开桌吗？</p>',
    button(home ? 'close' : 'settings','返回') + button('confirm','确定开桌',true), 'small');
}

function reviewDetails(view,reviews) {
  if (!view.result || !reviews.length) return '';
  const sections = view.players.map(({role}, me) => {
    const items = reviews.filter(entry => entry.seat === me);
    if (!items.length) return '';
    const rows = items.map(e => {
      const action = view.log[e.index];
      const notes = [];
      if (e.mask) notes.push('用小牌压皇帝，掩饰身份');
      if (e.help) notes.push('判断皇帝需要帮助');
      if (e.blocked) notes.push('优先拦截');
      if (e.split) notes.push(action.over == null ? '拆组领出' : '拆组跟牌');
      if (e.reserve) notes.push('留 ' + escape(e.reserve) + ' 收尾');
      if (e.bait) notes.push('按皇帝已出的牌估计张数，出小牌引他跟，再留大牌反压');
      if (e.waiting) notes.push('放过这手，把大牌留给皇帝');
      if (e.safe) notes.push('按已知牌面，没人能接');
      if (e.revised) notes.push('推演后改变初选');
      const detail = e.trials ? '推演 ' + e.trials + ' 种牌局' : '直接判断';
      return '<div class="review"><b>第 ' + (e.index+1) + ' 条 · ' + escape(e.plan) + '</b>　' +
        (action.move ? describe(action.move) : '不出') + (notes.length ? '<br>' + notes.join('，') : '') +
        '<small>' + detail + (role === KING ? '' : ' · 估计身份暴露概率 ' + e.risk + '%') + '</small></div>';
    });
    return '<details><summary>' + names[me] + '　' + badge(role) + '　' +
      character({me,cast:view.cast,number:view.number}).name + '</summary>' + rows.join('') + '</details>';
  });
  return '<div class="reviews"><h3>局后揭秘</h3><p>展开查看电脑当时的判断。序号对应牌谱，概率为估计值。</p>' +
    sections.join('') + '</div>';
}

export function resultPanel(view, marks, reviews = []) {
  const {result, players} = view;
  const {order, points, delta, total, sweep, spyWins} = result;
  const marked = Object.keys(marks);
  const correct = marked.filter(i => marks[i] === players[i].role);
  const status = {out:'走',closed:'关',unfinished:'在场',active:'在场'};
  const rows = order.map((i,pos) => '<tr' + (i === 0 ? ' class="mine"' : '') + '><td>' + (players[i].status === 'unfinished' ? '—' : pos+1) +
    '</td><td>' + names[i] + '</td><td>' + badge(players[i].role) + '</td><td>' + status[players[i].status] +
    '</td><td>' + (points[i] === null ? '—' : score(points[i])) +
    '</td><td class="' + (delta[i] > 0 ? 'gain' : delta[i] < 0 ? 'loss' : '') + '">' + score(delta[i]) + '</td><td>' + score(players[i].score) + '</td></tr>');
  return frame('第 ' + view.number + ' 局 · ' + outcome(result),
    '<p class="center">' + (sweep ? who(order[0]) + '率先走掉，内奸 +1，其他人各 -1。' :
      '皇保 ' + score(total) + ' 分　平民 ' + score(-total) + ' 分　内奸' + (spyWins ? '胜' : '负于') + '皇帝') + '</p>' +
    '<table><thead><tr><th>名次</th><th>玩家</th><th>身份</th><th>状态</th><th>名次分</th><th>本局</th><th>累计</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' +
    (marked.length ? tip('身份猜中 ' + correct.length + ' / ' + marked.length + '　' + marked.map(i =>
      names[i] + ' 猜' + marks[i] + (correct.includes(i) ? ' ✓' : ' ×')).join('　')) : '') +
    tip('下一局' + (sweep ? '其余每人向内奸上贡一张牌。' : '每位扣分者向每位得分者上贡一张牌。') + '上贡后再买 3。') +
    reviewDetails(view,reviews),
    button('log','回看牌谱') + (view.banter?.length ? button('replay','回放斗嘴') : '') +
    button('next','下一局' + icon('arrow'),true), 'results');
}
