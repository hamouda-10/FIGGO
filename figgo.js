/* FIGGO — Arabic street-poster hero. Vanilla JS. */
const FIGS = window.FIGS;
const IMG = id => 'assets/' + id + '.webp';
const EG = n => n.toLocaleString('en-US') + ' ج.م';
const $ = s => document.querySelector(s);
const stage = $('#stage'), figsEl = $('#figs'), wordBox = $('#word');
let U = 1, W = innerWidth, H = innerHeight, phone = W <= 760;
let cur = FIGS[0], openIdx = -1, hoverIdx = -1, mode = 'crowd';

/* ---------- bag ---------- */
const bagKey = 'figgo_bag';
const readBag = () => { try { return JSON.parse(localStorage.getItem(bagKey) || '[]'); } catch (e) { return []; } };
const writeBag = b => { localStorage.setItem(bagKey, JSON.stringify(b)); paintBag(); };
function bagCount() { return readBag().reduce((s, i) => s + i.q, 0); }
function paintBag() { const c = $('#bagc'); if (c) c.textContent = bagCount(); }
function addToBag(item, figId) {
  const b = readBag(); const k = b.find(i => i.n === item.n);
  if (k) k.q++; else b.push({ n: item.n, p: item.p, q: 1, fig: figId });
  writeBag(b);
  const pill = $('#bag'); pill.classList.remove('pop'); void pill.offsetWidth; pill.classList.add('pop');
}

/* ---------- layout ---------- */
function layout() {
  W = innerWidth; H = innerHeight; phone = W <= 760;
  document.documentElement.style.setProperty('--n', 'clamp(0.62px, min(' + (W / 1600) + 'px, ' + (H / 900) + 'px), 1.25px)');
  if (phone) {
    U = Math.min(W / 720, (H - 250) / 520);
    const cx = Math.max(440, Math.min(1160, cur ? cur.x + cur.w / 2 : 800));
    const tx = -cx * U, ty = -490 * U;
    wordBox.style.left = (cx - 800) + 'px'; wordBox.style.right = 'auto'; wordBox.style.width = '1600px';
    stage.style.transition = 'transform .8s cubic-bezier(.6,0,.2,1)';
    stage.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + U + ')';
  } else {
    U = Math.min(W / 1600, H / 900) * 0.995;
    wordBox.style.left = '0'; wordBox.style.right = '0'; wordBox.style.width = '';
    stage.style.transition = '';
    stage.style.transform = 'translate(' + (-800 * U) + 'px,' + (-450 * U) + 'px) scale(' + U + ')';
  }
  if (openIdx >= 0) { placeHint(); }
  fitName($('#nname'));
  refitWord();
  if (mode === 'sets') setSets(); else drift();
  paintChips(true);
}
addEventListener('resize', layout);

/* ---------- word ---------- */
const wordCache = {};
const _mc = document.createElement('canvas'), _mx = _mc.getContext('2d');
function inkMetrics(text, size) {
  _mx.font = '700 ' + size + 'px "Aref Ruqaa", serif';
  const m = _mx.measureText(text);
  return {
    asc: m.actualBoundingBoxAscent || 0, desc: m.actualBoundingBoxDescent || 0,
    left: m.actualBoundingBoxLeft || 0, right: m.actualBoundingBoxRight || 0,
    adv: m.width || 0,
    fA: m.fontBoundingBoxAscent || m.actualBoundingBoxAscent || 0,
    fD: m.fontBoundingBoxDescent || m.actualBoundingBoxDescent || 0
  };
}
/* fit the word by its real ink box (Ruqaa overflows its line box), then nudge it
   so the ink - not the line box - sits centred in the mask. */
function fitWord(w) {
  const span = w.firstChild;
  const limit = phone ? Math.min(1600, W / U) * 0.9 : 1320;
  const maxH = phone ? 200 : 260;
  const probe = inkMetrics(span.textContent, 200);
  const inkH = Math.max(1, probe.asc + probe.desc), inkW = Math.max(1, probe.left + probe.right);
  const size = Math.max(12, Math.round(200 * Math.min(maxH / inkH, limit / inkW)));
  const m = inkMetrics(span.textContent, size);
  const baseline = (size - (m.fA + m.fD)) / 2 + m.fA;
  const inkCentre = baseline + (m.desc - m.asc) / 2;
  const dy = Math.round((size / 2 - inkCentre) * 10) / 10;
  span.style.fontSize = size + 'px';
  span.style.transform = 'translateY(' + dy + 'px)';
  wordCache[span.textContent] = { s: size, dy: dy };
  return w;
}
function applyWordSize(w) {
  const span = w.firstChild, c = wordCache[span.textContent];
  if (c) { span.style.fontSize = c.s + 'px'; span.style.transform = 'translateY(' + c.dy + 'px)'; }
  else fitWord(w);
}
function setWord(word, dir, instant) {
  const old = wordBox.querySelector('.w');
  if (old) {
    old.style.transition = 'transform .7s cubic-bezier(.7,0,.2,1)';
    old.style.transform = 'translateY(' + (-dir * 105) + '%)';
    setTimeout(() => old.remove(), 900);
  }
  const w = document.createElement('div'); w.className = 'w';
  const s = document.createElement('span'); s.textContent = word; w.appendChild(s);
  wordBox.appendChild(w);
  applyWordSize(w);
  w.style.transition = instant ? 'none' : 'transform .7s cubic-bezier(.7,0,.2,1)';
  w.style.transform = 'translateY(' + (dir * 105) + '%)';
  if (instant) { w.style.transform = 'translateY(0)'; return; }
  requestAnimationFrame(() => requestAnimationFrame(() => { w.style.transform = 'translateY(0)'; }));
}
function refitWord() {
  const w = wordBox.querySelector('.w');
  if (!w) return;
  delete wordCache[w.firstChild.textContent];
  fitWord(w);
}
if (document.fonts && document.fonts.load) {
  document.fonts.load('700 200px "Aref Ruqaa"').then(refitWord).catch(() => {});
}

/* ---------- figures ---------- */
FIGS.forEach((f, i) => {
  const d = document.createElement('div');
  d.className = 'fig'; d.dataset.i = i;
  d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'مجسم ' + f.name + ' فينيل');
  d.style.left = f.x + 'px'; d.style.top = f.y + 'px'; d.style.width = f.w + 'px'; d.style.height = f.h + 'px';
  d.style.zIndex = 10 + Math.round(f.bottom); d.style.transformOrigin = '0 0';
  d.innerHTML = '<div class="b"><div class="im" style="background-image:url(' + IMG(f.id) + ');background-position:' + (-f.x) + 'px ' + (-f.y) + 'px"></div></div>' +
    '<div class="hit" tabindex="0" role="button" aria-label="افتح ' + f.name + '"></div>' +
    '<div class="gl">' + String(i + 1).padStart(2, '0') + '. ' + f.series + ' · ' + EG(f.items[0].p) + '</div>';
  const hit = d.querySelector('.hit');
  hit.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover(i); });
  hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') unhover(); });
  hit.addEventListener('click', e => { e.stopPropagation(); open(i); });
  hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
  figsEl.appendChild(d);
  f.el = d;
});

/* ---------- drift ---------- */
let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
addEventListener('pointermove', e => {
  tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5;
  const pill = $('#pill'); pill.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
});
function drift() {
  cancelAnimationFrame(raf);
  const loop = () => {
    px += (tx - px) * .07; py += (ty - py) * .07;
    if (mode === 'crowd' && openIdx < 0) {
      FIGS.forEach(f => {
        const d = (f.bottom - 430) / 400 + .6;
        f.el.style.transform = 'translate(' + (-px * 70 * d) + 'px,' + (-py * 14 * d) + 'px)';
      });
      $('#far').style.transform = 'translate(' + (-px * 18) + 'px,' + (-py * 4) + 'px)';
      wordBox.style.transform = 'translate(' + (-px * 26) + 'px,' + (-py * 6) + 'px)';
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

/* ---------- hover + bottom bar ---------- */
function hover(i) {
  if (mode !== 'crowd' && mode !== 'sets') return;
  document.body.classList.add('hovering');
  hoverIdx = i; setActive(i, false);
  clearTimeout(hover.t); hover.t = setTimeout(() => prefetch(FIGS[i]), 850);
}
function unhover() {
  clearTimeout(hover.t);
  setTimeout(() => document.body.classList.remove('hovering'), 60);
}
function prefetch(f) { if ('requestIdleCallback' in window) requestIdleCallback(() => getVideo(f.turn.v)); else getVideo(f.turn.v); }

function setActive(i, pan) {
  const prev = cur; cur = FIGS[i];
  $('#num').textContent = String(i + 1).padStart(2, '0') + ' / 08';
  setName(cur.name);
  paintChips(false, prev !== cur);
  if (pan && phone) layout();
}
function fitName(el) {
  const mask = $('#nmask');
  el.style.fontSize = '';
  const max = mask.clientWidth || 300;
  for (let i = 0; i < 4; i++) {
    const w = el.scrollWidth || el.offsetWidth;
    if (w <= max * .99) break;
    el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * max / w * .96) + 'px';
  }
}
function setName(name) {
  const el = $('#nname');
  if (el.textContent === name) { fitName(el); return; }
  el.style.transform = 'translateY(-110%)';
  setTimeout(() => {
    el.textContent = name; fitName(el); el.style.transform = 'translateY(110%)';
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = 'translateY(0)'; }));
  }, 180);
}

/* ---------- chips ---------- */
function thumbStyle(el, f, it) {
  const T = el.clientWidth || 66;
  const k = T / (it.r * f.w);
  el.style.backgroundImage = 'url(' + IMG(f.id) + ')';
  el.style.backgroundSize = (1600 * k) + 'px ' + (900 * k) + 'px';
  el.style.backgroundPosition = (T / 2 - (f.x + it.hx * f.w) * k) + 'px ' + (T / 2 - (f.y + it.hy * f.h) * k) + 'px';
}
function paintChips(instant, animate) {
  const box = $('#chips');
  const build = () => {
    box.innerHTML = '';
    cur.items.forEach(it => {
      const c = document.createElement('button');
      c.className = 'chip';
      c.innerHTML = '<span class="th"></span><span class="tx"><b>' + it.n + '</b><i>' + EG(it.p) + '</i></span>';
      thumbStyle(c.querySelector('.th'), cur, it);
      c.addEventListener('click', () => addToBag(it, cur.id));
      box.appendChild(c);
    });
    if (animate) [...box.children].forEach((c, i) => { c.style.transform = 'translateY(' + (130 + i * 0) + 'px)'; c.style.opacity = 0; c.style.transitionDelay = '0s'; });
    if (animate) requestAnimationFrame(() => requestAnimationFrame(() => {
      [...box.children].forEach((c, i) => { c.style.transitionDelay = (.05 * i) + 's'; c.style.transform = ''; c.style.opacity = 1; });
    }));
  };
  if (instant || !animate) { build(); return; }
  [...box.children].forEach(c => c.classList.add('out'));
  setTimeout(build, 180);
}

/* ---------- receipt ---------- */
function paintReceipt(f, i) {
  $('#rcmeta').textContent = 'دروب ' + String(i + 1).padStart(2, '0') + ' · سلسلة ' + f.series + ' · ' + f.lat;
  const ul = $('#rcitems'); ul.innerHTML = '';
  let sub = 0;
  f.items.forEach((it, k) => {
    sub += it.p;
    const li = document.createElement('li');
    li.innerHTML = '<s>' + String(k + 1).padStart(2, '0') + '</s><span>' + it.n + '</span><span>' + EG(it.p) + '</span>';
    ul.appendChild(li);
  });
  const disc = Math.round(sub * .1);
  $('#rcsub').textContent = EG(sub);
  $('#rcdisc').textContent = '−' + EG(disc);
  $('#rctot').textContent = EG(sub - disc);
  $('#rcadd').onclick = () => f.items.forEach(it => addToBag(it, f.id));
}

/* ---------- flood ---------- */
function flood(f, i) {
  const el = f.el, r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height * .45;
  const i2 = document.createElement('i');
  i2.style.background = f.color;
  i2.style.left = (cx - 160) + 'px'; i2.style.top = (cy - 160) + 'px';
  $('#flood').appendChild(i2);
  const R = Math.max(Math.hypot(cx, cy), Math.hypot(innerWidth - cx, cy), Math.hypot(cx, innerHeight - cy), Math.hypot(innerWidth - cx, innerHeight - cy));
  const a = i2.animate([{ transform: 'scale(0)' }, { transform: 'scale(' + ((2 * R + 40) / 320) + ')' }], { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
  a.onfinish = () => {
    document.documentElement.style.setProperty('--bg', f.color);
    document.body.style.background = f.color;
    [...$('#flood').children].forEach(c => { if (c !== i2) c.remove(); });
  };
}

/* ---------- open / close ---------- */
function open(i) {
  const f = FIGS[i], prev = openIdx;
  openIdx = i; mode = 'crowd';
  document.body.classList.remove('sets'); $('#tg').dataset.on = '0';
  setActive(i, true);
  document.body.classList.add('focus');
  FIGS.forEach((x, k) => x.el.classList.toggle('on', k === i));
  if (prev !== i) flood(f, i);
  setTimeout(() => setWord(f.series, prev < 0 || i > prev ? 1 : -1), 140);
  paintReceipt(f, i);
  startSpin(f);
  placeHint();
}
function close() {
  if (openIdx < 0) return;
  stopSpin();
  document.body.classList.remove('focus');
  FIGS.forEach(x => x.el.classList.remove('on'));
  openIdx = -1;
  drift();
}
function placeHint() {
  const f = FIGS[openIdx]; if (!f) return;
  const r = f.el.getBoundingClientRect(), h = $('#hint');
  const w = h.offsetWidth || 200;
  const left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2));
  h.style.left = left + 'px'; h.style.top = (r.bottom + 12) + 'px';
}

/* ---------- SETS ---------- */
function setSets() {
  const area = phone ? { x: 360, y: -60, w: 880, h: 1100 } : { x: 120, y: 150, w: 1360, h: 640 };
  const cols = phone ? 2 : 4, rows = phone ? 4 : 2;
  const cw = area.w / cols, ch = area.h / rows;
  const jx = [0, -40, 30, -20, 25, -35, 40, -15], jy = [0, 30, -18, 24, -26, 10, -30, 20];
  FIGS.forEach((f, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const s = Math.min(ch * .66 / f.h, cw * .7 / f.w);
    const bx = area.x + col * cw + cw / 2 - (f.w * s) / 2;
    const by = area.y + row * ch + ch * .82 - f.h * s;
    const j = phone ? [0, 0] : [jx[i], jy[i]];
    f.el.style.transform = 'translate(' + (bx - f.x + j[0]) + 'px,' + (by - f.y + j[1]) + 'px) scale(' + s + ')';
  });
  $('#far').style.transform = ''; wordBox.style.transform = '';
}
function setCrowd() {
  FIGS.forEach(f => { f.el.style.transform = ''; });
  drift();
}

/* ---------- events ---------- */
$('#dots').onclick = () => open(FIGS.indexOf(cur));
$('#x').onclick = close;
$('#addfig').onclick = () => addToBag(cur.items[0], cur.id);
$('#tgF').onclick = () => { $('#tg').dataset.on = '0'; mode = 'crowd'; document.body.classList.remove('sets'); setCrowd(); if (openIdx >= 0) { close(); } };
$('#tgS').onclick = () => { $('#tg').dataset.on = '1'; close(); mode = 'sets'; document.body.classList.add('sets'); setSets(); };
document.addEventListener('click', e => {
  if (openIdx < 0) return;
  if (e.target.closest('.fig') || e.target.closest('#rc') || e.target.closest('#ui') || e.target.closest('#x')) return;
  close();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const next = (FIGS.indexOf(cur) + step + 8) % 8;
    if (openIdx >= 0) open(next); else setActive(next, true);
  }
});
let sx = 0, sy = 0;
addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; }, { passive: true });
addEventListener('pointerup', e => {
  if (!phone) return;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
    const next = (FIGS.indexOf(cur) + (dx < 0 ? 1 : -1) + 8) % 8;
    if (openIdx >= 0) open(next); else setActive(next, true);
  }
});

/* ---------- QR ---------- */
(function qr() {
  const g = $('#qr svg g'); const cells = [];
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
    const finder = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
    if (finder) continue;
    if ((x * 7 + y * 13 + (x * y) % 5) % 3 === 0) cells.push('<rect x="' + x + '" y="' + y + '" width="1" height="1"/>');
  }
  g.innerHTML = cells.join('') +
    '<rect x="0" y="0" width="7" height="7"/><rect x="1" y="1" width="5" height="5" fill="#fff"/><rect x="2" y="2" width="3" height="3"/>' +
    '<rect x="18" y="0" width="7" height="7"/><rect x="19" y="1" width="5" height="5" fill="#fff"/><rect x="20" y="2" width="3" height="3"/>' +
    '<rect x="0" y="18" width="7" height="7"/><rect x="1" y="19" width="5" height="5" fill="#fff"/><rect x="2" y="20" width="3" height="3"/>';
})();

/* ---------- clock ---------- */
function tick() { $('#clk').textContent = new Date().toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); }
tick(); setInterval(tick, 15000);

/* ---------- intro ---------- */
function intro() {
  const imgs = FIGS.map(f => IMG(f.id)).concat(['assets/18-far.webp']);
  let done = 0;
  const fin = () => {
    if (++done < imgs.length) return;
    document.body.classList.remove('pre');
    FIGS.forEach(f => {
      const cx = f.x + f.w / 2, b = f.el.querySelector('.b');
      b.style.transitionDelay = (.15 + Math.abs(cx - 800) / 1600) + 's';
      b.style.transform = 'translateY(0)'; b.style.opacity = 1;
    });
    setWord(cur.series, 1, true);
    setTimeout(() => FIGS.forEach(f => { f.el.querySelector('.b').style.transitionDelay = ''; }), 1400);
  };
  imgs.forEach(src => { const im = new Image(); im.onload = () => im.decode ? im.decode().then(fin).catch(fin) : fin(); im.onerror = fin; im.src = src; });
}

/* ---------- turntable: keyed video, cropped per figure ---------- */
const vids = {};
function getVideo(g) {
  if (vids[g]) return vids[g];
  const v = document.createElement('video');
  v.src = 'assets/' + g + '.mp4'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  v.crossOrigin = 'anonymous';
  vids[g] = v; v.load();
  return v;
}
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = 'precision mediump float;varying vec2 vUv;uniform sampler2D uTex;uniform float uX0,uQW,uMag;' +
  'void main(){vec2 uv=vec2(vUv.x*(uQW/2206.)+uX0/2206.,vUv.y);vec4 c=texture2D(uTex,uv);' +
  'float d=uMag<.5?(c.g-max(c.r,c.b)):(min(c.r,c.b)-c.g);float a=1.-smoothstep(.10,.30,d);' +
  'vec3 o=c.rgb;if(uMag<.5){o.g=min(o.g,max(c.r,c.b)*.96);}else{float dd=max(d,0.);o.r-=dd*.9;o.b-=dd*.9;}' +
  'gl_FragColor=vec4(o*a,a);}';
let spin = null;
function stopSpin() {
  if (!spin) return;
  cancelAnimationFrame(spin.raf);
  if (spin.vid) { try { spin.vid.pause(); } catch (e) {} }
  if (spin.cv) spin.cv.remove();
  if (spin.cv2) spin.cv2.remove();
  if (spin.fig) spin.fig.el.classList.remove('spin');
  if (spin.onUp) removeEventListener('pointerup', spin.onUp);
  if (spin.onMove) removeEventListener('pointermove', spin.onMove);
  spin = null;
}
function startSpin(f) {
  stopSpin();
  const t = f.turn, vid = getVideo(t.v), holder = f.el.querySelector('.b');
  const cv = document.createElement('canvas');
  cv.width = t.qw; cv.height = 946;
  cv.style.left = (t.l * 100) + '%'; cv.style.top = (t.t * 100) + '%';
  cv.style.width = (t.w * 100) + '%'; cv.style.height = (t.h * 100) + '%';
  holder.appendChild(cv);
  const mag = t.v === 'g2' ? 1 : 0;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
  const S = { fig: f, vid, cv, cv2: null, cache: [], raf: 0, gl, glOk: !!gl, pos: 0 };
  spin = S;
  const cache = S.cache;

  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(gl.getUniformLocation(pr, 'uTex'), 0);
    gl.uniform1f(gl.getUniformLocation(pr, 'uX0'), t.x0);
    gl.uniform1f(gl.getUniformLocation(pr, 'uQW'), t.qw);
    gl.uniform1f(gl.getUniformLocation(pr, 'uMag'), mag);
    S.draw = () => {
      if (!vid.videoWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  } else {
    // 2D fallback: key the quarter in JS at half resolution
    const tmp = document.createElement('canvas'); tmp.width = Math.round(t.qw / 2); tmp.height = 473;
    const tc = tmp.getContext('2d', { willReadFrequently: true });
    cv.width = tmp.width; cv.height = tmp.height;
    const ctx = cv.getContext('2d');
    S.draw = () => {
      if (!vid.videoWidth) return;
      tc.drawImage(vid, t.x0, 0, t.qw, 946, 0, 0, tmp.width, tmp.height);
      const im = tc.getImageData(0, 0, tmp.width, tmp.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const k = mag ? Math.min(r, b) - g : g - Math.max(r, b);
        let a = 1 - (k - 25) / 52; a = a < 0 ? 0 : a > 1 ? 1 : a; a = a * a * (3 - 2 * a);
        if (mag) { const dd = Math.max(k, 0); d[i] = r - dd * .9; d[i + 2] = b - dd * .9; }
        else { d[i + 1] = Math.min(g, Math.max(r, b) * .96); }
        d[i + 3] = a * 255;
      }
      ctx.putImageData(im, 0, 0);
    };
  }

  const tick = () => {
    if (!S || spin !== S) return;
    S.draw();
    const dur = vid.duration || 10;
    const slot = Math.floor((vid.currentTime / dur) * 72) % 72;
    if (S.glOk && !cache[slot] && !S.dragging) {
      createImageBitmap(cv).then(b => { cache[slot] = b; }).catch(() => {});
    }
    S.raf = requestAnimationFrame(tick);
  };

  const go = () => {
    try { vid.currentTime = 0; } catch (e) {}
    vid.play().catch(() => {});
    S.raf = requestAnimationFrame(tick);
    f.el.classList.add('spin');
  };
  if (vid.readyState >= 2) go(); else vid.addEventListener('loadeddata', go, { once: true });
  vid.addEventListener('seeked', () => { if (spin === S && S.seekBack) { S.seekBack = false; vid.play().catch(() => {}); S.raf = requestAnimationFrame(tick); } });

  // drag to scrub
  const hit = f.el.querySelector('.hit');
  hit.style.cursor = 'grab';
  let startX = 0, startPos = 0, vel = 0, lastX = 0, lastT = 0;
  hit.addEventListener('pointerdown', e => {
    if (!cache.some(Boolean) || !spin) return;
    S.dragging = true; document.body.classList.add('drag');
    cancelAnimationFrame(S.raf); vid.pause();
    startX = e.clientX; lastX = e.clientX; lastT = performance.now();
    startPos = (vid.currentTime / (vid.duration || 10)) * 72;
    if (!S.cv2) {
      const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height;
      Object.assign(c2.style, { left: cv.style.left, top: cv.style.top, width: cv.style.width, height: cv.style.height });
      holder.appendChild(c2); S.cv2 = c2;
    }
    S.cv2.style.display = 'block'; cv.style.visibility = 'hidden';
    hit.setPointerCapture(e.pointerId);
  });
  hit.addEventListener('pointermove', e => {
    if (!S.dragging) return;
    const w = cv.getBoundingClientRect().width || 1;
    S.pos = startPos - ((e.clientX - startX) / w) * 72 * .8;
    const n = performance.now();
    vel = (e.clientX - lastX) / Math.max(1, n - lastT); lastX = e.clientX; lastT = n;
    drawScrub(S);
  });
  const end = e => {
    if (!S.dragging) return;
    S.dragging = false; document.body.classList.remove('drag');
    const w = cv.getBoundingClientRect().width || 1;
    let p = S.pos;
    const coast = () => {
      if (!spin || spin !== S) return;
      p -= vel * 24 * (w ? 72 / w : 0);
      S.pos = p; drawScrub(S);
      if (Math.abs(vel) > .02) { vel *= .93; requestAnimationFrame(coast); }
      else {
        if (S.cv2) S.cv2.style.display = 'none';
        cv.style.visibility = 'visible';
        const dur = vid.duration || 10;
        S.seekBack = true;
        try { vid.currentTime = ((p % 72) + 72) % 72 / 72 * dur; } catch (err) { vid.play().catch(() => {}); S.raf = requestAnimationFrame(tick); }
      }
    };
    coast();
  };
  hit.addEventListener('pointerup', end);
  hit.addEventListener('pointercancel', end);
  hit.addEventListener('pointerleave', end);
  S.onUp = end;
}
function drawScrub(S) {
  if (!S.cv2 || !S.cache.some(Boolean)) return;
  const ctx = S.cv2.getContext('2d');
  const n = ((S.pos % 72) + 72) % 72;
  const a = Math.floor(n), b = (a + 1) % 72, fr = n - a;
  const A = S.cache[a] || S.cache[b], B = S.cache[b] || S.cache[a];
  ctx.clearRect(0, 0, S.cv2.width, S.cv2.height);
  if (A) ctx.drawImage(A, 0, 0, S.cv2.width, S.cv2.height);
  if (B && fr > .01) { ctx.globalAlpha = fr; ctx.drawImage(B, 0, 0, S.cv2.width, S.cv2.height); ctx.globalAlpha = 1; }
}

/* ---------- boot ---------- */
layout();
setActive(0, false);
fitName($('#nname'));
paintBag();
intro();
setTimeout(() => { layout(); fitName($('#nname')); }, 700);
