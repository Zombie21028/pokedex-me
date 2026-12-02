import {addClassicForms} from './classic-games.mjs';
// Exact ZA internal-index adapter. Arrays below follow PKHeX FormConverter,
// rather than PokeAPI form_order (which is not a game-index contract).
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(await fs.readFile(path.join(root,'dist/data.json'),'utf8'));
const sha=process.env.PKHEX_COMMIT || (await (await fetch('https://api.github.com/repos/kwsch/PKHeX/commits/master',{headers:{'User-Agent':'Pokedex-ME-data-audit'}})).json()).sha;
if(!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Cannot pin PKHeX commit');
const url=`https://raw.githubusercontent.com/kwsch/PKHeX/${sha}/PKHeX.Core/Resources/byte/personal/personal_za`;
const response=await fetch(url);if(!response.ok)throw Error(`Personal table HTTP ${response.status}`);
const table=Buffer.from(await response.arrayBuffer());
const patterns=['icy-snow','polar','tundra','continental','garden','elegant','meadow','modern','marine','archipelago','high-plains','sandstorm','river','monsoon','savanna','sun','ocean','jungle','fancy','poke-ball'];
const map=new Map();
const set=(id,suffixes)=>{const s=data.species.find(x=>x.id===id);map.set(id,suffixes.map(x=>x===null?s.slug:x===''?s.slug:`${s.slug}-${x}`));};
// GetFormsGen1..9 and GetFormsGalarSlowbro / GetFormsGreninja etc.
set(6,['','mega-x','mega-y']);set(150,['','mega-x','mega-y']);set(26,['','alola','mega-x','mega-y']);
set(52,['','alola','galar']);for(const id of [53,105])set(id,['','alola']);
for(const id of [79,83,122,199,562,618])set(id,['','galar']);set(80,['','mega','galar']);
for(const id of [211,705,706,713])set(id,['','hisui']);
for(const id of [359,445,448])set(id,['','mega','mega-z']);
for(const id of [382,383])set(id,['','primal']);
set(479,['','heat','wash','frost','fan','mow']);set(647,['ordinary','resolute']);set(648,['aria','pirouette']);
set(649,['','douse','shock','burn','chill']);set(658,['','battle-bond','ash','mega']);
for(const id of [664,665,666])set(id,patterns);
for(const id of [669,671])set(id,['red','yellow','orange','blue','white']);
set(670,['red','yellow','orange','blue','white','eternal','mega']);
set(676,['natural','heart','star','diamond','debutante','matron','dandy','la-reine','kabuki','pharaoh']);
set(678,['male','female','male-mega','female-mega']);set(681,['shield','blade']);
for(const id of [710,711])set(id,['average','small','large','super']);
set(718,['50','10','10-power-construct','50-power-construct','complete','mega']);
set(720,['','unbound']);set(778,['disguised','busted']);set(801,['','original','mega','original-mega']);
set(849,['amped','low-key']);set(876,['male','female']);set(877,['full-belly','hangry']);
set(931,['green-plumage','blue-plumage','yellow-plumage','white-plumage']);
set(978,['curly','droopy','stretchy','curly-mega','droopy-mega','stretchy-mega']);set(999,['chest','roaming']);
// Single-Mega lists are explicitly declared in PKHeX FormConverter.
const singleMega=[3,9,15,18,36,65,71,94,115,121,127,130,142,149,154,160,181,208,212,214,227,229,248,254,257,260,282,302,303,306,308,310,319,323,334,354,358,362,373,376,380,381,384,398,428,460,475,478,485,491,500,530,531,545,560,604,609,623,652,655,668,687,689,691,701,719,740,768,780,807,870,952,970,998];
for(const id of singleMega)set(id,['','mega']);
map.set(668,['pyroar-male','pyroar-mega']);
const out={};let formCount=0;
for(let id=1;id<=1000;id++){
 const offset=id*0x50, count=Math.max(1,table[offset+0x1A]),start=table.readUInt16LE(offset+0x18);
 const species=data.species.find(x=>x.id===id);const forms=[];
 for(let index=0;index<count;index++){
  const record=(index===0?id:start+index-1)*0x50;
  if(!table[record+0x1C])continue;
  let slug=map.get(id)?.[index];
  if(!slug&&index===0)slug=species.forms.find(f=>f.id===id)?.slug;
  if(!slug)throw Error(`Unmapped ZA form ${id}:${index}`);
  const form=species.forms.find(f=>f.slug===slug);
  if(!form)throw Error(`Missing PokeAPI form ${id}:${index} ${slug}`);
  forms.push({index,formId:form.id,slug,dexIndex:table.readUInt16LE(record+0x1E)});formCount++;
 }
 if(forms.length)out[id]=forms;
}
const catalogs=data.catalogs.filter(c=>['lumiose','hyperspace'].includes(c.id));
const membership=new Set(catalogs.flatMap(c=>c.entries.map(e=>e.speciesId)));
if(membership.size!==364||Object.keys(out).length!==364||formCount!==594)throw Error('Unexpected ZA game-form coverage');
for(const id of membership)if(!out[id])throw Error(`ZA species ${id} omitted`);
for(const id of Object.keys(out))if(!membership.has(+id))throw Error(`Extra ZA species ${id}`);
const doc={schemaVersion:1,verifiedAt:new Date().toISOString(),source:{name:'PKHeX game personal table + explicit FormConverter mapping',commit:sha,url,sha256:createHash('sha256').update(table).digest('hex'),mapping:`https://github.com/kwsch/PKHeX/blob/${sha}/PKHeX.Core/PKM/Util/Conversion/FormConverter.cs`},scope:'Current updated game support including DLC; presence in game data, not encounter availability or permission to retain a battle transformation in storage. Regional membership does not imply a form is available without DLC.',games:{'legends-za':out},validation:{species:364,forms:594,catalogMembershipMatches:true,unmappedForms:0},limitations:['This catalog includes battle-only Mega, Primal and other transformations.','Shiny availability, event availability, encounter provenance and obtainability are not legality-validated.','NPC boss states, riding animations and Terastal battle overlays without a PokeAPI form record are reported separately, not counted as collection forms.']};
// Pyroar sex appearances share an internal form index.
out[668].push({index:0,formId:10551,slug:'pyroar-female',genderAppearance:'female',dexIndex:out[668][0].dexIndex});
doc.validation.genderAppearanceAliases=1;
// Compare original release support with the current DLC update by species/form index.
const baseCommit='fd1c538cc5e91cd7328f5048007f5f44bb78577c';
const br=await fetch(`https://raw.githubusercontent.com/kwsch/PKHeX/${baseCommit}/PKHeX.Core/Resources/byte/personal/personal_za`);
if(!br.ok)throw Error('Cannot audit original ZA table');
const bt=Buffer.from(await br.arrayBuffer());
doc.source.baseZA={commit:baseCommit,sha256:createHash('sha256').update(bt).digest('hex')};
const baseSpecies=new Set(data.catalogs.find(c=>c.id==='lumiose').entries.map(e=>e.speciesId));
for(const [id,list] of Object.entries(out))for(const f of list){let present=false;const o=+id*80;if(+id<=870&&f.index<Math.max(1,bt[o+26])){const record=(f.index?bt.readUInt16LE(o+24)+f.index-1:+id)*80;present=!!bt[record+28];}f.baseReleaseDataPresent=present;f.baseCatalogSpecies=baseSpecies.has(+id);f.requiresPostBaseUpdate=!present;}
doc.limitations.push('Original Z-A personal data already included unobtainable-at-launch Hoopa and Volcanion. baseReleaseDataPresent describes data presence only, never no-DLC obtainability. requiresPostBaseUpdate=true proves a post-base form; false is not evidence of base-game access.');
// Shared explicit form-index arrays, extended for all other Switch contexts.
const types=['normal','fighting','flying','poison','ground','rock','bug','ghost','steel','fire','water','grass','electric','psychic','ice','dragon','dark','fairy'];
for(const id of [58,59,100,101,157,215,503,549,570,571,628,724])set(id,['','hisui']);
for(const id of [77,78,110,144,145,146,222,263,264,554])set(id,['','galar']);
for(const id of [19,20,27,28,37,38,50,51,74,75,76,88,89,103])set(id,['','alola']);
set(128,['','paldea-combat-breed','paldea-blaze-breed','paldea-aqua-breed']);set(194,['','paldea']);
set(25,['','original-cap','hoenn-cap','sinnoh-cap','unova-cap','kalos-cap','alola-cap','partner-cap','starter','world-cap']);set(133,['','starter']);
set(201,[...'abcdefghijklmnopqrstuvwxyz','exclamation','question']);set(351,['','sunny','rainy','snowy']);set(386,['normal','attack','defense','speed']);
for(const id of [412,413,414])set(id,['plant','sandy','trash']);set(421,['overcast','sunshine']);for(const id of [422,423])set(id,['west','east']);
for(const id of [483,484])set(id,['','origin']);set(487,['altered','origin']);set(492,['land','sky']);set(493,types);set(773,types);
set(550,['red-striped','blue-striped','white-striped']);set(555,['standard','zen','galar-standard','galar-zen']);for(const id of [585,586])set(id,['spring','summer','autumn','winter']);
for(const id of [641,642,645,905])set(id,['incarnate','therian']);set(646,['','white','black']);
set(741,['baile','pom-pom','pau','sensu']);set(744,['','own-tempo']);set(745,['midday','midnight','dusk']);set(746,['solo','school']);
set(716,['neutral','active']);
const colors=['red','orange','yellow','green','blue','indigo','violet'];set(774,[...colors.map(x=>x+'-meteor'),...colors]);set(800,['','dusk','dawn','ultra']);
set(845,['','gulping','gorging']);for(const id of [854,855])set(id,['phony','antique']);
const creams=['vanilla-cream','ruby-cream','matcha-cream','mint-cream','lemon-cream','salted-cream','ruby-swirl','caramel-swirl','rainbow-swirl'];set(869,creams.map(x=>x+'-strawberry-sweet'));
set(875,['ice','noice']);for(const id of [888,889])set(id,['','crowned']);set(890,['','eternamax']);set(892,['single-strike','rapid-strike']);set(893,['','dada']);set(898,['','ice','shadow']);
set(901,['','bloodmoon']);for(const id of [902,916])set(id,['male','female']);set(925,['family-of-three','family-of-four']);set(964,['zero','hero']);set(982,['two-segment','three-segment']);
set(1007,['apex-build','limited-build','sprinting-build','swimming-build','gliding-build']);set(1008,['ultimate-mode','low-power-mode','drive-mode','aquatic-mode','glide-mode']);
set(1012,['counterfeit','artisan']);set(1013,['unremarkable','masterpiece']);set(1017,['','wellspring-mask','hearthflame-mask','cornerstone-mask']);set(1024,['','terastal','stellar']);
const sources=[];doc.source.tables=sources;doc.validation.games={};doc.excludedInternalStates=[];
for(const cfg of [
 {key:'lets-go',file:'gg',size:0x54,max:809,index:0x1C,count:0x20,kind:'gg',catalogs:['kanto']},
 {key:'sword-shield',file:'swsh',size:0xB0,max:898,index:0x1E,count:0x20,kind:'bit',catalogs:['galar','armor','crown']},
 {key:'bdsp',file:'bdsp',size:0x44,max:493,index:0x1E,count:0x20,kind:'bdsp',catalogs:['sinnoh']},
 {key:'legends-arceus',file:'la',size:0xB0,max:905,index:0x1E,count:0x20,kind:'bit',catalogs:['hisui']},
 {key:'scarlet-violet',file:'sv',size:0x50,max:1025,index:0x18,count:0x1A,kind:'byte',catalogs:['paldea','kitakami','blueberry']},
]){
 const tableURL=`https://raw.githubusercontent.com/kwsch/PKHeX/${sha}/PKHeX.Core/Resources/byte/personal/personal_${cfg.file}`;
 const res=await fetch(tableURL);if(!res.ok)throw Error(`Cannot load ${cfg.file}`);const b=Buffer.from(await res.arrayBuffer());sources.push({game:cfg.key,url:tableURL,sha256:createHash('sha256').update(b).digest('hex')});
 // Form support includes transferable National species beyond regional dex membership.
 const game={};const missing=[];
 for(let id=1;id<=cfg.max;id++){
  const o=id*cfg.size;const fc=Math.max(1,b[o+cfg.count]);const st=b.readUInt16LE(o+cfg.index);const s=data.species.find(x=>x.id===id);const list=[];
  const formsToCheck=id===201||id===414||id===664||id===665?Math.max(fc,map.get(id)?.length||1):fc;
  for(let index=0;index<formsToCheck;index++){
   const ri=(index===0||index>=fc?id:st+index-1)*cfg.size;
   let present=cfg.kind==='gg'?(id<=151||id===808||id===809)&&(id!==25||index===0||index===8):cfg.kind==='bdsp'?true:cfg.kind==='byte'?!!b[ri+0x1C]:!!(b[ri+0x21]&0x40);
   if(!present)continue;
   if(cfg.file==='gg'&&index===2&&[20,105].includes(id)){doc.excludedInternalStates.push({game:cfg.key,speciesId:id,index,reason:'Inherited Totem personal-table state; no obtainable Lets Go encounter or inbound transfer path'});continue;}
   let slug=map.get(id)?.[index];if(cfg.file==='gg'&&index===2&&[20,105].includes(id))slug=id===20?'raticate-totem-alola':'marowak-totem';if(!slug&&index===0)slug=s.forms.find(f=>f.id===id)?.slug;
   let form=s.forms.find(f=>f.slug===slug);
   if(!form){
    // Special transient game states have no canonical PokeAPI form entry.
    const known=(cfg.file==='la'&&((index===2&&[59,101,549,713].includes(id))||(id===900&&index===1)||(id===493&&index===18)))||(cfg.file==='sv'&&id===1017&&index>=4);
    if(known){doc.excludedInternalStates.push({game:cfg.key,speciesId:id,index,reason:'Transient boss/Legend/Terastal overlay absent from canonical reference forms'});continue;}
    missing.push(`${id}:${index}:${slug}`);continue;
   }
   list.push({index,formId:form.id,slug,...(cfg.file==='gg'&&((id===25&&index===8)||(id===133&&index===1))?{exclusiveStarterGame:id===25?'lets-go-pikachu':'lets-go-eevee'}:{})});
   if(id===869){for(const alt of s.forms.filter(f=>f.slug.startsWith(`alcremie-${creams[index]}-`)&&!f.slug.endsWith('-gmax')&&f.id!==form.id))list.push({index,formId:alt.id,slug:alt.slug,decoration:true});}
  }
  if(list.length){
   if(cfg.file==='swsh')for(const f of s.forms.filter(f=>f.slug.endsWith('-gmax')))list.push({index:null,formId:f.id,slug:f.slug,battleMechanic:'gigantamax'});
   // Gender appearance forms share the same game form index (e.g. Pyroar).
   if(id===668)for(const f of s.forms.filter(f=>f.slug==='pyroar-female'))list.push({index:0,formId:f.id,slug:f.slug,genderAppearance:'female'});
   game[id]=list;
  }
 }
 if(missing.length)throw Error(`Unmapped ${cfg.key}: ${missing.join(', ')}`);
 for(const dex of data.catalogs.filter(c=>cfg.catalogs.includes(c.id)))for(const entry of dex.entries)if(!game[entry.speciesId])throw Error(`${cfg.key}: regional species ${entry.speciesId} has no form`);
 for(const [id,forms] of Object.entries(game))if(new Set(forms.map(f=>f.formId)).size!==forms.length)throw Error(`${cfg.key}: duplicate mapped form ${id}`);
 doc.games[cfg.key]=game;doc.validation.games[cfg.key]={species:Object.keys(game).length,forms:Object.values(game).reduce((n,a)=>n+a.length,0),unmapped:0};
}
doc.gameFamilies={'lets-go-pikachu':'lets-go','lets-go-eevee':'lets-go',sword:'sword-shield',shield:'sword-shield','brilliant-diamond':'bdsp','shining-pearl':'bdsp','legends-arceus':'legends-arceus',scarlet:'scarlet-violet',violet:'scarlet-violet','legends-za':'legends-za','legends-za-switch2':'legends-za'};
addClassicForms(data,doc);
await fs.writeFile(path.join(root,'dist/game-forms.json'),JSON.stringify(doc));
console.log(JSON.stringify(doc.validation));
