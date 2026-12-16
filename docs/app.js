import {heroCards, icon, names} from './art.js';
import {act, finishIfDecided, newRound, viewFor} from './round.js';
import {ranksOf, judge} from './rules.js';
import {suggestions} from './strategy.js';
import {speak, answer} from './dialogue.js';
import {banter} from './banter.js';
import {bubble, clearBubbles, positionBubbles} from './bubbles.js';
import {think, cancelThought, warmup} from './think.js';
import {decide} from './engine.js';
import {chinese, drawTable, showPlay, showBanter, updateChoice} from './table.js';
import {flyDeal, flyPlay, motionEnabled} from './motion.js';
import {load, save, record} from './session.js';
import {
  rulesPanel, markPanel, logPanel, statsPanel, settingsPanel,
  confirmPanel, resultPanel, transferText, quantityPanel, lineup, chatPanel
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
let version = 0, replyTimer, banterTimer, previousBanter;
let storageWarning = false;
const view = () => game ? viewFor(game, 0) : null;

function updateLineup() {
  document.querySelector('#lineup').innerHTML = lineup(lobbySize());
}

function home() {
  pause();
  clearTalk();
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
  pause();
  panel.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.querySelector('[data-action="close"]').focus({preventScroll:true});
}

function draw() {
  if (atHome() || root.inert) return;
  drawTable(view(), {selected, auto, descending:prefs.descending, marks:session.marks});
  positionBubbles();
}

function pause() {
  version++;
  clearTimeout(botTimer);
  cancelThought();
}

function schedule(elapsed = 0) {
  pause();
  if (atHome() || root.inert || game.result || panel.open || document.hidden || (!auto && game.turn === 0)) return;
  const token = version;
  const task = think(viewFor(game,game.turn),prefs);
  botTimer = setTimeout(async () => {
    const decision = await task;
    if (decision && token === version) perform(decision.play,decision);
  },Math.max(0, prefs.speed - elapsed));
}

function recordDecision(seat,index,review) {
  if (!seat || !review?.canPlay) return;
  const reviews = game.reviews ??= [];
  const previous = reviews.findLast(e => e.seat === seat);
  if (!previous || previous.plan !== review.plan || previous.reserve !== review.reserve || review.revised || review.mask ||
      review.blocked || review.split || review.safe) reviews.push({...review,seat,index});
}

function sendMessage(message) {
  if (!message) return;
  game.log.push(message);
  remember();
  bubble(message);
  clearTimeout(replyTimer);
  if (prefs.chatter === 'off') return;
  const listeners = view().players.flatMap((p,i) => i && p.status === 'active' ? [i] : []);
  const listener = message.target ?? listeners[Math.floor(Math.random()*listeners.length)];
  if (!listener) return;
  // An addressed opponent can answer even while the human is still choosing
  // cards. Re-evaluate any pending decision against the new public history.
  function respond() {
    if (atHome() || game.result || prefs.chatter === 'off') return;
    if (root.inert || panel.open || document.hidden) {
      replyTimer = setTimeout(respond,300);
      return;
    }
    const reply = answer(viewFor(game,listener), message);
    if (reply) {
      game.log.push(reply);
      remember();
      bubble(reply);
      schedule();
    }
  }
  replyTimer = setTimeout(respond,1500);
}

function clearTalk() {
  clearTimeout(replyTimer);
  clearTimeout(banterTimer);
  clearBubbles();
  root.classList.remove('bantering');
  document.getElementById('banter').replaceChildren();
}

function finishRound() {
  clearTalk();
  auto = false;
  record(session);
  if (prefs.chatter !== 'off') game.banter = banter(view(),Math.random,previousBanter);
}

function playBanter() {
  if (!game.banter?.length) return actions.result();
  clearTalk();
  panel.close();
  root.classList.add('bantering');
  const final = view();
  const startedMuted = prefs.chatter === 'off';
  let index = 0;
  function advance() {
    if (panel.open || document.hidden) {
      banterTimer = setTimeout(advance,300);
      return;
    }
    const line = final.banter[index];
    if (!line || (!startedMuted && prefs.chatter === 'off')) return actions.result();
    showBanter(final,index++);
    bubble(line);
    const next = final.banter[index];
    const pause = next && next.wave !== line.wave ? 550 : 0;
    const delay = (line.wave === 2 ? 850 : 600) + line.text.length * 27 + Math.random() * 390;
    banterTimer = setTimeout(advance,next ? delay + pause : 2450);
  }
  advance();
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

async function perform(play, decision) {
  const started = performance.now();
  const seat = game.turn;
  const before = game.log.length;
  const played = act(game, seat, play);
  recordDecision(seat,before,decision?.review);
  // A late interception may have closed the player this message addresses.
  const recipient = decision?.line?.target;
  const gone = game.out.includes(recipient) || game.closed.includes(recipient);
  const line = !game.result && !gone && decision?.line;
  if (line) game.log.push(line);
  if (seat === 0) selected = [];
  hintIndex = 0;
  toast.hidden = true;
  if (game.result) finishRound();
  remember();
  if (played && motionEnabled()) {
    showPlay(played);
    const duration = seat === 0 && !auto ? 345 : Math.min(365, prefs.speed * .86);
    await animate('throwing', () => flyPlay(played.seat, duration));
  }
  draw();
  if (line) bubble(line,true);
  if (game.result) {
    const notes = game.result.delta[0] > 0 ? [392,494,587,784] : [494,392,330];
    notes.forEach((n,i) => note(n, .35, i * .12));
    playBanter();
  } else {
    const exit = game.log.slice(before).find(ev => ev.type === 'out' || ev.type === 'closed');
    if (exit) {
      const won = exit.type === 'out';
      const who = exit.seat === 0 ? '你' : names[exit.seat];
      notify(who + '（' + game.roles[exit.seat] + '）' + (won ? '已走掉' : '被关了'));
      note(won ? 784 : 196, .28);
    } else if (play) {
      note(440); note(659,.14,.05);
    } else note(262,.065);
    schedule(performance.now() - started);
  }
}

async function begin(size, next) {
  pause();
  clearTalk();
  warmup();
  previousBanter = game?.banter;
  game = session.game = newRound(size, next ? game : null);
  game.cast = Math.floor(Math.random() * 4294967296);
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
  async fast() {
    pause();
    clearTalk();
    await animate('skipping',async () => {
      let started = performance.now();
      while (!game.result) {
        const seat = game.turn;
        const {play,review} = decide(viewFor(game,seat),{budget:0,chatter:'off'});
        recordDecision(seat,game.log.length,review);
        act(game,seat,play);
        if (performance.now() - started > 12) {
          await new Promise(resolve => setTimeout(resolve,0));
          started = performance.now();
        }
      }
    });
    if (!game.result) { draw(); schedule(); return; }
    finishRound();
    remember();
    draw();
    playBanter();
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
  result() { clearTalk(); show(resultPanel(view(), session.marks,game.reviews)); },
  replay:playBanter,
  log() { show(logPanel(view())); },
  speeches() { show(logPanel(view(),true)); },
  chat(button) { show(chatPanel(view(),Number(button.dataset.seat) || null)); },
  address(button) {
    const target = Number(button.dataset.seat) || null;
    panel.innerHTML = chatPanel(view(),target);
    panel.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  },
  say(button) {
    const {intent,seat} = button.dataset;
    const line = speak(view(),intent,Number(seat) || null);
    panel.close();
    sendMessage(line);
  },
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
  if (ev.target.id === 'chatter') prefs.chatter = ev.target.value;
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
if (game && finishIfDecided(game)) {
  finishRound();
  remember();
}
home();
