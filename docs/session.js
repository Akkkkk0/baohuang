// GitHub project sites may share one origin, so scope the key to this path.
const storageKey = () => 'sanguo-baohuang:v1:' + location.pathname.replace(/index\.html$/, '');
export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()));
    if (saved?.prefs && saved.stats && (saved.game === null ||
        (saved.game?.roles?.length >= 5 && saved.game.roles.length <= 9 &&
         saved.game.hands?.length === saved.game.roles.length))) return saved;
  } catch { /* Storage can be unavailable, e.g. when opening a local file. */ }
  return {
    game: null, marks: {},
    prefs: {speed: 850, sound: true, descending: false},
    stats: {rounds: 0, wins: 0, points: 0, recent: []}
  };
}

export function save(session) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function record({game, stats}) {
  const delta = game.result.delta[0];
  stats.rounds++;
  if (delta > 0) stats.wins++;
  stats.points += delta;
  const place = game.result.unfinished?.includes(0) ? null : game.result.order.indexOf(0) + 1;
  stats.recent.unshift({role: game.roles[0], place, delta, size: game.roles.length});
  stats.recent.length = Math.min(stats.recent.length, 20);
}
