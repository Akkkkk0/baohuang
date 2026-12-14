// Measure rendered positions so the same paths work with every table layout.
function center(element) {
  const rect = element.getBoundingClientRect();
  return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
}

function origin(seat) {
  return center(document.querySelector(seat === 0 ? '#self .portrait' : '.seat[data-seat="' + seat + '"] .portrait'));
}

export function motionEnabled() {
  return !!Element.prototype.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pose(x, y, angle, scale) {
  return 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + angle + 'deg) scale(' + scale + ')';
}

export async function flyPlay(seat, duration) {
  const from = origin(seat);
  const cards = [...document.querySelectorAll('#trick .played')];
  const targets = cards.map(center);
  const spread = Math.min(cards.length - 1, 5) * .035;
  const flights = cards.map((card, i) => {
    const dx = from.x - targets[i].x, dy = from.y - targets[i].y;
    const fraction = cards.length > 1 ? i / (cards.length - 1) : .5;
    const angle = Math.sign(dx) * 14 + (fraction - .5) * 16;
    const arc = Math.min(38, Math.hypot(dx,dy) * .11);
    return card.animate([
      {transform:pose(dx,dy,angle,.32), opacity:.6, easing:'ease-out'},
      {transform:pose(dx*.52,dy*.52-arc,angle*.5,.86), opacity:1, offset:.42},
      {transform:pose(dx*.06,dy*.06-4,angle*.08,1.04), offset:.82, easing:'ease-out'},
      {transform:'none', opacity:1}
    ], {delay:duration * spread * fraction, duration:duration * (1 - spread), fill:'backwards'}).finished;
  });
  await Promise.allSettled(flights);
}

// A brief band of filtered noise gives each packet a soft paper sound.
function paperSound(audio, delays) {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .065), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length;
    samples[i] = (Math.random() - .5) * .15 * Math.min(1, t * 10) * (1 - t) ** 2;
  }
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  filter.connect(audio.destination);
  const start = audio.currentTime;
  delays.forEach((delay, i) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = .9 + .06 * (i % 5);
    source.connect(filter);
    source.start(start + delay / 1000);
  });
}

export async function flyDeal(size, audio) {
  const deck = document.querySelector('#trick .backs');
  const from = center(deck);
  const seats = Array.from({length:size}, (_, i) => origin(i));
  // Three quick circuits of the table, independent of anyone's actual hand.
  const delays = Array.from({length:3 * size}, (_, i) => 60 + i * 275 / size);
  const packets = delays.map(() => {
    const card = document.createElement('span');
    card.className = 'packet';
    deck.append(card);
    return card;
  });
  try {
    const flights = packets.map((card, i) => {
      const target = seats[i % size];
      const dx = target.x - from.x, dy = target.y - from.y;
      const tilt = (dx < 0 ? -1 : 1) * (18 + Math.floor(i / size) * 8);
      return card.animate([
        {transform:pose(0,0,0,1), opacity:1},
        {transform:pose(dx*.58,dy*.58-12,tilt,.89), offset:.48, opacity:1},
        {transform:pose(dx*.89,dy*.89-5,tilt*.8,.66), offset:.8, opacity:.97},
        {transform:pose(dx,dy,tilt*.6,.28), opacity:0}
      ], {delay:delays[i], duration:295, fill:'backwards'}).finished;
    });
    if (audio) paperSound(audio, delays);
    await Promise.allSettled(flights);
  } finally {
    packets.forEach(card => card.remove());
  }
}
