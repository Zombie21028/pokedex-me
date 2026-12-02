import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameEntries, formsInGame, parseBackup, mergeRecords, backup, loadRecords, spriteUrls, index} from '../docs/core.js';

const D = JSON.parse(readFileSync(new URL('../docs/data.json', import.meta.url)));
const G = id => D.games.find(g => g.id === id);

test('national dex is complete 1..1025', () => {
  assert.equal(D.species.length, 1025);
  D.species.forEach((s, i) => assert.equal(s.id, i + 1));
});

test('every main-series game is present', () => {
  const ids = D.games.map(g => g.id);
  for (const id of ['red','green','blue','yellow','gold','silver','crystal','ruby','sapphire','emerald','firered','leafgreen','diamond','pearl','platinum','heartgold','soulsilver','black','white','black-2','white-2','x','y','omega-ruby','alpha-sapphire','sun','moon','ultra-sun','ultra-moon','lets-go-pikachu','lets-go-eevee','sword','shield','brilliant-diamond','shining-pearl','legends-arceus','scarlet','violet','legends-za','legends-za-switch2'])
    assert.ok(ids.includes(id), id);
});

test('regional dex sizes match official counts', () => {
  const n = (id, tab) => gameEntries(D, G(id), tab).length;
  assert.equal(n('red', 'all'), 151); assert.equal(n('gold', 'all'), 251); assert.equal(n('emerald', 'all'), 202);
  assert.equal(n('platinum', 'all'), 210); assert.equal(n('heartgold', 'all'), 256); assert.equal(n('black', 'all'), 156);
  assert.equal(n('black-2', 'all'), 301); assert.equal(n('x', 'all'), 457); assert.equal(n('omega-ruby', 'all'), 211);
  assert.equal(n('sun', 'all'), 302); assert.equal(n('ultra-moon', 'all'), 403); assert.equal(n('sword', 'galar'), 400);
  assert.equal(n('sword', 'armor'), 211); assert.equal(n('sword', 'crown'), 210); assert.equal(n('legends-arceus', 'all'), 242);
  assert.equal(n('scarlet', 'paldea'), 400); assert.equal(n('violet', 'kitakami'), 200); assert.equal(n('violet', 'blueberry'), 243);
  assert.equal(n('legends-za', 'lumiose'), 232); assert.equal(n('legends-za', 'hyperspace'), 132); assert.equal(n('lets-go-eevee', 'all'), 153);
});

test('national-in-game caps', () => {
  const n = id => gameEntries(D, G(id), 'national').length;
  assert.equal(n('yellow'), 151); assert.equal(n('crystal'), 251); assert.equal(n('ruby'), 386); assert.equal(n('diamond'), 493);
  assert.equal(n('white'), 649); assert.equal(n('y'), 721); assert.equal(n('moon'), 802); assert.equal(n('ultra-sun'), 807);
});

test('combined multi-dex lists have no duplicates', () => {
  for (const g of D.games) { const e = gameEntries(D, g, 'all'); assert.equal(new Set(e.map(x => x.id)).size, e.length, g.id); }
});

test('forms per game', () => {
  const {byId} = index(D);
  assert.ok(formsInGame(D, byId.get(6), 'x').some(f => f.m), 'Mega Charizard exists in X');
  assert.ok(!formsInGame(D, byId.get(6), 'red').some(f => f.m), 'no Megas in Red');
  assert.ok(formsInGame(D, byId.get(6), 'sword').some(f => /gmax/.test(f.s)), 'G-Max Charizard in Sword');
  const lgp = formsInGame(D, byId.get(25), 'lets-go-pikachu').length, lge = formsInGame(D, byId.get(25), 'lets-go-eevee').length;
  assert.ok(lgp > lge, 'Partner Pikachu only in LGP');
  assert.deepEqual(formsInGame(D, byId.get(906), 'red'), []);
});

test('backup round trip, legacy import, junk rejected', () => {
  const rec = {uid: 'a', speciesId: 25, game: 'red', formId: 25, customForm: '', gender: 'male', shiny: true, nickname: 'Pika', notes: '', caughtAt: '2026-12-01', caughtTime: '10:30', createdAt: '2026-12-01T00:00:00Z'};
  const back = parseBackup(JSON.stringify(backup([rec])), D);
  assert.deepEqual(back.records[0], rec);
  const legacy = parseBackup([{id: 133, game: 1, form: 'Normal', gender: 'Female ♀'}], D);
  assert.equal(legacy.records[0].game, 'lets-go-eevee');
  assert.throws(() => parseBackup('{"a":1}', D));
  assert.throws(() => parseBackup(JSON.stringify(backup([{...rec, game: 'nope'}])), D));
  assert.equal(mergeRecords([rec], [rec, {...rec, uid: 'b'}]).added, 1);
});

test('corrupt storage is not overwritten', () => {
  const store = {v: '{broken', getItem() { return this.v; }, setItem() { throw Error('should not write'); }};
  const r = loadRecords(store, D);
  assert.equal(r.blocked, true);
  assert.equal(store.v, '{broken');
});

test('era sprites', () => {
  const {byId} = index(D);
  assert.match(spriteUrls(byId.get(6), null, G('red'), false)[0], /generation-i\/red-blue/);
  assert.match(spriteUrls(byId.get(6), null, G('crystal'), true)[0], /crystal\/transparent\/shiny\/6\.png$/);
  assert.match(spriteUrls(byId.get(6), null, G('scarlet'), false)[0], /pokemon\/6\.png$/);
});
