import {STORAGE_KEY, SETTINGS_KEY, SPRITE_BASE, esc, uid, normal, pad, index, gameEntries, formsInGame, caughtSet, countIn, matches, parseBackup, mergeRecords, backup, loadRecords, spriteUrls} from './core.js';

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
const ICONS = {
  home: ['....kk....', '...kkkk...', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', '.kk....kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kkkkkkkk.'],
  dex: BALL.map(r => r.replace(/[rhw]/g, m => m === 'w' ? '.' : 'k')).map(r => r),
  box: ['kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk', 'k..k..k..k', 'k..k..k..k', 'kkkkkkkkkk'],
  trainer: ['...kkkk...', '..kkkkkk..', '..k.kk.k..', '..kkkkkk..', '...kkkk...', '.kkkkkkkk.', 'kkkkkkkkkk', 'kk.kkkk.kk', 'kk.kkkk.kk', '...k..k...'],
  save: ['kkkkkkkkk.', 'k.kkkk.kkk', 'k.kkkk.k.k', 'k.kkkk.k.k', 'k......k.k', 'k........k', 'k.kkkkkk.k', 'k.k....k.k', 'k.k....k.k', 'kkkkkkkkkk'],
  search: ['..kkkk....', '.k....k...', 'k......k..', 'k......k..', 'k......k..', 'k......k..', '.k....k...', '..kkkkkk..', '.......kk.', '........kk'],
};
const icon = k => pix(ICONS[k], {k: 'currentColor'});

const TYPE_COLORS = {normal: '#9a9a78', fire: '#e8692a', water: '#4f86e6', electric: '#e3b422', grass: '#5eae3c', ice: '#69c3c3', fighting: '#b2352c', poison: '#9440a0', ground: '#c9a254', flying: '#8f7ee0', psychic: '#e9507a', bug: '#93a51e', rock: '#a99236', ghost: '#6b5592', dragon: '#6838ef', dark: '#5c4a3e', steel: '#9c9cb8', fairy: '#d97fa4'};
const TYPE_TH = {normal: 'นอร์มอล', fire: 'ไฟ', water: 'น้ำ', electric: 'ไฟฟ้า', grass: 'หญ้า', ice: 'น้ำแข็ง', fighting: 'ต่อสู้', poison: 'พิษ', ground: 'ดิน', flying: 'บิน', psychic: 'พลังจิต', bug: 'แมลง', rock: 'หิน', ghost: 'ผี', dragon: 'มังกร', dark: 'ความมืด', steel: 'เหล็ก', fairy: 'แฟรี่'};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const GEN_INFO = {1: 'Kanto · Game Boy', 2: 'Johto · Game Boy Color', 3: 'Hoenn · Game Boy Advance', 4: 'Sinnoh · Nintendo DS', 5: 'Unova · Nintendo DS', 6: 'Kalos · Nintendo 3DS', 7: 'Alola · 3DS / Switch', 8: 'Galar · Hisui · Switch', 9: 'Paldea · Lumiose · Switch'};
const GENDER = {male: 'ตัวผู้ ♂', female: 'ตัวเมีย ♀', genderless: 'ไม่มีเพศ', unknown: 'ไม่ระบุ'};
const LIGHT = new Set(['white', 'white-2', 'yellow', 'silver', 'soulsilver', 'lets-go-pikachu']);

// ---------- state ----------
const $ = s => document.querySelector(s);
const main = $('#main'), sheet = $('#sheet');
let D, IX, records = [], blocked = false, warning = '';
let settings = {trainer: 'TRAINER', silhouettes: true, list: false, lastGame: ''};
const view = {query: '', type: '', gen: '', status: 'all', shown: 0};
let route = {name: 'home'};
let currentList = [], observer = null;

function readSettings() { try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch {} }
function writeSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {} }
function persist(next) {
  if (blocked) { toast('ยังบันทึกไม่ได้: ข้อมูลเดิมอ่านไม่ออก ไปที่ SAVE ก่อน'); return false; }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(backup(next))); records = next; return true; }
  catch { toast('บันทึกไม่สำเร็จ — พื้นที่เบราว์เซอร์เต็มหรือถูกปิดไว้ กรุณาสำรองไฟล์'); return false; }
}

// ---------- helpers ----------
const sp = id => IX.byId.get(id);
const game = id => IX.gameById.get(id);
const typeTag = (t, lg) => `<span class="tt${lg ? ' lg' : ''}" style="--tc:${TYPE_COLORS[D.types[t]]}">${lg ? TYPE_TH[D.types[t]] : D.types[t].slice(0, 3)}</span>`;
function img(species, form, g, shiny, cls = 'spr', alt = '') {
  const urls = spriteUrls(species, form, g, shiny);
  return `<img class="${cls}" src="${urls[0]}" data-fb="${esc(urls.slice(1).join('|'))}" alt="${esc(alt)}" loading="lazy" decoding="async" width="96" height="96">`;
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
  const on = total ? Math.round(n / total * blocks) : 0;
  return `<div class="seg ${cls}" role="img" aria-label="${n} จาก ${total}">${Array.from({length: blocks}, (_, i) => `<i class="${i < on || (n === total && total) ? 'on' : ''}"></i>`).join('')}</div>`;
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function defaultGender(s) { return s.gr === -1 ? 'genderless' : s.gr === 0 ? 'male' : s.gr === 8 ? 'female' : 'unknown'; }
function genderOptions(s) { return s.gr === -1 ? ['genderless'] : s.gr === 0 ? ['male', 'unknown'] : s.gr === 8 ? ['female', 'unknown'] : ['male', 'female', 'unknown']; }
function formLabel(s, f) {
  if (!f || f.i === s.id) return 'ร่างปกติ';
  if (f.n) return f.n;
  const sfx = f.s.startsWith(s.sl + '-') ? f.s.slice(s.sl.length + 1) : f.s;
  return sfx.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace(/^Starter$/, 'Partner');
}
function gameRegional(g) { return gameEntries(D, g, 'all'); }

let toastTimer;
function toast(msg, action) {
  const el = $('#toast');
  el.innerHTML = `<span class="msg">${esc(msg)}</span>${action ? `<button class="btn small dark" id="toast-act">${esc(action.label)}</button>` : ''}`;
  if (action) $('#toast-act').onclick = () => { action.run(); el.classList.remove('show'); };
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 6000 : 3200);
}

// ---------- routing ----------
function parseRoute() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (p[0] === 'game' && game(p[1])) return {name: 'game', id: p[1], tab: p[2] || 'all'};
  if (['national', 'box', 'trainer', 'save'].includes(p[0])) return {name: p[0]};
  return {name: 'home'};
}
window.addEventListener('hashchange', () => { const r = parseRoute(); const changed = r.name !== route.name || r.id !== route.id; route = r; if (changed) { view.status = 'all'; } render(true); });

function tabs() {
  const owned = caughtSet(records).size;
  const items = [['home', '#/home', 'home', 'HOME'], ['national', '#/national', 'dex', 'DEX'], ['box', '#/box', 'box', 'MY BOX'], ['trainer', '#/trainer', 'trainer', 'TRAINER'], ['save', '#/save', 'save', 'SAVE']];
  const cur = route.name === 'game' ? 'home' : route.name;
  $('#tabs').innerHTML = items.map(([k, href, ic, label]) => `<a class="tab" href="${href}" ${cur === k ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${k === 'box' && owned ? `<span class="num">${owned}</span>` : ''}</a>`).join('');
  $('#trainer-chip').innerHTML = `<span class="ball">${ballOn}</span><span>${esc(settings.trainer)}<small>จับแล้ว ${owned} / ${D.species.length}</small></span>`;
}

function render(scrollTop) {
  tabs();
  const w = warning ? `<div class="notice" role="alert">${esc(warning)}</div>` : '';
  if (route.name === 'home') main.innerHTML = w + renderHome();
  else if (route.name === 'trainer') main.innerHTML = w + renderTrainer();
  else if (route.name === 'save') main.innerHTML = w + renderSave();
  else { main.innerHTML = w + renderDexPage(); bindDex(); renderList(); }
  if (route.name === 'save') bindSave();
  if (route.name === 'trainer') bindTrainer();
  document.title = {home: 'Pokédex ME', national: 'National Dex · Pokédex ME', box: 'My Box · Pokédex ME', trainer: 'Trainer · Pokédex ME', save: 'Save · Pokédex ME', game: (game(route.id)?.name || '') + ' · Pokédex ME'}[route.name];
  if (scrollTop) window.scrollTo(0, 0);
}

// ---------- home ----------
function renderHome() {
  const owned = caughtSet(records);
  const shiny = new Set(records.filter(r => r.shiny).map(r => r.speciesId)).size;
  const last = game(settings.lastGame);
  let cont = '';
  if (last) {
    const e = gameRegional(last), c = countIn(e, caughtSet(records, last.id));
    cont = `<section class="win"><h2 class="win-title">▶ CONTINUE <span class="th">เล่นต่อ</span></h2><div class="win-body"><a class="continue" href="#/game/${last.id}" style="text-decoration:none">${artImg(last)}<span><span class="h-px">${esc(last.name.toUpperCase())}</span><br><span class="label">${esc(last.plat)} · ${last.year}</span><br><span class="count">${c} / ${e.length}</span></span></a>${seg(c, e.length)}</div></section>`;
  } else {
    cont = '';
  }
  const byGen = {};
  for (const g of D.games) (byGen[g.gen] ??= []).push(g);
  const shelves = Object.entries(byGen).map(([gen, list]) => {
    const years = [...new Set(list.map(g => g.year))];
    return `<section class="shelf" id="gen-${gen}"><div class="shelf-head"><h2>GEN ${ROMAN[gen]}</h2><span>${GEN_INFO[gen]} · ${years[0]}${years.length > 1 ? '–' + years.at(-1) : ''}</span></div><div class="carts">${list.map(cart).join('')}</div></section>`;
  }).join('');
  return `<section class="hero">
    <div class="win"><h2 class="win-title">POKéDEX ME · ${esc(settings.trainer)}</h2><div class="win-body">
      <h1>ทุกภาค <b>ทุกตัว</b><br>ในสมุดเล่มเดียว</h1>
      <p>National Dex ${D.species.length.toLocaleString()} ชนิด · ${D.games.length} เกมหลัก ตั้งแต่ Red/Green ถึง Legends: Z-A · Pokédex รายภาค ${Object.keys(D.dexes).length} เล่ม</p>
      <div class="hero-stats"><div class="stat"><span class="label">SPECIES</span><b>${owned.size}</b></div><div class="stat"><span class="label">RECORDS</span><b>${records.length}</b></div><div class="stat"><span class="label">SHINY ★</span><b>${shiny}</b></div></div>
      ${seg(owned.size, D.species.length, '', 30)}
      <div><a class="btn red" href="#/national">${icon('dex')} NATIONAL DEX</a><a class="btn" href="#/box">${icon('box')} MY BOX</a></div>
    </div></div>
    <div>${cont}
    <section class="win"><h2 class="win-title">HOW TO <span class="th">วิธีใช้</span></h2><div class="win-body"><ol class="steps">
      <li>เลือกตลับเกมที่เล่นอยู่</li>
      <li><span>กดลูกบอล ${ballOff.replace('<svg', '<svg width="18" height="18" style="vertical-align:-3px"')} มุมช่อง = จับได้แล้ว</span></li>
      <li>กดที่ตัว Pokémon เพื่อใส่ฟอร์ม เพศ Shiny ชื่อเล่น โน้ต</li>
      <li>กด SAVE เพื่อสำรองไฟล์ / ย้ายเครื่อง</li></ol></div></section>
    <section class="win"><h2 class="win-title">JUMP <span class="th">ไปที่เจน</span></h2><div class="win-body genjump">${Object.keys(byGen).map(g => `<a href="#gen-${g}" data-jump="gen-${g}">GEN ${ROMAN[g]}</a>`).join('')}</div></section></div>
  </section>${shelves}`;
}
function cart(g) {
  const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)), done = e.length && c === e.length;
  return `<a class="cart${LIGHT.has(g.id) ? ' light' : ''}" href="#/game/${g.id}" style="--c:${g.color}" aria-label="${esc(g.name)} จับแล้ว ${c} จาก ${e.length}">
    ${done ? '<span class="done">COMPLETE</span>' : ''}
    <span class="grip"></span>
    <span class="label"><span class="t">${esc(g.name.toUpperCase())}</span><span class="pf">${esc(g.plat.replace('Nintendo ', ''))} · ${g.year}</span>${artImg(g)}</span>
    <span class="meta"><span class="row"><span>DEX</span><span>${c}/${e.length}</span></span>${seg(c, e.length, done ? 'gold' : '', 12)}</span>
  </a>`;
}

// ---------- dex pages ----------
function dexContext() {
  if (route.name === 'game') {
    const g = game(route.id);
    const tab = route.tab === 'national' || [...g.dx, ...g.sub].includes(route.tab) ? route.tab : 'all';
    return {g, tab, entries: gameEntries(D, g, tab), set: caughtSet(records, g.id), shinySet: new Set(records.filter(r => r.game === g.id && r.shiny).map(r => r.speciesId))};
  }
  const set = caughtSet(records), shinySet = new Set(records.filter(r => r.shiny).map(r => r.speciesId));
  const all = D.species.map(s => ({num: s.id, id: s.id}));
  return {g: null, tab: null, entries: route.name === 'box' ? all.filter(e => set.has(e.id)) : all, set, shinySet};
}
function renderDexPage() {
  return `<div id="dexhead">${dexHead()}</div>` + dexTools();
}
function dexHead() {
  const ctx = dexContext();
  let head = '';
  if (ctx.g) {
    const g = ctx.g;
    settings.lastGame = g.id; writeSettings();
    const all = gameRegional(g), c = countIn(all, ctx.set);
    const tabsHtml = [['all', g.dx.length > 1 ? 'รวมทุกเล่ม' : D.dexes[g.dx[0]].n, all.length],
      ...(g.dx.length > 1 ? g.dx.map(k => [k, D.dexes[k].n, D.dexes[k].e.length]) : []),
      ...g.sub.map(k => [k, 'เกาะ ' + D.dexes[k].n, D.dexes[k].e.length]),
      ['national', 'National ในเกม', Object.keys(D.support[g.fam]).length]]
      .map(([k, label, n]) => `<a class="dextab" href="#/game/${g.id}/${k}" aria-current="${ctx.tab === k}">${/[฀-๿]/.test(label) ? `<span class="th">${esc(label)}</span>` : esc(label.toUpperCase())} <small>${countIn(gameEntries(D, g, k), ctx.set)}/${n}</small></a>`).join('');
    head = `<a class="btn small dark back" href="#/home">◀ <span class="th">เลือกเกม</span></a>
    <section class="win" style="--c:${g.color}"><div class="win-body dexhead">
      <div class="mascot">${artImg(g, 'spr')}</div>
      <div><h1>POKéMON ${esc(g.name.toUpperCase())}</h1><p>${esc(g.plat)} · ${g.year} · GEN ${ROMAN[g.gen]} · ภูมิภาค ${g.dx.map(k => esc(D.dexes[k].n)).join(' / ')}</p></div>
      <div class="big"><span class="label">CAUGHT</span><b>${c}<span style="color:var(--muted)">/${all.length}</span></b>${seg(c, all.length, c === all.length ? 'gold' : '')}</div>
    </div></section>
    <nav class="dextabs" aria-label="Pokédex ในเกม">${tabsHtml}</nav>
    ${ctx.tab === 'national' ? '<p class="notice">National ในเกม = ทุกชนิดที่มีข้อมูลอยู่ในเกม รวมตัวที่ต้องเทรด โอนย้าย หรือได้จากอีเวนต์ ไม่ได้แปลว่าจับได้ในป่าทุกตัว</p>' : ''}`;
  } else if (route.name === 'national') {
    const c = ctx.set.size;
    head = `<section class="win"><div class="win-body dexhead"><div class="mascot" style="--c:#bfe3f2">${img(sp(151), null, null, false)}</div><div><h1>NATIONAL POKéDEX</h1><p>ครบทุกชนิด #0001 Bulbasaur ถึง #${pad(D.species.length)} ${esc(sp(D.species.length).n)} · นับรวมทุกเกมที่บันทึกไว้</p></div><div class="big"><span class="label">CAUGHT</span><b>${c}<span style="color:var(--muted)">/${D.species.length}</span></b>${seg(c, D.species.length)}</div></div></section>`;
  } else {
    head = `<section class="win"><div class="win-body dexhead"><div class="mascot" style="--c:#ffe9a8">${img(sp(25), null, null, false)}</div><div><h1>MY BOX</h1><p>ทุกตัวที่บันทึกไว้จากทุกภาค ${records.length} ตัว · ${ctx.set.size} ชนิด</p></div><div class="big"><span class="label">SHINY</span><b>${records.filter(r => r.shiny).length} ★</b></div></div></section>`;
  }
  return head;
}
function dexTools() {  const typeOpts = D.types.map((t, i) => `<option value="${i}" ${view.type === String(i) ? 'selected' : ''}>${TYPE_TH[t]} · ${t}</option>`).join('');
  const genOpts = Array.from({length: 9}, (_, i) => `<option value="${i + 1}" ${view.gen === String(i + 1) ? 'selected' : ''}>Gen ${ROMAN[i + 1]}</option>`).join('');
  const st = [['all', 'ALL'], ['caught', 'CAUGHT'], ['missing', 'MISSING'], ['shiny', 'SHINY ★']].filter(([k]) => route.name !== 'box' || k !== 'missing');
  return `<section class="win">
    <div class="toolbar">
      <label class="field search"><span>ค้นหา</span><input class="input" id="q" type="search" placeholder="ชื่อ, เลข, ชื่อเล่น, フシギダネ" value="${esc(view.query)}" autocomplete="off">${icon('search')}</label>
      <label class="field"><span>ธาตุ</span><select class="input" id="ft"><option value="">ทุกธาตุ</option>${typeOpts}</select></label>
      <label class="field"><span>เจน</span><select class="input" id="fg"><option value="">ทุกเจน</option>${genOpts}</select></label>
      <label class="field"><span>มุมมอง</span><select class="input" id="fv"><option value="grid">ช่องกล่อง</option><option value="list" ${settings.list ? 'selected' : ''}>รายการ</option></select></label>
    </div>
    <div class="chips">${st.map(([k, l]) => `<button class="chip" data-st="${k}" aria-pressed="${view.status === k}">${l}</button>`).join('')}<span class="result" id="result"></span></div>
  </section>
  <div id="list" class="box${settings.silhouettes ? ' sil' : ''}${settings.list ? ' list' : ''}"></div>
  <div id="sentinel" class="more"></div>`;
}
function filtered() {
  const ctx = dexContext();
  const q = view.query.trim();
  const out = [];
  for (const e of ctx.entries) {
    const s = sp(e.id);
    if (view.gen && s.g !== +view.gen) continue;
    if (view.type !== '' && !s.f.some(f => f.t.includes(+view.type))) continue;
    const have = ctx.set.has(s.id);
    if (view.status === 'caught' && !have) continue;
    if (view.status === 'missing' && have) continue;
    if (view.status === 'shiny' && !ctx.shinySet.has(s.id)) continue;
    if (q && !matches(s, q, records)) continue;
    out.push(e);
  }
  return {ctx, list: out};
}
function slot(e, ctx) {
  const s = sp(e.id), have = ctx.set.has(s.id), shiny = ctx.shinySet.has(s.id);
  const t = s.f[0].t;
  const num = ctx.g && ctx.tab !== 'national' && !(ctx.tab === 'all' && ctx.g.dx.length > 1) ? String(e.num).padStart(3, '0') : pad(s.id);
  return `<div class="slot ${have ? 'caught' : 'missing'}${shiny ? ' shiny' : ''}" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.n)}${have ? ' จับแล้ว' : ''}">
    <span class="no">#${num}</span>${img(s, null, ctx.g, false, 'spr', '')}
    <span class="nm">${esc(s.n)}</span><span class="ty">${t.map(x => typeTag(x)).join('')}</span>
    ${shiny ? '<span class="sparkle" aria-label="Shiny">★</span>' : ''}
    <button class="qb" data-q="${s.id}" aria-label="${have ? 'ดูบันทึก' : 'บันทึกว่าจับได้'} ${esc(s.n)}">${shiny ? ballShiny : have ? ballOn : ballOff}</button>
  </div>`;
}
const CHUNK = 120;
function renderList() {
  const {ctx, list} = filtered();
  currentList = list;
  const box = $('#list');
  view.shown = Math.min(CHUNK, list.length);
  $('#result').textContent = `${list.length.toLocaleString()} ชนิด · จับแล้ว ${countIn(list, ctx.set)}`;
  if (!list.length) {
    box.innerHTML = `<div class="win empty" style="grid-column:1/-1"><p class="h-px">NO POKéMON</p>${route.name === 'box' && !records.length ? 'ยังไม่มีตัวไหนในกล่อง เลือกเกมจากหน้า HOME แล้วกดลูกบอลที่การ์ดเพื่อเริ่มบันทึก' : 'ไม่พบตามตัวกรองนี้ ลองล้างคำค้นหรือเปลี่ยนตัวกรอง'}</div>`;
  } else box.innerHTML = list.slice(0, view.shown).map(e => slot(e, ctx)).join('');
  updateSentinel(ctx);
}
function updateSentinel(ctx) {
  const sen = $('#sentinel');
  if (!sen) return;
  sen.textContent = view.shown < currentList.length ? `▼ โหลดเพิ่ม (${view.shown}/${currentList.length})` : '';
  observer?.disconnect();
  if (view.shown >= currentList.length) return;
  observer = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    const next = currentList.slice(view.shown, view.shown + CHUNK);
    view.shown += next.length;
    $('#list').insertAdjacentHTML('beforeend', next.map(e => slot(e, ctx)).join(''));
    updateSentinel(ctx);
  }, {rootMargin: '600px'});
  observer.observe(sen);
}
let qTimer;
function bindDex() {
  $('#q').addEventListener('input', e => { view.query = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(renderList, 120); });
  $('#ft').onchange = e => { view.type = e.target.value; renderList(); };
  $('#fg').onchange = e => { view.gen = e.target.value; renderList(); };
  $('#fv').onchange = e => { settings.list = e.target.value === 'list'; writeSettings(); $('#list').classList.toggle('list', settings.list); };
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { view.status = b.dataset.st; document.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderList(); });
  $('#list').addEventListener('click', e => {
    const q = e.target.closest('[data-q]');
    if (q) { e.stopPropagation(); quick(+q.dataset.q); return; }
    const s = e.target.closest('.slot');
    if (s) openMon(+s.dataset.id);
  });
  $('#list').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('slot')) { e.preventDefault(); openMon(+e.target.dataset.id); } });
}
function refreshSlot(id) {
  const el = document.querySelector(`.slot[data-id="${id}"]`);
  if (!el) return;
  const ctx = dexContext();
  const e = currentList.find(x => x.id === id) || {num: id, id};
  el.outerHTML = slot(e, ctx);
  const set = ctx.set;
  const r = $('#result');
  if (r) r.textContent = `${currentList.length.toLocaleString()} ชนิด · จับแล้ว ${countIn(currentList, set)}`;
  tabs();
}
function quick(id) {
  const s = sp(id);
  if (route.name !== 'game') { openMon(id, {add: true}); return; }
  const g = game(route.id);
  if (caughtSet(records, g.id).has(id)) { openMon(id); return; }
  const forms = formsInGame(D, s, g.id);
  const rec = {uid: uid(), speciesId: id, game: g.id, formId: (forms[0] || s.f[0]).i, customForm: '', gender: defaultGender(s), shiny: false, nickname: '', notes: '', caughtAt: today(), caughtTime: nowTime(), createdAt: new Date().toISOString()};
  if (!persist([...records, rec])) return;
  if (view.status === 'missing') renderList(); else refreshSlot(id);
  updateHeadCount();
  toast(`${s.n} ถูกบันทึกใน ${g.name}!`, {label: 'ยกเลิก', run: () => { if (persist(records.filter(r => r.uid !== rec.uid))) { if (view.status === 'caught') renderList(); else refreshSlot(id); updateHeadCount(); } }});
}
function updateHeadCount() {
  const h = $('#dexhead');
  if (h) h.innerHTML = dexHead();
}

// ---------- species sheet ----------
let mon = null; // {id, game, shiny, editing, form}
function contextGameId() { return route.name === 'game' ? route.id : (settings.lastGame && game(settings.lastGame) ? settings.lastGame : D.games.at(-3).id); }
function openMon(id, opts = {}) {
  mon = {id, game: contextGameId(), shiny: false, editing: null, form: null, focusAdd: !!opts.add, delArm: null};
  drawMon();
  if (!sheet.open) sheet.showModal();
  if (opts.add) setTimeout(() => $('#rf-game')?.focus(), 30);
}
function drawMon() {
  const s = sp(mon.id), g = game(mon.game);
  const viewGame = route.name === 'game' ? game(route.id) : null;
  const shownForm = mon.form ? s.f.find(f => f.i === mon.form) : null;
  const mine = records.filter(r => r.speciesId === s.id).sort((a, b) => (b.caughtAt + (b.caughtTime || '')).localeCompare(a.caughtAt + (a.caughtTime || '')));
  const regional = [];
  for (const gg of viewGame ? [viewGame] : []) for (const k of [...gg.dx, ...gg.sub]) { const hit = D.dexes[k].e.find(x => x[1] === s.id); if (hit) regional.push(`${D.dexes[k].n} #${String(hit[0]).padStart(3, '0')}`); }
  const inGames = D.games.filter(gg => D.support[gg.fam]?.[s.id]);
  const fforms = viewGame ? formsInGame(D, s, viewGame.id) : s.f;
  const haveForms = new Set(mine.map(r => r.formId));
  const editing = mon.editing ? records.find(r => r.uid === mon.editing) : null;
  const fg = editing ? game(editing.game) : g;
  const gameForms = formsInGame(D, s, fg.id);
  const formOpts = (gameForms.length ? gameForms : s.f);
  const selForm = editing?.formId ?? mon.form ?? formOpts[0].i;
  const avail = D.games.filter(gg => D.support[gg.fam]?.[s.id]);
  const gameOpts = (avail.some(x => x.id === fg.id) ? avail : [fg, ...avail]).map(gg => `<option value="${gg.id}" ${gg.id === fg.id ? 'selected' : ''}>${esc(gg.name)}</option>`).join('');
  const t = (shownForm || s.f[0]).t;
  sheet.innerHTML = `<div class="sheet">
    <div class="sheet-bar"><h2 id="sheet-title">#${pad(s.id)} ${esc(s.n.toUpperCase())}</h2><button class="x" data-close aria-label="ปิด">X</button></div>
    <div class="sheet-scroll">
      <div class="mon">
        <div class="stage">${img(s, shownForm, viewGame, mon.shiny, 'spr', s.n)}<button class="btn small shinybtn ${mon.shiny ? 'red' : ''}" data-shiny aria-pressed="${mon.shiny}">★ SHINY</button></div>
        <div>
          <h3>${esc(s.n)}</h3><div class="jp">${esc(s.j)}${s.l ? ` · ${s.l === 1 ? 'Legendary' : 'Mythical'}` : ''}</div>
          <div class="genus">${esc(s.k)}</div>
          <div>${t.map(x => typeTag(x, true)).join(' ')}</div>
          <div class="kv">
            <div><span class="label">GEN</span><b>${ROMAN[s.g]}</b></div>
            <div><span class="label">RECORDS</span><b>${mine.length} ตัว</b></div>
            ${regional.length ? `<div class="span2" style="grid-column:span 2"><span class="label">REGIONAL DEX</span><b>${regional.map(esc).join(' · ')}</b></div>` : ''}
            <div style="grid-column:span 2"><span class="label">GAMES</span><b>${inGames.length} จาก ${D.games.length} เกม</b></div>
          </div>
        </div>
      </div>
      ${fforms.length > 1 ? `<div class="part"><h4>FORMS <span class="th">${viewGame ? 'ฟอร์มในเกมนี้' : 'ฟอร์มทั้งหมด'} (${fforms.length})</span></h4><div class="forms">${fforms.map(f => `<button class="formchip ${haveForms.has(f.i) ? 'have' : ''}" data-form="${f.i}" aria-pressed="${mon.form === f.i}">${img(s, f, f.i === s.id ? viewGame : null, mon.shiny, 'spr', '')}<span>${esc(formLabel(s, f))}</span></button>`).join('')}</div></div>` : ''}
      <div class="part"><h4>${ballOn.replace('<svg', '<svg width="20" height="20"')} CAUGHT <span class="th">ตัวที่จับแล้ว (${mine.length})</span></h4>
        ${mine.length ? mine.map(r => recRow(s, r)).join('') : '<p class="note">ยังไม่มีบันทึก</p>'}
      </div>
      <div class="part" id="addpart"><h4>${editing ? '✎ EDIT <span class="th">แก้ไขบันทึก</span>' : '+ NEW <span class="th">บันทึกตัวใหม่</span>'}</h4>
        <form id="recform" class="grid2">
          <label class="field"><span>เกม</span><select class="input" id="rf-game" name="game">${gameOpts}</select></label>
          <label class="field"><span>ฟอร์ม</span><select class="input" name="formId">${formOpts.map(f => `<option value="${f.i}" ${f.i === selForm ? 'selected' : ''}>${esc(formLabel(s, f))}</option>`).join('')}</select></label>
          <label class="field"><span>เพศ</span><select class="input" name="gender">${genderOptions(s).map(k => `<option value="${k}" ${(editing?.gender ?? defaultGender(s)) === k ? 'selected' : ''}>${GENDER[k]}</option>`).join('')}</select></label>
          <label class="field"><span>ชื่อเล่น</span><input class="input" name="nickname" maxlength="100" value="${esc(editing?.nickname || '')}"></label>
          <label class="field"><span>วันที่จับ</span><input class="input" type="date" name="caughtAt" value="${esc(editing ? editing.caughtAt : today())}"></label>
          <label class="field"><span>เวลา</span><input class="input" type="time" name="caughtTime" value="${esc(editing ? editing.caughtTime || '' : nowTime())}"></label>
          <label class="field span2"><span>โน้ต</span><textarea class="input" name="notes" maxlength="2000" placeholder="เช่น จับที่ไหน ลูกบอลอะไร Nature">${esc(editing?.notes || '')}</textarea></label>
          <div class="span2"><label class="check"><input type="checkbox" name="shiny" ${editing ? (editing.shiny ? 'checked' : '') : (mon.shiny ? 'checked' : '')}> ★ Shiny</label></div>
          <div class="span2 actions"><button class="btn red" type="submit">${editing ? 'บันทึกการแก้ไข' : 'บันทึก'}</button>${editing ? '<button class="btn" type="button" data-cancel>ยกเลิกแก้ไข</button>' : ''}</div>
          <p class="err span2" id="rf-err" role="alert"></p>
        </form>
      </div>
    </div>
  </div>`;
}
function recRow(s, r) {
  const g = game(r.game), f = s.f.find(x => x.i === r.formId);
  const arm = mon.delArm === r.uid;
  return `<div class="rec"><span>${img(s, f, g, r.shiny, 'spr', '')}</span>
    <div><b>${esc(r.nickname || s.n)}${r.shiny ? ' <span style="color:#c68a00">★</span>' : ''}</b>
    <div class="sub"><span class="gtag" style="--gc:${g?.color || '#555'}">${esc((g?.name || r.game).toUpperCase())}</span>${esc(formLabel(s, f))} · ${GENDER[r.gender]}${r.caughtAt ? ' · ' + esc(r.caughtAt) + (r.caughtTime ? ' ' + esc(r.caughtTime) : '') : ''}</div>
    ${r.notes ? `<div class="sub">${esc(r.notes)}</div>` : ''}</div>
    <div class="acts"><button class="btn small" data-edit="${esc(r.uid)}" aria-label="แก้ไข">✎</button><button class="btn small ${arm ? 'red' : ''}" data-del="${esc(r.uid)}" aria-label="ลบ">${arm ? 'ลบ?' : '✕'}</button></div></div>`;
}
sheet.addEventListener('click', e => {
  if (e.target === sheet || e.target.closest('[data-close]')) { sheet.close(); return; }
  const t = e.target.closest('button');
  if (!t || !mon) return;
  if (t.dataset.shiny !== undefined) { mon.shiny = !mon.shiny; drawMon(); }
  else if (t.dataset.form) { mon.form = mon.form === +t.dataset.form ? null : +t.dataset.form; drawMon(); }
  else if (t.dataset.edit) { mon.editing = t.dataset.edit; mon.delArm = null; drawMon(); $('#addpart').scrollIntoView({block: 'start', behavior: 'smooth'}); }
  else if (t.dataset.cancel !== undefined) { mon.editing = null; drawMon(); }
  else if (t.dataset.del) {
    if (mon.delArm !== t.dataset.del) { mon.delArm = t.dataset.del; drawMon(); return; }
    const gone = records.find(r => r.uid === t.dataset.del);
    if (persist(records.filter(r => r.uid !== t.dataset.del))) {
      mon.delArm = null; if (mon.editing === gone.uid) mon.editing = null;
      drawMon(); afterChange(gone.speciesId);
      toast('ลบแล้ว', {label: 'เอาคืน', run: () => { if (persist([...records, gone])) { if (sheet.open) drawMon(); afterChange(gone.speciesId); } }});
    }
  }
});
sheet.addEventListener('change', e => {
  if (e.target.id !== 'rf-game' || !mon) return;
  const s = sp(mon.id), gid = e.target.value;
  const forms = formsInGame(D, s, gid);
  const sel = sheet.querySelector('[name=formId]');
  const prev = +sel.value;
  sel.innerHTML = (forms.length ? forms : s.f).map(f => `<option value="${f.i}" ${f.i === prev ? 'selected' : ''}>${esc(formLabel(s, f))}</option>`).join('');
});
sheet.addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target), s = sp(mon.id);
  const rec = {speciesId: s.id, game: fd.get('game'), formId: +fd.get('formId'), customForm: '', gender: fd.get('gender'), shiny: fd.get('shiny') === 'on', nickname: String(fd.get('nickname') || '').trim(), notes: String(fd.get('notes') || '').trim(), caughtAt: fd.get('caughtAt') || ''};
  const time = fd.get('caughtTime');
  if (time) rec.caughtTime = time;
  if (!game(rec.game) || !s.f.some(f => f.i === rec.formId)) { $('#rf-err').textContent = 'ข้อมูลเกมหรือฟอร์มไม่ถูกต้อง'; return; }
  let next;
  if (mon.editing) {
    const old = records.find(r => r.uid === mon.editing);
    next = records.map(r => r.uid === mon.editing ? {...old, ...rec, caughtTime: time || undefined} : r).map(r => { if (!r.caughtTime) delete r.caughtTime; return r; });
  } else next = [...records, {uid: uid(), ...rec, createdAt: new Date().toISOString()}];
  if (!persist(next)) { $('#rf-err').textContent = 'บันทึกไม่สำเร็จ'; return; }
  const wasEdit = !!mon.editing;
  mon.editing = null;
  drawMon(); afterChange(s.id);
  toast(wasEdit ? 'แก้ไขแล้ว' : `${s.n} ถูกบันทึก!`);
});
sheet.addEventListener('close', () => { mon = null; });
function afterChange(id) {
  if (['game', 'national', 'box'].includes(route.name)) {
    if (route.name === 'box' || view.status !== 'all') { const y = scrollY; updateHeadCount(); renderList(); scrollTo(0, y); }
    else { refreshSlot(id); updateHeadCount(); }
  } else render();
}

// ---------- trainer ----------
function renderTrainer() {
  const owned = caughtSet(records), shiny = records.filter(r => r.shiny);
  const forms = new Set(records.map(r => r.formId)).size;
  const latest = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  const av = latest ? img(sp(latest.speciesId), sp(latest.speciesId).f.find(f => f.i === latest.formId), null, latest.shiny, 'spr', '') : img(sp(25), null, null, false);
  const first = records.map(r => r.caughtAt).filter(Boolean).sort()[0] || '—';
  const playedGames = new Set(records.map(r => r.game)).size;
  const badges = D.games.map(g => { const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)); return {g, done: e.length && c === e.length}; });
  const plist = D.games.map(g => { const e = gameRegional(g), c = countIn(e, caughtSet(records, g.id)); return `<a class="prow" href="#/game/${g.id}"><span class="nm">${esc(g.name)}</span><span class="count">${c}/${e.length}</span>${seg(c, e.length, c === e.length && c ? 'gold' : '', 24)}</a>`; }).join('');
  const gens = Array.from({length: 9}, (_, i) => { const list = D.species.filter(s => s.g === i + 1), c = list.filter(s => owned.has(s.id)).length; return `<div class="prow"><span class="nm">Gen ${ROMAN[i + 1]} · ${GEN_INFO[i + 1].split(' · ')[0]}</span><span class="count">${c}/${list.length}</span>${seg(c, list.length, '', 24)}</div>`; }).join('');
  return `<section class="win"><h2 class="win-title">TRAINER CARD</h2>
    <div class="tcard"><div class="avatar">${av}</div>
      <div><form id="tname" style="display:flex;gap:8px;align-items:end;margin-bottom:12px"><label class="field" style="flex:1"><span>ชื่อเทรนเนอร์</span><input class="input" name="n" maxlength="16" value="${esc(settings.trainer)}"></label><button class="btn small red" type="submit">OK</button></form>
      <dl><dt>POKéDEX</dt><dd>${owned.size} / ${D.species.length}</dd><dt>RECORDS</dt><dd>${records.length}</dd><dt>SHINY</dt><dd>${shiny.length} ★</dd><dt>FORMS</dt><dd>${forms}</dd><dt>GAMES</dt><dd>${playedGames} / ${D.games.length}</dd><dt>SINCE</dt><dd>${esc(first)}</dd></dl></div>
    </div>
    <h2 class="win-title">BADGES ${badges.filter(b => b.done).length}/${D.games.length} <span class="th">ภาคที่จับครบ</span></h2>
    <div class="badges">${badges.map(({g, done}) => `<a class="badge ${done ? 'on' : ''}" href="#/game/${g.id}" style="--bc:${g.color}" title="${esc(g.name)}${done ? ' — ครบ!' : ''}">${artImg(g)}</a>`).join('')}</div>
  </section>
  <div class="cols">
    <section class="win"><h2 class="win-title">PROGRESS <span class="th">รายเกม</span></h2><div class="plist" style="grid-template-columns:1fr">${plist}</div></section>
    <section class="win"><h2 class="win-title">NATIONAL <span class="th">รายเจน</span></h2><div class="plist" style="grid-template-columns:1fr">${gens}</div></section>
  </div>`;
}
function bindTrainer() {
  $('#tname').onsubmit = e => { e.preventDefault(); const v = String(new FormData(e.target).get('n') || '').trim(); settings.trainer = (v || 'TRAINER').slice(0, 16); writeSettings(); tabs(); toast('เปลี่ยนชื่อแล้ว'); };
}

// ---------- save ----------
let pendingImport = null;
function renderSave() {
  return `<section class="win"><h2 class="win-title">SAVE <span class="th">สำรองและย้ายข้อมูล</span></h2><div class="win-body">
      <p class="thai" style="margin-top:0">ข้อมูลเก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น (ไม่มีบัญชี) ถ้าจะย้ายไปมือถือ/เครื่องอื่น ให้กด EXPORT แล้วไป IMPORT ที่อีกเครื่อง · ไฟล์จาก Pokédex ME เวอร์ชันเก่าก็นำเข้าได้</p>
      <div class="actions"><button class="btn red" id="exp">${icon('save')} EXPORT</button><button class="btn" id="imp">IMPORT</button>${blocked ? '<button class="btn" id="rawexp">ดาวน์โหลดข้อมูลดิบ</button>' : ''}</div>
      <div id="impbox"></div>
    </div></section>
    <div class="cols">
      <section class="win"><h2 class="win-title">OPTION <span class="th">ตั้งค่า</span></h2><div class="win-body">
        <label class="check"><input type="checkbox" id="s-sil" ${settings.silhouettes ? 'checked' : ''}> ตัวที่ยังไม่จับแสดงเป็นเงาดำ</label><br>
        <label class="check"><input type="checkbox" id="s-list" ${settings.list ? 'checked' : ''}> แสดงแบบรายการ</label>
        <p class="note">ติดตั้งเป็นแอปบนมือถือ: เปิดเว็บนี้ใน Chrome/Safari แล้วเลือก "เพิ่มไปยังหน้าจอหลัก" ใช้ออฟไลน์ได้หลังเปิดครั้งแรก</p>
      </div></section>
      <section class="win"><h2 class="win-title">DATA <span class="th">ข้อมูลอ้างอิง</span></h2><div class="win-body thai">
        <p style="margin-top:0">National ${D.species.length} ชนิด · ฟอร์ม ${D.species.reduce((n, s) => n + s.f.length, 0).toLocaleString()} แบบ · Pokédex รายภาค ${Object.keys(D.dexes).length} เล่ม · ${D.games.length} เกม</p>
        <p class="note">รายชื่อ Pokédex รายภาคจาก PokeAPI · ฟอร์มที่รองรับในเกม Switch จากตาราง PKHeX · เกมก่อนหน้านั้นใช้ฟอร์มที่เปิดตัวถึงภาคนั้น · ข้อมูลไม่ได้ยืนยันว่าจับได้ในป่า</p>
        <p class="note">สร้างข้อมูล ${esc(D.builtAt.slice(0, 10))}</p>
      </div></section>
    </div>
    <section class="win" style="margin-top:22px"><h2 class="win-title" style="background:var(--red-d)">DANGER <span class="th">ลบทั้งหมด</span></h2><div class="win-body">
      <p class="thai" style="margin-top:0">ลบบันทึกทั้งหมด ${records.length} รายการ ระบบจะดาวน์โหลดไฟล์สำรองให้ก่อนลบ พิมพ์ <b>DELETE</b> เพื่อยืนยัน</p>
      <form id="wipe" style="display:flex;gap:8px;flex-wrap:wrap"><input class="input" name="c" style="max-width:220px" autocomplete="off"><button class="btn red" type="submit"><span class="th">ลบทั้งหมด</span></button></form>
    </div></section>`;
}
function download(obj, name) {
  const blob = new Blob([typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
function bindSave() {
  $('#exp').onclick = () => { download(backup(records), `pokedex-me-${stamp()}.json`); toast(`สำรอง ${records.length} รายการแล้ว`); };
  $('#imp').onclick = () => $('#file').click();
  if ($('#rawexp')) $('#rawexp').onclick = () => download(localStorage.getItem(STORAGE_KEY) || '', `pokedex-me-raw-${stamp()}.json`);
  $('#s-sil').onchange = e => { settings.silhouettes = e.target.checked; writeSettings(); };
  $('#s-list').onchange = e => { settings.list = e.target.checked; writeSettings(); };
  $('#wipe').onsubmit = e => {
    e.preventDefault();
    if (new FormData(e.target).get('c') !== 'DELETE') { toast('พิมพ์ DELETE ให้ตรงก่อน'); return; }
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
  box.innerHTML = `<div class="win" style="margin-top:16px;background:var(--paper-2)"><div class="win-body thai">
    <b>${esc(name)}</b> — ${inc.length} รายการ (ใหม่ ${added} รายการ ถ้ารวม)
    <div class="actions"><button class="btn red" id="imp-merge">รวมกับของเดิม</button><button class="btn" id="imp-replace">แทนที่ทั้งหมด</button><button class="btn dark" id="imp-cancel">ยกเลิก</button></div>
    <p class="note">แทนที่ทั้งหมด จะดาวน์โหลดไฟล์สำรองของเดิมให้ก่อน</p></div></div>`;
  $('#imp-cancel').onclick = () => { pendingImport = null; drawImport(); };
  $('#imp-merge').onclick = () => { const m = mergeRecords(records, inc); blocked = false; if (persist(m.records)) { pendingImport = null; warning = ''; render(); toast(`เพิ่ม ${m.added} รายการ`); } };
  $('#imp-replace').onclick = () => { if (records.length) download(backup(records), `pokedex-me-before-import-${stamp()}.json`); blocked = false; if (persist(inc)) { pendingImport = null; warning = ''; render(); toast(`นำเข้า ${inc.length} รายการ`); } };
}
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const parsed = parseBackup(await f.text(), D);
    pendingImport = {records: parsed.records, name: f.name};
    if (route.name !== 'save') location.hash = '#/save'; else drawImport();
  } catch (err) { toast('นำเข้าไม่ได้: ' + err.message); }
});

// ---------- keyboard ----------
document.addEventListener('keydown', e => {
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#q')) { e.preventDefault(); $('#q').focus(); }
});

// ---------- boot ----------
async function boot() {
  readSettings();
  try {
    const r = await fetch('data.json');
    if (!r.ok) throw Error(r.status);
    D = await r.json();
  } catch (e) {
    main.innerHTML = `<div class="win empty"><p class="h-px">ERROR</p>โหลดข้อมูล Pokédex ไม่ได้ (${esc(e.message)}) ลองรีเฟรชอีกครั้ง</div>`;
    return;
  }
  IX = index(D);
  const loaded = loadRecords(localStorage, D);
  records = loaded.records; warning = loaded.warning; blocked = !!loaded.blocked;
  route = parseRoute();
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
document.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]');
  if (!j) return;
  e.preventDefault();
  document.getElementById(j.dataset.jump)?.scrollIntoView({behavior: 'smooth', block: 'start'});
});
