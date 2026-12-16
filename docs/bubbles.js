import {names} from './art.js';

const layer = document.getElementById('bubbles');
const active = new Map();
const limit = (x,a,b) => Math.max(a,Math.min(b,x));
function overlap(a,b) {
  return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)) *
    Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
}

function remove(seat) {
  const entry = active.get(seat);
  if (!entry) return;
  clearTimeout(entry.timer);
  entry.box.remove();
  active.delete(seat);
  positionBubbles();
}

export function clearBubbles() {
  for (const seat of [...active.keys()]) remove(seat);
}

// Keep bubbles outside the rebuilt seat buttons. Measure the live portraits
// and avoid the hand, exposed cards and controls, including after rotation.
export function positionBubbles() {
  for (const seat of document.querySelectorAll('.speaking')) seat.classList.remove('speaking');
  if (!active.size || !layer.clientWidth) return;
  const root = layer.getBoundingClientRect();
  const rect = node => node.getBoundingClientRect();
  const obstacles = [...document.querySelectorAll(
    '.seat,.seat-name,.imperial,.seat>.badge,.toolbar .title,.toolbar nav,.round,#actions button,#helpers,#hand,#banter,.played,#self .portrait'
  )].map(rect);
  const minor = [...document.querySelectorAll('.flourish,.backs,.move-name,#prompt')].map(rect);
  for (const [seat,{box}] of [...active].reverse()) {
    const anchor = document.querySelector(seat ? '.seat[data-seat="' + seat + '"]' : '#self');
    if (!anchor) continue;
    anchor.classList.add('speaking');
    const a = rect(anchor.querySelector('.portrait'));
    const x = (a.left + a.right)/2, y = (a.top + a.bottom)/2;
    const small = root.width <= 640;
    const self = (small || root.height <= 560) && seat === 0;
    const rail = small ? '#helpers' : '#actions';
    box.style.maxWidth = self ? Math.max(100,rect(document.querySelector(rail)).left - a.right - 17) + 'px' : '';
    let w = box.offsetWidth, h = box.offsetHeight;
    const candidates = [];
    function place(side,left,top,pref) {
      const l = limit(left,root.left+6,root.right-w-6);
      const u = limit(top,root.top + (small ? 46 : 4),root.bottom-h-4);
      const area = {left:l,top:u,right:l+w,bottom:u+h};
      const penalty = obstacles.reduce((sum,b) => sum + overlap(area,b),0) * 12 +
        minor.reduce((sum,b) => sum + overlap(area,b),0) +
        Math.abs(l-left) + Math.abs(u-top);
      candidates.push({side,l,u,width:box.style.maxWidth,cost:penalty + pref});
    }
    if (self) {
      place('right',a.right+10,y-h/2,0);
    } else {
      const across = anchor.classList.contains('top-seat');
      const badge = anchor.querySelector('.imperial,.badge');
      const upper = seat && badge ? rect(badge).top : a.top;
      const bottom = seat ? rect(anchor.querySelector('.seat-name')).bottom : a.bottom;
      // Try alternate wrapping only if ordinary placement hits another item.
      for (const [width,extra] of [['',0],['80vw',35],['8em',65],['6.4em',90],['5.4em',110]]) {
        if (width) {
          if (candidates.some(c => c.cost < 110)) break;
          box.style.maxWidth = width;
          w = box.offsetWidth;
          h = box.offsetHeight;
        }
        for (const shift of [0,.10,-.10,.21,-.21,.32,-.32,.4,-.4]) {
          const bias = Math.abs(shift)*75 + extra;
          place('below',x-w/2+w*shift,bottom+11,bias + (across ? 0 : 30));
          place('above',x-w/2+w*shift,upper-h-10,bias + (seat ? 30 : 0));
          if (!across && seat) {
            place('above',x-w/2+w*shift,upper-h-26,bias + 100);
            place('below',x-w/2+w*shift,bottom+18,bias + 90);
          }
          if (!seat) place('above',x-w/2+w*shift,upper-h-5,bias + 20);
          if (!seat) continue;
          place('right',a.right+12,y-h/2+h*shift,bias + (across ? 18 : 0));
          place('left',a.left-w-12,y-h/2+h*shift,bias + (across ? 18 : 0));
        }
        if (seat) for (const edge of [a.bottom-5,a.top-h+5]) {
          place('right',a.right+11,edge,95 + extra);
          place('left',a.left-w-11,edge,95 + extra);
        }
      }
    }
    const {l,u,side,width} = candidates.sort((a,b) => a.cost - b.cost)[0];
    box.style.maxWidth = width;
    w = box.offsetWidth;
    h = box.offsetHeight;
    box.dataset.side = side;
    box.style.left = (l - root.left) + 'px';
    box.style.top = (u - root.top) + 'px';
    box.style.setProperty('--tip-x',limit(x-l,13,w-13) + 'px');
    box.style.setProperty('--tip-y',limit(y-u,11,h-11) + 'px');
    obstacles.push(rect(box));
  }
}

export function bubble({seat,text}, ambient = false) {
  // Rapid play may generate several lines per second. The log retains them
  // all. Give visible lines reading time, except for player input and replies.
  const now = performance.now();
  const replaced = active.get(seat) ?? (active.size >= 2 ? active.values().next().value : null);
  if (ambient && replaced && now - replaced.shown < 1200) return;
  remove(seat);
  if (active.size >= 2) remove(active.keys().next().value);
  const box = document.createElement('div');
  box.className = 'bubble';
  box.dataset.seat = seat;
  const name = document.createElement('span');
  name.className = 'reader-only';
  name.textContent = names[seat] + '说，';
  box.append(name,text);
  layer.append(box);
  active.set(seat,{box,shown:now,timer:setTimeout(() => remove(seat), Math.max(3200,text.length * 235))});
  positionBubbles();
}

window.addEventListener('resize',positionBubbles);
