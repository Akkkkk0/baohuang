import {BIG, SMALL, faces} from './rules.js';

export const names = ['我', '关羽', '曹操', '小乔', '诸葛亮', '张飞', '赵云', '孙权', '貂蝉'];
const portraits = [0, 3, 1, 2, 4, 5, 6, 7, 8];
const icons = {
  chat: '<path d="M9 19h9a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v7a4 4 0 0 0 4 4v3l4-3"/><path stroke-width="2.7" d="M7.5 11.5h.1m4.4 0h.1m4.4 0h.1"/>',
  home: '<path d="m2 11 10-9 10 9m-17-2v12h5v-7h4v7h5V9"/>',
  sound: '<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted: '<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  gear: '<path d="M10 2h4l.6 2.5 2.3 1.3 2.5-.7 2 3.5-1.9 1.9v3l1.9 1.9-2 3.5-2.5-.7-2.3 1.3L14 22h-4l-.6-2.5-2.3-1.3-2.5.7-2-3.5 1.9-1.9v-3L2.6 8.6l2-3.5 2.5.7 2.3-1.3z"/><circle cx="12" cy="12" r="3.4"/>',
  scroll: '<path d="M6 4h13a2 2 0 0 1 2 2v2h-4V6a2 2 0 0 1 2-2M5 16V6a2 2 0 0 1 2-2m10 4v10a2 2 0 0 1-4 0v-2H2v2a2 2 0 0 0 2 2h11M8 8h5m-5 4h5"/>',
  book: '<path d="M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5.5 9h3M15.5 9h3"/>',
  chart: '<path d="M3 20V10h5v10M10 20V4h5v16m2 0v-7h4v7M2 20h20"/>',
  crown: '<path fill="currentColor" stroke="none" d="m1 5 6 4 5-7 5 7 6-4-3 12H4zm3 14h16v2H4z"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  bulb: '<path d="M9 17v-1a7 7 0 1 1 6 0v1zm1 4h4M9.5 9a3 3 0 0 1 2.6-3"/>',
  sort: '<path d="M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4"/>',
  auto: '<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M12 7V3m-2 0h4M8.5 12v2m7-2v2M1 12v3m22-3v3"/>',
  cards: '<rect x="9" y="4" width="12" height="17" rx="2" transform="rotate(10 15 12.5)"/><path d="m7 5-2.9 1Q2 6.5 2.4 9l2 10M15 10l-2 2.5 2 2.5 2-2.5z"/>',
  pass: '<path d="M10 5 3 12l7 7M4 12h10q6 0 7 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  flag: '<path d="M5 21V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>'
};

export function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + icons[name] + '</svg>';
}

export function portrait(i) {
  const p = portraits[i];
  return '<span class="portrait" style="background-position:' + (p%3)*50 + '% ' + Math.floor(p/3)*50 + '%"></span>';
}

const suits = [
  'M20 2C17 8 3 14 3 24c0 10 11 12 16 4q-1 7-6 10h14q-5-3-6-10c5 8 16 6 16-4C37 14 23 8 20 2',
  'M20 37C16 31 2 22 2 12 2 2 15 0 20 9 25 0 38 2 38 12 38 22 24 31 20 37',
  'M15 17a9 9 0 1 1 10 0A9 9 0 1 1 21 28q1 6 6 10H13q5-4 6-10a9 9 0 1 1-4-11',
  'M20 1 35 20 20 39 5 20Z'
];
const suitNames = ['黑桃','红桃','梅花','方片'];
function pip(suit) {
  return '<svg viewBox="0 0 40 40" aria-hidden="true" class="pip" fill="currentColor"><path d="' + suits[suit] + '"/></svg>';
}

export function heroCards() {
  return [[1,'J',2],[2,'K',1],[3,'Q',0]].map(([i,rank,suit]) => {
    const corner = '<span>' + rank + pip(suit) + '</span>';
    return '<div class="hero-card">' + corner + portrait(i) + corner + '</div>';
  }).join('');
}
const jester = '<svg class="jester" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M9 31C9 15 7 12 3 14q9-9 16 1 1-9 10-12l-2 14q8-10 18-4-7 2-7 18c-8-4-21-4-29 0zm0 4q15-6 29 0l-1 6q-12-5-27 0z"/><circle cx="3" cy="16" r="3"/><circle cx="45" cy="15" r="3"/><circle cx="30" cy="3" r="3"/></svg>';

export function cardLabel({rank, suit}) {
  return (rank >= SMALL ? '' : suitNames[suit]) + faces[rank];
}
export function cardFace({rank, suit}) {
  const king = rank >= SMALL;
  const red = king ? rank === BIG : suit%2;
  return '<span class="face' + (red ? ' red' : '') + (king ? ' joker' : '') + '">' +
    '<span class="corner">' + faces[rank] + (king ? '' : pip(suit)) + '</span>' +
    '<span class="body-pip">' + (king ? jester : pip(suit)) + '</span>' +
    (rank === 3 ? '<span class="padlock">' + icon('lock') + '</span>' : '') + '</span>';
}
