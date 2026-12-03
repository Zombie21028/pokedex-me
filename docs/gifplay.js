// Tiny GIF player: decodes animated GIFs ourselves and draws frames on a <canvas>.
// iPad Safari often freezes animated <img> GIFs (power saving / thermal / settings),
// so the Showdown sprites are played here instead — same result on every device.

const cache = new Map(); // url -> Promise<{w,h,frames:[{data:ImageData,delay}]}>
const CACHE_MAX = 8;

function lzw(minSize, data, count) {
  const out = new Uint8Array(count);
  const clear = 1 << minSize, eoi = clear + 1;
  const prefix = new Uint16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  let size = minSize + 1, mask = (1 << size) - 1, avail = clear + 2, old = -1, first = 0;
  let bits = 0, datum = 0, pos = 0, op = 0, top = 0;
  for (let i = 0; i < clear; i++) { prefix[i] = 0; suffix[i] = i; }
  while (op < count) {
    if (top === 0) {
      while (bits < size) { if (pos >= data.length) return out; datum |= data[pos++] << bits; bits += 8; }
      let code = datum & mask; datum >>= size; bits -= size;
      if (code === clear) { size = minSize + 1; mask = (1 << size) - 1; avail = clear + 2; old = -1; continue; }
      if (code === eoi) break;
      if (old === -1) { stack[top++] = suffix[code]; old = code; first = code; continue; }
      const inCode = code;
      if (code >= avail) { stack[top++] = first; code = old; }
      while (code >= clear) { stack[top++] = suffix[code]; code = prefix[code]; }
      first = suffix[code];
      stack[top++] = first;
      if (avail < 4096) {
        prefix[avail] = old; suffix[avail] = first; avail++;
        if ((avail & mask) === 0 && avail < 4096) { size++; mask += avail; }
      }
      old = inCode;
    }
    out[op++] = stack[--top];
  }
  return out;
}

export function decodeGif(buf) {
  const b = new Uint8Array(buf);
  if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw Error('not a gif');
  const w = b[6] | b[7] << 8, h = b[8] | b[9] << 8;
  let p = 13, gct = null;
  if (b[10] & 0x80) { const n = 3 << ((b[10] & 7) + 1); gct = b.subarray(p, p + n); p += n; }
  const canvas = new Uint8ClampedArray(w * h * 4);
  const frames = [];
  let delay = 100, trans = -1, disposal = 0;
  const subBlocks = () => { const parts = []; let len = 0; while (b[p]) { const n = b[p]; parts.push(b.subarray(p + 1, p + 1 + n)); len += n; p += n + 1; } p++; const o = new Uint8Array(len); let k = 0; for (const x of parts) { o.set(x, k); k += x.length; } return o; };
  while (p < b.length) {
    const t = b[p++];
    if (t === 0x3B) break;
    if (t === 0x21) {
      const label = b[p++];
      if (label === 0xF9) {
        const flags = b[p + 1];
        disposal = (flags >> 2) & 7;
        const d = (b[p + 2] | b[p + 3] << 8) * 10;
        delay = d < 20 ? 100 : d; // browsers treat 0/10ms as 100ms
        trans = flags & 1 ? b[p + 4] : -1;
        p += b[p] + 1;
        while (b[p]) p += b[p] + 1;
        p++;
      } else { while (b[p]) p += b[p] + 1; p++; }
    } else if (t === 0x2C) {
      const fx = b[p] | b[p + 1] << 8, fy = b[p + 2] | b[p + 3] << 8, fw = b[p + 4] | b[p + 5] << 8, fh = b[p + 6] | b[p + 7] << 8, fl = b[p + 8];
      p += 9;
      let ct = gct;
      if (fl & 0x80) { const n = 3 << ((fl & 7) + 1); ct = b.subarray(p, p + n); p += n; }
      const interlace = fl & 0x40;
      const minSize = b[p++];
      const px = lzw(minSize, subBlocks(), fw * fh);
      const saved = disposal === 3 ? canvas.slice() : null;
      const rows = [];
      if (interlace) { for (const [s, st] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = s; y < fh; y += st) rows.push(y); }
      for (let r = 0; r < fh; r++) {
        const y = interlace ? rows[r] : r, cy = fy + y;
        if (cy >= h) continue;
        for (let x = 0; x < fw; x++) {
          const cx = fx + x; if (cx >= w) continue;
          const ci = px[r * fw + x];
          if (ci === trans || !ct) continue;
          const o = (cy * w + cx) * 4;
          canvas[o] = ct[ci * 3]; canvas[o + 1] = ct[ci * 3 + 1]; canvas[o + 2] = ct[ci * 3 + 2]; canvas[o + 3] = 255;
        }
      }
      frames.push({data: new ImageData(canvas.slice(), w, h), delay});
      if (disposal === 2) { for (let y = fy; y < Math.min(h, fy + fh); y++) canvas.fill(0, (y * w + fx) * 4, (y * w + Math.min(w, fx + fw)) * 4); }
      else if (disposal === 3 && saved) canvas.set(saved);
      delay = 100; trans = -1; disposal = 0;
    } else break;
  }
  if (!frames.length) throw Error('no frames');
  return {w, h, frames};
}

function load(url) {
  if (cache.has(url)) { const v = cache.get(url); cache.delete(url); cache.set(url, v); return v; }
  // separate URL from the <img> request so the service worker never hands back an opaque copy
  const pr = fetch(url + (url.includes('?') ? '&' : '?') + 'gp=1', {mode: 'cors'}).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(decodeGif);
  pr.catch(() => cache.delete(url));
  cache.set(url, pr);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return pr;
}

const players = new Set();
let io = null;
function tick(pl) {
  if (!pl.cv.isConnected) { players.delete(pl); io?.unobserve(pl.cv); return; }
  if (pl.visible && !document.hidden) {
    pl.i = (pl.i + 1) % pl.gif.frames.length;
    pl.ctx.putImageData(pl.gif.frames[pl.i].data, 0, 0);
  }
  pl.t = setTimeout(() => tick(pl), pl.gif.frames[pl.i].delay);
}

// Replace an <img class="anim" src="…gif"> with a canvas that plays the GIF.
export function upgrade(img, {still = false} = {}) {
  if (img.dataset.gp || !/\.gif$/i.test(img.getAttribute('src') || '')) return;
  img.dataset.gp = '1';
  const born = performance.now();
  load(img.getAttribute('src')).then(gif => {
    if (!img.isConnected || !/\.gif$/i.test(img.getAttribute('src') || '')) return;
    const swap = () => {
      if (!img.isConnected) return;
      const cv = document.createElement('canvas');
      cv.width = gif.w; cv.height = gif.h;
      cv.className = img.className + ' live';
      cv.setAttribute('role', 'img');
      if (img.alt) cv.setAttribute('aria-label', img.alt);
      const ctx = cv.getContext('2d');
      ctx.putImageData(gif.frames[0].data, 0, 0);
      img.replaceWith(cv);
      if (still || gif.frames.length < 2) return;
      const pl = {cv, ctx, gif, i: 0, visible: true};
      players.add(pl);
      if ('IntersectionObserver' in window) {
        io ??= new IntersectionObserver(es => es.forEach(e => { for (const p of players) if (p.cv === e.target) p.visible = e.isIntersecting; }));
        io.observe(cv);
      }
      pl.t = setTimeout(() => tick(pl), gif.frames[0].delay);
    };
    // let the "appear" intro on the <img> finish before swapping, so it doesn't replay
    const wait = Math.max(0, 650 - (performance.now() - born));
    wait ? setTimeout(swap, wait) : swap();
  }).catch(() => {}); // keep the plain <img> if anything fails
}

export function watch(root, opts) {
  const scan = n => { if (n.nodeType !== 1) return; if (n.matches('img.anim')) upgrade(n, opts); n.querySelectorAll?.('img.anim').forEach(x => upgrade(x, opts)); };
  scan(root);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(root, {childList: true, subtree: true});
}
