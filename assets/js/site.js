/* ProfSimple · motion do site (sem dependências) */
(function () {
  'use strict';
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOVER = window.matchMedia('(hover: hover)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const fmt = (v, dec = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const mobile = () => window.matchMedia('(max-width: 1020px)').matches;
  const OW = () => window.Owl || { talk() {}, pose() {} };

  /* ---------- grade de exemplo (perfil da demonstração: 18 aulas por semana) ---------- */
  const NOME = { MA: '<span class="full">Matemática</span><span class="ab">Mat.</span>', CI: '<span class="full">Ciências</span><span class="ab">Ciên.</span>' };
  const TIMES = ['07:00', '07:50', '08:40', '13:00', '13:50'];
  const a = (c, t, k) => [c, t, k];
  const GRADE = [
    [a('MA', '6º A', 1), a('MA', '6º B', 3), a('MA', '6º A', 1), a('MA', '6º B', 3), a('MA', '6º A', 1)],
    [a('MA', '6º A', 1), a('MA', '6º B', 3), null, a('MA', '6º B', 3), null],
    [a('MA', '6º B', 3), null, a('MA', '6º A', 1), null, null],
    [a('MA', '7º A', 2), a('CI', '7º A', 4), a('MA', '7º A', 2), a('CI', '7º A', 4), a('MA', '7º A', 2)],
    [a('MA', '7º A', 2), null, a('CI', '7º A', 4), null, a('MA', '7º A', 2)],
  ];
  function drawGrid(el, head, base) {
    if (!el) return;
    let h = head ? '<span></span>' + ['seg', 'ter', 'qua', 'qui', 'sex'].map((d) => `<span class="h">${d}</span>`).join('') : '';
    let n = 0;
    TIMES.forEach((t, r) => {
      h += `<span class="t">${t}</span>`;
      GRADE[r].forEach((c) => {
        if (!c) { h += '<span class="cellx"></span>'; return; }
        h += `<span class="cellx f k${c[2]}" style="--d:${(base + n++ * 0.06).toFixed(2)}s">${c[1]}<small>${NOME[c[0]]}</small></span>`;
      });
    });
    el.innerHTML = h;
  }
  drawGrid($('#heroGrid'), false, 0.9);
  drawGrid($('#showGrid'), true, 0.1);

  /* ---------- planejamento anual (códigos e textos reais da BNCC) ---------- */
  const PLAN = [
    ['1º bimestre', '01/02 a 16/04', [['EF06MA01', 'Comparar, ordenar, ler e escrever números naturais…'], ['EF06MA02', 'Reconhecer o sistema de numeração decimal…'], ['EF06MA03', 'Resolver e elaborar problemas que envolvam cálculos…']]],
    ['2º bimestre', '19/04 a 30/06', [['EF06MA07', 'Compreender, comparar e ordenar frações…'], ['EF06MA08', 'Reconhecer que os números racionais positivos…'], ['EF06MA13', 'Resolver e elaborar problemas que envolvam porcentagens…']]],
    ['3º bimestre', '01/07 a 27/09', [['EF06MA16', 'Associar pares ordenados de números a pontos do plano…'], ['EF06MA17', 'Quantificar e estabelecer relações entre o número de vértices…'], ['EF06MA19', 'Identificar características dos triângulos…']]],
    ['4º bimestre', '28/09 a 10/12', [['EF06MA24', 'Resolver e elaborar problemas que envolvam as grandezas…'], ['EF06MA30', 'Calcular a probabilidade de um evento aleatório…'], ['EF06MA33', 'Planejar e coletar dados de pesquisa…']]],
  ];
  const plan = $('#showPlan');
  if (plan) {
    plan.innerHTML = PLAN.map(([t, d, hs], ci) => `<div class="sp-col"><h5>${t}</h5><div class="m">${d}</div>${hs.map(([c, x], i) =>
      `<div class="hb${ci === 0 && i === 2 ? ' mover' : ''}" style="--d:${(0.15 + ci * 0.18 + i * 0.12).toFixed(2)}s"><b>${c}</b>${x}</div>`).join('')}</div>`).join('');
  }

  /* ---------- calendário (feriados nacionais e Carnaval de 2027) ---------- */
  const cal = $('#showCal');
  if (cal) {
    const hol = new Set(['2027-02-08', '2027-02-09', '2027-03-26', '2027-04-21']);
    const p2 = (n) => String(n).padStart(2, '0');
    let n = 0;
    cal.innerHTML = [[1, 'Fevereiro'], [2, 'Março'], [3, 'Abril']].map(([m, nome]) => {
      const first = new Date(2027, m, 1).getDay(), days = new Date(2027, m + 1, 0).getDate();
      let cells = '<i class="x"></i>'.repeat(first);
      for (let d = 1; d <= days; d++) {
        const w = new Date(2027, m, d).getDay();
        let cls = '';
        if (w > 0 && w < 6) { cls = hol.has(`2027-${p2(m + 1)}-${p2(d)}`) ? 'h' : 'l'; n++; }
        cells += `<i class="${cls}" style="--d:${(0.15 + n * 0.018).toFixed(3)}s"></i>`;
      }
      return `<div class="mo"><h5>${nome}</h5><div class="wd"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div><div class="md2">${cells}</div></div>`;
    }).join('');
  }

  /* ---------- marquee ---------- */
  const COMPS = [['Língua Portuguesa', '#e8664a'], ['Matemática', '#1d5c4f'], ['Ciências', '#3d7fd9'], ['História', '#f4c542'], ['Geografia', '#2b7a68'], ['Arte', '#e8664a'], ['Educação Física', '#3d7fd9'], ['Língua Inglesa', '#f4c542'], ['Ensino Religioso', '#2b7a68'], ['Física', '#e8664a'], ['Química', '#3d7fd9'], ['Biologia', '#2b7a68'], ['Sociologia', '#f4c542'], ['Filosofia', '#1d5c4f'], ['Campos de experiência', '#e8664a']];
  const CODES = ['EF06MA07', 'EF67LP08', 'EI03ET01', 'EM13LP01', 'EM13MAT101', 'EF15AR01', 'EF06CI05', 'EF07CI01', 'EF09HI01', 'EF06GE01', 'EF69LP01', 'EM13CNT101', 'EF35LP01', 'EF89EF01', 'EF05GE01'];
  const mq1 = $('#mq1'), mq2 = $('#mq2');
  if (mq1) { const h = COMPS.map(([t, c]) => `<span class="mq-item"><span class="dot" style="--c:${c}"></span>${t}</span>`).join(''); mq1.innerHTML = h + h; }
  if (mq2) { const h = CODES.map((c) => `<span class="mq-item code">${c}</span>`).join(''); mq2.innerHTML = h + h; }

  /* ---------- contadores ---------- */
  function countUp(el, delay = 0) {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    if (RM || Number.isNaN(to)) { el.textContent = fmt(to, dec); return; }
    el.textContent = fmt(0, dec);
    setTimeout(() => {
      let t0 = 0;
      const step = (t) => {
        if (!t0) t0 = t;
        const p = clamp((t - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(to * e, dec);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  }
  const counts = (root) => $$('[data-count]', root).forEach((el) => { if (!el.closest('.screen')) countUp(el, 200); });

  /* ---------- revelar ao rolar ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    counts(e.target);
    io.unobserve(e.target);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal], .final2').forEach((el) => io.observe(el));

  /* ---------- hero: Sofia digitando ---------- */
  const heroOwl = $('#heroOwl'), bubbleTx = $('#heroBubble .tx');
  const LINES = ['Oi! Eu sou a Sofia 🦉', 'Me conta suas turmas que eu monto sua grade.', 'Contei 206 dias letivos no calendário da demo!', 'A BNCC? Já distribuí por bimestre.', 'Bora planejar a primeira semana?'];
  async function typeLoop() {
    if (!bubbleTx) return;
    if (RM) { bubbleTx.textContent = LINES[0]; return; }
    await sleep(1900);
    for (let i = 0; ; i = (i + 1) % LINES.length) {
      const ch = Array.from(LINES[i]);
      OW().talk(heroOwl, true);
      for (let c = 1; c <= ch.length; c++) { bubbleTx.textContent = ch.slice(0, c).join(''); await sleep(32 + Math.random() * 30); }
      OW().talk(heroOwl, false);
      await sleep(2400);
      for (let c = ch.length; c >= 0; c--) { bubbleTx.textContent = ch.slice(0, c).join(''); await sleep(13); }
      await sleep(260);
    }
  }
  typeLoop();
  const heroNum = $('.fc-days .num');
  if (heroNum) countUp(heroNum, 1700);

  function burst(x, y, n = 18) {
    if (RM) return;
    const cols = ['#f4c542', '#e8664a', '#3d7fd9', '#2b7a68'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'spark';
      s.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % 4]}`;
      document.body.appendChild(s);
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.3, d = 70 + Math.random() * 60;
      s.animate([
        { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 30}px)) scale(.5) rotate(${Math.round(Math.random() * 540)}deg)`, opacity: 0 },
      ], { duration: 850 + Math.random() * 350, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
    }
  }
  if (heroOwl) {
    heroOwl.addEventListener('click', () => {
      const hint = $('.owl-hint'); if (hint) hint.remove();
      const r = heroOwl.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * 0.35);
      // a própria Sofia escolhe a reação (comemora, pisca, se apaixona, acena, dança...)
    });
  }

  /* ---------- botões magnéticos e cards com inclinação ---------- */
  if (!RM && HOVER) {
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
    $$('[data-tilt]').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(700px) rotateX(${(-py * 10).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg) translateY(-6px)`;
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
  }

  /* ---------- vitrine com rolagem fixa ---------- */
  const show = $('#produto'), chaps = $$('.chap'), screens = $$('.screen'), devUrl = $('#devUrl');
  const URLS = ['profsimple.app/grade', 'profsimple.app/planejamento', 'profsimple.app/aulas/24-02', 'profsimple.app/calendario'];
  let cur = 0;
  function setChapter(i, force) {
    if (i === cur && !force) return;
    cur = i;
    chaps.forEach((c, k) => c.classList.toggle('on', k === i));
    screens.forEach((s, k) => {
      if (k === i) { s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); } else s.classList.remove('on');
    });
    if (devUrl) devUrl.textContent = URLS[i];
    const num = $('[data-count]', screens[i]); if (num) countUp(num, 500);
  }
  chaps.forEach((c, i) => c.addEventListener('click', () => {
    if (mobile()) { setChapter(i); lastManual = Date.now(); return; }
    const span = show.offsetHeight - window.innerHeight;
    window.scrollTo({ top: show.offsetTop + ((i + 0.15) / 4) * span, behavior: RM ? 'auto' : 'smooth' });
  }));
  let showVisible = false, showSeen = false, lastManual = 0;
  if (show) {
    new IntersectionObserver(([e]) => {
      showVisible = e.isIntersecting;
      if (showVisible && !showSeen) { showSeen = true; setChapter(cur, true); }
    }, { threshold: 0.25 }).observe(show);
    setInterval(() => {
      if (!mobile() || !showVisible || document.hidden || Date.now() - lastManual < 8000) return;
      setChapter((cur + 1) % 4);
    }, 5200);
  }

  /* ---------- rolagem: progresso, cabeçalho, vitrine, caminho e paralaxe ---------- */
  const nav = $('#nav'), bar = $('#readProgress'), steps = $('#steps'), doodles = $$('[data-parallax]');
  let ticking = false, mx = 0, my = 0;
  function frame() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight, H = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = `scaleX(${H > 0 ? (y / H).toFixed(4) : 0})`;
    if (nav) nav.classList.toggle('scrolled', y > 10);
    if (show && !mobile()) {
      const r = show.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const idx = Math.min(3, Math.floor(p * 4));
      if (r.top < vh && r.bottom > 0) setChapter(idx);
      chaps.forEach((c, i) => c.style.setProperty('--p', i < idx ? 1 : i === idx ? clamp(p * 4 - idx).toFixed(3) : 0));
    }
    if (steps) {
      const r = steps.getBoundingClientRect();
      steps.style.setProperty('--sp', clamp((vh * 0.9 - r.top) / (r.height + vh * 0.35)).toFixed(3));
    }
    if (!RM) doodles.forEach((d) => {
      const s = +d.dataset.parallax;
      d.style.transform = `translate(${(mx * s * 22).toFixed(1)}px, ${(-y * s * 0.12 + my * s * 22).toFixed(1)}px)`;
    });
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  window.addEventListener('mousemove', (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; req(); }, { passive: true });
  frame();

  /* ---------- chat do onboarding (trecho real das 15 perguntas) ---------- */
  const chat = $('#chat'), body = $('#chatBody'), stepEl = $('#chatStep'), prog = $('#chatProg'), chatOwl = $('#chatOwl');
  const SCRIPT = [
    { q: 1, bot: 'Oi! Eu sou a Sofia 🦉 Como você quer ser chamada?', me: 'Ana' },
    { q: 5, bot: 'Prazer, Ana! Para qual etapa você dá aula?', opts: ['Ed. Infantil', 'Anos iniciais', 'Anos finais', 'Ensino Médio'], pick: [2], me: 'Fundamental · Anos finais' },
    { q: 6, bot: 'Quais anos ou séries?', opts: ['6º ano', '7º ano', '8º ano', '9º ano'], pick: [0, 1], me: '6º e 7º ano' },
    { q: 7, bot: 'E quais componentes você ensina?', opts: ['Matemática', 'Ciências', 'Língua Portuguesa', 'Geografia'], pick: [0, 1], me: 'Matemática e Ciências' },
    { q: 12, bot: 'Como sua escola divide o ano letivo?', opts: ['Bimestres', 'Trimestres', 'Semestres'], pick: [0], me: 'Bimestres' },
  ];
  const DONE = ['18 aulas por semana em 3 turmas', '206 dias letivos contados', '87 habilidades em 4 bimestres', 'Habilidade sugerida em cada aula'];
  let chatVisible = false;
  const setStep = (n) => { stepEl.textContent = n ? `Pergunta ${n} de 15` : 'Começando…'; prog.style.width = `${(n / 15) * 100}%`; };
  const add = (html, cls) => {
    const d = document.createElement('div'); d.className = cls; d.innerHTML = html; body.appendChild(d);
    while (body.children.length > 10) body.firstElementChild.remove();
    return d;
  };
  const waitVisible = async () => { while (!chatVisible || document.hidden) await sleep(300); };
  const typing = '<span class="typing"><i></i><i></i><i></i></span>';
  async function botSay(text) {
    const t = add(typing, 'msg bot');
    t.style.padding = '0';
    OW().talk(chatOwl, true);
    await sleep(850);
    t.style.padding = ''; t.textContent = text;
    OW().talk(chatOwl, false);
  }
  async function chatLoop() {
    if (!body) return;
    if (RM) {
      SCRIPT.slice(0, 3).forEach((s) => { add(s.bot, 'msg bot'); add(s.me, 'msg me'); });
      setStep(6); return;
    }
    for (;;) {
      body.innerHTML = ''; setStep(0);
      for (const s of SCRIPT) {
        await waitVisible();
        setStep(s.q);
        await botSay(s.bot);
        await sleep(550);
        if (s.opts) {
          const o = add(s.opts.map((x) => `<span>${x}</span>`).join(''), 'opts');
          await sleep(750);
          for (const i of s.pick) { o.children[i].classList.add('pick'); await sleep(420); }
          o.classList.add('done');
          await sleep(300);
        } else await sleep(450);
        add(s.me, 'msg me');
        await sleep(950);
      }
      await waitVisible();
      setStep(15);
      await botSay('Pronto, Ana! Seu ano está montado:');
      OW().pose(chatOwl, 'cheer');
      const g = add(DONE.map((x) => `<div><i>✓</i>${x}</div>`).join(''), 'gen-msg');
      for (const d of Array.from(g.children)) { await sleep(520); d.classList.add('on'); }
      await sleep(3800);
      OW().pose(chatOwl, 'idle');
    }
  }
  if (chat) {
    new IntersectionObserver(([e]) => { chatVisible = e.isIntersecting; }, { threshold: 0.3 }).observe(chat);
    chatLoop();
  }

  /* ---------- preços ---------- */
  const billing = $('#billing');
  if (billing) {
    const btns = $$('button', billing);
    const place = (b) => { billing.style.setProperty('--kw', `${b.offsetWidth}px`); billing.style.setProperty('--kx', `${b.offsetLeft - 5}px`); };
    place(btns[0]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place($('button.on', billing)));
    window.addEventListener('resize', () => place($('button.on', billing)));
    btns.forEach((b) => b.addEventListener('click', () => {
      if (b.classList.contains('on')) return;
      btns.forEach((x) => x.classList.toggle('on', x === b));
      place(b);
      const annual = b.dataset.b === 'a', pp = $('#proPrice'), alt = $('#proAlt');
      pp.classList.add('swap');
      setTimeout(() => {
        pp.textContent = annual ? 'R$ 9,92' : 'R$ 14,90';
        alt.textContent = annual ? 'R$ 119 cobrados uma vez por ano' : 'ou R$ 119/ano (R$ 9,92/mês)';
        pp.classList.remove('swap');
      }, 220);
    }));
  }

  /* ---------- FAQ ---------- */
  $$('.qa button').forEach((b) => b.addEventListener('click', () => {
    const qa = b.parentElement, open = !qa.classList.contains('open');
    $$('.qa.open').forEach((x) => { x.classList.remove('open'); $('button', x).setAttribute('aria-expanded', 'false'); });
    if (open) { qa.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
  }));

  /* ---------- confete do CTA final ---------- */
  const conf = $('#confetti');
  if (conf && !RM) {
    const cols = ['#f4c542', '#e8664a', '#3d7fd9', '#2b7a68', '#ffffff'];
    conf.innerHTML = Array.from({ length: 42 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % 5]};--x:${Math.round(Math.random() * 240 - 120)}px;--r:${Math.round(360 + Math.random() * 540)}deg;--t:${(5 + Math.random() * 5).toFixed(2)}s;--dl:${(Math.random() * 6).toFixed(2)}s${i % 3 === 0 ? ';border-radius:50%;width:8px;height:8px' : ''}"></i>`).join('');
  }
  const finalOwl = $('.final-owl');
  if (finalOwl) finalOwl.addEventListener('click', () => { const r = finalOwl.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.4, 24); });
})();

/* "Falar com a gente": usa o WhatsApp ou o e-mail de suporte de assets/js/config.js, quando preenchidos.
   Sem contato configurado, os links continuam levando às Dúvidas. */
(function () {
  const c = (window.PS_CONFIG && window.PS_CONFIG.contato) || {};
  const wa = String(c.whatsapp || '').replace(/\D/g, '');
  const href = wa ? `https://wa.me/${wa}` : (c.email ? `mailto:${c.email}` : '');
  if (!href) return;
  document.querySelectorAll('[data-contato]').forEach((a) => {
    a.href = href;
    if (wa) { a.target = '_blank'; a.rel = 'noopener'; }
  });
})();

/* Termos, Privacidade e Reembolso: os links só aparecem quando as páginas estão no ar (PS_CONFIG.legal.publicado) */
(function () {
  const l = (window.PS_CONFIG && window.PS_CONFIG.legal) || {};
  if (!l.publicado) document.querySelectorAll('[data-legal]').forEach((a) => a.remove());
})();

/* métricas sem cookies (assets/js/metricas.js): visita, com a origem do link (utm_source), e cliques para o app */
(function () {
  const M = window.PS_METRICAS; if (!M) return;
  M.track('site_visita', new URLSearchParams(location.search).get('utm_source') || '');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="app.html#/"]'); if (!a) return;
    const r = a.getAttribute('href').slice('app.html#/'.length);
    if (r === 'comecar' || r === 'onboarding') M.track('site_comecar'); else if (r === 'demo') M.track('site_demo'); else if (r === 'assinar') M.track('site_assinar');
  });
})();
