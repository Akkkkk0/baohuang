import {heroCards, icon, names} from './art.js';
import {act, newRound, viewFor} from './round.js';
import {ranksOf, judge} from './rules.js';
import {choose, suggestions} from './strategy.js';
import {chinese, drawTable, showPlay, updateChoice} from './table.js';
import {flyDeal, flyPlay, motionEnabled} from './motion.js';
import {load, save, record} from './session.js';
import {
  rulesPanel, markPanel, logPanel, statsPanel, settingsPanel,
  confirmPanel, resultPanel, transferText, quantityPanel, lineup
} from './panels.js';

for (const node of document.querySelectorAll('[data-icon]')) node.outerHTML = icon(node.dataset.icon);
const panel = document.querySelector('#panel');
const sound = document.querySelector('#sound');
const toast = document.querySelector('#toast');
const root = document.querySelector('#game');
const lobby = document.querySelector('#lobby');
const resume = document.querySelector('#resume');
const atHome = () => root.classList.contains('lobby');
const lobbySize = () => Number(lobby.querySelector('input:checked').value);
const session = load();
const {prefs} = session;
let game = session.game;
let selected = [], hintIndex = 0, auto = false;
let botTimer, toastTimer, audio, newSize;
let storageWarning = false;
const view = () => game ? viewFor(game, 0) : null;

function updateLineup() {
  document.querySelector('#lineup').innerHTML = lineup(lobbySize());
}

function home() {
  clearTimeout(botTimer);
  auto = false;
  selected = [];
  hintIndex = 0;
  toast.hidden = true;
  root.classList.add('lobby');
  resume.hidden = !game;
  if (game) {
    resume.innerHTML = (game.result ? '查看上局结算' : '继续对局') +
      ' · ' + chinese[game.roles.length] + '人桌 第 ' + game.number + ' 局 ' + icon('arrow');
  }
  updateLineup();
}

function notify(text, duration = 1800) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.hidden = false;
  toastTimer = setTimeout(() => toast.hidden = true, duration);
}

function remember() {
  if (!save(session) && !storageWarning) {
    storageWarning = true;
    notify('浏览器未允许保存，本次可继续游玩', 3000);
  }
}

function note(hz, duration = .11, offset = 0) {
  if (!prefs.sound || !audio || audio.state !== 'running') return;
  const at = audio.currentTime + offset;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(.001, at);
  gain.gain.exponentialRampToValueAtTime(.067, at + .009);
  gain.gain.exponentialRampToValueAtTime(.001, at + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + duration);
}
function enableAudio() {
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}
function updateSound() {
  sound.innerHTML = icon(prefs.sound ? 'sound' : 'muted');
  sound.title = prefs.sound ? '关闭音效' : '开启音效';
  sound.setAttribute('aria-label', sound.title);
}

function show(html) {
  clearTimeout(botTimer);
  panel.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.querySelector('[data-action="close"]').focus({preventScroll:true});
}

function draw() {
  if (atHome() || root.inert) return;
  drawTable(view(), {selected, auto, descending:prefs.descending, marks:session.marks});
}

function schedule(elapsed = 0) {
  clearTimeout(botTimer);
  if (atHome() || root.inert || game.result || panel.open || document.hidden || (!auto && game.turn === 0)) return;
  botTimer = setTimeout(() => perform(choose(viewFor(game, game.turn))), Math.max(0, prefs.speed - elapsed));
}

// Pause the turn clock while the visible table catches up with the saved round.
async function animate(phase, run) {
  root.inert = true;
  root.classList.add(phase);
  try {
    await run();
  } catch (error) {
    console.warn('跳过本次动画', error);
  } finally {
    root.classList.remove(phase);
    root.inert = false;
  }
}

async function perform(play) {
  const started = performance.now();
  const seat = game.turn;
  const before = game.log.length;
  const played = act(game, seat, play);
  if (seat === 0) selected = [];
  hintIndex = 0;
  toast.hidden = true;
  if (game.result) {
    record(session);
    auto = false;
  }
  remember();
  if (played && motionEnabled()) {
    showPlay(played);
    const duration = seat === 0 && !auto ? 345 : Math.min(365, prefs.speed * .86);
    await animate('throwing', () => flyPlay(played.seat, duration));
  }
  draw();
  if (game.result) {
    const notes = game.result.delta[0] > 0 ? [392,494,587,784] : [494,392,330];
    notes.forEach((n,i) => note(n, .35, i * .12));
    show(resultPanel(view(), session.marks));
  } else {
    const exit = game.log.slice(before).find(ev => ev.type === 'out' || ev.type === 'closed');
    if (exit) {
      const won = exit.type === 'out';
      notify((exit.seat === 0 ? '你' : names[exit.seat]) + (won ? '已走掉' : '被关了'));
      note(won ? 784 : 196, .28);
    } else if (play) {
      note(440); note(659,.14,.05);
    } else note(262,.065);
    schedule(performance.now() - started);
  }
}

async function begin(size, next) {
  clearTimeout(botTimer);
  game = session.game = newRound(size, next ? game : null);
  auto = false;
  session.marks = {};
  selected = [];
  hintIndex = 0;
  panel.close();
  root.classList.remove('lobby');
  toast.hidden = true;
  remember();
  draw();
  if (motionEnabled()) {
    await animate('dealing', () => flyDeal(size, prefs.sound ? audio : null));
    draw();
  }
  const transfers = view().transfers;
  if (transfers.length) notify(transfers.length > 2 ? '上贡、买 3 已完成，详情见牌谱' : transfers.map(transferText).join('　'), 3000);
  note(523,.25);
  schedule();
}

function pick(button) {
  if (auto || game.result || view().players[0].status !== 'active') return;
  const rank = Number(button.dataset.rank || button.parentElement.dataset.rank);
  if (rank === 3) return notify('3 留到最后，守住最后一手后自动打出');
  const n = Number(button.dataset.n);
  const other = selected.filter(r => r !== rank);
  if (button.dataset.action === 'setCount' || selected.length - other.length !== n) other.push(...Array(n).fill(rank));
  selected = other;
  hintIndex = 0;
  toast.hidden = true;
  note(490 + 14 * rank, .07);
  updateChoice(view(), selected, auto);
}

function hint() {
  const options = suggestions(view());
  if (!options.length) {
    selected = [];
    notify('没有能接的牌，可以选择「不出」');
  } else {
    toast.hidden = true;
    selected = ranksOf(options[hintIndex++ % options.length]);
    note(587);
  }
  updateChoice(view(), selected, auto);
}

const actions = {
  pick,
  quantity(button) {
    if (auto) return;
    const rank = Number(button.parentElement.dataset.rank);
    show(quantityPanel(rank, view().hand.filter(c => c.rank === rank).length, selected.filter(r => r === rank).length));
  },
  setCount(button) { pick(button); panel.close(); },
  hint,
  clear() { selected = []; hintIndex = 0; updateChoice(view(), selected, auto); },
  sort() { prefs.descending = !prefs.descending; remember(); draw(); },
  play() { if (game.turn === 0 && !judge(selected, game.table?.move).error) perform(selected); },
  pass() { if (game.turn === 0 && game.table) perform(null); },
  auto() { auto = !auto; selected = []; draw(); schedule(); },
  fast() {
    clearTimeout(botTimer);
    while (!game.result) act(game, game.turn, choose(viewFor(game, game.turn)));
    record(session);
    auto = false;
    remember();
    draw();
    show(resultPanel(view(), session.marks));
  },
  next() { begin(game.roles.length, true); },
  sound() { prefs.sound = !prefs.sound; updateSound(); remember(); note(659); },
  rules() { show(rulesPanel(atHome() ? lobbySize() : game.roles.length)); },
  settings() { show(settingsPanel(atHome() ? null : game.roles.length, prefs)); },
  home,
  resume() {
    root.classList.remove('lobby');
    draw();
    if (game.result) actions.result();
    else schedule();
  },
  start() {
    newSize = lobbySize();
    if (game) show(confirmPanel(newSize, true));
    else begin(newSize, false);
  },
  restart() {
    newSize = Number(panel.querySelector('#size').value);
    show(confirmPanel(newSize));
  },
  confirm() { begin(newSize, false); },
  result() { show(resultPanel(view(), session.marks)); },
  log() { show(logPanel(view())); },
  stats() { show(statsPanel(session.stats, view())); },
  mark(button) {
    const i = Number(button.dataset.seat);
    show(markPanel(view(), i, session.marks[i]));
  },
  guess(button) {
    const {seat, guess} = button.dataset;
    if (guess === '未知') delete session.marks[seat];
    else session.marks[seat] = guess;
    remember();
    draw();
    panel.close();
  },
  close() { panel.close(); }
};

document.addEventListener('click', ev => {
  const button = ev.target.closest('button[data-action]');
  if (!button || button.disabled || root.inert) return;
  if (prefs.sound || button === sound) enableAudio();
  actions[button.dataset.action](button);
});
panel.addEventListener('change', ev => {
  if (ev.target.id === 'speed') prefs.speed = Number(ev.target.value);
  if (ev.target.id === 'volume') {
    prefs.sound = ev.target.value === 'on';
    updateSound();
    if (prefs.sound) { enableAudio(); note(659); }
  }
  remember();
});
panel.addEventListener('click', ev => { if (ev.target === panel) panel.close(); });
panel.addEventListener('close', () => schedule());
document.addEventListener('visibilitychange', () => schedule());
document.addEventListener('keydown', ev => {
  if (atHome() || root.inert || panel.open || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey) return;
  if (ev.key === 'Escape') actions.clear();
  if (game.turn !== 0 || auto || ev.target.closest('button,select')) return;
  if (ev.key === 'Enter') actions.play();
  if (ev.code === 'Space') { ev.preventDefault(); actions.pass(); }
});
window.matchMedia('(max-width:640px)').addEventListener('change', draw);
window.matchMedia('(max-height:560px)').addEventListener('change', draw);
updateSound();
document.querySelector('#hero-cards').innerHTML = heroCards();
lobby.addEventListener('change', updateLineup);
home();
