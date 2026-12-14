import {faces, describe} from './rules.js';
import {KING, GUARD, PEOPLE, SPY, rolesFor, placePoints} from './round.js';
import {badge, score, chinese} from './table.js';
import {icon, names, portrait} from './art.js';

const button = (action, text, primary = false) =>
  '<button class="action ' + (primary ? 'primary' : '') + '" data-action="' + action + '">' + text + '</button>';
const row = (label, text) => '<div class="line"><span>' + label + '</span><strong>' + text + '</strong></div>';
const tip = text => '<p class="tip">' + text + '</p>';
const who = i => i === 0 ? '你' : names[i];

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
    '<p>当前 ' + n + ' 人桌使用 ' + (n-1) + ' 副牌，移除所有 3 再加回 ' + n + ' 张 3，共 ' + deals + ' 张。随机起座依次发完。每局重新分配身份，皇帝先出，按顺时针轮转。只有皇帝公开，点其他头像可私下标记猜测。</p>' +
    '<div class="roles">' + lineup(n) + '</div>' +
    '<p>皇帝与保子同阵营，平民自成一方。两方比名次分总和。内奸单独对比皇帝的最终名次，力争全场第一。</p>' +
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
    tip('内奸全场第一时通吃，内奸 +1，所有其他人 -1。') +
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
  return frame('身份标记', body, '', 'small');
}

export function transferText(t) {
  const fromMe = t.from === 0;
  const name = who(fromMe ? t.to : t.from);
  const card = faces[t.rank];
  if (t.type === 'tribute') return fromMe ? '你向' + name + '上贡 ' + card : name + '向你上贡 ' + card;
  return fromMe ? '你用 ' + card + ' 向' + name + '买 3' : name + '用 ' + card + ' 向你买 3';
}

export function logPanel(view) {
  const lines = view.log.map((ev, i) => {
    const action = ev.type === 'play' ? describe(ev.move) :
      ev.type === 'pass' ? '不出' : ev.type === 'out' ? '打出 3，走掉' : '被' + who(ev.by) + '关了';
    return '<div class="event ' + ev.type + '"><small>' + (i + 1) + '</small><b>' + names[ev.seat] +
      '</b><span>' + action + '</span></div>';
  });
  return frame('第 ' + view.number + ' 局牌谱',
    (view.transfers.length ? tip(view.transfers.map(transferText).join('<br>')) : '') +
    (lines.length ? lines.reverse().join('') : '<p class="center">等待第一手出牌</p>'));
}

export function statsPanel(stats, view) {
  return frame('我的战绩',
    '<div class="stat-box">' + [['已完成',stats.rounds],['得分局',stats.wins],['累计积分',score(stats.points)]]
      .map(([label,value]) => '<div><b>' + value + '</b>' + label + '</div>').join('') + '</div>' +
    (view ? '<h3>本桌积分</h3>' + view.players.map((p, i) => row(names[i], score(p.score))).join('') : '') +
    '<h3>最近对局</h3>' + (stats.recent.map(r =>
      row(chinese[r.size] + '人桌　' + badge(r.role), '第 ' + r.place + ' 名　' + score(r.delta))).join('') || '<p>还没有完成的对局。</p>') +
    tip('战绩和当前对局只保存在此浏览器。积分只用于记录游戏结果。'));
}

export function settingsPanel(n, prefs) {
  const option = (value, label, current) => '<option value="' + value + '"' + (value === current ? ' selected' : '') + '>' + label + '</option>';
  const speeds = [[1500,'慢速'],[850,'常速'],[380,'快速'],[80,'极速']];
  const sound = '<select id="volume" aria-label="音效">' + option('on','开',prefs.sound ? 'on':'off') + option('off','关',prefs.sound ? 'on':'off') + '</select>';
  const controls = row('音效',sound) +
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

export function resultPanel(view, marks) {
  const {result, players} = view;
  const {order, points, delta, total, sweep, spyWins} = result;
  const outcome = sweep ? '内奸通吃' : total > 0 ? '皇保胜出' : total < 0 ? '平民胜出' : '两营平局';
  const marked = Object.keys(marks);
  const correct = marked.filter(i => marks[i] === players[i].role);
  const rows = order.map((i,pos) => '<tr' + (i === 0 ? ' class="mine"' : '') + '><td>' + (pos+1) +
    '</td><td>' + names[i] + '</td><td>' + badge(players[i].role) + '</td><td>' + (players[i].status === 'out' ? '走' : '关') +
    '</td><td>' + (points[i] === null ? '—' : score(points[i])) +
    '</td><td class="' + (delta[i] > 0 ? 'gain' : 'loss') + '">' + score(delta[i]) + '</td><td>' + score(players[i].score) + '</td></tr>');
  return frame('第 ' + view.number + ' 局 · ' + outcome,
    '<p class="center">皇保 ' + score(total) + ' 分　平民 ' + score(-total) + ' 分　内奸' + (spyWins ? '胜' : '负于') + '皇帝</p>' +
    '<table><thead><tr><th>名次</th><th>玩家</th><th>身份</th><th>走关</th><th>名次分</th><th>本局</th><th>累计</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' +
    (marked.length ? tip('身份猜中 ' + correct.length + ' / ' + marked.length + '　' + marked.map(i =>
      names[i] + ' 猜' + marks[i] + (correct.includes(i) ? ' ✓' : ' ×')).join('　')) : '') +
    tip('下一局' + (sweep ? '所有人向内奸上贡。' : '每位扣分者向每位得分者上贡一张牌。') + '上贡后再买 3。'),
    button('log','回看牌谱') + button('next','下一局' + icon('arrow'),true));
}
