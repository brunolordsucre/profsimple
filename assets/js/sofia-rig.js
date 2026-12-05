/* Sofia 3D · rig animado estilo Rive, sem dependências.
   Peças recortadas (corpo, cabeça, asas) + olhos vetoriais por cima, molas e máquina de estados.
   Uso:  <div data-sofia></div>   ou   const s = SofiaRig.mount(el, { interactive: true })
         s.play('cheer' | 'wave' | 'wink' | 'surprise' | 'love' | 'confused' | 'nod' | 'shake' | 'dance' | 'idea' | 'sad')
         s.loop('think' | 'talk' | 'sleep', true|false)   s.lookAt(x, y)   s.stop()
   Compatível com as poses antigas: s.pose('idle'|'wave'|'cheer'|'think'|'talk') */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const script = document.currentScript;
  const ROOT = script ? script.src.replace(/js\/sofia-rig\.js.*$/, '') : 'assets/';
  const IMG = ROOT + 'img/sofia-3d/rig/';
  const VER = '?v=9';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Geometria medida nas peças (coordenadas do corpo, 304 x 552)
  const G = {
    vb: [-190, -110, 684, 690],
    body: { w: 304, h: 552 },
    neck: { x: 152, y: 222 },
    feet: { x: 152, y: 546 },
    eyes: [
      { cx: 104.5, cy: 116, rx: 36, ry: 32, ix: 116, iy: 122, ir: 24, pr: 16, side: -1 },
      { cx: 219.5, cy: 115, rx: 35, ry: 32, ix: 208, iy: 122, ir: 23.5, pr: 16, side: 1 },
    ],
    happy: { dx: -2, dy: 3, w: 308, h: 556 },
    jaw: {
      y0: 157,
      region: 'M134 152 L139 156 L165 167 L190 153 L195 151 C196 168 190 184 178 190 C170 194 160 194 152 190 C140 184 133 168 134 152 Z',
      upper: 'M134 152 L136 139 L146 127 L165 123 L184 127 L193 139 L195 151 L189 154 L165 167 L139 156 Z',
      patch: 'M137 156 L165 166 L192 154 C192 170 186 183 176 188 C169 191 161 191 154 188 C144 183 137 170 137 156 Z',
    },
    // asas: imagem, tamanho, ponto do ombro na imagem (px,py), ponto no corpo (ax,ay), escala, rotação base
    wings: {
      restL: { src: 'wing-rest-r.png', w: 148, h: 324, px: 104, py: 24, ax: 72, ay: 240, s: 0.6, r: 4 },
      restR: { src: 'wing-rest-l.png', w: 152, h: 324, px: 46, py: 24, ax: 232, ay: 240, s: 0.6, r: -4 },
      openL: { src: 'wing-open-l.png', w: 284, h: 340, px: 262, py: 262, ax: 86, ay: 262, s: 0.62, r: 0 },
      openR: { src: 'wing-open-r.png', w: 292, h: 336, px: 26, py: 262, ax: 218, ay: 262, s: 0.62, r: 0 },
    },
  };

  // enquadramentos: full (com espaço para efeitos), body (corpo justo), head (só a cabeça, para avatares)
  const VIEWS = { full: G.vb, body: [-50, -46, 404, 616], head: [-6, -12, 316, 300] };

  let uid = 0;
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  class Spring {
    constructor(v, k, d) { this.v = v; this.t = v; this.vel = 0; this.k = k || 170; this.d = d || 18; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; }
  }

  class Sofia {
    constructor(host, opts) {
      this.host = host; this.o = Object.assign({ interactive: true, autoSleep: true, view: 'full', cloud: true }, opts || {});
      this.id = 'sf' + (++uid);
      this.token = 0; this.loops = {}; this.particles = []; this.time = 0;
      this.pointer = null; this.lastPointer = 0; this.lastAction = performance.now();
      this.nextBlink = 1.2; this.nextGlance = 2.5; this.glance = { x: 0, y: 0 };
      const S = (v, k, d) => new Spring(v, k, d);
      this.p = {
        bx: S(0, 120, 16), by: S(0, 220, 18), bsx: S(1, 260, 14), bsy: S(1, 260, 14), br: S(0, 120, 14),
        hr: S(0, 140, 14), hx: S(0, 140, 16), hy: S(0, 140, 16),
        gx: S(0, 220, 22), gy: S(0, 220, 22), pupil: S(1, 200, 16), heart: S(0, 180, 16),
        lidL: S(0, 400, 30), lidR: S(0, 400, 30), lowL: S(0, 260, 24), lowR: S(0, 260, 24),
        happy: S(0, 160, 20), jaw: S(1, 700, 30),
        openL: S(0, 260, 22), openR: S(0, 260, 22), wl: S(0, 200, 14), wr: S(0, 200, 14), restL: S(0, 200, 16), restR: S(0, 200, 16),
        think: S(0, 160, 16),
      };
      this.flap = 0; this.waveAmp = 0; this.jump = null; this.blinkT = -1; this.talking = false; this.mouthNext = 0;
      this.build();
      this.loopFrame = this.loopFrame.bind(this);
      this.visible = true;
      if ('IntersectionObserver' in window) { this.io = new IntersectionObserver((es) => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) this.kick(); }); this.io.observe(host); }
      this.bindInput();
      this.kick();
    }

    /* ---------- montagem do SVG ---------- */
    build() {
      const id = this.id, view = Array.isArray(this.o.view) ? this.o.view : (VIEWS[this.o.view] || G.vb), [vx, vy, vw, vh] = view;
      const clip = this.o.view === 'head';
      const svg = this.svg = el('svg', { viewBox: `${vx} ${vy} ${vw} ${vh}`, class: 'sofia-rig', role: 'img', 'aria-label': 'Sofia, a coruja do ProfSimple', style: `width:100%;height:100%;display:block;overflow:${clip ? 'hidden' : 'visible'};touch-action:manipulation` });
      const defs = el('defs', null, svg);
      // máscaras: cabeça (acima do pescoço) e corpo (abaixo), com borda suave
      const lg = (gid, stops) => { const g = el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: G.body.h }, defs); stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g)); };
      const n = G.neck.y / G.body.h;
      lg(id + 'gh', [[0, '#fff'], [n + 0.008, '#fff'], [n + 0.03, '#000'], [1, '#000']]);
      lg(id + 'gb', [[0, '#000'], [n - 0.022, '#000'], [n - 0.004, '#fff'], [1, '#fff']]);
      const mk = (mid, grad) => { const m = el('mask', { id: mid, maskUnits: 'userSpaceOnUse', x: -60, y: -60, width: G.body.w + 120, height: G.body.h + 120 }, defs); el('rect', { x: -60, y: -60, width: G.body.w + 120, height: G.body.h + 120, fill: `url(#${grad})` }, m); };
      mk(id + 'mh', id + 'gh'); mk(id + 'mb', id + 'gb');
      // bico: a mandíbula (parte de baixo) é recortada e achatada para abrir e fechar
      const cpJaw = el('clipPath', { id: id + 'jaw' }, defs); el('path', { d: G.jaw.region }, cpJaw);
      const cpBeak = el('clipPath', { id: id + 'beak' }, defs); el('path', { d: G.jaw.upper }, cpBeak);
      const skin = el('linearGradient', { id: id + 'skin', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 150, x2: 0, y2: 200 }, defs);
      [[0, '#fcd7ba'], [0.55, '#f7cfb0'], [1, '#eec4a3']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, skin));
      const soft = el('filter', { id: id + 'soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
      el('feGaussianBlur', { stdDeviation: 2.2 }, soft);
      // gradientes do olho
      const rad = (gid, a, stops) => { const g = el('radialGradient', Object.assign({ id: gid }, a), defs); stops.forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op == null ? 1 : op }, g)); };
      rad(id + 'sc', { cx: 0.5, cy: 0.62, r: 0.62 }, [[0, '#ffffff'], [0.62, '#f8f3ef'], [1, '#d9cbc2']]);
      rad(id + 'ir', { cx: 0.5, cy: 0.72, r: 0.62 }, [[0, '#f3ac46'], [0.4, '#c8781f'], [0.75, '#7c3a10'], [1, '#3e1905']]);
      const is = el('linearGradient', { id: id + 'is', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      [[0, '#2a0f03', 0.55], [0.45, '#2a0f03', 0], [1, '#2a0f03', 0]].forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, is));
      const lid = el('linearGradient', { id: id + 'lid', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      [[0, '#e6bc9e'], [0.45, '#f4d1b6'], [1, '#f9dcc5']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, lid));
      const low = el('linearGradient', { id: id + 'low', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      [[0, '#f9dbc4'], [1, '#f1cdb1']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, low));
      const sh = el('linearGradient', { id: id + 'sh', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      [[0, '#5a2e18', 0.22], [0.2, '#5a2e18', 0]].forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, sh));
      const blur = el('filter', { id: id + 'blur', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      el('feGaussianBlur', { stdDeviation: 7 }, blur);

      // sombra no chão
      this.shadow = el('ellipse', { cx: G.feet.x, cy: G.feet.y + 2, rx: 92, ry: 13, fill: 'rgba(60,35,20,.22)', filter: `url(#${id}blur)` }, svg);
      // pensamento (atrás de tudo à direita da cabeça)
      this.thinkG = this.buildThought(svg);
      if (!this.o.cloud) this.thinkG.setAttribute('display', 'none');
      // corpo inteiro
      this.fxBack = el('g', { 'pointer-events': 'none' }, svg);
      this.bodyG = el('g', null, svg);
      const W = G.wings, wingImg = (w, parent) => { const g = el('g', null, parent); el('image', { href: IMG + w.src + VER, width: w.w, height: w.h }, g); return g; };
      this.wOpenL = wingImg(W.openL, this.bodyG); this.wOpenR = wingImg(W.openR, this.bodyG);
      const bodyLayer = el('g', { mask: `url(#${id}mb)` }, this.bodyG);
      el('image', { href: IMG + 'body.png' + VER, width: G.body.w, height: G.body.h }, bodyLayer);
      // cabeça
      this.headG = el('g', null, this.bodyG);
      const head = el('g', { mask: `url(#${id}mh)` }, this.headG);
      el('image', { href: IMG + 'body.png' + VER, width: G.body.w, height: G.body.h }, head);
      this.jawG = el('g', { display: 'none' }, head);
      this.jawPatch = el('path', { d: G.jaw.patch, fill: `url(#${id}skin)`, filter: `url(#${id}soft)` }, this.jawG);
      this.jawImgG = el('g', null, this.jawG);
      el('image', { href: IMG + 'body.png' + VER, width: G.body.w, height: G.body.h, 'clip-path': `url(#${id}jaw)` }, this.jawImgG);
      el('image', { href: IMG + 'body.png' + VER, width: G.body.w, height: G.body.h, 'clip-path': `url(#${id}beak)` }, this.jawG);
      this.eyesG = el('g', null, head);
      this.eyes = G.eyes.map((e, i) => this.buildEye(this.eyesG, e, i));
      this.happyImg = el('image', { href: IMG + 'happy.png' + VER, width: G.happy.w, height: G.happy.h, x: G.happy.dx, y: G.happy.dy, opacity: 0 }, head);
      // asas fechadas por cima do corpo
      this.wRestL = wingImg(W.restL, this.bodyG); this.wRestR = wingImg(W.restR, this.bodyG);
      // efeitos
      this.fx = el('g', { 'pointer-events': 'none' }, svg);
      this.host.innerHTML = '';
      this.host.appendChild(svg);
      if (getComputedStyle(this.host).position === 'static') this.host.style.position = 'relative';
    }

    buildEye(parent, e, i) {
      const id = this.id + 'e' + i;
      const defs = this.svg.querySelector('defs');
      const cp = el('clipPath', { id: id + 'c' }, defs);
      el('ellipse', { cx: e.cx, cy: e.cy, rx: e.rx, ry: e.ry }, cp);
      const cp2 = el('clipPath', { id: id + 'c2' }, defs);
      el('ellipse', { cx: e.cx, cy: e.cy, rx: e.rx + 5, ry: e.ry + 5 }, cp2);
      const g = el('g', null, parent);
      const inner = el('g', { 'clip-path': `url(#${id}c)` }, g);
      el('ellipse', { cx: e.cx, cy: e.cy, rx: e.rx + 2, ry: e.ry + 2, fill: `url(#${this.id}sc)` }, inner);
      const iris = el('g', null, inner);
      el('circle', { cx: 0, cy: 0, r: e.ir, fill: `url(#${this.id}ir)` }, iris);
      el('circle', { cx: 0, cy: 0, r: e.ir - 0.6, fill: `url(#${this.id}is)`, stroke: 'rgba(45,18,5,.45)', 'stroke-width': 1.2 }, iris);
      const pupil = el('circle', { cx: 0, cy: 0, r: e.pr, fill: '#140803' }, iris);
      const heart = el('path', { d: 'M0 7 C-14 -2 -10 -14 -3 -12 C-1 -11.5 0 -10 0 -8 C0 -10 1 -11.5 3 -12 C10 -14 14 -2 0 7 Z', fill: '#e8485e', transform: 'scale(0)' }, iris);
      const hl = el('g', null, inner);
      el('circle', { cx: 5, cy: -12, r: 5.6, fill: '#fff' }, hl);
      el('circle', { cx: -8, cy: 8, r: 2.3, fill: '#fff', opacity: 0.85 }, hl);
      el('ellipse', { cx: e.cx, cy: e.cy, rx: e.rx + 2, ry: e.ry + 2, fill: `url(#${this.id}sh)` }, inner);
      const lidShade = el('path', { fill: 'rgba(90,45,20,.22)', filter: `url(#${this.id}soft)` }, inner);
      const lowLid = el('path', { fill: `url(#${this.id}low)` }, inner);
      const lowLine = el('path', { fill: 'none', stroke: 'rgba(120,60,30,.35)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, inner);
      const upLid = el('path', { fill: `url(#${this.id}lid)` }, inner);
      const lash = el('path', { fill: '#24110a', 'clip-path': `url(#${id}c2)` }, g);
      const flick = el('path', { fill: '#24110a' }, g);
      return { e, iris, pupil, heart, hl, upLid, lidShade, lowLid, lowLine, lash, flick };
    }

    buildThought(svg) {
      const g = el('g', { opacity: 0 }, svg);
      const c = (cx, cy, r) => el('circle', { cx, cy, r, fill: '#fff', stroke: '#e7e2d7', 'stroke-width': 2 }, g);
      c(300, 40, 7); c(322, 10, 11);
      el('path', { d: 'M330 -40 c-6 -26 26 -36 38 -20 c10 -18 44 -12 44 10 c22 2 22 34 0 36 c-4 18 -34 20 -42 6 c-12 14 -40 8 -40 -10 c-18 -4 -16 -26 0 -22 z', fill: '#fff', stroke: '#e7e2d7', 'stroke-width': 2 }, g);
      this.dots = [0, 1, 2].map((k) => el('circle', { cx: 352 + k * 18, cy: -24, r: 5, fill: '#1d5c4f' }, g));
      return g;
    }

    /* ---------- entrada ---------- */
    bindInput() {
      if (!this.o.interactive) return;
      this.onMove = (ev) => { this.pointer = { x: ev.clientX, y: ev.clientY }; this.lastPointer = performance.now(); if (this.loops.sleep && performance.now() - this.sleepStart > 900) { this.loop('sleep', false); this.play('surprise'); } };
      window.addEventListener('pointermove', this.onMove, { passive: true });
      this.svg.style.cursor = 'pointer';
      this.svg.addEventListener('click', () => {
        if (this.loops.sleep) { this.loop('sleep', false); return this.play('surprise'); }
        const pick = ['cheer', 'wink', 'love', 'wave', 'dance', 'surprise'];
        this.play(pick[(this.clicks = (this.clicks == null ? -1 : this.clicks) + 1) % pick.length]);
      });
    }

    /* ---------- ações ---------- */
    wait(ms, tok) { return new Promise((res, rej) => setTimeout(() => (tok === this.token ? res() : rej('cancel')), ms)); }
    reset() {
      const p = this.p;
      ['bx', 'by', 'br', 'hr', 'hx', 'hy', 'lidL', 'lidR', 'lowL', 'lowR', 'happy', 'openL', 'openR', 'wl', 'wr', 'heart', 'think', 'restL', 'restR'].forEach((k) => (p[k].t = 0));
      if (!this.talking) p.jaw.t = 1;
      p.bsx.t = 1; p.bsy.t = 1; p.pupil.t = 1; this.flap = 0; this.waveAmp = 0; this.dance = 0;
    }
    stop() { this.token++; this.loops = {}; this.talking = false; this.reset(); }
    pose(name) { // compatibilidade com owl.js
      if (name === 'think') return this.loop('think', true);
      if (name === 'talk') return this.loop('talk', true);
      if (name === 'idle') return this.stop();
      return this.play(name);
    }
    loop(name, on) {
      if (on === false) {
        if (!this.loops[name]) return;
        delete this.loops[name];
        if (name === 'talk') { this.talking = false; this.p.jaw.t = 1; this.p.hy.t = 0; }
        if (name === 'think') { this.p.think.t = 0; return this.play('idea'); }
        if (name === 'sleep') { this.reset(); }
        return;
      }
      this.lastAction = performance.now();
      if (name !== 'talk') { this.token++; this.loops = {}; this.reset(); }
      this.loops[name] = true;
      if (name === 'talk') this.talking = true;
      if (name === 'think') { const p = this.p; p.think.t = 1; p.lidL.t = 0.22; p.lidR.t = 0.22; p.hr.t = -6; p.hx.t = -3; p.jaw.t = 0.3; }
      if (name === 'sleep') { this.sleepStart = performance.now(); const p = this.p; p.hr.t = 7; p.hy.t = 5; p.br.t = 2; p.jaw.t = 0.25; }
    }
    async play(name) {
      this.lastAction = performance.now();
      const tok = ++this.token; this.loops = this.talking ? { talk: true } : {}; this.reset();
      const p = this.p, w = (ms) => this.wait(ms, tok);
      try {
        switch (name) {
          case 'wave': {
            p.openR.t = 1; p.hr.t = 5; p.lowL.t = 0.28; p.lowR.t = 0.28; p.br.t = 2;
            await w(260); this.waveAmp = 1; await w(1700); this.waveAmp = 0; p.openR.t = 0; await w(350); break;
          }
          case 'cheer': {
            p.bsy.t = 0.9; p.bsx.t = 1.07; await w(150);
            p.happy.t = 1; p.openL.t = 1; p.openR.t = 1; this.flap = 1;
            for (let k = 0; k < 2; k++) {
              this.jumpStart(k ? 70 : 95, k ? 430 : 520); p.bsy.t = 1.08; p.bsx.t = 0.95; this.burst('star', 9);
              await w(k ? 300 : 360); p.bsy.t = 0.9; p.bsx.t = 1.08; await w(k ? 130 : 160); p.bsy.t = 1; p.bsx.t = 1;
            }
            await w(420); this.flap = 0; p.openL.t = 0; p.openR.t = 0; await w(300); p.happy.t = 0; await w(300); break;
          }
          case 'wink': {
            p.hr.t = 7; p.hx.t = 4; await w(120); p.lidR.t = 1; p.lowR.t = 0.25; p.lowL.t = 0.18; this.burst('sparkle', 1, { x: 270, y: 70 });
            await w(480); p.lidR.t = 0; p.lowR.t = 0; await w(260); break;
          }
          case 'surprise': {
            p.bsy.t = 1.1; p.bsx.t = 0.94; p.pupil.t = 0.62; p.hy.t = -6; p.jaw.t = 1.3; this.jumpStart(30, 260); this.burst('bang', 1);
            await w(700); p.bsy.t = 1; p.bsx.t = 1; p.pupil.t = 1; p.hy.t = 0; await w(400); break;
          }
          case 'love': {
            p.heart.t = 1; p.lowL.t = 0.2; p.lowR.t = 0.2;
            for (let k = 0; k < 3; k++) { p.hr.t = k % 2 ? -7 : 7; p.br.t = k % 2 ? -2 : 2; this.burst('heart', 2); await w(520); }
            p.heart.t = 0; await w(350); break;
          }
          case 'confused': {
            p.hr.t = 12; p.lidL.t = 0.3; p.jaw.t = 0.35; this.burst('question', 1);
            for (let k = 0; k < 4; k++) { p.gx.t = k % 2 ? 0.9 : -0.9; await w(380); }
            await w(250); break;
          }
          case 'nod': { for (let k = 0; k < 2; k++) { p.hy.t = 8; p.hr.t = 2; await w(190); p.hy.t = -4; p.hr.t = 0; await w(190); } p.lowL.t = 0.25; p.lowR.t = 0.25; await w(400); break; }
          case 'shake': { for (let k = 0; k < 5; k++) { p.hr.t = k % 2 ? 8 : -8; p.hx.t = k % 2 ? 6 : -6; p.gx.t = k % 2 ? 0.5 : -0.5; await w(150); } await w(250); break; }
          case 'dance': {
            p.happy.t = 1; this.dance = 1;
            for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1; p.br.t = 6 * s; p.bx.t = 16 * s; p.hr.t = -5 * s; p.openL.t = s < 0 ? 1 : 0.15; p.openR.t = s > 0 ? 1 : 0.15; this.jumpStart(28, 300); if (k % 2) this.burst('note', 1); await w(330); }
            this.dance = 0; p.openL.t = 0; p.openR.t = 0; await w(250); p.happy.t = 0; await w(250); break;
          }
          case 'idea': {
            p.pupil.t = 0.85; p.hy.t = -6; p.bsy.t = 1.06; p.bsx.t = 0.96; this.burst('bulb', 1); this.jumpStart(36, 300);
            await w(320); p.bsy.t = 1; p.bsx.t = 1; p.lowL.t = 0.25; p.lowR.t = 0.25; p.hy.t = 0; await w(650); break;
          }
          case 'sad': {
            p.hr.t = -5; p.hy.t = 7; p.lidL.t = 0.42; p.lidR.t = 0.42; p.gy.t = 0.6; p.bsy.t = 0.96; p.br.t = -1; p.jaw.t = 0.3;
            await w(1400); break;
          }
        }
      } catch (e) { return; }
      if (tok === this.token) this.reset();
    }
    jumpStart(h, ms) { this.jump = { t0: performance.now(), h, ms }; }
    lookAt(x, y) { this.pointer = { x, y }; this.lastPointer = performance.now(); }

    /* ---------- partículas ---------- */
    burst(kind, n, at) {
      for (let k = 0; k < n; k++) {
        const g = el('g', null, kind === 'star' ? this.fxBack : this.fx); let node;
        const x0 = at ? at.x : 152, y0 = at ? at.y : 60;
        const part = { g, x: x0, y: y0, vx: 0, vy: 0, life: 1.1, age: 0, rot: 0, vr: 0, s: 1, grav: 0 };
        if (kind === 'star') {
          node = el('path', { d: 'M0 -14 L4 -4 L14 -3 L6 4 L9 14 L0 8 L-9 14 L-6 4 L-14 -3 L-4 -4 Z', fill: k % 3 ? '#f4c542' : '#ffd970', stroke: '#e0a92a', 'stroke-width': 1.2 }, g);
          const a = -Math.PI / 2 + (k / (n - 1 || 1) - 0.5) * 2.6; const sp = 340 + Math.random() * 160;
          Object.assign(part, { x: 152, y: 250, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 700, vr: (Math.random() - 0.5) * 8, s: 0.7 + Math.random() * 0.6, life: 1.1 });
        } else if (kind === 'heart') {
          node = el('path', { d: 'M0 9 C-18 -3 -13 -18 -4 -15 C-1.5 -14.5 0 -12.5 0 -10 C0 -12.5 1.5 -14.5 4 -15 C13 -18 18 -3 0 9 Z', fill: '#ef5a6f' }, g);
          Object.assign(part, { x: 152 + (k ? 90 : -80) + Math.random() * 30, y: 40, vx: (Math.random() - 0.5) * 40, vy: -120, life: 1.4, s: 0.9 + Math.random() * 0.5, wob: Math.random() * 6 });
        } else if (kind === 'sparkle') {
          node = el('path', { d: 'M0 -16 C2 -4 4 -2 16 0 C4 2 2 4 0 16 C-2 4 -4 2 -16 0 C-4 -2 -2 -4 0 -16 Z', fill: '#f4c542' }, g);
          Object.assign(part, { vy: -20, life: 0.8, vr: 3 });
        } else if (kind === 'bang' || kind === 'question' || kind === 'note' || kind === 'z') {
          const txt = { bang: '!', question: '?', note: k % 2 ? '♫' : '♪', z: 'z' }[kind];
          el('circle', { r: kind === 'note' || kind === 'z' ? 0 : 24, fill: '#fff', stroke: '#e7e2d7', 'stroke-width': 2 }, g);
          node = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': kind === 'z' ? 30 : 34, 'font-weight': 800, 'font-family': 'Plus Jakarta Sans, system-ui, sans-serif', fill: kind === 'bang' ? '#e8664a' : '#1d5c4f' }, g);
          node.textContent = txt;
          Object.assign(part, { x: kind === 'z' ? 270 : 290, y: kind === 'z' ? 20 : 0, vy: kind === 'note' || kind === 'z' ? -60 : -10, vx: kind === 'z' ? 25 : 0, life: kind === 'z' ? 2 : 1.2, pop: true, wob: kind === 'note' ? 3 : 0 });
          if (kind === 'note') part.x = 152 + (Math.random() > 0.5 ? 120 : -110);
        } else if (kind === 'bulb') {
          el('circle', { r: 30, fill: '#fff6d6', opacity: 0.9 }, g);
          el('path', { d: 'M0 -20 C12 -20 18 -11 18 -3 C18 6 10 10 8 16 L-8 16 C-10 10 -18 6 -18 -3 C-18 -11 -12 -20 0 -20 Z', fill: '#f4c542', stroke: '#c99a1b', 'stroke-width': 2 }, g);
          el('rect', { x: -7, y: 17, width: 14, height: 8, rx: 2, fill: '#8b97a3' }, g);
          ['M-34 -10 L-26 -8', 'M34 -10 L26 -8', 'M0 -40 L0 -30', 'M-24 -32 L-18 -25', 'M24 -32 L18 -25'].forEach((d) => el('path', { d, stroke: '#f4c542', 'stroke-width': 4, 'stroke-linecap': 'round' }, g));
          Object.assign(part, { x: 152, y: -60, vy: -8, life: 1.3, pop: true });
        }
        this.particles.push(part);
      }
    }
    stepParticles(dt) {
      this.particles = this.particles.filter((q) => {
        q.age += dt; const t = q.age / q.life;
        if (t >= 1) { q.g.remove(); return false; }
        q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
        let s = q.s, op = 1;
        if (q.pop) { s = q.s * (t < 0.18 ? smooth(t / 0.18) * 1.15 : 1 + 0.15 * (1 - smooth(Math.min(1, (t - 0.18) / 0.2)))); op = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1; }
        else { op = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1; s = q.s * (t < 0.12 ? t / 0.12 : 1); }
        const wx = q.wob ? Math.sin(q.age * 6) * q.wob * 3 : 0;
        q.g.setAttribute('transform', `translate(${(q.x + wx).toFixed(1)} ${q.y.toFixed(1)}) rotate(${(q.rot * 57.3).toFixed(1)}) scale(${s.toFixed(3)})`);
        q.g.setAttribute('opacity', op.toFixed(3));
        return true;
      });
    }

    /* ---------- quadro a quadro ---------- */
    kick() { if (!this.raf && this.visible) { this.prev = performance.now(); this.raf = requestAnimationFrame(this.loopFrame); } }
    loopFrame(now) {
      this.raf = 0;
      if (this.dead) return;
      const dt = Math.min(0.1, Math.max(0, (now - this.prev) / 1000)); this.prev = now; this.time += dt;
      this.update(dt, now);
      this.render(now);
      if (this.visible) this.raf = requestAnimationFrame(this.loopFrame);
    }
    update(dt, now) {
      const p = this.p, still = reduce();
      // olhar: ponteiro recente > olhadinhas aleatórias
      const pointerFresh = this.pointer && now - this.lastPointer < 2600;
      if (!this.loops.think && !this.loops.sleep && !this.dance) {
        if (pointerFresh) {
          const m = this.svg.getScreenCTM();
          if (m) {
            const hx = m.a * 162 + m.c * 120 + m.e, hy = m.b * 162 + m.d * 120 + m.f;
            const dx = this.pointer.x - hx, dy = this.pointer.y - hy, sc = Math.max(160, Math.abs(m.a) * 320);
            p.gx.t = clamp(dx / sc, -1, 1); p.gy.t = clamp(dy / sc, -1, 1);
            if (!this.busy()) { p.hr.t = p.gx.t * 5; p.hx.t = p.gx.t * 4; p.hy.t = p.gy.t * 3; }
          }
        } else if (!this.busy()) {
          this.nextGlance -= dt;
          if (this.nextGlance <= 0) {
            this.nextGlance = 2 + Math.random() * 3.5;
            const r = Math.random();
            this.glance = r < 0.45 ? { x: 0, y: 0 } : { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 0.9 };
            p.hr.t = this.glance.x * 4 + (Math.random() < 0.25 ? (Math.random() - 0.5) * 10 : 0); p.hx.t = this.glance.x * 3;
          }
          p.gx.t = this.glance.x; p.gy.t = this.glance.y;
        }
      }
      if (this.loops.think) { p.gx.t = -0.75 + Math.sin(this.time * 0.9) * 0.12; p.gy.t = -0.85; }
      if (this.loops.sleep) {
        const s = 0.72 + Math.sin(this.time * 1.2) * 0.16; p.lidL.t = s; p.lidR.t = s; p.gy.t = 0.4;
        this.zT = (this.zT || 0) - dt; if (this.zT <= 0) { this.zT = 1.1; this.burst('z', 1); }
      }
      // piscar
      if (!still) {
        this.nextBlink -= dt;
        if (this.nextBlink <= 0 && this.blinkT < 0 && !this.loops.sleep) { this.blinkT = 0; this.doubleBlink = Math.random() < 0.18; this.nextBlink = 2.2 + Math.random() * 3.6; }
        if (this.blinkT >= 0) { this.blinkT += dt; if (this.blinkT > 0.17) { if (this.doubleBlink) { this.doubleBlink = false; this.blinkT = -0.08; } else this.blinkT = -1; } }
        if (this.blinkT < -0.5) this.blinkT = -1; else if (this.blinkT < 0 && this.blinkT > -0.5) { this.blinkT += dt; if (this.blinkT >= 0) this.blinkT = 0; }
      }
      // falar: abre e fecha o bico em ritmo irregular
      if (this.talking) {
        this.mouthNext -= dt;
        if (this.mouthNext <= 0) { const open = p.jaw.t < 0.7; p.jaw.t = open ? 0.95 + Math.random() * 0.3 : 0.28; this.mouthNext = open ? 0.09 + Math.random() * 0.08 : 0.06 + Math.random() * 0.1; if (!this.busy()) p.hy.t = open ? 1.8 : 0; }
      }
      // auto-soneca após muito tempo parada
      if (this.o.autoSleep && this.o.interactive && !still && !Object.keys(this.loops).length && !this.busy() && now - Math.max(this.lastAction, this.lastPointer) > 25000) this.loop('sleep', true);
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; // passos pequenos: a mola fica estável mesmo com poucos quadros
      for (let i = 0; i < n; i++) for (const k in p) p[k].step(h);
      this.stepParticles(dt);
    }
    busy() { return this.waveAmp || this.flap || this.dance || (this.jump && performance.now() - this.jump.t0 < this.jump.ms); }

    blinkVal() { if (this.blinkT < 0) return 0; const t = this.blinkT / 0.17; return Math.sin(Math.PI * clamp(t, 0, 1)); }

    render(now) {
      const p = this.p, t = this.time, still = reduce();
      const breath = still ? 0 : Math.sin(t * (this.loops.sleep ? 1.3 : 2.1));
      const sway = still ? 0 : Math.sin(t * 0.8) * 0.8;
      let jy = 0;
      if (this.jump) { const u = (now - this.jump.t0) / this.jump.ms; if (u >= 1) this.jump = null; else jy = -this.jump.h * 4 * u * (1 - u); }
      const by = p.by.v + jy, sy = p.bsy.v * (1 + breath * 0.012), sx = p.bsx.v * (1 - breath * 0.006);
      const F = G.feet;
      this.bodyG.setAttribute('transform', `translate(${(F.x + p.bx.v).toFixed(2)} ${(F.y + by).toFixed(2)}) rotate(${(p.br.v + sway).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-F.x} ${-F.y})`);
      const air = clamp(-jy / 120, 0, 1);
      this.shadow.setAttribute('rx', (92 * (1 - air * 0.45) * p.bsx.v).toFixed(1));
      this.shadow.setAttribute('opacity', (1 - air * 0.6).toFixed(2));
      // cabeça
      const N = G.neck, hb = still ? 0 : Math.sin(t * 2.1 - 0.6) * 0.8;
      this.headG.setAttribute('transform', `translate(${(N.x + p.hx.v).toFixed(2)} ${(N.y + p.hy.v + hb).toFixed(2)}) rotate(${p.hr.v.toFixed(2)}) translate(${-N.x} ${-N.y})`);
      // asas
      const W = G.wings, flap = this.flap ? Math.sin(t * 22) * 16 : 0, wave = this.waveAmp ? Math.sin(t * 11) * 16 : 0;
      const dance = this.dance ? Math.sin(t * 9.5) * 12 : 0;
      const wing = (g, w, rot, op) => { g.setAttribute('transform', `translate(${w.ax} ${w.ay}) rotate(${(w.r + rot).toFixed(2)}) scale(${w.s}) translate(${-w.px} ${-w.py})`); g.setAttribute('opacity', op.toFixed(3)); };
      const oL = clamp(p.openL.v, 0, 1.2), oR = clamp(p.openR.v, 0, 1.2);
      const restIdle = still ? 0 : Math.sin(t * 2.1 + 0.4) * 1.5;
      wing(this.wRestL, W.restL, restIdle + oL * 55 + p.restL.v, 1 - smooth(clamp((oL - 0.28) / 0.22, 0, 1)));
      wing(this.wRestR, W.restR, -restIdle - oR * 55 - p.restR.v, 1 - smooth(clamp((oR - 0.28) / 0.22, 0, 1)));
      wing(this.wOpenL, W.openL, -(1 - Math.min(oL, 1)) * 45 - flap - dance + p.wl.v, smooth(clamp((oL - 0.25) / 0.22, 0, 1)));
      wing(this.wOpenR, W.openR, (1 - Math.min(oR, 1)) * 45 + flap + wave + dance + p.wr.v, smooth(clamp((oR - 0.25) / 0.22, 0, 1)));
      // rosto
      const happy = clamp(p.happy.v, 0, 1);
      this.happyImg.setAttribute('opacity', smooth(happy).toFixed(3));
      this.eyesG.setAttribute('opacity', (1 - smooth(clamp(happy * 1.4, 0, 1))).toFixed(3));
      const jaw = clamp(p.jaw.v, 0.18, 1.35);
      if (Math.abs(jaw - 1) < 0.004 || happy > 0.85) this.jawG.setAttribute('display', 'none');
      else { this.jawG.setAttribute('display', 'inline'); this.jawPatch.setAttribute('display', jaw < 1 ? 'inline' : 'none'); const y0 = G.jaw.y0; this.jawImgG.setAttribute('transform', `translate(0 ${y0}) scale(1 ${jaw.toFixed(3)}) translate(0 ${-y0})`); }
      const blink = this.blinkVal();
      this.eyes.forEach((E, i) => {
        const e = E.e, lidBase = i ? p.lidR.v : p.lidL.v;
        const c = clamp(Math.max(lidBase, blink), 0, 1);
        const low = Math.max(clamp(i ? p.lowR.v : p.lowL.v, 0, 1), clamp((c - 0.55) / 0.45, 0, 1) * 0.36);
        const gx = clamp(p.gx.v, -1.2, 1.2), gy = clamp(p.gy.v, -1.2, 1.2);
        const ix = e.ix + gx * 12 - (gx > 0 ? (e.side < 0 ? gx * 6 : 0) : (e.side > 0 ? -gx * 4 : 0)), iy = e.iy + gy * 9;
        const ps = clamp(p.pupil.v, 0.4, 1.4), hs = clamp(p.heart.v, 0, 1.2);
        E.iris.setAttribute('transform', `translate(${ix.toFixed(2)} ${iy.toFixed(2)})`);
        E.pupil.setAttribute('r', (e.pr * ps * (1 - hs * 0.9)).toFixed(2));
        E.heart.setAttribute('transform', `scale(${(hs * 1.55).toFixed(3)})`);
        E.hl.setAttribute('transform', `translate(${(e.ix + gx * 7).toFixed(2)} ${(e.iy + gy * 5).toFixed(2)})`);
        E.hl.setAttribute('opacity', (1 - hs * 0.6).toFixed(2));
        // pálpebra de cima: borda curva (convexa para baixo) que desce do topo (c=0) até a base (c=1)
        const L = e.cx - e.rx - 10, Rr = e.cx + e.rx + 10;
        const m = lerp(e.cy - e.ry, e.cy + e.ry * 0.38, c);          // altura da borda no meio (fechado: um pouco abaixo do centro)
        const h = lerp(e.ry + 6, -8, smooth(clamp(c / 0.6, 0, 1))); // >0 abraça o topo, <0 borda caída
        const yAt = (u, mm) => (1 - u) * (1 - u) * (mm + h) + 2 * u * (1 - u) * (mm - h) + u * u * (mm + h);
        const curve = (mm) => `M${L} ${(mm + h).toFixed(2)} Q${e.cx} ${(mm - h).toFixed(2)} ${Rr} ${(mm + h).toFixed(2)}`;
        if (c < 0.03) { E.upLid.setAttribute('d', ''); E.lidShade.setAttribute('d', ''); }
        else {
          E.upLid.setAttribute('d', `${curve(m)} L${Rr} ${e.cy - e.ry - 60} L${L} ${e.cy - e.ry - 60} Z`);
          E.lidShade.setAttribute('d', `${curve(m + 4)} L${Rr} ${e.cy - e.ry - 60} L${L} ${e.cy - e.ry - 60} Z`);
        }
        // pálpebra de baixo: borda convexa para cima (olhos sorrindo)
        if (low < 0.02) { E.lowLid.setAttribute('d', ''); E.lowLine.setAttribute('d', ''); }
        else {
          const nY = e.cy + e.ry + 2 - (2 * e.ry + 4) * low, k2 = 8;
          const lc = `M${L} ${(nY + k2).toFixed(2)} Q${e.cx} ${(nY - k2).toFixed(2)} ${Rr} ${(nY + k2).toFixed(2)}`;
          E.lowLid.setAttribute('d', `${lc} L${Rr} ${e.cy + e.ry + 40} L${L} ${e.cy + e.ry + 40} Z`);
          E.lowLine.setAttribute('d', lc);
        }
        // cílio: faixa mais grossa no meio e no canto de fora, sobre a borda da pálpebra
        const N = 16, top = [], bot = [];
        for (let j = 0; j <= N; j++) {
          const u = j / N, x = L + (Rr - L) * u, y = yAt(u, m);
          const outer = e.side < 0 ? 1 - u : u, w = 1 + 4.6 * Math.sin(Math.PI * u) * (0.7 + 0.45 * outer);
          bot.push(`${x.toFixed(1)} ${(y + w * 0.35).toFixed(1)}`); top.unshift(`${x.toFixed(1)} ${(y - w * 0.65).toFixed(1)}`);
        }
        E.lash.setAttribute('d', `M${bot.join(' L')} L${top.join(' L')} Z`);
        // pontinha do cílio no canto de fora
        const ox = e.side < 0 ? e.cx - e.rx + 6 : e.cx + e.rx - 6, oy = yAt((ox - L) / (Rr - L), m);
        const dir = e.side;
        E.flick.setAttribute('d', `M${(ox - dir * 2).toFixed(1)} ${(oy + 1).toFixed(1)} q${dir * 8} -2 ${dir * 13} -10 q${-dir * 1} 7 ${-dir * 9} 14 z`);
      });
      // pensamento
      const th = clamp(p.think.v, 0, 1.1);
      this.thinkG.setAttribute('opacity', clamp(th, 0, 1).toFixed(3));
      this.thinkG.setAttribute('transform', `translate(${(1 - th) * -30} ${(1 - th) * 30 + Math.sin(t * 1.6) * 3}) scale(${0.85 + th * 0.15})`);
      if (th > 0.05) this.dots.forEach((d, k) => d.setAttribute('opacity', (0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - k * 0.9))).toFixed(2)));
    }
    destroy() { this.dead = true; this.token++; cancelAnimationFrame(this.raf); if (this.io) this.io.disconnect(); if (this.onMove) window.removeEventListener('pointermove', this.onMove); this.particles.forEach((q) => q.g.remove()); this.particles = []; if (this.host.sofia === this) delete this.host.sofia; }
  }

  const SofiaRig = {
    mount(host, opts) { if (host.sofia) return host.sofia; host.sofia = new Sofia(host, opts); return host.sofia; },
    autoMount(root) { (root || document).querySelectorAll('[data-sofia]').forEach((n) => { const s = SofiaRig.mount(n, { interactive: n.dataset.sofiaInteractive !== 'false' }); const st = n.dataset.sofiaState; if (st) s.pose(st); }); },
    G,
  };
  window.SofiaRig = SofiaRig;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => SofiaRig.autoMount()); else SofiaRig.autoMount();
})();
