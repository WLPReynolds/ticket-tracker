// easter-eggs.js — Seasonal effects.
// Part of the ticket tracker PWA. Read CODEMAP.md first: it lists what each file owns and the load order.

// Easter eggs — purely decorative, never load-bearing. Appended straight to
// document.body (not #app), so a subsequent render() call — which wipes and
// rebuilds #app's innerHTML wholesale — can't cut an animation short partway
// through. Runs once per app open (called once from init(), below), checked
// against the device's local date. pointer-events:none throughout so these
// never intercept a tap on the real UI underneath. Everything here is
// wrapped so a failure can't break app startup.
// 2027-01-01: party days. Preview any of them on any date by adding
// ?party=<key> to the address, e.g. ?party=newyear (?party=none turns them off).
const PARTY_KEYS = ['bunting', 'newyear', 'xmas', 'halloween', 'bonfire'];

// Which party, if any, applies on a date. gov.uk's bank holiday feed has a
// genuine "bunting" flag on celebratory dates (Good Friday, for instance, gets
// false). Christmas and New Year are matched by title, so a substitute day
// counts, and by fixed date, so the real day counts when it falls on a weekend.
function partyForDate(d, holidays){
  const key = fmtKey(d);
  const ev = (holidays || []).find((h) => h.date === key);
  if (ev && ev.bunting){
    if (/christmas|boxing/i.test(ev.title || '')) return 'xmas';
    if (/new year/i.test(ev.title || '')) return 'newyear';
    return 'bunting';
  }
  const md = key.slice(5);
  if (md === '12-25' || md === '12-26') return 'xmas';
  if (md === '01-01') return 'newyear';
  if (md === '10-31') return 'halloween';
  if (md === '11-05') return 'bonfire';
  return null;
}

function partyToday(){
  try{
    const preview = new URLSearchParams(location.search).get('party');
    if (preview === 'none') return null;
    if (PARTY_KEYS.includes(preview)) return preview;
    return partyForDate(new Date(), JSON.parse(localStorage.getItem('bank-holidays-cache') || '[]'));
  }catch(e){ return null; }
}

// Header decoration for Home: a full-width string of bunting, or Christmas
// lights. Styles are under "Party days" in css/design.css, which also stops
// the movement when the phone is set to reduce motion.
function partyHeaderHtml(party){
  if (party === 'bunting' || party === 'newyear'){
    const colours = ['amber', 'holiday', 'good', 'salmon'];
    const flags = Array.from({ length: 20 }, (_, i) =>
      `<i style="--c:var(--${colours[i % 4]});animation-delay:${-(i % 5) * 0.5}s"></i>`).join('');
    return `<div class="party-bunting" aria-hidden="true">${flags}</div>`;
  }
  if (party === 'xmas'){
    const n = 13;
    const colours = ['#e0524a', '#3f9e5c', '#d4af37', '#3f7fd8'];
    const sag = (t) => 3 + Math.pow(Math.sin(t * Math.PI * 3), 2) * 9;
    const wire = Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${(i / 60 * 100).toFixed(2)},${sag(i / 60).toFixed(2)}`).join('');
    const bulbs = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      return `<i style="left:${(t * 100).toFixed(2)}%;top:${sag(t).toFixed(1)}px;--c:${colours[i % 4]};animation-delay:${-(i % 3) * 0.6}s"></i>`;
    }).join('');
    return `<div class="party-lights" aria-hidden="true"><svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#3f6b4a" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>${bulbs}</div><div class="christmas-icons"><svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M5 20c0-5 3-9 7-9s7 4 7 9" stroke="#e0524a" stroke-width="1.8" stroke-linecap="round"/><circle cx="19" cy="10" r="2.4" fill="#f4f2ea"/><path d="M4 20h16" stroke="#f4f2ea" stroke-width="1.8" stroke-linecap="round"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M6 20l1-7c0-3 2-6 5-6s5 3 5 6l1 7" stroke="#a9835c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 7l-2-4M15 7l2-4" stroke="#a9835c" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.4" fill="#e0524a"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="none"><rect x="4" y="9" width="16" height="11" rx="1.5" stroke="#3f9e5c" stroke-width="1.8"/><path d="M4 13h16M12 9v11" stroke="#d4af37" stroke-width="1.8"/><path d="M8 9c0-3 2-4 4-4s4 1 4 4" stroke="#3f9e5c" stroke-width="1.8" stroke-linecap="round"/></svg></div>`;
  }
  return '';
}

function partyMessage(party){
  const am = railTrains.find((t) => t.key === (defaultTargetTrains || {}).AM) || railTrains.find((t) => t.direction === 'AM');
  const noTrain = am ? ` No ${am.label} today.` : '';
  if (party === 'newyear') return 'Happy New Year.' + noTrain;
  if (party === 'xmas') return 'Merry Christmas.' + noTrain;
  if (party === 'bunting') return 'Bank holiday.' + noTrain;
  return '';
}

function runSeasonalEasterEgg(){
  try{
    const party = partyToday();
    if (!party) return;
    const message = partyMessage(party);
    if (message) showToast(message);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (party === 'halloween') spawnHalloweenGhost();
    else if (party === 'bonfire') spawnBonfireFireworks();
    else if (party === 'newyear') spawnNewYearFireworks();
    else if (party === 'xmas') spawnFalling(34, 9000, snowflakeHtml);
    else spawnFalling(26, 6500, ticketHtml);
  }catch(e){ /* decorative only — swallow and move on */ }
}

// A full-screen layer that never takes taps and removes itself.
function partyLayer(ms){
  const layer = document.createElement('div');
  layer.className = 'party-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), ms);
  return layer;
}

// New Year: rockets climb, then burst in the app's own colours and droop.
function spawnNewYearFireworks(){
  const layer = partyLayer(9500);
  const colours = ['#f2a93b', '#7fc9e8', '#6fbf8a', '#ff8b7e', '#ffe9c2'];
  for (let b = 0; b < 9; b++) setTimeout(() => launchRocket(layer, colours), b * 650 + Math.random() * 250);
}

function launchRocket(layer, colours){
  if (!layer.isConnected) return;
  const x = window.innerWidth * (0.15 + Math.random() * 0.7);
  const y = window.innerHeight * (0.14 + Math.random() * 0.34);
  const main = colours[Math.floor(Math.random() * colours.length)];
  const spark = (colour, size) => {
    const el = document.createElement('div');
    el.className = 'party-spark';
    el.style.cssText = `--c:${colour};width:${size}px;height:${size}px`;
    layer.appendChild(el);
    return el;
  };
  const rocket = spark('#ffe9c2', 4);
  const climb = rocket.animate([
    { transform: `translate(${x}px, ${window.innerHeight}px)` },
    { transform: `translate(${x}px, ${y}px)` }
  ], { duration: 650 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
  climb.onfinish = () => {
    rocket.remove();
    if (!layer.isConnected) return;
    const count = 20, radius = 70 + Math.random() * 55;
    for (let p = 0; p < count; p++){
      const a = p / count * Math.PI * 2;
      const dx = Math.cos(a) * radius, dy = Math.sin(a) * radius;
      const el = spark(p % 4 ? main : '#ffe9c2', 5);
      el.animate([
        { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + dx}px, ${y + dy}px)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
        { transform: `translate(${x + dx * 1.15}px, ${y + dy + 80}px) scale(.6)`, opacity: 0 }
      ], { duration: 1500 + Math.random() * 400, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.remove();
    }
  };
}

// Little orange train tickets (bunting days) or snow (Christmas), drifting down.
function ticketHtml(){
  return { w: 30, h: 19, spin: 540, html: '<svg viewBox="0 0 30 19" width="30" height="19"><rect width="30" height="19" rx="2" fill="#f4ead2"/><path d="M0 2a2 2 0 0 1 2-2h26a2 2 0 0 1 2 2v3H0zM0 15h30v2a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z" fill="#f28c28"/><path d="M4 8.5h13M4 11.5h8M21 8.5h5" stroke="#4a4436" stroke-width="1.2"/></svg>' };
}
function snowflakeHtml(){
  const s = 3 + Math.random() * 5;
  return { w: s, h: s, spin: 0, html: `<svg viewBox="0 0 10 10" width="${s}" height="${s}"><circle cx="5" cy="5" r="5" fill="#fff" opacity=".8"/></svg>` };
}
function spawnFalling(count, total, make){
  const layer = partyLayer(total + 500);
  const vw = window.innerWidth, vh = window.innerHeight;
  const fall = total * 0.55;
  for (let i = 0; i < count; i++){
    const { w, h, spin, html } = make();
    const el = document.createElement('div');
    el.className = 'party-falling';
    el.innerHTML = html;
    layer.appendChild(el);
    const x = Math.random() * (vw - w), sway = 20 + Math.random() * 30;
    const turn = (Math.random() * 2 - 1) * spin, from = Math.random() * 90;
    const at = (t, dx) => ({ transform: `translate(${x + dx}px, ${-h * 2 + t * (vh + h * 4)}px) rotate(${spin ? from + turn * t : 0}deg)`, offset: t, easing: 'ease-in-out' });
    el.animate([at(0, 0), at(0.25, sway), at(0.5, 0), at(0.75, -sway), at(1, 0)],
      { duration: fall * (0.8 + Math.random() * 0.2), delay: i / count * total * 0.45, fill: 'both' });
  }
}

function spawnHalloweenGhost(){
  const vw = window.innerWidth, vh = window.innerHeight;
  const sizeW = Math.max(160, Math.min(260, vw * 0.5));
  const sizeH = sizeW * 1.1;

  const sides = ['top', 'bottom', 'left', 'right'];
  const startSide = sides[Math.floor(Math.random() * 4)];
  let endSide;
  do{ endSide = sides[Math.floor(Math.random() * 4)]; } while (endSide === startSide);

  // Keeps the ghost's start/end point away from the extreme corners of
  // whichever edge it's crossing, so the drift reads as coming from a side
  // rather than clipping awkwardly out of a corner.
  function pointFor(side){
    const margin = 0.15;
    const rand = margin + Math.random() * (1 - 2 * margin);
    switch (side){
      case 'top': return { x: vw * rand - sizeW / 2, y: -sizeH };
      case 'bottom': return { x: vw * rand - sizeW / 2, y: vh };
      case 'left': return { x: -sizeW, y: vh * rand - sizeH / 2 };
      default: return { x: vw, y: vh * rand - sizeH / 2 };
    }
  }

  const start = pointFor(startSide);
  const end = pointFor(endSide);

  const ghost = document.createElement('div');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.cssText = `position:fixed; top:0; left:0; width:${sizeW}px; height:${sizeH}px; pointer-events:none; z-index:99999; will-change:transform,opacity;`;
  // Gradient fill fading from ~60% opacity at the top to near-0% at the
  // tail, plus a slight blur on the whole shape — reads as a translucent
  // wisp rather than a solid sprite. The container's own opacity is
  // additionally animated in/out below, layering a fade on top of that.
  ghost.innerHTML = `<svg viewBox="0 0 100 110" width="100%" height="100%">
    <defs>
      <linearGradient id="eeGhostFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f4f2ea" stop-opacity="0.62"/>
        <stop offset="55%" stop-color="#f4f2ea" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#f4f2ea" stop-opacity="0.06"/>
      </linearGradient>
      <filter id="eeGhostBlur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="1.1"/>
      </filter>
    </defs>
    <path d="M50 6 C22 6 8 28 8 55 L8 95 C8 100 14 101 17 97 L24 88 C26 85 30 85 32 88 L38 96 C40 99 44 99 46 96 L50 90 L54 96 C56 99 60 99 62 96 L68 88 C70 85 74 85 76 88 L83 97 C86 101 92 100 92 95 L92 55 C92 28 78 6 50 6 Z" fill="url(#eeGhostFade)" filter="url(#eeGhostBlur)"/>
    <ellipse cx="36" cy="46" rx="5" ry="7" fill="#20222c" opacity="0.35"/>
    <ellipse cx="64" cy="46" rx="5" ry="7" fill="#20222c" opacity="0.35"/>
    <path d="M40 64 Q50 71 60 64" stroke="#20222c" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
  </svg>`;
  document.body.appendChild(ghost);

  const duration = 8000;
  const anim = ghost.animate([
    { transform: `translate(${start.x}px, ${start.y}px)`, opacity: 0 },
    { opacity: 1, offset: 0.12 },
    { opacity: 1, offset: 0.88 },
    { transform: `translate(${end.x}px, ${end.y}px)`, opacity: 0 }
  ], { duration, easing: 'ease-in-out', fill: 'forwards' });

  const cleanup = () => { if (ghost.isConnected) ghost.remove(); };
  anim.onfinish = cleanup;
  setTimeout(cleanup, duration + 1000); // safety net if onfinish is ever missed (e.g. backgrounded mid-animation)
}

function spawnBonfireFireworks(){
  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.cssText = 'position:fixed; inset:0; pointer-events:none; z-index:99999; overflow:hidden;';
  document.body.appendChild(container);

  const colors = ['#e0524a', '#f2a93b', '#3f9e5c', '#3f7fd8', '#d4af37', '#c77dd8'];
  const burstCount = 5;
  const totalDuration = 7500;

  for (let i = 0; i < burstCount; i++){
    const delay = Math.random() * 4000; // staggered across the first 4s, leaving room for the last burst to fully fade within the 7.5s total
    setTimeout(() => spawnFireworkBurst(container, colors), delay);
  }

  setTimeout(() => { if (container.isConnected) container.remove(); }, totalDuration + 500);
}

function spawnFireworkBurst(container, colors){
  if (!container.isConnected) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const cx = vw * (0.15 + Math.random() * 0.7);
  const cy = vh * (0.12 + Math.random() * 0.5); // upper-middle of the screen, like a real firework
  const color = colors[Math.floor(Math.random() * colors.length)];
  const particleCount = 14;
  const radius = 60 + Math.random() * 40;

  for (let p = 0; p < particleCount; p++){
    const angle = (p / particleCount) * Math.PI * 2;
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const dot = document.createElement('div');
    dot.style.cssText = `position:absolute; left:${cx}px; top:${cy}px; width:4px; height:4px; border-radius:50%; background:${color}; box-shadow:0 0 4px ${color};`;
    container.appendChild(dot);
    const anim = dot.animate([
      { transform: 'translate(0,0)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }
    ], { duration: 1000 + Math.random() * 400, easing: 'ease-out', fill: 'forwards' });
    const cleanup = () => { if (dot.isConnected) dot.remove(); };
    anim.onfinish = cleanup;
    setTimeout(cleanup, 1600);
  }
}
