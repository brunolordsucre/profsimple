/* Sofia, a coruja professora do ProfSimple.
   Ponte entre as marcações antigas (data-owl) e a Sofia animada (sofia-rig.js, carregado antes deste arquivo).
   Uso: <div data-owl data-owl-pose="wave" data-owl-view="body|head|logo"></div>
        data-owl-pose: idle; reações (wave, cheer, wink, love, nod...) tocam quando ela aparece na tela; think, talk, sleep ficam ligados
        data-owl-delay: espera em ms antes da primeira reação (ex.: depois de uma animação de entrada)
        data-owl-interactive="false": não segue o mouse nem reage ao clique
   API: Owl.mount(el, {pose, view}), Owl.pose(el, 'cheer'), Owl.talk(el, true|false), Owl.autoMount(root), Owl.rig(el) */
(function () {
  'use strict';
  const script = document.currentScript;
  const ROOT = script ? script.src.replace(/js\/owl\.js.*$/, '') : 'assets/';
  const HEAD = ROOT + 'img/sofia-3d/head.png?v=1';
  const mounted = new Set();

  const rigOf = (el) => (el && el.sofia) || null;
  const viewOf = (el, opts) => opts.view || el.dataset.owlView || (el.classList.contains('logo-owl') ? 'logo' : 'body');

  // reações que tocam uma vez: esperam a Sofia estar visível e repetem quando ela volta para a tela
  const LOOPS = ['think', 'talk', 'sleep'];
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function playWhenSeen(el, name) {
    if (reduce()) return;
    const delay = Number(el.dataset.owlDelay || 350);
    let last = -Infinity, first = true;
    if (!('IntersectionObserver' in window)) return setTimeout(() => rigOf(el) && rigOf(el).play(name), delay);
    const io = new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (!el.isConnected || !rigOf(el)) return io.disconnect();
      if (!e.isIntersecting || performance.now() - last < 9000) return;
      last = performance.now();
      setTimeout(() => { const r = rigOf(el); if (r) r.play(name); }, first ? delay : 250);
      first = false;
    }, { threshold: 0.6 });
    io.observe(el);
    el._owlIO = io;
  }

  function mount(el, opts = {}) {
    const view = viewOf(el, opts);
    el.dataset.owlReady = '1';
    if (view === 'logo' || !window.SofiaRig) {
      el.innerHTML = `<img src="${HEAD}" alt="" draggable="false" style="width:100%;height:auto;display:block">`;
      return el;
    }
    const rig = SofiaRig.mount(el, {
      view,
      interactive: el.dataset.owlInteractive !== 'false',
      autoSleep: el.dataset.owlSleep === 'true',
      cloud: el.dataset.owlCloud !== 'false',
    });
    mounted.add(el);
    const pose = opts.pose || el.dataset.owlPose || 'idle';
    if (LOOPS.includes(pose)) rig.loop(pose, true);
    else if (pose !== 'idle') playWhenSeen(el, pose);
    return el;
  }

  function setPose(el, pose) {
    const r = rigOf(el); if (!r) return;
    if (pose === 'idle') { if (r.loops.think) r.loop('think', false); else if (!r.loops.talk) r.stop(); return; }
    if (LOOPS.includes(pose)) r.loop(pose, true); else r.play(pose);
  }
  function talk(el, on) { const r = rigOf(el); if (r) r.loop('talk', !!on); }

  function cleanup() {
    mounted.forEach((el) => {
      if (el.isConnected) return;
      const r = rigOf(el); if (r) r.destroy();
      if (el._owlIO) el._owlIO.disconnect();
      delete el.dataset.owlReady;
      mounted.delete(el);
    });
  }
  function autoMount(root = document) { root.querySelectorAll('[data-owl]:not([data-owl-ready])').forEach((el) => mount(el)); }

  window.Owl = { mount, pose: setPose, talk, autoMount, rig: rigOf };
  if (document.readyState !== 'loading') autoMount(); else document.addEventListener('DOMContentLoaded', () => autoMount());
  if ('MutationObserver' in window) {
    let pend = 0;
    new MutationObserver(() => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; cleanup(); autoMount(); }); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
})();
