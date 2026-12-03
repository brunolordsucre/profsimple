/* Sofia, a coruja professora do ProfSimple · SVG animado, sem dependências.
   Uso: <div data-owl data-owl-pose="wave"></div>  (poses: idle, wave, cheer, think, talk)
   API: Owl.mount(el, {pose}), Owl.pose(el, 'cheer'), Owl.talk(el, true|false) */
(function () {
  'use strict';
  const C = {
    body: '#1d5c4f', dark: '#154338', face: '#e6f3ee', belly: '#fdf3d4', scallop: '#ecd590',
    beak: '#f2a33a', foot: '#f2a33a', ink: '#142231', cheek: '#f6ad97', bow: '#e8664a', giz: '#f4c542',
  };
  const scallops = () => {
    const rows = [[168, [98, 114, 130, 146]], [184, [90, 106, 122, 138, 154]], [200, [94, 110, 126, 142]], [215, [106, 122, 138]]];
    return rows.map(([y, xs]) => xs.map((x) => `M${x - 7} ${y} q7 7 14 0`).join(' ')).join(' ');
  };
  const svg = () => `
<svg class="owl" viewBox="0 0 240 262" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sofia, a coruja professora">
  <ellipse class="owl-shadow" cx="120" cy="252" rx="58" ry="7" fill="rgba(20,34,49,.13)"/>
  <g class="owl-float">
    <g class="owl-feet" fill="${C.foot}">
      <ellipse cx="92" cy="240" rx="5" ry="7"/><ellipse cx="101" cy="242" rx="5" ry="7"/><ellipse cx="110" cy="240" rx="5" ry="7"/>
      <ellipse cx="130" cy="240" rx="5" ry="7"/><ellipse cx="139" cy="242" rx="5" ry="7"/><ellipse cx="148" cy="240" rx="5" ry="7"/>
    </g>
    <g class="owl-tufts" fill="${C.dark}">
      <path class="owl-tuft-l" d="M66 72 C57 52 55 34 60 17 C75 30 89 45 97 58 Z"/>
      <path class="owl-tuft-r" d="M174 72 C183 52 185 34 180 17 C165 30 151 45 143 58 Z"/>
    </g>
    <g class="owl-wing-l"><path d="M50 122 C18 142 17 194 53 216 C61 190 66 155 50 122 Z" fill="${C.dark}"/>
      <path d="M44 150 C38 162 38 176 42 188 M52 156 C48 168 48 182 51 194" stroke="#11372e" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <path class="owl-body" d="M120 34 C178 34 204 86 204 146 C204 206 168 239 120 239 C72 239 36 206 36 146 C36 86 62 34 120 34 Z" fill="${C.body}"/>
    <path d="M120 128 C160 128 178 158 178 189 C178 219 152 233 120 233 C88 233 62 219 62 189 C62 158 80 128 120 128 Z" fill="${C.belly}"/>
    <path d="${scallops()}" stroke="${C.scallop}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="owl-head">
      <path d="M120 76 C104 56 60 58 58 97 C56 131 90 141 120 127 C150 141 184 131 182 97 C180 58 136 56 120 76 Z" fill="${C.face}"/>
      <ellipse class="owl-cheek" cx="72" cy="127" rx="9" ry="5.5" fill="${C.cheek}" opacity=".55"/>
      <ellipse class="owl-cheek" cx="168" cy="127" rx="9" ry="5.5" fill="${C.cheek}" opacity=".55"/>
      <g class="owl-eyes">
        <circle cx="92" cy="98" r="21" fill="#fff"/><circle cx="148" cy="98" r="21" fill="#fff"/>
        <g class="owl-pupils">
          <circle cx="92" cy="99" r="10.5" fill="${C.ink}"/><circle cx="148" cy="99" r="10.5" fill="${C.ink}"/>
          <circle cx="96" cy="95" r="3.6" fill="#fff"/><circle cx="152" cy="95" r="3.6" fill="#fff"/>
          <circle cx="89" cy="103" r="1.6" fill="#fff"/><circle cx="145" cy="103" r="1.6" fill="#fff"/>
        </g>
        <ellipse class="owl-lid" cx="92" cy="98" rx="22.5" ry="22.5" fill="${C.face}"/>
        <ellipse class="owl-lid" cx="148" cy="98" rx="22.5" ry="22.5" fill="${C.face}"/>
      </g>
      <g class="owl-glasses" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round">
        <circle cx="92" cy="98" r="26" fill="rgba(255,255,255,.06)"/><circle cx="148" cy="98" r="26" fill="rgba(255,255,255,.06)"/>
        <path d="M117 96 Q120 91 123 96"/><path d="M66 94 L55 88"/><path d="M174 94 L185 88"/>
      </g>
      <g class="owl-beak">
        <path d="M120 114 C112 114 107 120 111 126 L120 139 L129 126 C133 120 128 114 120 114 Z" fill="${C.beak}"/>
        <path d="M114 119 C116 116 120 116 122 117" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <g class="owl-bow"><path d="M120 147 L103 138 L103 156 Z" fill="${C.bow}"/><path d="M120 147 L137 138 L137 156 Z" fill="${C.bow}"/><circle cx="120" cy="147" r="5" fill="#c94f36"/></g>
    <g class="owl-wing-r">
      <g class="owl-pencil" transform="translate(205 168) rotate(28)">
        <rect x="-4.5" y="-10" width="9" height="7" rx="1.5" fill="${C.bow}"/><rect x="-4.5" y="-4" width="9" height="4" fill="#b9c2c9"/>
        <rect x="-4.5" y="0" width="9" height="42" fill="${C.giz}"/><rect x="-1.2" y="0" width="2.4" height="42" fill="#e3b22f"/>
        <path d="M-4.5 42 L4.5 42 L0 54 Z" fill="#f5d9b0"/><path d="M-1.6 50 L1.6 50 L0 54 Z" fill="${C.ink}"/>
      </g>
      <path d="M190 122 C222 142 223 194 187 216 C179 190 174 155 190 122 Z" fill="${C.dark}"/>
      <path d="M196 150 C202 162 202 176 198 188 M188 156 C192 168 192 182 189 194" stroke="#11372e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;

  const css = `
.owl{width:100%;height:auto;overflow:visible;display:block}
.owl *{transform-box:fill-box}
.owl-float{animation:owlFloat 4.2s ease-in-out infinite;transform-origin:50% 100%}
.owl-shadow{animation:owlShadow 4.2s ease-in-out infinite;transform-origin:center}
.owl-lid{transform-origin:50% 0;transform:scaleY(0);animation:owlBlink 5.2s infinite}
.owl-head,.owl-tufts{transform-origin:50% 100%;animation:owlTilt 9s ease-in-out infinite}
.owl-tuft-l{transform-origin:100% 100%;animation:owlTuftL 6s ease-in-out infinite}
.owl-tuft-r{transform-origin:0 100%;animation:owlTuftR 6s ease-in-out infinite}
.owl-wing-r{transform-origin:10% 6%;transition:transform .4s cubic-bezier(.3,1.6,.5,1)}
.owl-wing-l{transform-origin:90% 6%;transition:transform .4s cubic-bezier(.3,1.6,.5,1)}
.owl-pupils{transition:transform .12s ease-out}
.owl-beak{transform-origin:50% 0}
.owl.is-wave .owl-wing-r{animation:owlWave 1.6s ease-in-out infinite}
.owl.is-cheer .owl-wing-r{animation:owlCheerR .7s ease-in-out infinite alternate}
.owl.is-cheer .owl-wing-l{animation:owlCheerL .7s ease-in-out infinite alternate}
.owl.is-cheer .owl-float{animation:owlHop .7s cubic-bezier(.3,0,.4,1) infinite alternate}
.owl.is-think .owl-head,.owl.is-think .owl-tufts{animation:none;transform:rotate(-8deg)}
.owl.is-think .owl-wing-r{transform:rotate(-22deg)}
.owl.is-think .owl-pupils{transform:translate(-3px,-4px)!important}
.owl.is-talk .owl-beak{animation:owlTalk .32s ease-in-out infinite alternate}
.owl:hover .owl-float{animation-duration:1.6s}
@keyframes owlFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes owlShadow{0%,100%{transform:scaleX(1);opacity:1}50%{transform:scaleX(.86);opacity:.7}}
@keyframes owlBlink{0%,92%,100%{transform:scaleY(0)}95%{transform:scaleY(1)}}
@keyframes owlTilt{0%,70%,100%{transform:rotate(0)}76%{transform:rotate(-6deg)}84%{transform:rotate(5deg)}90%{transform:rotate(0)}}
@keyframes owlTuftL{0%,100%{transform:rotate(0)}50%{transform:rotate(-6deg)}}
@keyframes owlTuftR{0%,100%{transform:rotate(0)}50%{transform:rotate(6deg)}}
@keyframes owlWave{0%,100%{transform:rotate(-8deg)}20%{transform:rotate(-62deg)}35%{transform:rotate(-44deg)}50%{transform:rotate(-66deg)}65%{transform:rotate(-46deg)}80%{transform:rotate(-8deg)}}
@keyframes owlCheerR{from{transform:rotate(-40deg)}to{transform:rotate(-78deg)}}
@keyframes owlCheerL{from{transform:rotate(40deg)}to{transform:rotate(78deg)}}
@keyframes owlHop{from{transform:translateY(0)}to{transform:translateY(-14px)}}
@keyframes owlTalk{from{transform:scaleY(1)}to{transform:scaleY(.82)}}
@media (prefers-reduced-motion:reduce){.owl *,.owl{animation:none!important;transition:none!important}}`;

  const mounted = new Set();
  function injectCSS() {
    if (document.getElementById('owl-css')) return;
    const s = document.createElement('style'); s.id = 'owl-css'; s.textContent = css; document.head.appendChild(s);
  }
  function mount(el, opts = {}) {
    injectCSS();
    el.innerHTML = svg();
    const pose = opts.pose || el.dataset.owlPose || 'idle';
    setPose(el, pose);
    mounted.add(el);
    return el;
  }
  function setPose(el, pose) {
    const s = el.querySelector('.owl'); if (!s) return;
    ['wave', 'cheer', 'think', 'talk'].forEach((p) => s.classList.toggle('is-' + p, pose.split(' ').includes(p)));
  }
  function talk(el, on) { const s = el.querySelector('.owl'); if (s) s.classList.toggle('is-talk', !!on); }

  /* olhos seguem o cursor */
  let mx = -1, my = -1, raf = 0;
  function track() {
    raf = 0;
    mounted.forEach((el) => {
      if (!el.isConnected) { mounted.delete(el); return; }
      const p = el.querySelector('.owl-pupils'); if (!p) return;
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const s = r.width / 240, cx = r.left + 120 * s, cy = r.top + 98 * s;
      const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 300) * 5.5;
      p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`;
    });
  }
  window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(track); }, { passive: true });

  function autoMount(root = document) { root.querySelectorAll('[data-owl]:not([data-owl-ready])').forEach((el) => { el.dataset.owlReady = '1'; mount(el); }); }
  window.Owl = { svg, mount, pose: setPose, talk, autoMount };
  if (document.readyState !== 'loading') autoMount(); else document.addEventListener('DOMContentLoaded', () => autoMount());
  if ('MutationObserver' in window) {
    let pend = 0;
    new MutationObserver(() => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; autoMount(); }); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
})();
