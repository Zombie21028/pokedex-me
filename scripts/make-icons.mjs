// Generates pixel pokéball icons (SVG + PNG 192/512) without dependencies.
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const G=['................','................','......kkkk......','....kkrrrrkk....','...krrhhrrrrk...','...krhrrrrrrk...','..krrrrrrrrrrk..','..krrrrkkrrrrk..','..kkkkkwwkkkkk..','..kwwwkwwkwwwk..','..kwwwwkkwwwwk..','...kwwwwwwwwk...','...kwwwwwwwwk...','....kkwwwwkk....','......kkkk......','................'];
const P={k:[28,27,38],r:[216,50,44],h:[255,138,120],w:[255,255,255],'.':[31,34,54]};
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="rgb(${P['.']})"/>${G.flatMap((r,y)=>[...r].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${P[c]})"/>`)).join('')}</svg>`;
writeFileSync('docs/icon.svg',svg);
const crcT=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return ~c>>>0};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
for(const size of [192,512]){
  const s=size/16,raw=Buffer.alloc(size*(size*3+1));
  for(let y=0;y<size;y++){raw[y*(size*3+1)]=0;for(let x=0;x<size;x++){const c=P[G[Math.floor(y/s)][Math.floor(x/s)]];raw.set(c,y*(size*3+1)+1+x*3)}}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=2;
  writeFileSync(`docs/icon-${size}.png`,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
console.log('icons ok');
