// Ordinary ranks use 4…15 (15 is the face "2"). Three never enters a trick.
export const TWO = 15, SMALL = 16, BIG = 17;
export const faces = ['', '', '', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', '小王', '大王'];

export function counts(ranks) {
  const pool = Array(BIG + 1).fill(0);
  for (const r of ranks) pool[r]++;
  return pool;
}

export function ranksOf({rank, n, small, big, triples}) {
  return [
    ...Array(n).fill(rank), ...Array(small).fill(SMALL),
    ...Array(big).fill(BIG), ...Array(3 * triples).fill(TWO)
  ];
}

export function describe(move) {
  const parts = [];
  if (move.n) parts.push(move.n + ' 张 ' + faces[move.rank]);
  if (move.small) parts.push('小王 × ' + move.small);
  if (move.big) parts.push('大王 × ' + move.big);
  if (move.triples) parts.push(move.triples === 1 ? '三张 2' : move.triples + ' 组 222');
  return parts.join(' ＋ ');
}

// The three twos used to cover each big joker are separate from natural twos.
// Their origin matters to the next player even when every physical card is a 2.
function responseTo(prev) {
  if (!prev || !(prev.small || prev.big || prev.triples)) return null;
  return {
    n: prev.n, minBig: prev.small, triples: prev.big,
    jokers: prev.small + 3 * prev.triples
  };
}

export function requirement(prev) {
  if (!prev) return '可自由出牌';
  const need = responseTo(prev);
  if (prev.rank === TWO) return need ? '普通牌已到 2，无法再接' : '需用 ' + prev.n + ' 张王接，大小王可混用';
  if (!need) return '出 ' + prev.n + ' 张大于 ' + faces[prev.rank] + ' 的牌，可配王';
  const parts = [];
  if (need.n) parts.push(need.n + ' 张大于 ' + faces[prev.rank] + ' 的同点牌');
  if (need.minBig) parts.push(need.minBig + ' 张大王');
  if (need.triples) parts.push(need.triples * 3 + ' 张 2');
  if (prev.triples) parts.push('任意 ' + prev.triples * 3 + ' 张王');
  return parts.join(' ＋ ');
}

export function judge(ranks, prev = null) {
  if (!ranks.length) return {error: '请先选择手牌'};
  if (ranks.includes(3)) return {error: '3 留到最后，守住最后一手后自动打出'};
  if (ranks.some(r => !Number.isInteger(r) || r < 4 || r > BIG)) return {error: '牌面无效'};
  const pool = counts(ranks);
  const small = pool[SMALL], big = pool[BIG];
  const need = responseTo(prev);
  const triples = need?.triples ?? 0;
  pool[TWO] -= 3 * triples;
  if (pool[TWO] < 0) return {error: '每张大王必须用三张 2 接'};
  let rank = 0;
  for (let r = 4; r <= TWO; r++) {
    if (!pool[r]) continue;
    if (rank) return {error: '普通牌须同点，三张 2 只能用来接大王'};
    rank = r;
  }
  const n = pool[rank];
  if (need) {
    if (big < need.minBig) return {error: '每张小王必须用一张大王接'};
    if (small + big !== need.jokers) return {error: requirement(prev)};
    if (n !== need.n) return {error: '对方用了王，普通牌张数须相同'};
  } else if (prev && ranks.length !== prev.n) {
    return {error: '需要出 ' + prev.n + ' 张牌'};
  }
  if (prev && n && rank <= prev.rank) return {error: '普通牌须大于 ' + faces[prev.rank]};
  return {rank, n, small, big, triples};
}

// Generate by point group, not by suit combinations. This also drives hints.
export function legalMoves(hand, prev = null) {
  const pool = counts(hand);
  const moves = [];
  const need = responseTo(prev);
  const triples = need?.triples ?? 0;
  pool[TWO] -= 3 * triples;
  if (pool[TWO] < 0) return moves;
  for (let small = 0; small <= pool[SMALL]; small++) {
    for (let big = need?.minBig ?? 0; big <= pool[BIG]; big++) {
      const jokers = small + big;
      if (need && jokers !== need.jokers) continue;
      const fixed = need ? need.n : prev ? prev.n - jokers : null;
      if (fixed !== null && fixed < 0) continue;
      if ((fixed === null || fixed === 0) && (jokers || triples)) {
        moves.push({rank: 0, n: 0, small, big, triples});
      }
      if (fixed === 0) continue;
      for (let rank = Math.max(4, (prev?.rank ?? 0) + 1); rank <= TWO; rank++) {
        const end = Math.min(pool[rank], fixed ?? Infinity);
        for (let n = fixed ?? 1; n <= end; n++) {
          moves.push({rank, n, small, big, triples});
        }
      }
    }
  }
  return moves;
}
