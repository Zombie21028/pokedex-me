// Pure logic: no DOM. Shared by app.js and tests.
export const STORAGE_KEY = 'zomboy_pokedex_me_v2';
export const SETTINGS_KEY = 'pokedex_me_pixel_settings_v1';
export const LEGACY_GAMES = ['lets-go-pikachu','lets-go-eevee','sword','shield','brilliant-diamond','shining-pearl','legends-arceus','scarlet','violet','legends-za'];
export const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const normal = s => String(s ?? '').normalize('NFKC').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[\s\-_.'’:]/g, '');
export const pad = n => String(n).padStart(4, '0');

export function index(data) {
  const byId = new Map(data.species.map(s => [s.id, s]));
  const formById = new Map();
  for (const s of data.species) for (const f of s.f) formById.set(f.i, {form: f, species: s});
  const gameById = new Map(data.games.map(g => [g.id, g]));
  return {byId, formById, gameById};
}

// Regional entries for a game. tab: 'all' | dexKey | 'national'
export function gameEntries(data, game, tab = 'all') {
  if (!game) return [];
  if (tab === 'national') {
    return Object.keys(data.support[game.fam] || {}).map(Number).sort((a, b) => a - b).map(id => ({num: id, id}));
  }
  const keys = tab === 'all' ? game.dx : [tab];
  const seen = new Set(), out = [];
  for (const k of keys) for (const [num, id] of (data.dexes[k]?.e || [])) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({num: keys.length > 1 ? id : num, id, dex: k, local: num});
  }
  return out;
}

export function formsInGame(data, species, gameId) {
  const g = data.games.find(x => x.id === gameId);
  if (!g) return species.f;
  const ok = data.support[g.fam]?.[species.id];
  if (!ok) return [];
  return species.f.filter(f => ok.includes(f.i) && (!data.starter[f.i] || data.starter[f.i] === gameId));
}

export function caughtSet(records, gameId) {
  const s = new Set();
  for (const r of records) if (!gameId || r.game === gameId) s.add(r.speciesId);
  return s;
}

export function countIn(entries, set) {
  let n = 0;
  for (const e of entries) if (set.has(e.id)) n++;
  return n;
}

export function matches(s, q, records) {
  if (!q) return true;
  const n = normal(q);
  if (/^#?\d+$/.test(q.trim())) return s.id === +q.replace('#', '');
  if (normal(s.n).includes(n) || (s.j && s.j.includes(q.trim()))) return true;
  if (s.f.some(f => f.n && normal(f.n).includes(n))) return true;
  return records.some(r => r.speciesId === s.id && r.nickname && normal(r.nickname).includes(n));
}

// ---------- backup / storage ----------
const GENDERS = ['male', 'female', 'genderless', 'unknown'];
export function parseBackup(value, data) {
  if (typeof value === 'string') {
    if (value.length > 20_000_000) throw Error('ไฟล์ใหญ่เกิน 20 MB');
    try { value = JSON.parse(value); } catch { throw Error('อ่าน JSON ไม่ได้'); }
  }
  const legacy = Array.isArray(value);
  if (!legacy && (!value || value.schemaVersion !== 2 || !Array.isArray(value.records))) throw Error('ไม่ใช่ไฟล์สำรองของ Pokédex ME');
  const list = legacy ? value : value.records;
  if (list.length > 100000) throw Error('เกิน 100,000 รายการ');
  const {byId} = index(data), games = new Set(data.games.map(g => g.id)), ids = new Set();
  const records = list.map((input, i) => {
    const at = `รายการ ${i + 1}`;
    if (!input || typeof input !== 'object') throw Error(`${at} ไม่ถูกต้อง`);
    const speciesId = legacy ? input.id : input.speciesId, s = byId.get(speciesId);
    if (!s) throw Error(`${at}: ไม่พบ #${speciesId}`);
    const game = legacy ? LEGACY_GAMES[input.game] : input.game;
    if (!games.has(game)) throw Error(`${at}: ไม่รู้จักเกม ${game}`);
    let formId = legacy ? s.f.find(f => normal(f.n || 'standard') === normal(input.form || 'standard'))?.i : input.formId;
    const legacyCustom = legacy && formId == null && input.form && input.form !== 'Normal' ? String(input.form) : '';
    formId ??= s.f[0].i;
    if (!s.f.some(f => f.i === formId)) throw Error(`${at}: ฟอร์มไม่ตรงกับชนิด`);
    const gmap = {'Male ♂': 'male', 'Female ♀': 'female', 'Genderless': 'genderless', 'Unknown': 'unknown'};
    const gender = legacy ? (gmap[input.gender] || 'unknown') : (input.gender || 'unknown');
    if (!GENDERS.includes(gender)) throw Error(`${at}: เพศไม่ถูกต้อง`);
    if (!legacy && input.shiny != null && typeof input.shiny !== 'boolean') throw Error(`${at}: shiny ต้องเป็น true/false`);
    for (const k of ['nickname', 'notes', 'caughtAt', 'createdAt', 'customForm', 'caughtTime'])
      if (input[k] != null && typeof input[k] !== 'string') throw Error(`${at}: ${k} ต้องเป็นข้อความ`);
    const id = String(input.uid || uid());
    if (ids.has(id)) throw Error(`${at}: ID ซ้ำ`);
    ids.add(id);
    if (String(input.nickname || '').length > 100 || String(input.notes || '').length > 2000) throw Error(`${at}: ข้อความยาวเกิน`);
    if (input.caughtAt && !/^\d{4}-\d{2}-\d{2}$/.test(input.caughtAt)) throw Error(`${at}: วันที่ไม่ถูกต้อง`);
    if (input.caughtTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.caughtTime)) throw Error(`${at}: เวลาไม่ถูกต้อง`);
    const r = {uid: id, speciesId, game, formId, customForm: String(input.customForm || legacyCustom), gender, shiny: !!input.shiny,
      nickname: input.nickname || '', notes: input.notes || '', caughtAt: input.caughtAt || '', createdAt: input.createdAt || new Date().toISOString()};
    if (input.caughtTime) r.caughtTime = input.caughtTime;
    return r;
  });
  return {records, legacy};
}

export function mergeRecords(current, incoming) {
  const map = new Map(current.map(r => [r.uid, r]));
  let added = 0;
  for (const r of incoming) if (!map.has(r.uid)) { map.set(r.uid, r); added++; }
  return {records: [...map.values()], added};
}

export function backup(records) {
  return {app: 'Pokédex ME', schemaVersion: 2, exportedAt: new Date().toISOString(), records};
}

export function loadRecords(storage, data) {
  try {
    const saved = storage.getItem(STORAGE_KEY);
    if (saved) return {...parseBackup(saved, data), warning: ''};
    const old = storage.getItem('zomboy_pokedex_demo_v1');
    if (old) {
      const parsed = parseBackup(old, data);
      storage.setItem(STORAGE_KEY, JSON.stringify(backup(parsed.records)));
      return {...parsed, warning: 'ย้ายข้อมูลจากเวอร์ชันแรกแล้ว'};
    }
    return {records: [], warning: ''};
  } catch (e) {
    return {records: [], warning: 'อ่านข้อมูลที่บันทึกไว้ไม่ได้: ' + e.message + ' — ข้อมูลเดิมยังอยู่ ไปที่หน้า SAVE เพื่อกู้', blocked: true};
  }
}

// ---------- sprites ----------
export function spriteUrls(species, form, game, shiny) {
  const urls = [];
  const isDefault = !form || form.i === species.id;
  if (game?.sprite && species.id <= game.cap && isDefault) {
    const gen1 = game.sprite.includes('generation-i/');
    urls.push(SPRITE_BASE + game.sprite + (shiny && !gen1 ? '/shiny/' : '/') + species.id + '.png');
  }
  const sh = shiny ? 'shiny/' : '';
  if (!isDefault) {
    if (form.p !== species.id) urls.push(SPRITE_BASE + sh + form.p + '.png');
    else {
      const sfx = form.s.startsWith(species.sl + '-') ? form.s.slice(species.sl.length + 1) : '';
      if (sfx) urls.push(SPRITE_BASE + sh + species.id + '-' + sfx + '.png');
    }
  }
  urls.push(SPRITE_BASE + sh + species.id + '.png');
  if (shiny) urls.push(SPRITE_BASE + species.id + '.png');
  return [...new Set(urls)];
}
