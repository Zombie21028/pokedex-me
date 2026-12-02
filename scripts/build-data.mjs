// Builds docs/data.json from PokeAPI reference CSV (+ PKHeX-derived Switch form tables).
// Usage: node scripts/build-data.mjs [--refresh]   (--refresh re-downloads the CSV from PokeAPI master)
import {readFile, writeFile, mkdir, access} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const CSV_DIR = new URL('../work/csv/', import.meta.url);
const TABLES = ['pokemon_species','pokemon_species_names','pokemon','pokemon_types','types','pokemon_forms','pokemon_form_names','pokemon_dex_numbers','pokedexes','version_groups'];
const refresh = process.argv.includes('--refresh');

function csv(text){const rows=[];let row=[],cell='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){cell+='"';i++}else q=!q}else if(c===','&&!q){row.push(cell);cell=''}else if(c==='\n'&&!q){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell);rows.push(row)}const h=rows.shift();return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}

await mkdir(CSV_DIR,{recursive:true});
let commit='local-snapshot';
if(refresh){commit=(await (await fetch('https://api.github.com/repos/PokeAPI/pokeapi/commits/master')).json()).sha}
const raw={};
for(const name of TABLES){
  const file=new URL(name+'.csv',CSV_DIR);
  let have=true;try{await access(file)}catch{have=false}
  if(refresh||!have){const r=await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/${refresh?commit:'master'}/data/v2/csv/${name}.csv`);if(!r.ok)throw Error(name+' '+r.status);await writeFile(file,await r.text())}
  raw[name]=await readFile(file,'utf8');
}
const t=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,csv(v)]));

// ---------- species & forms ----------
const TYPES=['normal','fire','water','electric','grass','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const typeName=new Map(t.types.map(r=>[r.id,r.identifier]));
const types=new Map();for(const r of t.pokemon_types){if(!types.has(r.pokemon_id))types.set(r.pokemon_id,[]);types.get(r.pokemon_id)[+r.slot-1]=TYPES.indexOf(typeName.get(r.type_id))}
const enName=new Map(t.pokemon_species_names.filter(r=>r.local_language_id==='9').map(r=>[r.pokemon_species_id,r.name]));
const jaName=new Map(t.pokemon_species_names.filter(r=>r.local_language_id==='11').map(r=>[r.pokemon_species_id,r.name]));
const genus=new Map(t.pokemon_species_names.filter(r=>r.local_language_id==='9').map(r=>[r.pokemon_species_id,r.genus]));
const formName=new Map(t.pokemon_form_names.filter(r=>r.local_language_id==='9').map(r=>[r.pokemon_form_id,r.form_name]));
const pokemon=new Map(t.pokemon.map(r=>[r.id,r]));
const groupOrder=new Map(t.version_groups.map(r=>[+r.id,+r.order]));
const formsBySpecies=new Map();
for(const f of t.pokemon_forms){
  const p=pokemon.get(f.pokemon_id);const sid=+p.species_id;
  if(!formsBySpecies.has(sid))formsBySpecies.set(sid,[]);
  const form={i:+f.id,p:+p.id,s:f.identifier,n:formName.get(f.id)||'',t:(types.get(p.id)||[]).filter(x=>x>=0),o:groupOrder.get(+f.introduced_in_version_group_id)||0};
  if(f.is_mega==='1')form.m=1;if(f.is_battle_only==='1')form.b=1;
  formsBySpecies.get(sid).push(form);
}
for(const list of formsBySpecies.values())list.sort((a,b)=>(a.p===list[0].p?0:1)-(b.p===list[0].p?0:1)||a.i-b.i);
const species=t.pokemon_species.map(r=>{
  const id=+r.id,forms=formsBySpecies.get(id)||[];
  // default form first
  forms.sort((a,b)=>(a.i===id?-1:b.i===id?1:a.i-b.i));
  return {id,sl:r.identifier,n:enName.get(r.id),j:jaName.get(r.id)||'',k:genus.get(r.id)||'',g:+r.generation_id,gr:+r.gender_rate,l:r.is_legendary==='1'?1:r.is_mythical==='1'?2:0,f:forms};
}).sort((a,b)=>a.id-b.id);

// ---------- regional dexes ----------
const DEX={ // key: [pokeapiId, label]
  'kanto':[2,'Kanto'],'johto':[3,'Johto'],'hoenn':[4,'Hoenn'],'sinnoh':[5,'Sinnoh'],'sinnoh-pt':[6,'Sinnoh (Platinum)'],
  'johto-hgss':[7,'Johto (HG/SS)'],'unova':[8,'Unova'],'unova-2':[9,'Unova (B2/W2)'],
  'kalos-central':[12,'Central Kalos'],'kalos-coastal':[13,'Coastal Kalos'],'kalos-mountain':[14,'Mountain Kalos'],
  'hoenn-oras':[15,'Hoenn (OR/AS)'],
  'alola':[16,'Alola'],'melemele':[17,'Melemele'],'akala':[18,'Akala'],'ulaula':[19,'Ula\'ula'],'poni':[20,'Poni'],
  'alola-u':[21,'Alola (US/UM)'],'melemele-u':[22,'Melemele'],'akala-u':[23,'Akala'],'ulaula-u':[24,'Ula\'ula'],'poni-u':[25,'Poni'],
  'kanto-lg':[26,'Kanto (Let\'s Go)'],'galar':[27,'Galar'],'armor':[28,'Isle of Armor'],'crown':[29,'Crown Tundra'],
  'hisui':[30,'Hisui'],'paldea':[31,'Paldea'],'kitakami':[32,'Kitakami'],'blueberry':[33,'Blueberry'],
  'lumiose':[34,'Lumiose'],'hyperspace':[35,'Hyperspace'],
};
const dexes={};
for(const [key,[pid,label]] of Object.entries(DEX)){
  const e=t.pokemon_dex_numbers.filter(r=>+r.pokedex_id===pid).map(r=>[+r.pokedex_number,+r.species_id]).sort((a,b)=>a[0]-b[0]);
  if(!e.length)throw Error('empty dex '+key);
  dexes[key]={n:label,e};
}

// ---------- games ----------
// [id, name, gen, platform, year, versionGroupOrder, nationalCap|family, dexes(main), subdexes, art speciesId, color, sprite set, sprite cap]
const G=(id,name,gen,plat,year,vg,nat,dx,sub,art,color,sprite,cap)=>({id,name,gen,plat,year,vg,nat,dx,sub,art,color,sprite,cap});
const S1='versions/generation-i/red-blue/transparent',SY='versions/generation-i/yellow/transparent';
const games=[
  G('red','Red',1,'Game Boy',1996,1,151,['kanto'],[],6,'#d8322f',S1,151),
  G('green','Green (JP)',1,'Game Boy',1996,1,151,['kanto'],[],3,'#3f9a4a',S1,151),
  G('blue','Blue',1,'Game Boy',1996,3,151,['kanto'],[],9,'#2f63c6',S1,151),
  G('yellow','Yellow',1,'Game Boy',1998,4,151,['kanto'],[],25,'#e8bd2c',SY,151),
  G('gold','Gold',2,'Game Boy Color',1999,5,251,['johto'],[],250,'#c9a227','versions/generation-ii/gold/transparent',251),
  G('silver','Silver',2,'Game Boy Color',1999,5,251,['johto'],[],249,'#9aa3ad','versions/generation-ii/silver/transparent',251),
  G('crystal','Crystal',2,'Game Boy Color',2000,6,251,['johto'],[],245,'#4fb3c8','versions/generation-ii/crystal/transparent',251),
  G('ruby','Ruby',3,'Game Boy Advance',2002,7,386,['hoenn'],[],383,'#b8262d','versions/generation-iii/ruby-sapphire',386),
  G('sapphire','Sapphire',3,'Game Boy Advance',2002,7,386,['hoenn'],[],382,'#2a52b3','versions/generation-iii/ruby-sapphire',386),
  G('emerald','Emerald',3,'Game Boy Advance',2004,8,386,['hoenn'],[],384,'#2f9a5c','versions/generation-iii/emerald',386),
  G('firered','FireRed',3,'Game Boy Advance',2004,11,'firered',['kanto'],[],6,'#e2552b','versions/generation-iii/firered-leafgreen',386),
  G('leafgreen','LeafGreen',3,'Game Boy Advance',2004,11,'leafgreen',['kanto'],[],3,'#58a94a','versions/generation-iii/firered-leafgreen',386),
  G('diamond','Diamond',4,'Nintendo DS',2006,12,493,['sinnoh'],[],483,'#5b8fd0','versions/generation-iv/diamond-pearl',493),
  G('pearl','Pearl',4,'Nintendo DS',2006,12,493,['sinnoh'],[],484,'#d48fb3','versions/generation-iv/diamond-pearl',493),
  G('platinum','Platinum',4,'Nintendo DS',2008,13,493,['sinnoh-pt'],[],487,'#6f6f7a','versions/generation-iv/platinum',493),
  G('heartgold','HeartGold',4,'Nintendo DS',2009,14,493,['johto-hgss'],[],250,'#d9a52b','versions/generation-iv/heartgold-soulsilver',493),
  G('soulsilver','SoulSilver',4,'Nintendo DS',2009,14,493,['johto-hgss'],[],249,'#a7b2c0','versions/generation-iv/heartgold-soulsilver',493),
  G('black','Black',5,'Nintendo DS',2010,15,649,['unova'],[],643,'#3b3b40','versions/generation-v/black-white',649),
  G('white','White',5,'Nintendo DS',2010,15,649,['unova'],[],644,'#d9d9d2','versions/generation-v/black-white',649),
  G('black-2','Black 2',5,'Nintendo DS',2012,16,649,['unova-2'],[],10022,'#2d3a4a','versions/generation-v/black-white',649),
  G('white-2','White 2',5,'Nintendo DS',2012,16,649,['unova-2'],[],10023,'#e3d6c8','versions/generation-v/black-white',649),
  G('x','X',6,'Nintendo 3DS',2013,17,721,['kalos-central','kalos-coastal','kalos-mountain'],[],716,'#2c6fb8',null,0),
  G('y','Y',6,'Nintendo 3DS',2013,17,721,['kalos-central','kalos-coastal','kalos-mountain'],[],717,'#c43b3b',null,0),
  G('omega-ruby','Omega Ruby',6,'Nintendo 3DS',2014,18,721,['hoenn-oras'],[],383,'#b3262e',null,0),
  G('alpha-sapphire','Alpha Sapphire',6,'Nintendo 3DS',2014,18,721,['hoenn-oras'],[],382,'#2650a8',null,0),
  G('sun','Sun',7,'Nintendo 3DS',2016,19,802,['alola'],['melemele','akala','ulaula','poni'],791,'#e88a2a',null,0),
  G('moon','Moon',7,'Nintendo 3DS',2016,19,802,['alola'],['melemele','akala','ulaula','poni'],792,'#5a4fb0',null,0),
  G('ultra-sun','Ultra Sun',7,'Nintendo 3DS',2017,20,807,['alola-u'],['melemele-u','akala-u','ulaula-u','poni-u'],10155,'#e46a2a',null,0),
  G('ultra-moon','Ultra Moon',7,'Nintendo 3DS',2017,20,807,['alola-u'],['melemele-u','akala-u','ulaula-u','poni-u'],10156,'#4a3f9c',null,0),
  G('lets-go-pikachu','Let\'s Go, Pikachu!',7,'Nintendo Switch',2018,21,'lets-go',['kanto-lg'],[],25,'#e8c13a',null,0),
  G('lets-go-eevee','Let\'s Go, Eevee!',7,'Nintendo Switch',2018,21,'lets-go',['kanto-lg'],[],133,'#c08a5a',null,0),
  G('sword','Sword',8,'Nintendo Switch',2019,22,'sword-shield',['galar','armor','crown'],[],888,'#2f8fd6',null,0),
  G('shield','Shield',8,'Nintendo Switch',2019,22,'sword-shield',['galar','armor','crown'],[],889,'#d6365e',null,0),
  G('brilliant-diamond','Brilliant Diamond',8,'Nintendo Switch',2021,25,'bdsp',['sinnoh'],[],483,'#4f8fd8',null,0),
  G('shining-pearl','Shining Pearl',8,'Nintendo Switch',2021,25,'bdsp',['sinnoh'],[],484,'#d67fae',null,0),
  G('legends-arceus','Legends: Arceus',8,'Nintendo Switch',2022,26,'legends-arceus',['hisui'],[],493,'#8f9c6a',null,0),
  G('scarlet','Scarlet',9,'Nintendo Switch',2022,27,'scarlet-violet',['paldea','kitakami','blueberry'],[],1007,'#e0452f',null,0),
  G('violet','Violet',9,'Nintendo Switch',2022,27,'scarlet-violet',['paldea','kitakami','blueberry'],[],1008,'#7b48c8',null,0),
  G('legends-za','Legends: Z-A',9,'Nintendo Switch',2025,30,'legends-za',['lumiose','hyperspace'],[],718,'#3aa05a',null,0),
  G('legends-za-switch2','Legends: Z-A (Switch 2)',9,'Nintendo Switch 2',2025,30,'legends-za',['lumiose','hyperspace'],[],718,'#2f8a8a',null,0),
];

// ---------- per-game form support ----------
const pk=JSON.parse(await readFile(new URL('../work/source/game-forms.json',import.meta.url),'utf8'));
const support={}; // family -> {speciesId: [formIds]} ; plus exclusive starter overrides
const starter={};
for(const [fam,map] of Object.entries(pk.games)){
  support[fam]={};
  for(const [sid,list] of Object.entries(map)){
    support[fam][sid]=[...new Set(list.map(e=>e.formId))];
    for(const e of list)if(e.exclusiveStarterGame)starter[e.formId]=e.exclusiveStarterGame;
  }
}
// rule-based families for pre-Switch games: species <= cap, forms introduced up to that game's version-group order.
// Gigantamax / Z-A megas / regional forms appear later, so the order rule excludes them.
for(const g of games){
  if(typeof g.nat!=='number')continue;
  const fam='vg'+g.vg+'-'+g.nat;g.fam=fam;
  if(support[fam])continue;
  support[fam]={};
  for(const s of species){if(s.id>g.nat)continue;
    let ok=s.f.filter(f=>f.o<=g.vg&&!/-totem|-starter$/.test(f.s));
    if(!ok.length)ok=[s.f[0]];
    support[fam][s.id]=ok.map(f=>f.i);
  }
}
for(const g of games){if(typeof g.nat==='string')g.fam=g.nat;delete g.nat;delete g.vg;}

// ---------- validation ----------
const errors=[];
const ids=new Set(species.map(s=>s.id));
for(let i=1;i<=1025;i++)if(!ids.has(i))errors.push('missing national #'+i);
if(species.length!==1025)errors.push('national count '+species.length);
for(const s of species)if(!s.n||!s.f.length)errors.push('species fields '+s.id);
const expected={kanto:151,johto:251,hoenn:202,sinnoh:151,'sinnoh-pt':210,'johto-hgss':256,unova:156,'unova-2':301,'hoenn-oras':211,alola:302,'alola-u':403,'kanto-lg':153,galar:400,armor:211,crown:210,hisui:242,paldea:400,kitakami:200,blueberry:243,lumiose:232,hyperspace:132};
for(const [k,n] of Object.entries(expected))if(dexes[k].e.length!==n)errors.push(`${k} expected ${n} got ${dexes[k].e.length}`);
for(const [k,d] of Object.entries(dexes)){if(new Set(d.e.map(x=>x[1])).size!==d.e.length)errors.push(k+' duplicate species');for(const [,s] of d.e)if(!ids.has(s))errors.push(k+' bad ref '+s)}
for(const g of games){for(const k of [...g.dx,...g.sub])if(!dexes[k])errors.push(g.id+' missing dex '+k);if(!support[g.fam])errors.push(g.id+' no support '+g.fam);
  for(const k of g.dx)for(const [,s] of dexes[k].e)if(!support[g.fam][s])errors.push(`${g.id}: regional #${s} not in supported list`);}
if(errors.length){console.error(errors.join('\n'));process.exit(1)}

const hash=createHash('sha256').update(Object.values(raw).join('')).digest('hex').slice(0,16);
const data={v:3,builtAt:new Date().toISOString(),source:{pokeapi:commit,csvHash:hash,pkhex:pk.source?.pkhexCommit||pk.source?.commit||null},types:TYPES,species,dexes,games,support,starter};
await writeFile(new URL('../docs/data.json',import.meta.url),JSON.stringify(data));
const total=games.length;
console.log(`OK national=${species.length} forms=${species.reduce((n,s)=>n+s.f.length,0)} dexes=${Object.keys(dexes).length} games=${total}`);
for(const g of games){const u=new Set(g.dx.flatMap(k=>dexes[k].e.map(x=>x[1])));console.log(g.id.padEnd(20),'regional',String(u.size).padStart(4),' supported',Object.keys(support[g.fam]).length)}
