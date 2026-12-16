import {counts, faces, describe, judge, requirement} from './rules.js';
import {KING} from './round.js';
import {names, icon, portrait, cardLabel, cardFace} from './art.js';

const el = id => document.getElementById(id);
const rendered = new Map();
const put = (id, html) => {
  if (rendered.get(id) === html) return;
  el(id).innerHTML = html;
  rendered.set(id, html);
};
export const score = n => n > 0 ? '+' + n : String(n);
export const badge = (role, guessed = false) =>
  '<span class="badge" data-role="' + role + '">' + role + (guessed ? '?' : '') + '</span>';
export const chinese = '零一二三四五六七八九';
const nameOf = i => i === 0 ? '你' : names[i];
const flourished = msg => '<span class="flourish">' + msg + '</span>';
export const outcome = ({sweep,total}) =>
  sweep ? '内奸通吃' : total > 0 ? '皇保胜出' : total < 0 ? '平民胜出' : '两营平局';

export function showBanter(view, index) {
  const {players,banter,result} = view;
  const {wave,seat,target,text} = banter[index];
  const total = players.length, current = index % total + 1;
  const delta = result.delta[seat];
  const stage = el('banter');
  stage.innerHTML = '<div class="banter-title">' + icon('chat') + '赛后斗嘴' +
    '<span>第' + chinese[wave] + '轮　' + current + ' / ' + total + '</span></div>' +
    '<div class="banter-line">' + portrait(seat) + '<div><div class="speaker"><b>' + names[seat] +
    '</b>' + badge(players[seat].role) + '<strong class="' + (delta < 0 ? 'loss' : delta > 0 ? 'gain' : '') + '">' +
    score(delta) + '</strong>' + (seat === 0 ? '<small>角色自动发言</small>' : '') +
    '</div><p></p></div></div><div class="banter-quote"></div>';
  stage.querySelector('p').textContent = text;
  const quote = stage.querySelector('.banter-quote');
  if (wave === 2) {
    const first = banter.find(line => line.wave === 1 && line.seat === target);
    quote.textContent = '回' + names[target] + '「' + first.text + '」';
  } else {
    quote.textContent = '对' + names[target] + '说';
  }
}

function seats(view, marks) {
  const size = view.players.length;
  const side = size > 6 ? [[11, 75], [11, 30]] : [[13, 57]];
  const across = size - 1 - side.length * 2;
  const topRow = {2:[34,66], 3:[25,50,75], 4:[26,42,58,74]}[across];
  const spots = [...side, ...topRow.map(x => [x, 20]), ...side.slice().reverse().map(([x,y]) => [100-x,y])];
  const passed = new Set();
  for (let j = view.log.length - 1; j >= 0 && view.table; j--) {
    if (view.log[j].type === 'play') break;
    if (view.log[j].type === 'pass') passed.add(view.log[j].seat);
  }
  const html = spots.map(([x,y], index) => {
    const i = index + 1, {role,status} = view.players[i], king = role === KING;
    const mark = role || marks[i];
    const cls = ['seat', king ? 'king' : '', i === view.turn ? 'active' : '', status !== 'active' ? 'done' : '', y === 20 ? 'top-seat' : x < 50 ? 'west' : 'east'].join(' ');
    const identity = role ? role : mark ? '推测为' + mark : '点击猜测身份';
    const identityHtml = king ? '<span class="imperial">' + icon('crown') + '皇帝</span>' :
      mark ? badge(mark,!role) : '<span class="unknown">?</span>';
    const msg = status === 'unfinished' ? '' : status === 'active' ?
      (passed.has(i) ? '<span class="speech">不出</span>' :
        i === view.turn ? '<span class="speech thinking"><b></b><b></b><b></b></span>' : '') :
      '<span class="stamp ' + status + '">' + (status === 'out' ? '走' : '关') + '</span>';
    return '<button class="' + cls + '" style="--x:' + x + '%;--y:' + y + '%" data-action="mark" data-seat="' + i +
      '" aria-label="' + names[i] + '，' + identity + '" title="' + names[i] + ' · ' + identity + '">' +
      portrait(i) + '<span class="seat-name">' + names[i] + '</span>' + identityHtml + msg + '</button>';
  });
  put('seats', html.join(''));
}

function showTable(view) {
  const {turn, table, result} = view;
  if (result) {
    put('trick', flourished(outcome(result)));
    return;
  }
  if (!table) {
    const text = turn === 0 ? '请你先出牌' : names[turn] + ' 先出牌';
    put('trick', '<div class="backs" aria-hidden="true"><i></i><i></i><i></i></div>' + flourished(text));
    return;
  }
  showPlay(table);
}

export function showPlay({seat, cards, move}) {
  const list = cards.map(card => '<span class="played" aria-label="' + cardLabel(card) + '">' + cardFace(card) + '</span>');
  put('trick', '<div class="trick-title">' + flourished(nameOf(seat) + ' 出牌') + '</div>' +
    '<div class="played-row" style="--gaps:' + Math.max(1, cards.length-1) + '">' + list.join('') + '</div>' +
    '<div class="move-name">' + (move ? describe(move) : '打出 3，走掉') + '</div>');
}

function renderHand(view, descending) {
  const root = el('hand');
  const columns = new Map();
  for (const card of view.hand) {
    if (!columns.has(card.rank)) columns.set(card.rank, []);
    columns.get(card.rank).push(card);
  }
  const piles = [...columns.values()];
  if (descending) piles.reverse();
  const phone = window.matchMedia('(max-width: 640px)').matches;
  const limit = phone || window.matchMedia('(max-height: 560px)').matches ? 5 : 7;
  const split = phone && piles.length > 8;
  const mid = Math.ceil(piles.length / 2);
  const groups = split ? [piles.slice(0, mid), piles.slice(mid)] : [piles];
  const key = view.players[0].status + limit + !!view.result + JSON.stringify(groups);
  if (root.dataset.key === key) return;
  root.dataset.key = key;
  root.classList.toggle('split', split);
  const status = view.players[0].status;
  if (status !== 'active') {
    const label = status === 'unfinished' ? '本局提前结束' :
      (status === 'out' ? '已走掉' : '已被关') + (view.result ? ' · 本局结束' : ' · 观战中');
    root.innerHTML = '<div class="watch">' + label + '</div>';
    return;
  }
  root.innerHTML = groups.map(row => '<div class="hand-row" style="--cols:' + row.length + '">' +
    row.map(pile => {
      const r = pile[0].rank;
      const visible = pile.length > limit ? [...pile.slice(0,limit-2), null, pile.at(-1)] : pile;
      const buttons = visible.map((card, i) => {
        if (!card) {
          return '<button class="count-pick" data-action="quantity" aria-label="从 ' + pile.length + ' 张 ' +
            faces[r] + ' 中选择张数" title="点此选择张数">共' + pile.length + '张⌄</button>';
        }
        const n = i === visible.length-1 ? pile.length : i+1;
        const label = r === 3 ? '3 自动留到最后' : '选择 ' + n + ' 张' + faces[r];
        return '<button class="pick" data-action="pick" data-n="' + n + '" aria-pressed="false" aria-label="' +
          label + '" title="' + label + '">' + cardFace(card) + '</button>';
      });
      return '<div class="pile" data-rank="' + r + '" style="--levels:' + Math.max(1, visible.length-1) + '">' +
        buttons.join('') + '<div class="qty"></div></div>';
    }).join('') + '</div>').join('');
}

export function updateChoice(view, selected, auto) {
  const {turn, table, result} = view;
  const mine = turn === 0 && !auto;
  const pool = counts(selected);
  for (const pile of el('hand').querySelectorAll('.pile')) {
    const n = pool[pile.dataset.rank];
    pile.classList.toggle('raised', n > 0);
    pile.querySelector('.qty').textContent = n ? '×' + n : '';
    for (const button of pile.querySelectorAll('.pick')) {
      button.setAttribute('aria-pressed', String(n >= Number(button.dataset.n)));
    }
  }
  const move = judge(selected, table?.move);
  const watching = view.players[0].status !== 'active';
  let message = '';
  if (mine) {
    if (selected.length) message = move.error || '已选 ' + describe(move);
    else if (table) message = '轮到你了' + ' · ' + requirement(table.move);
    else message = '点击手牌选择张数，点最下方可选整组';
  } else if (!result) message = (auto && !watching) ? '托管中' : (table ? names[turn] + ' 思考中…' : '');
  el('prompt').classList.toggle('problem', !!(selected.length && move.error));
  put('prompt', message);
  const action = (key, label, ico, disabled = false, primary = false) =>
    '<button class="action' + (primary ? ' primary' : '') + '" data-action="' + key + '"' +
    (disabled ? ' disabled' : '') + '>' + icon(ico) + label + '</button>';
  let actions;
  if (result) actions = action('result','查看结算','scroll',false,true) +
    (view.banter?.length ? action('next','下一局','arrow') : '');
  else if (watching) actions = action('fast','看完本局','arrow',false,true);
  else if (auto) actions = action('auto','取消托管','auto',false,true);
  else actions = action('pass','不出','pass',!mine || !table) +
      action('hint','提示','bulb',!mine) + action('play','出牌','cards',!mine || !!move.error,true);
  put('actions', actions);
  put('helpers', result || watching ? '' :
    '<button data-action="chat">' + icon('chat') + '发言</button>' +
    (selected.length ? '<button data-action="clear">' + icon('reset') + '撤选</button>' : '<button data-action="sort">' + icon('sort') + '理牌</button>') +
    '<button data-action="auto" aria-pressed="' + auto + '">' + icon('auto') + '托管</button>');
}

export function drawTable(view, ui) {
  const {players, number} = view;
  el('game').dataset.size = String(players.length);
  el('game').classList.toggle('crowded', players.length >= 7);
  el('game').classList.toggle('my-turn', view.turn === 0);
  put('round', '<span>第 ' + number + ' 局</span><span>' + chinese[players.length] + '人桌</span>');
  seats(view, ui.marks);
  showTable(view);
  const me = players[0];
  put('self', portrait(0) + '<div><div class="me-title">我' + badge(me.role) + '</div>' +
    '<div class="me-data">积分 ' + score(me.score) + (me.status === 'active' ? '<span>手牌 ' + view.hand.length + '</span>' : '') + '</div></div>');
  renderHand(view, ui.descending);
  updateChoice(view, ui.selected, ui.auto);
}
