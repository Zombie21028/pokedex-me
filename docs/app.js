import {watch as playGifs} from './gifplay.js';
import {STORAGE_KEY, SETTINGS_KEY, SPRITE_BASE, esc, uid, pad, index, gameEntries, formsInGame, caughtSet, countIn, matches, parseBackup, mergeRecords, backup, loadRecords, spriteUrls} from './core.js';
import {sfx, cry, setEnabled, stopCry} from './sfx.js';

// ---------- pixel art ----------
function pix(rows, pal, size) {
  const h = rows.length, w = rows[0].length;
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (pal[c]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[c]}"/>`; }));
  return `<svg viewBox="0 0 ${w} ${h}" ${size ? `width="${size}" height="${size}"` : ''} shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
const BALL = ['....kkkk....', '..kkrrrrkk..', '.krhhrrrrrk.', '.krhrrrrrrk.', 'krrrrkkrrrrk', 'kkkkkwwkkkkk', 'kwwwkwwkwwwk', 'kwwwwkkwwwwk', '.kwwwwwwwwk.', '.kwwwwwwwwk.', '..kkwwwwkk..', '....kkkk....'];
const ballOn = pix(BALL, {k: '#1c1b26', r: '#d8322c', h: '#ff8a78', w: '#ffffff'});
const ballOff = pix(BALL, {k: '#8d889c', r: '#d6cfb6', h: '#ebe5d0', w: '#f4f0e2'});
const ballShiny = pix(BALL, {k: '#1c1b26', r: '#f5c542', h: '#fff1a8', w: '#ffffff'});
const STAR = pix(['...k...', '..kyk..', 'kkkykkk', 'kyyyyyk', '.kyyyk.', 'kyk.kyk', 'k.....k'], {k: '#1c1b26', y: '#ffe066'});
const ICONS = {
  home: ['....kk....', '...kkkk...', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', '.kk....kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kkkkkkkk.'],
  dex: BALL.map(r => r.replace(/[rh]/g, 'k').replace(/w/g, '.')),
  box: ['kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk'],
  trainer: ['...kkkk...', '..kkkkkk..', '..k.kk.k..', '..kkkkkk..', '...kkkk...', '.kkkkkkkk.', 'kkkkkkkkkk', 'kk.kkkk.kk', 'kk.kkkk.kk', '...k..k...'],
  save: ['kkkkkkkkk.', 'k.kkkk.kkk', 'k.kkkk.k.k', 'k.kkkk.k.k', 'k......k.k', 'k........k', 'k.kkkkkk.k', 'k.k....k.k', 'k.k....k.k', 'kkkkkkkkkk'],
  search: ['..kkkk....', '.k....k...', 'k......k..', 'k......k..', 'k......k..', 'k......k..', '.k....k...', '..kkkkkk..', '.......kk.', '........kk'],
  on: ['....k.....', '...kk...k.', 'kkkkk.k..k', 'kkkkk..k.k', 'kkkkk..k.k', 'kkkkk..k.k', 'kkkkk.k..k', '...kk...k.', '....k.....', '..........'],
  off: ['....k.....', '...kk.....', 'kkkkk.k..k', 'kkkkk..kk.', 'kkkkk..kk.', 'kkkkk.k..k', '...kk.....', '....k.....', '..........', '..........'],
  pen: ['.......kk.', '......kkkk', '.....k.kkk', '....k...k.', '...k...k..', '..k...k...', '.k...k....', 'kk..k.....', 'kkkk......', 'kkk.......'],
  x: ['kk......kk', 'kkk....kkk', '.kkk..kkk.', '..kkkkkk..', '...kkkk...', '...kkkk...', '..kkkkkk..', '.kkk..kkk.', 'kkk....kkk', 'kk......kk'],
  note: ['....kkkkk.', '....k...k.', '....k...k.', '....k...k.', '....k...k.', '.kkkk.kkkk', 'kkkkkkkkkk', 'kkkk.kkkk.', '.kk...kk..', '..........'],
};
const icon = k => pix(ICONS[k], {k: 'currentColor'});
const MALE = pix(['....kkkk', '.....kkk', '....kkkk', '.kkkk..k', 'k....k..', 'k....k..', 'k....k..', '.kkkk...'], {k: 'currentColor'});
const FEMALE = pix(['..kkkk..', '.k....k.', '.k....k.', '.k....k.', '..kkkk..', '....k...', '..kkkkk.', '....k...'], {k: 'currentColor'});
const GENDER_ICON = {male: `<i class="gi male" title="ตัวผู้">${MALE}</i>`, female: `<i class="gi female" title="ตัวเมีย">${FEMALE}</i>`, genderless: '<i class="gi none" title="ไม่มีเพศ">∅</i>', unknown: ''};
const CODE = {red: 'RD', green: 'GN', blue: 'BL', yellow: 'YW', gold: 'GD', silver: 'SI', crystal: 'CR', ruby: 'RU', sapphire: 'SA', emerald: 'EM', firered: 'FR', leafgreen: 'LG', diamond: 'DI', pearl: 'PE', platinum: 'PT', heartgold: 'HG', soulsilver: 'SS', black: 'BK', white: 'WH', 'black-2': 'B2', 'white-2': 'W2', x: 'X', y: 'Y', 'omega-ruby': 'OR', 'alpha-sapphire': 'AS', sun: 'SU', moon: 'MO', 'ultra-sun': 'US', 'ultra-moon': 'UM', 'lets-go-pikachu': 'LP', 'lets-go-eevee': 'LE', sword: 'SW', shield: 'SH', 'brilliant-diamond': 'BD', 'shining-pearl': 'SP', 'legends-arceus': 'LA', scarlet: 'SC', violet: 'VI', 'legends-za': 'ZA', 'legends-za-switch2': 'Z2'};
function gameIcon(id, withName) {
  const g = IX.gameById.get(id);
  if (!g) return '';
  return `<span class="gi-cart${LIGHT.has(id) ? ' light' : ''}" style="--gc:${g.color}" title="${esc(g.name)}"><b>${CODE[id] || '?'}</b></span>${withName ? `<span class="gname">${esc(g.name)}</span>` : ''}`;
}

const TYPE_COLORS = {normal: '#9a9a78', fire: '#e8692a', water: '#4f86e6', electric: '#e3b422', grass: '#5eae3c', ice: '#69c3c3', fighting: '#b2352c', poison: '#9440a0', ground: '#c9a254', flying: '#8f7ee0', psychic: '#e9507a', bug: '#93a51e', rock: '#a99236', ghost: '#6b5592', dragon: '#6838ef', dark: '#5c4a3e', steel: '#9c9cb8', fairy: '#d97fa4'};
const TYPE_TH = {normal: 'นอร์มอล', fire: 'ไฟ', water: 'น้ำ', electric: 'ไฟฟ้า', grass: 'หญ้า', ice: 'น้ำแข็ง', fighting: 'ต่อสู้', poison: 'พิษ', ground: 'ดิน', flying: 'บิน', psychic: 'พลังจิต', bug: 'แมลง', rock: 'หิน', ghost: 'ผี', dragon: 'มังกร', dark: 'ความมืด', steel: 'เหล็ก', fairy: 'แฟรี่'};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const GEN_INFO = {1: 'Kanto · Game Boy', 2: 'Johto · Game Boy Color', 3: 'Hoenn · Game Boy Advance', 4: 'Sinnoh · Nintendo DS', 5: 'Unova · Nintendo DS', 6: 'Kalos · Nintendo 3DS', 7: 'Alola · 3DS / Switch', 8: 'Galar · Hisui · Switch', 9: 'Paldea · Lumiose · Switch'};
const GENDER = {male: 'ตัวผู้ ♂', female: 'ตัวเมีย ♀', genderless: 'ไม่มีเพศ', unknown: 'ไม่ระบุ'};
const LIGHT = new Set(['white', 'white-2', 'yellow', 'silver', 'soulsilver', 'lets-go-pikachu']);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Showdown sprites play on canvas (iPad Safari freezes <img> GIFs). Always animate: Windows tweaks like
// AtlasOS turn on prefers-reduced-motion, which froze the sprite on PC; <img> GIFs never obeyed it either.
playGifs(document.body);

// ---------- state ----------
const $ = s => document.querySelector(s);
const main = $('#main'), sheet = $('#sheet');
let D, IX, records = [], blocked = false, warning = '';
const settings = {trainer: 'TRAINER', shadow: false, list: false, lastGame: '', sound: true, art: false};   // art: big pictures = official artwork (still) instead of 3D
const view = {query: '', type: '', gen: '', status: 'all', forms: false, shown: 0};
let route = {name: 'home'};
let currentList = [], currentCtx = null, observer = null, encounter = null;

function readSettings() {
  try { const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); delete s.silhouettes; Object.assign(settings, s); } catch {}
  setEnabled(settings.sound);
}
function writeSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {} }
function persist(next) {
  if (blocked) { sfx.error(); toast('ยังบันทึกไม่ได้: ข้อมูลเดิมอ่านไม่ออก ไปที่ SAVE ก่อน'); return false; }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(backup(next))); records = next; return true; }
  catch { sfx.error(); toast('บันทึกไม่สำเร็จ — พื้นที่เบราว์เซอร์เต็มหรือถูกปิดไว้ กรุณาสำรองไฟล์'); return false; }
}

// ---------- helpers ----------
const sp = id => IX.byId.get(id);
const game = id => IX.gameById.get(id);
const typeName = t => D.types[t];
const typeTag = (t, lg) => `<span class="tt${lg ? ' lg' : ''}" style="--tc:${TYPE_COLORS[typeName(t)]}">${lg ? TYPE_TH[typeName(t)] : typeName(t).slice(0, 3)}</span>`;
function img(species, form, g, shiny, cls = 'spr', alt = '', eager = false) {
  const urls = spriteUrls(species, form, g, shiny);
  return `<img class="${cls}" src="${urls[0]}" data-fb="${esc(urls.slice(1).join('|'))}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async" width="96" height="96">`;
}
function animImg(species, form, g, shiny, cls = 'spr anim', alt = '') {
  const pid = form && form.i !== species.id ? form.p : species.id;
  if (settings.art) {   // 2026-12-07 ART mode: the anime-style official artwork, a still picture (3D mode = the moving Showdown sprite)
    const a = `${SPRITE_BASE}other/official-artwork/`, urls = [`${a}${shiny ? 'shiny/' : ''}${pid}.png`, `${a}${pid}.png`, `${SPRITE_BASE}other/home/${shiny ? 'shiny/' : ''}${pid}.png`, ...spriteUrls(species, form, g, shiny)];
    return `<img class="${cls.replace('anim', 'art')}" src="${urls[0]}" data-fb="${esc(urls.slice(1).join('|'))}" alt="${esc(alt)}" decoding="async">`;
  }
  const urls = [`${SPRITE_BASE}other/showdown/${shiny ? 'shiny/' : ''}${pid}.gif`, ...spriteUrls(species, form, g, shiny)];
  return `<img class="${cls}" src="${urls[0]}" data-fb="${esc(urls.slice(1).join('|'))}" alt="${esc(alt)}" decoding="async">`;
}
function artImg(g, cls = 'spr') {
  const id = g.art, s = sp(id);
  if (s) return img(s, null, g.sprite && id <= g.cap ? g : null, false, cls);
  return `<img class="${cls}" src="${SPRITE_BASE}${id}.png" alt="" loading="lazy" width="96" height="96">`;
}
document.addEventListener('error', e => {
  const el = e.target;
  if (el.tagName !== 'IMG' || !el.dataset.fb) return;
  const [next, ...rest] = el.dataset.fb.split('|');
  el.dataset.fb = rest.join('|');
  if (next) el.src = next; else el.removeAttribute('data-fb');
}, true);
function seg(n, total, cls = '', blocks = 20) {
  const on = total ? (n === total ? blocks : Math.round(n / total * blocks)) : 0;
  return `<div class="seg ${cls}" role="img" aria-label="${n} จาก ${total}">${Array.from({length: blocks}, (_, i) => `<i class="${i < on ? 'on' : ''}" style="--d:${i}"></i>`).join('')}</div>`;
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function defaultGender(s) { return s.gr === -1 ? 'genderless' : s.gr === 0 ? 'male' : s.gr === 8 ? 'female' : 'unknown'; }
function genderOptions(s) { return s.gr === -1 ? ['genderless'] : s.gr === 0 ? ['male', 'unknown'] : s.gr === 8 ? ['female', 'unknown'] : ['male', 'female', 'unknown']; }
function formLabel(s, f) {
  if (!f || f.i === s.id) return 'ร่างปกติ';
  if (f.n) return f.n;
  const x = f.s.startsWith(s.sl + '-') ? f.s.slice(s.sl.length + 1) : f.s;
  return x.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace(/^Starter$/, 'Partner');
}
function gameRegional(g) { return gameEntries(D, g, 'all'); }
function timeOfDay() { const h = new Date().getHours(); return h < 6 || h >= 19 ? 'night' : h < 10 ? 'morning' : h < 17 ? 'day' : 'evening'; }
const TOD_TH = {morning: 'ยามเช้า', day: 'กลางวัน', evening: 'ยามเย็น', night: 'กลางคืน'};

// ---------- toast (Pokémon text box, typewriter) ----------
let toastTimer, typeTimer;
function toast(msg, action) {
  const el = $('#toast');
  el.innerHTML = `<span class="msg"></span>${action ? `<button class="btn small dark" id="toast-act">${esc(action.label)}</button>` : ''}`;
  if (action) $('#toast-act').onclick = () => { sfx.back(); action.run(); el.classList.remove('show'); };
  el.classList.add('show');
  typewrite(el.querySelector('.msg'), msg);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 6000 : 3400);
}
function typewrite(node, text, speed = 16) {
  clearInterval(typeTimer);
  if (REDUCED) { node.textContent = text; return; }
  const chars = Array.from(text);
  let i = 0;
  node.textContent = '';
  typeTimer = setInterval(() => { i += 2; node.textContent = chars.slice(0, i).join(''); if (i >= chars.length) clearInterval(typeTimer); }, speed);
}

// ---------- transitions ----------
const wipe = $('#wipe');
function transition(fn) {
  if (REDUCED || !wipe) { fn(); return; }
  wipe.className = 'in';
  setTimeout(() => { fn(); wipe.className = 'out'; setTimeout(() => { wipe.className = ''; }, 320); }, 230);
}

// ---------- routing ----------
function parseRoute() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (p[0] === 'game' && game(p[1])) return {name: 'game', id: p[1], tab: p[2] || 'all'};
  if (['national', 'box', 'trainer', 'save'].includes(p[0])) return {name: p[0]};
  return {name: 'home'};
}
window.addEventListener('hashchange', () => {
  const r = parseRoute();
  const big = r.name !== route.name || r.id !== route.id;
  route = r;
  if (sheet.open) sheet.close();
  if (big) { view.status = 'all'; sfx.select(); transition(() => render(true)); }
  else { sfx.blip(); render(false); }
});

function tabs() {
  const owned = caughtSet(records).size;
  const items = [['home', '#/home', 'home', 'HOME'], ['national', '#/national', 'dex', 'DEX'], ['box', '#/box', 'box', 'MY BOX'], ['trainer', '#/trainer', 'trainer', 'TRAINER'], ['save', '#/save', 'save', 'SAVE']];
  const cur = route.name === 'game' ? 'home' : route.name;
  $('#tabs').innerHTML = items.map(([k, href, ic, label]) => `<a class="tab" href="${href}" ${cur === k ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${k === 'box' && owned ? `<span class="num">${owned}</span>` : ''}</a>`).join('');
  $('#trainer-chip').innerHTML = `<span class="ball">${ballOn}</span><span>${esc(settings.trainer)}<small>จับแล้ว ${owned} / ${D.species.length}</small></span>`;
  $('#art').textContent = settings.art ? 'ART' : '3D';
  $('#art').setAttribute('aria-label', settings.art ? 'โหมดภาพวาด (กดเพื่อเปลี่ยนเป็น 3D)' : 'โหมด 3D (กดเพื่อเปลี่ยนเป็นภาพวาด)');
  $('#snd').innerHTML = icon(settings.sound ? 'on' : 'off');
  $('#snd').setAttribute('aria-pressed', settings.sound);
  $('#snd').setAttribute('aria-label', settings.sound ? 'ปิดเสียง' : 'เปิดเสียง');
}
$('#art').addEventListener('click', () => {
  settings.art = !settings.art; writeSettings(); sfx.blip();
  const y = scrollY; render(); scrollTo(0, y); if (mon) drawMon();
  toast(settings.art ? 'โหมดภาพวาด — ภาพนิ่งสวย ๆ' : 'โหมด 3D — ภาพเคลื่อนไหว');
});
$('#snd').addEventListener('click', () => {
  settings.sound = !settings.sound; setEnabled(settings.sound); writeSettings(); tabs();
  if (settings.sound) sfx.select();
  toast(settings.sound ? 'เปิดเสียงแล้ว ♪' : 'ปิดเสียงแล้ว');
});

function render(scrollTop) {
  tabs();
  observer?.disconnect();
  const w = warning ? `<div class="notice" role="alert">${esc(warning)}</div>` : '';
  if (route.name === 'home') { main.innerHTML = w + renderHome(); bindHome(); }
  else if (route.name === 'trainer') { main.innerHTML = w + renderTrainer(); bindTrainer(); }
  else if (route.name === 'save') { main.innerHTML = w + renderSave(); bindSave(); }
  else { main.innerHTML = w + renderDexPage(); bindDex(); renderList(true); }
  document.title = {home: 'Pokédex ME', national: 'National Dex · Pokédex ME', box: 'My Box · Pokédex ME', trainer: 'Trainer · Pokédex ME', save: 'Save · Pokédex ME', game: (game(route.id)?.name || '') + ' · Pokédex ME'}[route.name];
  if (scrollTop) window.scrollTo(0, 0);
  watchScene();
}
// pause the sky/cloud/bird loops while the scene is scrolled away (saves battery on iPad)
let sceneIO;
function watchScene() {
  sceneIO?.disconnect();
  const sc = main.querySelector('.scene');
  if (!sc || !('IntersectionObserver' in window)) return;
  sceneIO = new IntersectionObserver(es => es.forEach(e => sc.classList.toggle('off', !e.isIntersecting)));
  sceneIO.observe(sc);
}
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('idle', document.hidden));

// ---------- home ----------
function dailyId(offset = 0) {
  const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate() + offset * 7919;
  let x = seed;
  x = (x ^ 61) ^ (x >>> 16); x = (x + (x << 3)) >>> 0; x ^= x >>> 4; x = Math.imul(x, 0x27d4eb2d) >>> 0; x ^= x >>> 15;
  return ((x >>> 0) % D.species.length) + 1;   // 2026-12-07: >>> 0 — the xor made x negative on some days (HOME crashed: no Pokemon -324)
}
function encounterHtml() {
  const s = sp(encounter.id), shiny = encounter.shiny;
  const have = caughtSet(records).has(s.id);
  return `<div class="foe">${animImg(s, null, null, shiny, 'spr anim', s.n)}<span class="plat"></span></div>
    <div class="hud"><b>${esc(s.n.toUpperCase())}${shiny ? ' ★' : ''}</b><span>#${pad(s.id)} ${have ? ballOn.replace('<svg', '<svg width="14" height="14"') : ''}</span><div>${s.f[0].t.map(t => typeTag(t)).join(' ')}</div></div>
    <div class="dialog"><p class="tw"></p>
      <div class="bmenu"><button data-enc="cry">♪ CRY</button><button data-enc="info">INFO</button><button data-enc="ball">BALL</button><button data-enc="run">RUN</button></div></div>`;
}
function renderHome() {
  const owned = caughtSet(records);
  const shiny = new Set(records.filter(r => r.shiny).map(r => r.speciesId)).size;
  if (!encounter) encounter = {id: dailyId(), shiny: false, n: 0};
  const last = game(settings.lastGame);
  const byGen = {};
  for (const g of D.games) (byGen[g.gen] ??= []).push(g);
  let i = 0;
  const shelves = Object.entries(byGen).map(([gen, list]) => {
    const years = [...new Set(list.map(g => g.year))];
    return `<section class="shelf" id="gen-${gen}"><div class="shelf-head"><h2>GEN ${ROMAN[gen]}</h2><span>${GEN_INFO[gen]} · ${years[0]}${years.length > 1 ? '–' + years.at(-1) : ''}</span></div><div class="carts">${list.map(g => cart(g, i++)).join('')}</div></section>`;
  }).join('');
  const cont = last ? (() => {
    const e = gameRegional(last), c = countIn(e, caughtSet(records, last.id));
    return `<a class="win cont" href="#/game/${last.id}" style="--c:${last.color}"><h2 class="win-title">▶ CONTINUE <span class="th">เล่นต่อ</span></h2><div class="win-body"><span class="cont-art">${artImg(last)}</span><span><b class="h-px">${esc(last.name.toUpperCase())}</b><span class="label">${esc(last.plat)} · ${last.year}</span><span class="count">${c} / ${e.length}</span></span>${seg(c, e.length, c === e.length && c ? 'gold' : '')}</div></a>`;
  })() : '';
  return `<section class="scene tod-${timeOfDay()}" aria-label="Pokémon ประจำวัน">
      <div class="sky"><i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i><i class="bird"></i></div>
      <div class="hills"></div><div class="ground"><i class="tuft t1"></i><i class="tuft t2"></i><i class="tuft t3"></i><i class="tuft t4"></i></div>
      <div class="badge-tod">${TOD_TH[timeOfDay()]} · POKéMON OF THE DAY</div>
      <div id="encounter" class="enc">${encounterHtml()}</div>
    </section>
    <section class="dash">
      <div class="win"><h2 class="win-title">POKéDEX ME · ${esc(settings.trainer)}</h2><div class="win-body">
        <div class="hero-stats"><div class="stat"><span class="label">SPECIES</span><b>${owned.size}<small>/${D.species.length}</small></b></div><div class="stat"><span class="label">RECORDS</span><b>${records.length}</b></div><div class="stat"><span class="label">SHINY</span><b>${shiny}★</b></div></div>
        ${seg(owned.size, D.species.length, 'fill', 30)}
        <p class="thai small">${D.games.length} เกมหลัก · Pokédex รายภาค ${Object.keys(D.dexes).length} เล่ม · National ${D.species.length.toLocaleString()} ชนิด · ${D.species.reduce((n, s) => n + s.f.length, 0).toLocaleString()} ฟอร์ม</p>
        <div class="row-btn"><a class="btn red" href="#/national">${icon('dex')} NATIONAL DEX</a><a class="btn" href="#/box">${icon('box')} MY BOX</a></div>
      </div></div>
      ${cont}
      <section class="win"><h2 class="win-title">JUMP <span class="th">ไปที่เจน</span></h2><div class="win-body genjump">${Object.keys(byGen).map(g => `<a href="#gen-${g}" data-jump="gen-${g}">GEN ${ROMAN[g]}</a>`).join('')}</div>
        <div class="win-body tip thai">กดลูกบอล ${ballOff.replace('<svg', '<svg width="16" height="16"')} มุมช่องเพื่อจับ · กดที่ตัว Pokémon เพื่อใส่ฟอร์ม เพศ Shiny ชื่อเล่น</div></section>
    </section>
    ${shelves}`;
}
function cart(g, i) {
  const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)), done = e.length && c === e.length;
  return `<a class="cart${LIGHT.has(g.id) ? ' light' : ''}" href="#/game/${g.id}" style="--c:${g.color};--i:${Math.min(i, 14)}" aria-label="${esc(g.name)} จับแล้ว ${c} จาก ${e.length}">
    ${done ? '<span class="done">COMPLETE</span>' : ''}
    <span class="grip"></span>
    <span class="label"><span class="t">${esc(g.name.toUpperCase())}</span><span class="pf">${esc(g.plat.replace('Nintendo ', ''))} · ${g.year}</span>${artImg(g)}<i class="shine"></i></span>
    <span class="meta"><span class="row"><span>DEX</span><span>${c}/${e.length}</span></span>${seg(c, e.length, done ? 'gold' : '', 12)}</span>
  </a>`;
}
function bindHome() {
  const box = $('#encounter');
  const say = () => {
    const s = sp(encounter.id);
    const have = caughtSet(records).has(s.id);
    typewrite(box.querySelector('.tw'), encounter.n === 0 ? `Pokémon ประจำวันนี้คือ ${s.n.toUpperCase()}!${have ? ' (จับแล้ว)' : ''}` : `${s.n.toUpperCase()}${encounter.shiny ? ' ★ สีพิเศษ' : ''} ป่าโผล่มา!${have ? ' (จับแล้ว)' : ''}`, 22);
  };
  say();
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-enc]');
    if (!b) return;
    const s = sp(encounter.id), act = b.dataset.enc;
    if (act === 'cry') cry(s.id);
    else if (act === 'info') { sfx.open(); openMon(s.id); }
    else if (act === 'ball') { sfx.open(); openMon(s.id, {add: true, shiny: encounter.shiny}); }
    else if (act === 'run') {
      sfx.back();
      encounter = {id: Math.floor(Math.random() * D.species.length) + 1, shiny: Math.random() < 1 / 64, n: encounter.n + 1};
      box.classList.remove('appear'); void box.offsetWidth;
      box.innerHTML = encounterHtml(); box.classList.add('appear');
      if (encounter.shiny) setTimeout(() => sfx.shiny(), 350);
      say();
    }
  });
}

// ---------- dex pages ----------
function dexContext() {
  const filterGame = route.name === 'game' ? game(route.id) : null;
  const recs = filterGame ? records.filter(r => r.game === filterGame.id) : records;
  const set = new Set(recs.map(r => r.speciesId)), shinySet = new Set(recs.filter(r => r.shiny).map(r => r.speciesId));
  const formSet = new Set(recs.map(r => r.speciesId + ':' + r.formId)), formShiny = new Set(recs.filter(r => r.shiny).map(r => r.speciesId + ':' + r.formId));
  const info = new Map();
  for (const r of recs) for (const k of [r.speciesId, r.speciesId + ':' + r.formId]) {
    let o = info.get(k); if (!o) info.set(k, o = {g: new Set(), x: new Set()});
    o.g.add(r.game); if (r.gender === 'male' || r.gender === 'female') o.x.add(r.gender);
  }
  if (filterGame) {
    const g = filterGame;
    const tab = route.tab === 'national' || [...g.dx, ...g.sub].includes(route.tab) ? route.tab : 'all';
    return {g, tab, entries: gameEntries(D, g, tab), set, shinySet, formSet, formShiny, info};
  }
  const all = D.species.map(s => ({num: s.id, id: s.id}));
  return {g: null, tab: null, entries: route.name === 'box' ? all.filter(e => set.has(e.id)) : all, set, shinySet, formSet, formShiny, info};
}
function renderDexPage() { return `<div id="dexhead">${dexHead()}</div>` + dexTools(); }
function dexHead() {
  const ctx = dexContext();
  if (ctx.g) {
    const g = ctx.g;
    settings.lastGame = g.id; writeSettings();
    const all = gameRegional(g), c = countIn(all, ctx.set);
    const tabsHtml = [['all', g.dx.length > 1 ? 'รวมทุกเล่ม' : D.dexes[g.dx[0]].n, all.length],
      ...(g.dx.length > 1 ? g.dx.map(k => [k, D.dexes[k].n, D.dexes[k].e.length]) : []),
      ...g.sub.map(k => [k, 'เกาะ ' + D.dexes[k].n, D.dexes[k].e.length]),
      ['national', 'National ในเกม', Object.keys(D.support[g.fam]).length]]
      .map(([k, label, n]) => `<a class="dextab" href="#/game/${g.id}/${k}" aria-current="${ctx.tab === k}">${/[฀-๿]/.test(label) ? `<span class="th">${esc(label)}</span>` : esc(label.toUpperCase())} <small>${countIn(gameEntries(D, g, k), ctx.set)}/${n}</small></a>`).join('');
    return `<a class="btn small dark back" href="#/home">◀ <span class="th">เลือกเกม</span></a>
    <section class="win gamehead" style="--c:${g.color}"><div class="win-body dexhead">
      <div class="mascot">${artImg(g, 'spr')}</div>
      <div><h1>POKéMON ${esc(g.name.toUpperCase())}</h1><p>${esc(g.plat)} · ${g.year} · GEN ${ROMAN[g.gen]} · ภูมิภาค ${g.dx.map(k => esc(D.dexes[k].n)).join(' / ')}</p></div>
      <div class="big"><span class="label">CAUGHT</span><b>${c}<span class="of">/${all.length}</span></b>${seg(c, all.length, c === all.length ? 'gold fill' : 'fill')}</div>
    </div></section>
    <nav class="dextabs" aria-label="Pokédex ในเกม">${tabsHtml}</nav>
    ${ctx.tab === 'national' ? '<p class="notice">National ในเกม = ทุกชนิดที่มีข้อมูลอยู่ในเกม รวมตัวที่ต้องเทรด โอนย้าย หรือได้จากอีเวนต์ ไม่ได้แปลว่าจับได้ในป่าทุกตัว</p>' : ''}`;
  }
  if (route.name === 'national') {
    const c = ctx.set.size;
    return `<section class="win"><div class="win-body dexhead"><div class="mascot" style="--c:#bfe3f2">${img(sp(151), null, null, false, 'spr', '', true)}</div><div><h1>NATIONAL POKéDEX</h1><p>ครบ ${D.species.length.toLocaleString()} ชนิด #0001 Bulbasaur ถึง #${pad(D.species.length)} ${esc(sp(D.species.length).n)} · กด "ทุกฟอร์ม" เพื่อดู ${D.species.reduce((n, s) => n + s.f.length, 0).toLocaleString()} ฟอร์ม</p></div><div class="big"><span class="label">CAUGHT</span><b>${c}<span class="of">/${D.species.length}</span></b>${seg(c, D.species.length, 'fill')}</div></div></section>`;
  }
  return `<section class="win"><div class="win-body dexhead"><div class="mascot" style="--c:#ffe9a8">${img(sp(25), null, null, false, 'spr', '', true)}</div><div><h1>MY BOX</h1><p>ทุกตัวที่บันทึกไว้จากทุกภาค ${records.length} ตัว · ${ctx.set.size} ชนิด</p></div><div class="big"><span class="label">SHINY</span><b>${records.filter(r => r.shiny).length}★</b></div></div></section>`;
}
function dexTools() {
  const typeOpts = D.types.map((t, i) => `<option value="${i}" ${view.type === String(i) ? 'selected' : ''}>${TYPE_TH[t]} · ${t}</option>`).join('');
  const genOpts = Array.from({length: 9}, (_, i) => `<option value="${i + 1}" ${view.gen === String(i + 1) ? 'selected' : ''}>Gen ${ROMAN[i + 1]}</option>`).join('');
  const st = [['all', 'ALL'], ['caught', 'CAUGHT'], ['missing', 'MISSING'], ['shiny', 'SHINY★']].filter(([k]) => route.name !== 'box' || k !== 'missing');
  return `<section class="win tools">
    <div class="toolbar">
      <label class="field search"><span>ค้นหา</span><input class="input" id="q" type="search" enterkeyhint="search" placeholder="ชื่อ, เลข, ชื่อเล่น, フシギダネ" value="${esc(view.query)}" autocomplete="off" autocapitalize="off" spellcheck="false">${icon('search')}</label>
      <label class="field"><span>ธาตุ</span><select class="input" id="ft"><option value="">ทุกธาตุ</option>${typeOpts}</select></label>
      <label class="field"><span>เจน</span><select class="input" id="fg"><option value="">ทุกเจน</option>${genOpts}</select></label>
      <label class="field"><span>มุมมอง</span><select class="input" id="fv"><option value="grid">ช่องกล่อง</option><option value="list" ${settings.list ? 'selected' : ''}>รายการ</option></select></label>
    </div>
    <div class="chips">${st.map(([k, l]) => `<button class="chip" data-st="${k}" aria-pressed="${view.status === k}">${l}</button>`).join('')}<button class="chip forms" id="fforms" aria-pressed="${view.forms}">◆ <span class="th">ทุกฟอร์ม</span></button><span class="result" id="result"></span></div>
  </section>
  <div id="list" class="box${settings.shadow ? ' sil' : ''}${settings.list ? ' list' : ''}"></div>
  <div id="sentinel" class="more"></div>`;
}
function filtered() {
  const ctx = dexContext();
  const q = view.query.trim();
  const out = [];
  let pool = ctx.entries;
  // searching inside a game: also find species that exist in the game but sit outside the regional dex (e.g. Jirachi in BDSP)
  if (q && ctx.g && ctx.tab !== 'national') {
    const inTab = new Set(pool.map(e => e.id));
    pool = pool.concat(gameEntries(D, ctx.g, 'national').filter(e => !inTab.has(e.id)).map(e => ({...e, extra: true})));
  }
  for (const e of pool) {
    const s = sp(e.id);
    if (view.gen && s.g !== +view.gen) continue;
    if (q && !matches(s, q, records)) continue;
    const forms = view.forms ? (ctx.g ? formsInGame(D, s, ctx.g.id) : s.f) : [null];
    for (const f of forms) {
      const key = s.id + ':' + (f?.i);
      if (view.type !== '' && !(f ? f.t : s.f.flatMap(x => x.t)).includes(+view.type)) continue;
      const have = f ? ctx.formSet.has(key) : ctx.set.has(s.id);
      const shiny = f ? ctx.formShiny.has(key) : ctx.shinySet.has(s.id);
      if (view.status === 'caught' && !have) continue;
      if (view.status === 'missing' && have) continue;
      if (view.status === 'shiny' && !shiny) continue;
      if (route.name === 'box' && f && !have) continue;
      out.push(f ? {...e, form: f} : e);
    }
  }
  return {ctx, list: out};
}
function slot(e, ctx, i = 0) {
  const s = sp(e.id), f = e.form || null;
  const key = s.id + ':' + f?.i;
  const have = f ? ctx.formSet.has(key) : ctx.set.has(s.id);
  const shiny = f ? ctx.formShiny.has(key) : ctx.shinySet.has(s.id);
  const t = (f || s.f[0]).t;
  const num = ctx.g && !e.extra && ctx.tab !== 'national' && !(ctx.tab === 'all' && ctx.g.dx.length > 1) ? String(e.num).padStart(3, '0') : pad(s.id);
  const sub = f && f.i !== s.id ? `<span class="fm">${esc(formLabel(s, f))}</span>` : '';
  return `<div class="slot ${have ? 'caught' : 'missing'}${shiny ? ' shiny' : ''}" data-id="${s.id}" ${f ? `data-form="${f.i}"` : ''} style="--i:${i % 24};--tc:${TYPE_COLORS[typeName(t[0])]}" role="button" tabindex="0" aria-label="${esc(s.n)}${have ? ' จับแล้ว' : ' ยังไม่ได้จับ'}">
    <span class="no">#${num}</span><span class="pic">${img(s, f, f && f.i !== s.id ? null : ctx.g, false, 'spr', '')}</span>
    <span class="nm">${esc(s.n)}</span>${sub}<span class="ty">${t.map(x => typeTag(x)).join('')}</span>
    ${have ? slotMarks(ctx.info.get(f ? key : s.id), !ctx.g) : ''}
    ${shiny ? '<span class="sparkle" aria-label="Shiny">★</span>' : ''}
    <button class="qb" data-q="${s.id}" ${f ? `data-qf="${f.i}"` : ''} aria-label="${have ? 'ดูบันทึก' : 'จับ'} ${esc(s.n)}">${shiny ? ballShiny : have ? ballOn : ballOff}</button>
  </div>`;
}
function slotMarks(o, showGames) {
  if (!o) return '';
  const gs = [...o.x].map(x => GENDER_ICON[x]).join('');
  const games = showGames ? [...o.g] : [];
  const gm = games.slice(0, 3).map(id => gameIcon(id)).join('') + (games.length > 3 ? `<span class="gi-more">+${games.length - 3}</span>` : '');
  return `<span class="marks">${gs}${gm}</span>`;
}
const CHUNK = 150;
function setResult() {
  const r = $('#result');
  if (!r) return;
  const caught = currentList.filter(e => e.form ? currentCtx.formSet.has(e.id + ':' + e.form.i) : currentCtx.set.has(e.id)).length;
  r.textContent = `${currentList.length.toLocaleString()} ${view.forms ? 'ฟอร์ม' : 'ชนิด'} · จับแล้ว ${caught}`;
}
function renderList(anim) {
  const {ctx, list} = filtered();
  currentList = list; currentCtx = ctx;
  const box = $('#list');
  box.classList.toggle('enter', !!anim && !REDUCED);
  view.shown = Math.min(CHUNK, list.length);
  setResult();
  if (!list.length) {
    box.innerHTML = `<div class="win empty" style="grid-column:1/-1"><p class="h-px">NO POKéMON</p>${route.name === 'box' && !records.length ? 'ยังไม่มีตัวไหนในกล่อง เลือกเกมจากหน้า HOME แล้วกดลูกบอลที่ช่องเพื่อเริ่มจับ' : 'ไม่พบตามตัวกรองนี้ ลองล้างคำค้นหรือเปลี่ยนตัวกรอง'}</div>`;
  } else box.innerHTML = list.slice(0, view.shown).map((e, i) => slot(e, ctx, i)).join('');
  updateSentinel();
}
function loadMore() {
  const next = currentList.slice(view.shown, view.shown + CHUNK);
  $('#list').classList.remove('enter');
  $('#list').insertAdjacentHTML('beforeend', next.map(e => slot(e, currentCtx)).join(''));
  view.shown += next.length;
  updateSentinel();
}
function updateSentinel() {
  const sen = $('#sentinel');
  if (!sen) return;
  observer?.disconnect();
  if (view.shown >= currentList.length) { sen.innerHTML = currentList.length > CHUNK ? `<span>— ครบ ${currentList.length.toLocaleString()} ${view.forms ? 'ฟอร์ม' : 'ชนิด'} —</span>` : ''; return; }
  sen.innerHTML = `<button class="btn dark" id="more">▼ โหลดเพิ่ม · แสดง ${view.shown.toLocaleString()} / ${currentList.length.toLocaleString()}</button>`;
  $('#more').onclick = loadMore;
  observer = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) loadMore(); }, {rootMargin: '700px'});
  observer.observe(sen);
}
let qTimer;
function bindDex() {
  $('#q').addEventListener('input', e => { view.query = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(() => renderList(false), 140); });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#ft').onchange = e => { view.type = e.target.value; sfx.blip(); renderList(true); };
  $('#fg').onchange = e => { view.gen = e.target.value; sfx.blip(); renderList(true); };
  $('#fv').onchange = e => { settings.list = e.target.value === 'list'; writeSettings(); sfx.blip(); $('#list').classList.toggle('list', settings.list); };
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { view.status = b.dataset.st; sfx.blip(); document.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderList(true); });
  $('#fforms').onclick = e => { view.forms = !view.forms; sfx.blip(); e.currentTarget.setAttribute('aria-pressed', view.forms); renderList(true); };
  $('#list').addEventListener('click', e => {
    const q = e.target.closest('[data-q]');
    if (q) { e.stopPropagation(); quick(+q.dataset.q, q.dataset.qf ? +q.dataset.qf : null, q.closest('.slot')); return; }
    const s = e.target.closest('.slot');
    if (s) { sfx.open(); openMon(+s.dataset.id, {form: s.dataset.form ? +s.dataset.form : null}); }
  });
  $('#list').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('slot')) { e.preventDefault(); sfx.open(); openMon(+e.target.dataset.id); } });
}
function refreshSlots(id) {
  const {ctx} = filtered();
  currentCtx = ctx;
  document.querySelectorAll(`.slot[data-id="${id}"]`).forEach(el => {
    const fid = el.dataset.form ? +el.dataset.form : null;
    const e = currentList.find(x => x.id === id && (x.form?.i ?? null) === fid) || {num: id, id};
    el.outerHTML = slot(e, ctx);
  });
  setResult();
  tabs();
}
function catchFx(el, shiny, done) {
  if (REDUCED || !el) { done(); return; }
  el.classList.add('catching');
  el.insertAdjacentHTML('beforeend', `<span class="fx"><span class="fx-ball">${shiny ? ballShiny : ballOn}</span><span class="fx-stars">${STAR}${STAR}${STAR}</span></span>`);
  setTimeout(done, 1650);
}
function quick(id, formId, el) {
  const s = sp(id);
  if (route.name !== 'game') { sfx.open(); openMon(id, {add: true, form: formId}); return; }
  const g = game(route.id);
  const have = formId ? records.some(r => r.game === g.id && r.speciesId === id && r.formId === formId) : caughtSet(records, g.id).has(id);
  if (have) { sfx.open(); openMon(id, {form: formId}); return; }
  const forms = formsInGame(D, s, g.id);
  const rec = {uid: uid(), speciesId: id, game: g.id, formId: formId || (forms[0] || s.f[0]).i, customForm: '', gender: defaultGender(s), shiny: false, nickname: '', notes: '', caughtAt: today(), caughtTime: nowTime(), createdAt: new Date().toISOString()};
  if (!persist([...records, rec])) return;
  s3Catch = true; s3Send(s, records.filter(r => r.speciesId === id).sort((a, b) => (b.caughtAt + (b.caughtTime || '')).localeCompare(a.caughtAt + (a.caughtTime || ''))));
  sfx.catch();
  el?.classList.add('busy');
  catchFx(el, false, () => {
    if (view.status === 'missing') renderList(false); else refreshSlots(id);
    const n = document.querySelector(`.slot[data-id="${id}"]${formId ? `[data-form="${formId}"]` : ''}`);
    n?.classList.add('pop');
    updateHeadCount();
    toast(`เย้! จับ ${s.n} ได้แล้ว!`, {label: 'ยกเลิก', run: () => { if (persist(records.filter(r => r.uid !== rec.uid))) { if (view.status === 'caught') renderList(false); else refreshSlots(id); updateHeadCount(); } }});
  });
}
function updateHeadCount() { const h = $('#dexhead'); if (h) h.innerHTML = dexHead(); }

// ---------- species sheet ----------
let mon = null;
function contextGameId() { return route.name === 'game' ? route.id : (settings.lastGame && game(settings.lastGame) ? settings.lastGame : D.games.at(-3).id); }
// 2026-12-06: ARTHUR S3 board POKEDEX page — the Pokemon open here is shown on the board (via ntfy; the board
// listens only while its POKEDEX page is open). Off until this device opened the link once: ?s3=<topic>.
let s3Last = '', s3Catch = false;   // 2026-12-07: s3Catch = the next send is a fresh catch -> the board plays the throw animation
function s3Fold(t) { return String(t || '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').toUpperCase().replace(/[^A-Z0-9:'.&!-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 22); }
function s3Send(s, mine) {
  const topic = settings.s3topic; if (!topic) return;
  const r = mine[0], sx = r ? ({male: 'M', female: 'F', genderless: 'N'}[r.gender] || 'U') : '';
  const msg = `PKDX1 id=${s.id} f=${r ? r.formId : s.id} c=${r ? 1 : 0}` + (r ? ` s=${sx} n=${mine.length} g=${s3Fold(game(r.game)?.name || r.game)} d=${r.caughtAt || ''}${r.shiny ? ' y=1' : ''}` : '');   // y=1: caught shiny (board shows the shiny sprite)
  const fresh = s3Catch && !!r; s3Catch = false;
  if (msg === s3Last && !fresh) return;
  s3Last = msg;
  fetch('https://ntfy.sh/' + encodeURIComponent(topic), {method: 'POST', body: fresh ? msg + ' a=catch' : msg}).catch(() => { s3Last = ''; });
}
function openMon(id, opts = {}) {
  mon = {id, game: contextGameId(), shiny: !!opts.shiny, editing: null, form: opts.form || null, delArm: null};
  drawMon(true);
  if (!sheet.open) { sheet.showModal(); document.documentElement.classList.add('lock'); }
  const s = sp(id), vg = route.name === 'game' ? game(route.id) : null;
  setTimeout(() => cry(s.id, vg && vg.gen <= 5), 260);
  if (opts.add) setTimeout(() => $('#addpart')?.scrollIntoView({block: 'start', behavior: REDUCED ? 'auto' : 'smooth'}), 120);
}
function drawMon(first) {
  const s = sp(mon.id), g = game(mon.game);
  const viewGame = route.name === 'game' ? game(route.id) : null;
  const shownForm = mon.form ? s.f.find(f => f.i === mon.form) : null;
  const mine = records.filter(r => r.speciesId === s.id).sort((a, b) => (b.caughtAt + (b.caughtTime || '')).localeCompare(a.caughtAt + (a.caughtTime || '')));
  s3Send(s, mine);
  const regional = [];
  if (viewGame) for (const k of [...viewGame.dx, ...viewGame.sub]) { const hit = D.dexes[k].e.find(x => x[1] === s.id); if (hit) regional.push(`${D.dexes[k].n} #${String(hit[0]).padStart(3, '0')}`); }
  const inGames = D.games.filter(gg => D.support[gg.fam]?.[s.id]);
  const fforms = viewGame ? formsInGame(D, s, viewGame.id) : s.f;
  const haveForms = new Set(mine.map(r => r.formId));
  const editing = mon.editing ? records.find(r => r.uid === mon.editing) : null;
  const fg = editing ? game(editing.game) : g;
  const gameForms = formsInGame(D, s, fg.id);
  const formOpts = gameForms.length ? gameForms : s.f;
  const selForm = editing?.formId ?? mon.form ?? formOpts[0].i;
  const avail = D.games.filter(gg => D.support[gg.fam]?.[s.id]);
  const gameOpts = (avail.some(x => x.id === fg.id) ? avail : [fg, ...avail]).map(gg => `<option value="${gg.id}" ${gg.id === fg.id ? 'selected' : ''}>${esc(gg.name)}</option>`).join('');
  const t = (shownForm || s.f[0]).t;
  sheet.innerHTML = `<div class="sheet${first ? ' first' : ''}">
    <div class="sheet-bar"><span class="lens mini" aria-hidden="true"><i></i></span><h2 id="sheet-title">#${pad(s.id)} ${esc(s.n.toUpperCase())}</h2><button class="x" data-close aria-label="ปิด">${icon('x')}</button></div>
    <div class="sheet-scroll">
      <div class="mon">
        <div class="stage st-${typeName(t[0])}">${animImg(s, shownForm, viewGame, mon.shiny, 'spr anim', s.n)}<span class="plat"></span>
          <button class="btn small shinybtn ${mon.shiny ? 'red' : ''}" data-shiny aria-pressed="${mon.shiny}">★ SHINY</button>
          <button class="btn small crybtn" data-cry aria-label="ฟังเสียงร้อง">${icon('note')} CRY</button>
          ${mon.shiny ? `<span class="glint">${STAR}${STAR}${STAR}</span>` : ''}</div>
        <div class="info">
          <h3>${esc(s.n)}</h3><div class="jp">${esc(s.j)}${s.l ? ` · <b class="leg">${s.l === 1 ? 'LEGENDARY' : 'MYTHICAL'}</b>` : ''}</div>
          <div class="genus">${esc(s.k)}${shownForm && shownForm.i !== s.id ? ' · ' + esc(formLabel(s, shownForm)) : ''}</div>
          <div class="types">${t.map(x => typeTag(x, true)).join(' ')}</div>
          <div class="kv">
            <div><span class="label">GEN</span><b>${ROMAN[s.g]}</b></div>
            <div><span class="label">RECORDS</span><b>${mine.length} ตัว</b></div>
            ${regional.length ? `<div class="span2"><span class="label">REGIONAL DEX</span><b>${regional.map(esc).join(' · ')}</b></div>` : ''}
            <div class="span2"><span class="label">GAMES</span><b>อยู่ใน ${inGames.length} จาก ${D.games.length} เกม</b></div>
          </div>
        </div>
      </div>
      ${fforms.length > 1 ? `<div class="part"><h4>FORMS <span class="th">${viewGame ? 'ฟอร์มในเกมนี้' : 'ฟอร์มทั้งหมด'} (${fforms.length})</span></h4><div class="forms">${fforms.map(f => `<button class="formchip ${haveForms.has(f.i) ? 'have' : ''}" data-form="${f.i}" aria-pressed="${mon.form === f.i}">${img(s, f, f.i === s.id ? viewGame : null, mon.shiny, 'spr', '')}<span>${esc(formLabel(s, f))}</span></button>`).join('')}</div></div>` : ''}
      <div class="part"><h4>${ballOn.replace('<svg', '<svg width="20" height="20"')} CAUGHT <span class="th">ตัวที่จับแล้ว (${mine.length})</span></h4>
        ${mine.length ? mine.map(r => recRow(s, r)).join('') : '<p class="note">ยังไม่มีบันทึก</p>'}
      </div>
      <div class="part" id="addpart"><h4>${editing ? icon('pen') + ' EDIT <span class="th">แก้ไขบันทึก</span>' : '+ NEW <span class="th">บันทึกตัวใหม่</span>'}</h4>
        <form id="recform" class="grid2">
          <label class="field"><span>เกม</span><select class="input" id="rf-game" name="game">${gameOpts}</select></label>
          <label class="field"><span>ฟอร์ม</span><select class="input" name="formId">${formOpts.map(f => `<option value="${f.i}" ${f.i === selForm ? 'selected' : ''}>${esc(formLabel(s, f))}</option>`).join('')}</select></label>
          <label class="field"><span>เพศ</span><select class="input" name="gender">${genderOptions(s).map(k => `<option value="${k}" ${(editing?.gender ?? defaultGender(s)) === k ? 'selected' : ''}>${GENDER[k]}</option>`).join('')}</select></label>
          <label class="field"><span>ชื่อเล่น</span><input class="input" name="nickname" maxlength="100" autocomplete="off" value="${esc(editing?.nickname || '')}"></label>
          <label class="field"><span>วันที่จับ</span><input class="input" type="date" name="caughtAt" value="${esc(editing ? editing.caughtAt : today())}"></label>
          <label class="field"><span>เวลา</span><input class="input" type="time" name="caughtTime" value="${esc(editing ? editing.caughtTime || '' : nowTime())}"></label>
          <label class="field span2"><span>โน้ต</span><textarea class="input" name="notes" maxlength="2000" placeholder="เช่น จับที่ไหน ลูกบอลอะไร Nature">${esc(editing?.notes || '')}</textarea></label>
          <div class="span2"><label class="check"><input type="checkbox" name="shiny" ${editing ? (editing.shiny ? 'checked' : '') : (mon.shiny ? 'checked' : '')}> ★ Shiny</label></div>
          <div class="span2 actions"><button class="btn red" type="submit">${ballOn.replace('<svg', '<svg width="18" height="18"')} ${editing ? '<span class="th">บันทึกการแก้ไข</span>' : 'CATCH! <span class="th">บันทึก</span>'}</button>${editing ? '<button class="btn" type="button" data-cancel><span class="th">ยกเลิกแก้ไข</span></button>' : ''}</div>
          <p class="err span2" id="rf-err" role="alert"></p>
        </form>
      </div>
    </div>
  </div>`;
}
function recRow(s, r) {
  const g = game(r.game), f = s.f.find(x => x.i === r.formId);
  const arm = mon.delArm === r.uid;
  return `<div class="rec"><span class="pic">${img(s, f, g, r.shiny, 'spr', '')}</span>
    <div><b>${esc(r.nickname || s.n)}${r.shiny ? ' <span class="gold">★</span>' : ''}</b>
    <div class="sub tags">${gameIcon(r.game, true)}${GENDER_ICON[r.gender] ? GENDER_ICON[r.gender] + `<span>${GENDER[r.gender]}</span>` : `<span>${GENDER[r.gender]}</span>`}</div>
    <div class="sub">${esc(formLabel(s, f))}${r.caughtAt ? ' · ' + esc(r.caughtAt) + (r.caughtTime ? ' ' + esc(r.caughtTime) : '') : ''}</div>
    ${r.notes ? `<div class="sub">${esc(r.notes)}</div>` : ''}</div>
    <div class="acts"><button class="btn small" data-edit="${esc(r.uid)}" aria-label="แก้ไข">${icon('pen')}</button><button class="btn small ${arm ? 'red' : ''}" data-del="${esc(r.uid)}" aria-label="ลบ">${arm ? '<span class="th">ลบ?</span>' : icon('x')}</button></div></div>`;
}
function closeSheet() { sfx.close(); stopCry(); sheet.close(); }
sheet.addEventListener('click', e => {
  if (e.target === sheet || e.target.closest('[data-close]')) { closeSheet(); return; }
  const t = e.target.closest('button');
  if (!t || !mon) return;
  if (t.dataset.shiny !== undefined) { mon.shiny = !mon.shiny; if (mon.shiny) sfx.shiny(); else sfx.blip(); drawMon(); }
  else if (t.dataset.cry !== undefined) { const vg = route.name === 'game' ? game(route.id) : null; cry(mon.id, vg && vg.gen <= 5); }
  else if (t.dataset.form) { mon.form = mon.form === +t.dataset.form ? null : +t.dataset.form; sfx.blip(); drawMon(); }
  else if (t.dataset.edit) { mon.editing = t.dataset.edit; mon.delArm = null; sfx.select(); drawMon(); $('#addpart').scrollIntoView({block: 'start', behavior: 'smooth'}); }
  else if (t.dataset.cancel !== undefined) { mon.editing = null; sfx.back(); drawMon(); }
  else if (t.dataset.del) {
    if (mon.delArm !== t.dataset.del) { mon.delArm = t.dataset.del; sfx.error(); drawMon(); return; }
    const gone = records.find(r => r.uid === t.dataset.del);
    if (persist(records.filter(r => r.uid !== t.dataset.del))) {
      mon.delArm = null; if (mon.editing === gone.uid) mon.editing = null;
      sfx.back(); drawMon(); afterChange(gone.speciesId);
      toast('ปล่อยกลับธรรมชาติแล้ว', {label: 'เอาคืน', run: () => { if (persist([...records, gone])) { if (sheet.open) drawMon(); afterChange(gone.speciesId); } }});
    }
  }
});
sheet.addEventListener('change', e => {
  if (e.target.id !== 'rf-game' || !mon) return;
  const s = sp(mon.id), forms = formsInGame(D, s, e.target.value);
  const sel = sheet.querySelector('[name=formId]'), prev = +sel.value;
  sel.innerHTML = (forms.length ? forms : s.f).map(f => `<option value="${f.i}" ${f.i === prev ? 'selected' : ''}>${esc(formLabel(s, f))}</option>`).join('');
});
sheet.addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target), s = sp(mon.id);
  const rec = {speciesId: s.id, game: fd.get('game'), formId: +fd.get('formId'), customForm: '', gender: fd.get('gender'), shiny: fd.get('shiny') === 'on', nickname: String(fd.get('nickname') || '').trim(), notes: String(fd.get('notes') || '').trim(), caughtAt: fd.get('caughtAt') || ''};
  const time = fd.get('caughtTime');
  if (!game(rec.game) || !s.f.some(f => f.i === rec.formId)) { sfx.error(); $('#rf-err').textContent = 'ข้อมูลเกมหรือฟอร์มไม่ถูกต้อง'; return; }
  let next;
  if (mon.editing) next = records.map(r => { if (r.uid !== mon.editing) return r; const n = {...r, ...rec}; if (time) n.caughtTime = time; else delete n.caughtTime; return n; });
  else { const n = {uid: uid(), ...rec, createdAt: new Date().toISOString()}; if (time) n.caughtTime = time; next = [...records, n]; }
  if (!persist(next)) { $('#rf-err').textContent = 'บันทึกไม่สำเร็จ'; return; }
  const wasEdit = !!mon.editing;
  mon.editing = null;
  if (!wasEdit) s3Catch = true;
  if (wasEdit) sfx.save(); else if (rec.shiny) { sfx.catch(); setTimeout(() => sfx.shiny(), 2500); } else sfx.catch();
  drawMon(); afterChange(s.id);
  sheet.querySelector('.stage')?.classList.add('caught-fx');
  toast(wasEdit ? 'แก้ไขเรียบร้อย' : `เย้! จับ ${s.n} ได้แล้ว!`);
});
sheet.addEventListener('close', () => { mon = null; document.documentElement.classList.remove('lock'); stopCry(); });
function afterChange(id) {
  if (['game', 'national', 'box'].includes(route.name)) {
    if (route.name === 'box' || view.status !== 'all') { const y = scrollY; updateHeadCount(); renderList(false); scrollTo(0, y); }
    else { refreshSlots(id); updateHeadCount(); }
  } else render();
}

// ---------- trainer ----------
function renderTrainer() {
  const owned = caughtSet(records), shiny = records.filter(r => r.shiny);
  const forms = new Set(records.map(r => r.formId)).size;
  const latest = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  const av = latest ? animImg(sp(latest.speciesId), sp(latest.speciesId).f.find(f => f.i === latest.formId), null, latest.shiny, 'spr anim', '') : animImg(sp(25), null, null, false, 'spr anim', '');
  const first = records.map(r => r.caughtAt).filter(Boolean).sort()[0] || '—';
  const playedGames = new Set(records.map(r => r.game)).size;
  const badges = D.games.map(g => { const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)); return {g, done: e.length && c === e.length}; });
  const plist = D.games.map(g => { const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)); return `<a class="prow" href="#/game/${g.id}"><span class="nm"><i class="dot" style="--c:${g.color}"></i>${esc(g.name)}</span><span class="count">${c}/${e.length}</span>${seg(c, e.length, c === e.length && c ? 'gold' : '', 24)}</a>`; }).join('');
  const gens = Array.from({length: 9}, (_, i) => { const list = D.species.filter(s => s.g === i + 1), c = list.filter(s => owned.has(s.id)).length; return `<div class="prow"><span class="nm">Gen ${ROMAN[i + 1]} · ${GEN_INFO[i + 1].split(' · ')[0]}</span><span class="count">${c}/${list.length}</span>${seg(c, list.length, '', 24)}</div>`; }).join('');
  return `<section class="win"><h2 class="win-title">TRAINER CARD</h2>
    <div class="tcard"><div class="avatar">${av}</div>
      <div><form id="tname" class="tname"><label class="field"><span>ชื่อเทรนเนอร์</span><input class="input" name="n" maxlength="16" autocomplete="off" value="${esc(settings.trainer)}"></label><button class="btn small red" type="submit">OK</button></form>
      <dl><dt>POKéDEX</dt><dd>${owned.size} / ${D.species.length}</dd><dt>RECORDS</dt><dd>${records.length}</dd><dt>SHINY</dt><dd>${shiny.length} ★</dd><dt>FORMS</dt><dd>${forms}</dd><dt>GAMES</dt><dd>${playedGames} / ${D.games.length}</dd><dt>SINCE</dt><dd>${esc(first)}</dd></dl></div>
    </div>
    <h2 class="win-title">BADGES ${badges.filter(b => b.done).length}/${D.games.length} <span class="th">ภาคที่จับครบ</span></h2>
    <div class="badges">${badges.map(({g, done}) => `<a class="badge ${done ? 'on' : ''}" href="#/game/${g.id}" style="--bc:${g.color}" title="${esc(g.name)}${done ? ' — ครบ!' : ''}">${artImg(g)}</a>`).join('')}</div>
  </section>
  <div class="cols">
    <section class="win"><h2 class="win-title">PROGRESS <span class="th">รายเกม</span></h2><div class="plist">${plist}</div></section>
    <section class="win"><h2 class="win-title">NATIONAL <span class="th">รายเจน</span></h2><div class="plist">${gens}</div></section>
  </div>`;
}
function bindTrainer() {
  $('#tname').onsubmit = e => { e.preventDefault(); const v = String(new FormData(e.target).get('n') || '').trim(); settings.trainer = (v || 'TRAINER').slice(0, 16); writeSettings(); tabs(); sfx.save(); toast('เปลี่ยนชื่อแล้ว'); document.activeElement?.blur(); };
}

// ---------- save ----------
let pendingImport = null;
function renderSave() {
  return `<section class="win"><h2 class="win-title">SAVE <span class="th">สำรองและย้ายข้อมูล</span></h2><div class="win-body">
      <p class="thai top0">ข้อมูลเก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น (ไม่มีบัญชี) ถ้าจะย้ายไปมือถือ/เครื่องอื่น ให้กด EXPORT แล้วไป IMPORT ที่อีกเครื่อง · ไฟล์จาก Pokédex ME เวอร์ชันเก่าก็นำเข้าได้</p>
      <div class="actions"><button class="btn red" id="exp">${icon('save')} EXPORT</button><button class="btn" id="imp">IMPORT</button>${blocked ? '<button class="btn" id="rawexp"><span class="th">ดาวน์โหลดข้อมูลดิบ</span></button>' : ''}</div>
      <div id="impbox"></div>
    </div></section>
    <div class="cols">
      <section class="win"><h2 class="win-title">OPTION <span class="th">ตั้งค่า</span></h2><div class="win-body opts">
        <label class="check"><input type="checkbox" id="s-snd" ${settings.sound ? 'checked' : ''}> เสียงเอฟเฟกต์และเสียงร้อง Pokémon</label>
        <label class="check"><input type="checkbox" id="s-sil" ${settings.shadow ? 'checked' : ''}> โหมดท้าทาย: ตัวที่ยังไม่จับเป็นเงาดำ</label>
        <label class="check"><input type="checkbox" id="s-list" ${settings.list ? 'checked' : ''}> แสดงแบบรายการ</label>
        <p class="note">ติดตั้งเป็นแอป — iPhone/iPad: เปิดใน Safari กดปุ่มแชร์ ⬆ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม" · Android: Chrome เมนู ⋮ "เพิ่มลงในหน้าจอหลัก" · ใช้ออฟไลน์ได้หลังเปิดครั้งแรก</p>
      </div></section>
      <section class="win"><h2 class="win-title">DATA <span class="th">ข้อมูลอ้างอิง</span></h2><div class="win-body thai">
        <p class="top0">National ${D.species.length} ชนิด · ฟอร์ม ${D.species.reduce((n, s) => n + s.f.length, 0).toLocaleString()} แบบ · Pokédex รายภาค ${Object.keys(D.dexes).length} เล่ม · ${D.games.length} เกม</p>
        <p class="note">รายชื่อ Pokédex รายภาคจาก PokeAPI · ฟอร์มที่รองรับในเกม Switch จากตาราง PKHeX · เกมก่อนหน้านั้นใช้ฟอร์มที่เปิดตัวถึงภาคนั้น · ข้อมูลไม่ได้ยืนยันว่าจับได้ในป่า · เสียงร้องจาก PokeAPI/cries</p>
        <p class="note">สร้างข้อมูล ${esc(D.builtAt.slice(0, 10))}</p>
      </div></section>
    </div>
    <section class="win danger"><h2 class="win-title">DANGER <span class="th">ลบทั้งหมด</span></h2><div class="win-body">
      <p class="thai top0">ลบบันทึกทั้งหมด ${records.length} รายการ ระบบจะดาวน์โหลดไฟล์สำรองให้ก่อนลบ พิมพ์ <b>DELETE</b> เพื่อยืนยัน</p>
      <form id="wipe" class="wipe"><input class="input" name="c" autocomplete="off" autocapitalize="characters"><button class="btn red" type="submit"><span class="th">ลบทั้งหมด</span></button></form>
    </div></section>`;
}
function download(obj, name) {
  const blob = new Blob([typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
function bindSave() {
  $('#exp').onclick = () => { download(backup(records), `pokedex-me-${stamp()}.json`); sfx.save(); toast(`สำรอง ${records.length} รายการแล้ว`); };
  $('#imp').onclick = () => { sfx.blip(); $('#file').click(); };
  if ($('#rawexp')) $('#rawexp').onclick = () => download(localStorage.getItem(STORAGE_KEY) || '', `pokedex-me-raw-${stamp()}.json`);
  $('#s-snd').onchange = e => { settings.sound = e.target.checked; setEnabled(settings.sound); writeSettings(); tabs(); if (settings.sound) sfx.select(); };
  $('#s-sil').onchange = e => { settings.shadow = e.target.checked; writeSettings(); sfx.blip(); };
  $('#s-list').onchange = e => { settings.list = e.target.checked; writeSettings(); sfx.blip(); };
  $('#wipe').onsubmit = e => {
    e.preventDefault();
    if (String(new FormData(e.target).get('c')).trim().toUpperCase() !== 'DELETE') { sfx.error(); toast('พิมพ์ DELETE ให้ตรงก่อน'); return; }
    download(backup(records), `pokedex-me-before-delete-${stamp()}.json`);
    blocked = false;
    if (persist([])) { warning = ''; render(); toast('ลบทั้งหมดแล้ว (มีไฟล์สำรองใน Downloads)'); }
  };
  drawImport();
}
function drawImport() {
  const box = $('#impbox');
  if (!box) return;
  if (!pendingImport) { box.innerHTML = ''; return; }
  const {records: inc, name} = pendingImport;
  const {added} = mergeRecords(records, inc);
  box.innerHTML = `<div class="win imp"><div class="win-body thai">
    <b>${esc(name)}</b> — ${inc.length} รายการ (ใหม่ ${added} รายการ ถ้ารวม)
    <div class="actions"><button class="btn red" id="imp-merge"><span class="th">รวมกับของเดิม</span></button><button class="btn" id="imp-replace"><span class="th">แทนที่ทั้งหมด</span></button><button class="btn dark" id="imp-cancel"><span class="th">ยกเลิก</span></button></div>
    <p class="note">แทนที่ทั้งหมด จะดาวน์โหลดไฟล์สำรองของเดิมให้ก่อน</p></div></div>`;
  $('#imp-cancel').onclick = () => { pendingImport = null; sfx.back(); drawImport(); };
  $('#imp-merge').onclick = () => { const m = mergeRecords(records, inc); blocked = false; if (persist(m.records)) { pendingImport = null; warning = ''; render(); sfx.save(); toast(`เพิ่ม ${m.added} รายการ`); } };
  $('#imp-replace').onclick = () => { if (records.length) download(backup(records), `pokedex-me-before-import-${stamp()}.json`); blocked = false; if (persist(inc)) { pendingImport = null; warning = ''; render(); sfx.save(); toast(`นำเข้า ${inc.length} รายการ`); } };
}
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  let text;
  // read BEFORE clearing the input: Safari/Chrome drop access to the file once value is reset
  try { text = await f.text(); } catch (err) { sfx.error(); toast('อ่านไฟล์ไม่ได้: ' + err.message); return; }
  finally { e.target.value = ''; }
  try {
    const parsed = parseBackup(text, D);
    if (!records.length) {
      // nothing saved yet: import straight away, no extra step
      blocked = false;
      if (persist(parsed.records)) { pendingImport = null; warning = ''; render(); sfx.save(); toast(`นำเข้า ${parsed.records.length} รายการแล้ว`); }
      return;
    }
    pendingImport = {records: parsed.records, name: f.name};
    if (route.name !== 'save') location.hash = '#/save'; else drawImport();
    setTimeout(() => $('#impbox')?.scrollIntoView({block: 'center', behavior: REDUCED ? 'auto' : 'smooth'}), 80);
  } catch (err) { sfx.error(); toast('นำเข้าไม่ได้: ' + err.message); }
});

// ---------- global ----------
document.addEventListener('keydown', e => {
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#q')) { e.preventDefault(); $('#q').focus(); }
});
document.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]');
  if (!j) return;
  e.preventDefault(); sfx.blip();
  document.getElementById(j.dataset.jump)?.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'start'});
});
sheet.addEventListener('cancel', () => sfx.close());

// ---------- boot ----------
function openLid() {
  const lid = $('#bootlid');
  if (!lid) return;
  let seen = false;
  try { seen = sessionStorage.getItem('pdx-boot') === '1'; sessionStorage.setItem('pdx-boot', '1'); } catch {}
  if (seen || REDUCED) { lid.remove(); return; }
  lid.classList.add('ready');
  const go = () => { if (lid.classList.contains('open')) return; lid.classList.add('open'); sfx.boot(); setTimeout(() => lid.remove(), 900); };
  lid.addEventListener('click', go);
  setTimeout(go, 700);
}
async function boot() {
  readSettings();
  { const q = new URLSearchParams(location.search), t = q.get('s3');   // one-time link: ?s3=<topic> (off: ?s3=off)
    if (t !== null && /^[A-Za-z0-9_-]{0,64}$/.test(t)) {
      if (t && t !== 'off') settings.s3topic = t; else delete settings.s3topic;
      writeSettings(); history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(() => toast(settings.s3topic ? 'เชื่อมบอร์ด ARTHUR S3 แล้ว — เปิดหน้า POKEDEX บนบอร์ด แล้วกดดูโปเกมอนได้เลย' : 'ปิดการส่งไปบอร์ด S3 แล้ว'), 800);
    } }
  try {
    const r = await fetch('data.json');
    if (!r.ok) throw Error(r.status);
    D = await r.json();
  } catch (e) {
    $('#bootlid')?.remove();
    main.innerHTML = `<div class="win empty"><p class="h-px">ERROR</p>โหลดข้อมูล Pokédex ไม่ได้ (${esc(e.message)}) ลองรีเฟรชอีกครั้ง</div>`;
    return;
  }
  IX = index(D);
  const loaded = loadRecords(localStorage, D);
  records = loaded.records; warning = loaded.warning; blocked = !!loaded.blocked;
  route = parseRoute();
  render();
  openLid();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
