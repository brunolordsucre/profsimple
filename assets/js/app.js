/* ProfSimple · app: rotas, telas e ações */
'use strict';
(function () {
  const esc = PS.esc, D = PS.d;
  const I = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
  PS.ICON = {
    logo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
    home: I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'),
    grid: I('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M9 4v17M15 4v17"/>'),
    layers: I('<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>'),
    book: I('<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4V4z"/><path d="M8 8h6M8 12h6"/>'),
    search: I('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    cal: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    left: I('<path d="m15 18-6-6 6-6"/>', 'width="16" height="16"'),
    right: I('<path d="m9 18 6-6-6-6"/>', 'width="16" height="16"'),
    x: I('<path d="M18 6 6 18M6 6l12 12"/>', 'width="16" height="16"'),
  };

  PS.ui = { planAtrib: null, week: null, drawer: null, modal: null, bncc: null };
  const root = () => document.getElementById('root');
  PS.toast = (msg) => {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  };
  const focusDate = () => {
    const p = PS.state.profile, t = D.today();
    if (t < p.inicio) return p.inicio; if (t > p.fim) return p.fim; return t;
  };
  const isBeginner = () => ['comecando', 'menos1'].includes(PS.state.profile.experiencia);

  /* ---------- roteamento ---------- */
  PS.route = () => {
    if (!PS.B) return;
    const hash = location.hash.replace(/^#\/?/, '');
    if (hash === 'demo') { PS.buildFromProfile(PS.demoProfile()); PS.state.flags = {}; PS.save(); PS.generating(PS.state); history.replaceState(null, '', '#/gerando'); return; }
    const st = PS.load();
    if (!st || hash === 'onboarding') { PS.startOnboarding(); return; }
    PS.render();
  };
  window.addEventListener('hashchange', () => { PS.ui.drawer = null; PS.ui.modal = null; PS.route(); });

  const NAV = [
    ['inicio', 'Início', 'home'], ['grade', 'Grade horária', 'grid'], ['planejamento', 'Planejamento', 'layers'],
    ['aulas', 'Aulas', 'book'], ['calendario', 'Calendário', 'cal'], ['bncc', 'BNCC', 'search'], ['perfil', 'Perfil', 'user'],
  ];
  PS.render = () => {
    const page = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
    const view = VIEWS[page] || VIEWS.inicio;
    const st = PS.state, p = st.profile;
    if (page === 'grade') st.flags.gradeVista = true;
    if (page === 'planejamento') st.flags.planVisto = true;
    if (page === 'bncc') st.flags.bnccVisto = true;
    if (page === 'calendario') st.flags.calVisto = true;
    PS.save();
    root().innerHTML = `<div class="shell">
      <aside class="side">
        <a class="logo" href="index.html"><span class="logo-owl" data-owl aria-hidden="true"></span><span>Prof<b>Simple</b></span></a>
        ${NAV.map(([id, nome, ic], i) => `${i === 6 ? '<div class="nav-sep"></div>' : ''}<a class="nav-a ${page === id || (!VIEWS[page] && id === 'inicio') ? 'on' : ''}" href="#/${id}">${PS.ICON[ic]}${nome}</a>`).join('')}
        <div class="side-foot"><strong>Prof. ${esc(p.nome || '')}</strong><span class="muted">Ano letivo ${PS.year(st)} · ${p.uf || ''}</span>${p.demo ? '<div style="margin-top:8px"><span class="demo-pill">Modo demonstração</span></div>' : ''}</div>
      </aside>
      <main class="main">${view()}</main></div>
      ${PS.ui.drawer ? drawer() : ''}${PS.ui.modal ? modal() : ''}`;
  };

  /* ---------- helpers de UI ---------- */
  const statusBadge = (s) => `<span class="badge ${PS.STATUS[s][1]}">${PS.STATUS[s][0]}</span>`;
  const lessonCodes = (L) => { const a = PS.lessonData(L); return a && a.habs && a.habs.length ? a.habs : PS.suggest(L); };
  const lessonTitle = (L) => {
    const a = PS.lessonData(L);
    if (a && a.tema) return a.tema;
    const c = lessonCodes(L)[0]; const it = c && PS.B.byCode[c];
    return it ? `${it.c} · ${it.o[0] || it.u}` : 'Sem habilidade planejada';
  };
  const periodLabel = (i) => PS.compute().periods[i]?.nome || '';

  /* ---------- Início ---------- */
  const TIPS = [
    'Planeje a semana, não só a aula. Olhe as próximas aulas de cada turma juntas: fica mais fácil dar sequência.',
    'Combine as regras da turma na primeira semana e retome sempre. Combinados claros poupam tempo de aula.',
    'Termine cada aula com uma pergunta de saída. Em 2 minutos você descobre quem aprendeu e quem precisa de retomada.',
    'Turmas do mesmo ano podem usar o mesmo plano, com ajustes. Use “Copiar para outra turma” no plano de aula.',
    'Depois de cada aula, anote em uma linha o que funcionou. No ano que vem, seu planejamento já começa pronto.',
  ];
  function viewInicio() {
    const st = PS.state, p = st.profile, C = PS.compute();
    const fd = focusDate(), today = D.today();
    const total = C.lessons.length;
    const ready = C.lessons.filter((L) => ['ready', 'done'].includes(PS.lessonStatus(L))).length;
    const done = C.lessons.filter((L) => PS.lessonStatus(L) === 'done').length;
    let planned = 0, worked = 0;
    st.atribs.forEach((a) => { planned += PS.planFor(a.id).periodos.flat().length; worked += PS.workedCodes(a.id).size; });
    const perWeek = Object.keys(st.grade).length;
    const startsIn = D.diff(today, p.inicio);
    const sub = startsIn > 0 ? `Seu ano letivo começa em <b>${startsIn} dias</b> (${D.fmtY(p.inicio)}). Ótimo momento para deixar tudo pronto.` : `Hoje é ${D.fmtDay(today)} · ${periodLabel(C.info[fd]?.p ?? 0)}.`;
    const next = C.lessons.filter((L) => L.date >= fd).slice(0, 7);
    const firstWeek = C.lessons.filter((L) => L.date < D.add(D.weekStart(C.days[0] || p.inicio), 7));
    const map = { anual: 'plan', grade: 'grade', aula: 'semana', bncc: 'bncc', docs: 'docs', tempo: 'semana' };
    const all = {
      grade: ['Confira sua grade horária', 'Ajuste os horários com um clique', '#/grade', !!st.flags.gradeVista],
      plan: [`Revise o planejamento do 1º ${PS.DIVISOES[p.divisao].nome}`, 'As habilidades já estão distribuídas', '#/planejamento', !!st.flags.planVisto],
      semana: ['Planeje a primeira semana de aulas', `${firstWeek.filter((L) => PS.lessonStatus(L) !== 'none').length} de ${firstWeek.length} aulas com plano`, '#/aulas', firstWeek.length > 0 && firstWeek.every((L) => PS.lessonStatus(L) !== 'none')],
      cal: ['Adicione feriados e eventos da sua rede', 'Conselhos de classe, reuniões, feriados locais', '#/calendario', !!st.flags.calVisto],
      bncc: ['Conheça as habilidades dos seus anos', 'Busque por código, tema ou palavra', '#/bncc', !!st.flags.bnccVisto],
      docs: ['Exporte o planejamento para a coordenação', 'PDF pronto para entregar', '#/planejamento', !!st.flags.exportou],
    };
    const order = [...new Set([...p.desafios.map((d) => map[d]), 'grade', 'plan', 'semana', 'cal', 'bncc', ...(p.entrega !== 'nao' ? ['docs'] : [])])].filter((k) => all[k]);
    const tip = TIPS[new Date().getDate() % TIPS.length];
    return `<div class="page-head"><div><h1>Olá, ${esc(p.nome)}!</h1><p>${sub}</p></div>
      <div class="page-actions"><a class="btn btn-primary" href="#/aulas">Planejar aulas</a></div></div>
      <div class="grid-4">
        <div class="card stat"><div class="stat-l">Aulas no ano</div><div class="stat-v">${total} <small>· ${perWeek}/semana</small></div><div class="bar"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></div><div class="muted" style="font-size:12.5px;margin-top:6px">${done} dadas até agora</div></div>
        <div class="card stat"><div class="stat-l">Aulas com plano pronto</div><div class="stat-v">${ready} <small>de ${total}</small></div><div class="bar giz"><i style="width:${total ? Math.round((ready / total) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">Habilidades da BNCC trabalhadas</div><div class="stat-v">${worked} <small>de ${planned}</small></div><div class="bar coral"><i style="width:${planned ? Math.round((worked / planned) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">Dias letivos previstos</div><div class="stat-v">${C.days.length} <small>/ 200 da LDB</small></div><div class="bar"><i style="width:${Math.min(100, Math.round((C.days.length / 200) * 100))}%"></i></div></div>
      </div>
      <div class="grid-2 mt">
        <div class="card card-pad"><div class="card-head"><div><h3>Próximas aulas</h3><div class="muted" style="font-size:13px">Cada aula já tem uma habilidade sugerida pelo seu planejamento</div></div><a class="btn btn-ghost btn-sm" href="#/aulas">Ver semana</a></div>
          ${next.length ? next.map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a); return `<div class="lesson-row" data-act="open-lesson" data-id="${L.id}">
            <div class="lr-time"><b>${D.fmtDay(L.date)}</b>${L.time.split('–')[0]}</div>
            <div><div class="lr-t"><span class="swatch" style="background:${c.bar};margin-right:6px"></span>${esc(PS.atribLabel(a))}</div><div class="lr-d">${esc(lessonTitle(L))}</div></div>
            ${statusBadge(PS.lessonStatus(L))}</div>`; }).join('') : '<p class="muted">Nenhuma aula encontrada. Confira sua grade e o calendário.</p>'}
        </div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card card-pad"><h3>Seus primeiros passos</h3><div class="muted" style="font-size:13px;margin-bottom:10px">Na ordem do que mais te preocupa</div>
            <div class="check-list">${order.map((k) => { const [t, d, href, ok] = all[k]; return `<a class="check-item ${ok ? 'done' : ''}" href="${href}"><span class="ci"></span><span><div class="ct">${t}</div><div class="cd">${d}</div></span></a>`; }).join('')}</div></div>
          ${isBeginner() ? `<div class="tip tip-sofia"><div class="tip-owl" data-owl data-owl-view="head" data-owl-pose="wink" data-owl-delay="700"></div><div><h4>Dica da Sofia</h4><p>${tip}</p></div></div>` : ''}
        </div>
      </div>`;
  }

  /* ---------- Grade ---------- */
  function viewGrade() {
    const st = PS.state, p = st.profile;
    const turnos = Object.keys(PS.TURNOS).filter((t) => p.turnos.includes(t) || st.turmas.some((x) => x.turno === t));
    const days = [...p.dias].sort();
    const unplaced = Object.entries(st.unplaced || {}).filter(([id, n]) => n > 0 && PS.atrib(id));
    return `<div class="page-head"><div><h1>Grade horária</h1><p>${Object.keys(st.grade).length} aulas por semana. Clique em um horário para trocar a turma ou deixar vago.</p></div>
      <div class="page-actions"><button class="btn btn-ghost" data-act="auto-grade">Reorganizar automaticamente</button><button class="btn btn-light" data-act="print-grade">Imprimir</button></div></div>
      <div class="card card-pad"><div class="legend">${st.atribs.map((a) => { const c = PS.color(a), n = PS.gradeCount(st, a.id); return `<span class="legend-i"><span class="swatch" style="background:${c.bar}"></span>${esc(PS.atribLabel(a))} <span class="muted">${n}/${a.aulas}</span>${n < a.aulas ? ' ⚠️' : ''}</span>`; }).join('')}</div>
      ${unplaced.length ? `<div class="callout">⚠️ <span>${unplaced.map(([id, n]) => `${esc(PS.atribLabel(PS.atrib(id)))}: faltam ${n} aula(s)`).join(' · ')}. Adicione manualmente em um horário vago ou revise as aulas por semana no Perfil.</span></div>` : ''}</div>
      ${turnos.map((tu) => {
        const times = PS.slotTimes(tu, p.duracao), cfg = PS.TURNOS[tu];
        return `<div class="card card-pad mt"><div class="turno-title">${cfg.nome} <span class="muted" style="font-weight:600;font-size:13px">· aulas de ${p.duracao} min · intervalo de ${PS.INTERVALO} min</span></div>
        <div class="grade-wrap"><table class="grade"><thead><tr><th></th>${days.map((d) => `<th>${PS.DOW_LONG[d]}</th>`).join('')}</tr></thead><tbody>
        ${times.map((tm, i) => `<tr><td class="time">${tm}</td>${days.map((d) => {
          const key = PS.slotKey(d, tu, i), a = PS.atrib(st.grade[key]);
          if (!a) return `<td><div class="cell" data-act="cell" data-key="${key}"><div class="plus">+</div></div></td>`;
          const c = PS.color(a), t = PS.turma(a.turmaId);
          return `<td><div class="cell filled" style="background:${c.bg};color:${c.fg}" data-act="cell" data-key="${key}"><div class="c1">${esc(t.nome)}</div><div class="c2">${esc(PS.compNome(a.comp))}</div></div></td>`;
        }).join('')}</tr>${i + 1 === cfg.intervaloApos && i + 1 < cfg.n ? `<tr class="break"><td></td><td colspan="${days.length}"><div class="brk">Intervalo</div></td></tr>` : ''}`).join('')}
        </tbody></table></div></div>`;
      }).join('')}`;
  }

  /* ---------- Planejamento ---------- */
  function viewPlanejamento() {
    const st = PS.state, C = PS.compute();
    if (!st.atribs.length) return `<div class="page-head"><div><h1>Planejamento anual</h1><p>Você ainda não tem turmas com aulas. Ajuste no Perfil.</p></div></div>`;
    if (!PS.atrib(PS.ui.planAtrib)) PS.ui.planAtrib = st.atribs[0].id;
    const a = PS.atrib(PS.ui.planAtrib), t = PS.turma(a.turmaId), pl = PS.planFor(a.id);
    const worked = PS.workedCodes(a.id);
    const lessons = C.byAtrib[a.id] || [];
    const nH = pl.periodos.flat().length;
    const siblings = st.atribs.filter((x) => x.id !== a.id && x.comp === a.comp && PS.turma(x.turmaId).anoKey === t.anoKey);
    return `<div class="page-head"><div><h1>Planejamento anual ${PS.year(st)}</h1><p>Habilidades da BNCC distribuídas por ${PS.DIVISOES[st.profile.divisao].nome}, proporcional às aulas de cada período. Mova, remova ou adicione.</p></div>
      <div class="page-actions"><button class="btn btn-ghost" data-act="redistribute">Redistribuir</button><button class="btn btn-light" data-act="print-all">Exportar todas as turmas</button><button class="btn btn-primary" data-act="print-plan">Exportar PDF</button></div></div>
      <div class="tabs">${st.atribs.map((x) => `<button class="tab ${x.id === a.id ? 'on' : ''}" data-act="plan-tab" data-id="${x.id}"><span class="swatch" style="background:${PS.color(x).bar}"></span>${esc(PS.atribLabel(x))}</button>`).join('')}</div>
      <div class="card card-pad" style="margin-bottom:16px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <div><div class="stat-l">Habilidades no ano</div><div class="stat-v" style="font-size:24px">${nH}</div></div>
        <div><div class="stat-l">Aulas no ano</div><div class="stat-v" style="font-size:24px">${lessons.length}</div></div>
        <div style="flex:1;min-width:200px"><div class="stat-l">Trabalhadas (aulas marcadas como dadas)</div><div class="bar coral"><i style="width:${nH ? Math.round((worked.size / nH) * 100) : 0}%"></i></div><div class="muted" style="font-size:12.5px;margin-top:4px">${worked.size} de ${nH}</div></div>
        ${siblings.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => `<button class="btn btn-ghost btn-sm" data-act="copy-plan" data-to="${s.id}">Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="periods">${C.periods.map((pr) => {
        const codes = pl.periodos[pr.i] || [];
        const nA = lessons.filter((L) => L.p === pr.i).length;
        return `<div class="period"><div class="period-h"><h3>${pr.nome}</h3><div class="pm">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${pr.dias.length} dias letivos</div>
          <div class="pr"><span class="mini">${nA} aulas</span><span class="mini">${codes.length} habilidades</span>${codes.length ? `<span class="mini">≈ ${(nA / codes.length).toFixed(1).replace('.', ',')} aulas/hab.</span>` : ''}</div></div>
          ${codes.map((c, j) => { const it = PS.B.byCode[c]; if (!it) return ''; return `<div class="hab ${worked.has(c) ? 'worked' : ''}"><div class="hab-top"><span class="code hab-code">${it.c}${worked.has(c) ? ' ✓' : ''}</span><span class="hab-act">
            <button class="icon-btn" title="Mover para o período anterior" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="-1" ${pr.i === 0 ? 'disabled' : ''}>${PS.ICON.left}</button>
            <button class="icon-btn" title="Mover para o próximo período" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="1" ${pr.i === C.periods.length - 1 ? 'disabled' : ''}>${PS.ICON.right}</button>
            <button class="icon-btn" title="Remover do planejamento" data-act="hab-remove" data-code="${c}" data-p="${pr.i}">${PS.ICON.x}</button></span></div>
            <div class="hab-t" data-act="hab-toggle">${esc(it.t)}</div><div class="hab-u">${esc(it.u)}${it.y.length > 1 && it.c.startsWith('EF') ? ` · compartilhada (${it.y[0]}º–${it.y[it.y.length - 1]}º)` : ''}</div></div>`; }).join('')}
          <button class="add-hab" data-act="add-hab" data-p="${pr.i}">+ Adicionar habilidade</button></div>`;
      }).join('')}</div>
      ${pl.removidas.length ? `<details class="card card-pad mt"><summary style="cursor:pointer;font-weight:700">Habilidades removidas (${pl.removidas.length})</summary><div style="margin-top:10px">${pl.removidas.map((c) => `<div class="hol-row"><span class="code hab-code">${c}</span><span class="hn">${esc(PS.B.byCode[c]?.t || '')}</span><button class="btn btn-ghost btn-xs" data-act="hab-restore" data-code="${c}">Devolver</button></div>`).join('')}</div></details>` : ''}`;
  }

  /* ---------- Aulas (semana) ---------- */
  function viewAulas() {
    const st = PS.state, p = st.profile, C = PS.compute();
    if (!PS.ui.week) PS.ui.week = D.weekStart(focusDate());
    const ws = PS.ui.week, days = [...p.dias].sort().map((d) => D.add(ws, d - 1));
    const weekLessons = days.flatMap((d) => C.byDate[d] || []);
    const withPlan = weekLessons.filter((L) => PS.lessonStatus(L) !== 'none').length;
    const pIdx = C.info[days.find((d) => C.info[d]?.kind === 'letivo')]?.p;
    const today = D.today();
    return `<div class="page-head"><div><h1>Aulas</h1><p>Cada aula já vem com a habilidade sugerida pelo seu planejamento. Clique para montar o plano.</p></div>
      <div class="page-actions"><button class="btn btn-primary" data-act="draft-week" ${weekLessons.length === withPlan ? 'disabled' : ''}>Gerar rascunhos da semana</button></div></div>
      <div class="card card-pad" style="margin-bottom:14px"><div class="week-nav">
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="-1">${PS.ICON.left} Anterior</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="0">Hoje</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="1">Próxima ${PS.ICON.right}</button>
        <div class="week-title">Semana de ${D.fmt(days[0])} a ${D.fmt(days[days.length - 1])}${pIdx !== undefined ? ` · ${periodLabel(pIdx)}` : ''}</div>
        <span class="muted" style="font-size:13.5px;font-weight:600;margin-left:auto">${withPlan} de ${weekLessons.length} aulas com plano</span></div></div>
      <div class="week" style="--days:${days.length}">${days.map((d) => {
        const inf = C.info[d], ls = C.byDate[d] || [];
        let body;
        if (!inf) body = `<div class="day-off">Fora do ano letivo</div>`;
        else if (inf.kind !== 'letivo') body = `<div class="day-off">${esc(inf.label || 'Sem aula')}</div>`;
        else if (!ls.length) body = `<div class="day-off">Sem aulas suas neste dia</div>`;
        else body = ls.map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a); return `<div class="lcard" style="--c:${c.bar}" data-act="open-lesson" data-id="${L.id}">
          <div class="lc1"><span>${L.time}</span></div><div class="lc2">${esc(PS.atribLabel(a))}</div><div class="lc3">${esc(lessonTitle(L))}</div><div class="lc4">${statusBadge(PS.lessonStatus(L))}</div></div>`; }).join('');
        const evs = inf?.eventos?.filter((e) => !e.semAula) || [];
        return `<div class="day ${d === today ? 'today' : ''}"><div class="day-h"><b>${PS.DOW_LONG[D.dow(d)]}</b><span>${D.fmt(d)}</span></div>${evs.map((e) => `<div class="mini" style="align-self:flex-start">📌 ${esc(e.nome)}</div>`).join('')}${body}</div>`;
      }).join('')}</div>`;
  }

  /* drawer do plano de aula */
  function drawer() {
    const C = PS.compute(), L = C.lessons.find((x) => x.id === PS.ui.drawer);
    if (!L) return '';
    const st = PS.state, a = PS.atrib(L.atribId), t = PS.turma(a.turmaId), data = PS.lessonData(L) || {};
    const sugg = PS.suggest(L), codes = data.habs && data.habs.length ? data.habs : sugg;
    const pl = PS.planFor(a.id), periodCodes = pl.periodos[L.p] || [];
    const list = [...new Set([...codes, ...periodCodes])];
    const status = PS.lessonStatus(L);
    const siblings = st.atribs.filter((x) => x.id !== a.id && x.comp === a.comp && PS.turma(x.turmaId).anoKey === t.anoKey);
    const f = (k, label, rows = 3, ph = '') => `<div class="field"><label>${label}</label><textarea class="textarea" rows="${rows}" data-field="${k}" placeholder="${ph}">${esc(data[k] || '')}</textarea></div>`;
    return `<div class="overlay" data-act="close-drawer"></div><aside class="drawer" role="dialog" aria-label="Plano de aula">
      <div class="drawer-h" style="position:relative"><button class="icon-btn close-x" data-act="close-drawer" aria-label="Fechar">${PS.ICON.x}</button>
        <div style="display:flex;gap:8px;align-items:center"><span class="swatch" style="background:${PS.color(a).bar}"></span><span class="muted" style="font-weight:650;font-size:13px">${D.fmtDay(L.date)} · ${L.time} · ${periodLabel(L.p)} · aula ${L.k + 1} de ${L.kTotal}</span></div>
        <h2>${esc(PS.atribLabel(a))}</h2>${statusBadge(status)}</div>
      <div class="drawer-b">
        ${sugg.length ? `<div class="sugg"><b>Sugestão do seu planejamento:</b> ${sugg.map((c) => `<span class="code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}`).join('<br>')}</div>` : `<div class="callout">Nenhuma habilidade planejada para este período. Adicione no Planejamento.</div>`}
        <div class="field"><label>Tema da aula</label><input class="input" data-field="tema" value="${esc(data.tema || '')}" placeholder="Ex.: Frações equivalentes"></div>
        <div class="field"><label>Habilidades da BNCC desta aula</label><div class="hab-pick">${list.map((c) => `<label><input type="checkbox" data-hab="${c}" ${codes.includes(c) ? 'checked' : ''}><span><span class="code hab-code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}</span></label>`).join('')}</div></div>
        ${f('objetivos', 'Objetivos de aprendizagem', 3, 'O que os estudantes devem aprender?')}
        ${f('metodologia', 'Sequência didática', 6, 'Abertura, desenvolvimento, fechamento…')}
        ${f('recursos', 'Recursos', 2)}
        ${f('avaliacao', 'Avaliação', 2)}
        ${f('tarefa', 'Tarefa de casa (opcional)', 2)}
        ${f('obs', 'Depois da aula: o que funcionou? (opcional)', 2, 'Anote para ajustar a próxima aula')}
        ${siblings.length ? `<div class="field"><label>Reaproveitar este plano</label><div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => `<button class="btn btn-ghost btn-sm" data-act="copy-lesson" data-to="${s.id}">Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>`).join('')}</div></div>` : ''}
      </div>
      <div class="drawer-f">
        <button class="btn btn-giz" data-act="draft">✨ Gerar rascunho</button>
        <div style="display:flex;gap:8px">
          <button class="btn btn-light" data-act="set-status" data-val="ready">Marcar como pronta</button>
          <button class="btn btn-primary" data-act="set-status" data-val="done">Aula dada ✓</button>
        </div>
      </div></aside>`;
  }
  const ensureLesson = (L) => {
    if (!PS.state.aulas[L.id]) PS.state.aulas[L.id] = { status: 'draft', habs: PS.suggest(L), tema: '', objetivos: '', metodologia: '', recursos: '', avaliacao: '', tarefa: '', obs: '' };
    return PS.state.aulas[L.id];
  };
  const fillDraft = (L) => {
    const d = ensureLesson(L), dr = PS.draft(L, d.habs && d.habs.length ? d.habs : PS.suggest(L));
    Object.keys(dr).forEach((k) => { if (!d[k]) d[k] = dr[k]; });
    if (d.status === 'none') d.status = 'draft';
  };

  /* ---------- BNCC ---------- */
  function viewBNCC() {
    const st = PS.state;
    if (!PS.ui.bncc) {
      const a = st.atribs[0], t = a && PS.turma(a.turmaId);
      PS.ui.bncc = { q: '', etapa: t ? t.etapa : 'EF', comp: a ? a.comp : '', ano: t ? String(t.ano) : '', limit: 40 };
    }
    const f = PS.ui.bncc;
    const comps = PS.B.comps.filter((c) => c.etapa === f.etapa);
    if (f.comp && !comps.some((c) => c.id === f.comp)) f.comp = '';
    const anos = f.etapa === 'EF' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : f.etapa === 'EI' ? [1, 2, 3] : [];
    const q = f.q.trim().toLowerCase();
    const res = PS.B.items.filter((it) => {
      const et = it.c.slice(0, 2);
      if (et !== f.etapa) return false;
      if (f.comp && !PS.comp(f.comp).pools.includes(it.k)) return false;
      if (f.ano && anos.length && !it.y.includes(Number(f.ano))) return false;
      if (q && !(it.c.toLowerCase().includes(q) || it.t.toLowerCase().includes(q) || it.u.toLowerCase().includes(q) || it.o.some((o) => o.toLowerCase().includes(q)))) return false;
      return true;
    });
    const canAdd = (it) => st.atribs.some((a) => PS.comp(a.comp).pools.includes(it.k) && it.y.includes(PS.turma(a.turmaId).ano) && PS.turma(a.turmaId).etapa === it.c.slice(0, 2));
    const anoLbl = (n) => f.etapa === 'EI' ? PS.EI_GRUPOS[n] : `${n}º ano`;
    return `<div class="page-head"><div><h1>BNCC</h1><p>As ${PS.B.items.length.toLocaleString('pt-BR')} habilidades e objetivos de aprendizagem da Base Nacional Comum Curricular, pesquisáveis.</p></div></div>
      <div class="card card-pad"><div class="filters">
        <input class="input" placeholder="Buscar por código, palavra ou tema (ex.: frações, EF06MA07)" data-bncc="q" value="${esc(f.q)}">
        <select class="select" data-bncc="etapa">${[['EI', 'Educação Infantil'], ['EF', 'Ensino Fundamental'], ['EM', 'Ensino Médio']].map(([v, t]) => `<option value="${v}" ${f.etapa === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="select" data-bncc="comp"><option value="">Todos os componentes</option>${comps.map((c) => `<option value="${c.id}" ${f.comp === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
        <select class="select" data-bncc="ano" ${anos.length ? '' : 'disabled'}><option value="">${anos.length ? 'Todos os anos' : 'Sem seriação (1ª–3ª)'}</option>${anos.map((n) => `<option value="${n}" ${f.ano === String(n) ? 'selected' : ''}>${anoLbl(n)}</option>`).join('')}</select>
      </div>
      <div class="muted" style="font-size:13px;margin-bottom:6px">${res.length} resultado(s)</div>
      ${res.slice(0, f.limit).map((it) => `<div class="bncc-item"><div><span class="code hab-code">${it.c}</span><div class="bncc-meta">${f.etapa === 'EM' ? '1ª–3ª série' : it.y.map(anoLbl).join(', ')}</div></div>
        <div><div class="bncc-t">${esc(it.t)}</div><div class="bncc-meta">${esc(it.u)}${it.o[0] ? ` · ${esc(it.o[0])}` : ''}</div></div>
        <div>${canAdd(it) ? `<button class="btn btn-ghost btn-sm" data-act="bncc-add" data-code="${it.c}">+ Planejamento</button>` : ''}</div></div>`).join('')}
      ${res.length > f.limit ? `<div style="text-align:center;margin-top:14px"><button class="btn btn-ghost" data-act="bncc-more">Mostrar mais</button></div>` : ''}
      </div>
      <details class="card card-pad mt cg"><summary>As 10 competências gerais da BNCC</summary><ol>${PS.B.cg.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></details>
      <p class="muted" style="font-size:12.5px;margin-top:14px">Textos oficiais da BNCC (MEC). Estrutura de dados: <a href="https://github.com/bncc-dev/bncc-dados" target="_blank" rel="noopener">bncc.dev (mantido pela Profy)</a>, licença CC BY 4.0.</p>`;
  }

  /* ---------- Calendário ---------- */
  function viewCalendario() {
    const st = PS.state, p = st.profile, C = PS.compute();
    const hols = PS.allHolidays(st);
    const months = [];
    for (let m = p.inicio.slice(0, 7); m <= p.fim.slice(0, 7);) {
      months.push(m);
      const [y, mm] = m.split('-').map(Number); m = mm === 12 ? `${y + 1}-01` : `${y}-${PS.pad(mm + 1)}`;
    }
    const today = D.today();
    return `<div class="page-head"><div><h1>Calendário letivo ${PS.year(st)}</h1><p><b>${C.days.length} dias letivos</b> previstos (mínimo da LDB: 200). Feriados nacionais já descontados.</p></div></div>
      <div class="grid-2b">
        <div class="card card-pad"><h3>Datas do ano letivo</h3><div class="muted" style="font-size:13px;margin-bottom:12px">Use o calendário oficial da sua rede, se já tiver.</div>
          <div class="row"><div class="field"><label>Início</label><input type="date" class="input" data-cal="inicio" value="${p.inicio}"></div><div class="field"><label>Fim</label><input type="date" class="input" data-cal="fim" value="${p.fim}"></div></div>
          <div class="row" style="margin-top:10px"><div class="field"><label>Recesso: início</label><input type="date" class="input" data-cal="recessoIni" value="${p.recessoIni || ''}"></div><div class="field"><label>Recesso: fim</label><input type="date" class="input" data-cal="recessoFim" value="${p.recessoFim || ''}"></div></div>
          <div class="field" style="margin-top:10px"><label>Divisão do ano</label><select class="select" data-cal="divisao">${Object.keys(PS.DIVISOES).map((k) => `<option value="${k}" ${p.divisao === k ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}s</option>`).join('')}</select></div>
          <table class="tbl mt"><thead><tr><th>Período</th><th>Início</th><th>Fim</th><th>Dias</th></tr></thead><tbody>
          ${C.periods.map((pr) => `<tr><td><b>${pr.nome}</b></td><td>${D.fmt(pr.inicio)}</td><td>${pr.i < C.periods.length - 1 ? `<input type="date" class="input" style="padding:6px 8px;font-size:13px" data-cal="pend" data-i="${pr.i}" value="${pr.to}">` : D.fmt(pr.fim)}</td><td>${pr.dias.length}</td></tr>`).join('')}
          </tbody></table></div>
        <div class="card card-pad"><h3>Feriados e eventos</h3><div class="muted" style="font-size:13px;margin-bottom:8px">Desmarque o que não for folga na sua rede. Adicione feriados locais, conselhos e reuniões.</div>
          ${hols.map((h) => `<div class="hol-row"><input type="checkbox" class="toggle" data-cal="hol" data-date="${h.date}" ${st.cal.ignorar.includes(h.date) ? '' : 'checked'}><span class="hd">${D.fmtDay(h.date)}</span><span class="hn">${esc(h.nome)} <span class="muted" style="font-size:12px">${h.tipo}</span></span></div>`).join('')}
          ${st.cal.eventos.map((e) => `<div class="hol-row"><span style="width:16px">📌</span><span class="hd">${D.fmtDay(e.date)}</span><span class="hn">${esc(e.nome)} ${e.semAula ? '<span class="badge b-none">sem aula</span>' : ''}</span><button class="icon-btn" data-act="ev-del" data-id="${e.id}">${PS.ICON.x}</button></div>`).join('')}
          <div class="row" style="margin-top:12px;align-items:flex-end"><div class="field" style="flex:0 0 150px;min-width:140px"><label>Data</label><input type="date" class="input" id="ev-date" min="${p.inicio}" max="${p.fim}"></div><div class="field"><label>Evento</label><input class="input" id="ev-nome" placeholder="Ex.: Conselho de classe"></div></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" class="toggle" id="ev-sem" checked> Não haverá aula</label><button class="btn btn-primary btn-sm" data-act="ev-add">Adicionar</button></div>
        </div>
      </div>
      <div class="card card-pad mt"><div class="card-head"><h3>Visão do ano</h3><div class="cal-legend">${C.periods.map((pr) => `<span><i class="md p${pr.i % 4} letivo" style="width:16px;height:16px"></i>${pr.nome}</span>`).join('')}<span><i class="md hol" style="width:16px;height:16px"></i>Feriado</span><span><i class="md rec" style="width:16px;height:16px"></i>Recesso</span><span><i class="md ev" style="width:16px;height:16px"></i>Evento</span></div></div>
      <div class="months">${months.map((m) => {
        const [y, mm] = m.split('-').map(Number);
        const first = `${m}-01`, offset = D.dow(first);
        const nDays = new Date(Date.UTC(y, mm, 0)).getUTCDate();
        let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w) => `<div class="wd">${w}</div>`).join('') + '<div></div>'.repeat(offset);
        for (let d = 1; d <= nDays; d++) {
          const iso = `${m}-${PS.pad(d)}`, inf = C.info[iso];
          let cls = 'md';
          if (inf) {
            if (inf.kind === 'letivo') cls += ` letivo p${inf.p % 4}`;
            else if (inf.kind === 'feriado') cls += ' hol';
            else if (inf.kind === 'recesso') cls += ' rec';
            else if (inf.kind === 'evento') cls += ' hol';
            if (inf.eventos.length) cls += ' ev';
          }
          if (iso === today) cls += ' today';
          cells += `<div class="${cls}" title="${esc(inf?.label || '')}">${d}</div>`;
        }
        return `<div class="month"><h4>${PS.MONTHS_LONG[mm - 1]} ${y}</h4><div class="mgrid">${cells}</div></div>`;
      }).join('')}</div></div>`;
  }

  /* ---------- Perfil ---------- */
  function viewPerfil() {
    const st = PS.state, p = st.profile;
    const EXP = { comecando: 'Vou começar agora', menos1: 'Menos de 1 ano', '1a3': '1 a 3 anos', '3a5': '3 a 5 anos', mais5: 'Mais de 5 anos' };
    const ENT = { semanal: 'Semanal', quinzenal: 'Quinzenal', mensal: 'Mensal', periodo: 'Por período', anual: 'Só o anual', nao: 'Não entrega' };
    return `<div class="page-head"><div><h1>Perfil</h1><p>Suas respostas do onboarding e as turmas que você leciona.</p></div>
      <div class="page-actions"><button class="btn btn-ghost" data-act="redo-ob">Refazer onboarding</button></div></div>
      <div class="grid-2b">
        <div class="card card-pad"><h3>Sobre você</h3><table class="tbl"><tbody>
          <tr><td class="muted">Nome</td><td><b>${esc(p.nome)}</b></td></tr>
          <tr><td class="muted">Experiência</td><td>${EXP[p.experiencia] || '—'}</td></tr>
          <tr><td class="muted">Rede(s)</td><td>${p.redes.map((r) => r[0].toUpperCase() + r.slice(1)).join(', ') || '—'}</td></tr>
          <tr><td class="muted">Estado</td><td>${p.uf || '—'}</td></tr>
          <tr><td class="muted">Aulas de</td><td>${p.duracao} min · ${p.dias.map((d) => PS.DOW[d]).join(', ')}</td></tr>
          <tr><td class="muted">Entrega à coordenação</td><td>${ENT[p.entrega] || '—'}</td></tr>
        </tbody></table></div>
        <div class="card card-pad"><h3>Seus dados</h3><p class="muted" style="font-size:14px">Neste MVP, tudo fica salvo só neste navegador. Nenhum dado de aluno é coletado.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-act="export-json">Baixar meus dados (JSON)</button><button class="btn btn-ghost btn-sm" data-act="reset" style="color:var(--coral)">Apagar tudo e recomeçar</button></div>
          <p class="muted" style="font-size:12.5px;margin-top:16px">Habilidades: BNCC (MEC). Dados estruturados por <a href="https://github.com/bncc-dev/bncc-dados" target="_blank" rel="noopener">bncc.dev</a> (CC BY 4.0).</p></div>
      </div>
      <div class="card card-pad mt"><div class="card-head"><div><h3>Turmas e aulas por semana</h3><div class="muted" style="font-size:13px">Mudou a atribuição? Ajuste aqui e reorganize a grade.</div></div><button class="btn btn-primary btn-sm" data-act="apply-atribs">Aplicar e reorganizar grade</button></div>
        <table class="tbl"><thead><tr><th>Turma</th><th>Turno</th><th>Componente</th><th>Aulas/semana</th><th>Na grade</th></tr></thead><tbody>
        ${st.atribs.map((a) => { const t = PS.turma(a.turmaId); return `<tr><td><input class="input" style="padding:6px 10px;max-width:140px" data-turma="${t.id}" value="${esc(t.nome)}"></td><td>${PS.TURNOS[t.turno].nome}</td><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(PS.compNome(a.comp))}</td><td><input type="number" min="0" max="15" class="num-in" data-atrib="${a.id}" value="${a.aulas}"></td><td>${PS.gradeCount(st, a.id)}</td></tr>`; }).join('')}
        </tbody></table></div>`;
  }

  const VIEWS = { inicio: viewInicio, grade: viewGrade, planejamento: viewPlanejamento, aulas: viewAulas, bncc: viewBNCC, calendario: viewCalendario, perfil: viewPerfil };

  /* ---------- modais ---------- */
  function modal() {
    const m = PS.ui.modal, st = PS.state;
    if (m.type === 'cell') {
      const [, turno] = m.key.split('|');
      const opts = st.atribs.filter((a) => PS.turma(a.turmaId).turno === turno);
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>${PS.DOW_LONG[Number(m.key.split('|')[0])]} · ${PS.slotTimes(turno, st.profile.duracao)[Number(m.key.split('|')[2])]}</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b" style="display:flex;flex-direction:column;gap:8px">${opts.map((a) => `<button class="opt" data-act="set-cell" data-atrib="${a.id}"><span class="swatch" style="background:${PS.color(a).bar};width:14px;height:14px;margin-top:3px"></span><span><div class="opt-t">${esc(PS.atribLabel(a))}</div><div class="opt-d">${PS.gradeCount(st, a.id)} de ${a.aulas} aulas na grade</div></span></button>`).join('')}
        <button class="opt" data-act="set-cell" data-atrib=""><span class="box"></span><span><div class="opt-t">Deixar vago</div></span></button></div></div>`;
    }
    if (m.type === 'pick') {
      const a = PS.atrib(PS.ui.planAtrib), t = PS.turma(a.turmaId), pl = PS.planFor(a.id);
      const used = new Set(pl.periodos.flat());
      const q = (m.q || '').toLowerCase();
      const pool = PS.B.items.filter((it) => PS.comp(a.comp).pools.includes(it.k) && (m.all || it.y.includes(t.ano)) && !used.has(it.c) && (!q || it.c.toLowerCase().includes(q) || it.t.toLowerCase().includes(q)));
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>Adicionar ao ${PS.compute().periods[m.p].nome} · ${esc(PS.atribLabel(a))}</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b"><div class="row" style="align-items:center"><input class="input" id="pick-q" placeholder="Buscar habilidade" value="${esc(m.q || '')}"><label style="flex:0 0 auto;display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" class="toggle" data-act="pick-all" ${m.all ? 'checked' : ''}> Incluir outros anos</label></div>
        <div style="margin-top:10px">${pool.slice(0, 60).map((it) => `<div class="bncc-item" style="grid-template-columns:100px 1fr auto"><span class="code hab-code">${it.c}</span><div class="bncc-t" style="font-size:13.5px">${esc(it.t)}<div class="bncc-meta">${esc(it.u)}</div></div><button class="btn btn-ghost btn-xs" data-act="pick-hab" data-code="${it.c}">Adicionar</button></div>`).join('') || '<p class="muted">Nenhuma habilidade disponível com esse filtro.</p>'}</div></div></div>`;
    }
    if (m.type === 'bncc-add') {
      const it = PS.B.byCode[m.code];
      const opts = st.atribs.filter((a) => PS.comp(a.comp).pools.includes(it.k) && it.y.includes(PS.turma(a.turmaId).ano) && PS.turma(a.turmaId).etapa === it.c.slice(0, 2));
      const C = PS.compute();
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>Adicionar <span class="code">${it.c}</span> ao planejamento</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b"><p class="bncc-t">${esc(it.t)}</p>${opts.map((a) => { const pl = PS.planFor(a.id); const inP = pl.periodos.findIndex((x) => x.includes(it.c)); return `<div class="hol-row"><span class="hn"><b>${esc(PS.atribLabel(a))}</b>${inP >= 0 ? ` <span class="badge b-done">já no ${C.periods[inP].nome}</span>` : ''}</span>${C.periods.map((pr) => `<button class="btn btn-ghost btn-xs" data-act="bncc-add-to" data-atrib="${a.id}" data-p="${pr.i}" ${inP >= 0 ? 'disabled' : ''}>${pr.i + 1}º</button>`).join('')}</div>`; }).join('')}</div></div>`;
    }
    return '';
  }

  /* ---------- impressão ---------- */
  function printHTML(html) {
    let pr = document.getElementById('print-root');
    if (!pr) { pr = document.createElement('div'); pr.id = 'print-root'; document.body.appendChild(pr); }
    pr.innerHTML = html;
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 50);
  }
  function planDoc(atribIds) {
    const st = PS.state, p = st.profile, C = PS.compute();
    const REDE = { municipal: 'Rede municipal', estadual: 'Rede estadual', federal: 'Rede federal', particular: 'Escola particular', naosei: '' };
    return atribIds.map((id, n) => {
      const a = PS.atrib(id), pl = PS.planFor(id), lessons = C.byAtrib[id] || [];
      return `<div class="${n ? 'pbreak' : ''}"><h1>Planejamento anual ${PS.year(st)} · ${esc(PS.compNome(a.comp))} · ${esc(PS.turma(a.turmaId).nome)}</h1>
        <div class="pmeta">Prof. ${esc(p.nome)} · ${p.redes.map((r) => REDE[r]).filter(Boolean).join(', ')} · ${p.uf} · ${C.periods.length} ${PS.DIVISOES[p.divisao].nome}s · ${C.days.length} dias letivos · ${lessons.length} aulas previstas</div>
        ${C.periods.map((pr) => `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)}) · ${lessons.filter((L) => L.p === pr.i).length} aulas</h2>
          <table><thead><tr><th style="width:90px">Código</th><th>Habilidade (BNCC)</th><th style="width:200px">Unidade temática / objeto de conhecimento</th></tr></thead><tbody>
          ${(pl.periodos[pr.i] || []).map((c) => { const it = PS.B.byCode[c]; return `<tr><td>${c}</td><td>${esc(it?.t || '')}</td><td>${esc(it?.u || '')}${it?.o[0] ? ' · ' + esc(it.o[0]) : ''}</td></tr>`; }).join('') || '<tr><td colspan="3">Sem habilidades neste período.</td></tr>'}
          </tbody></table>`).join('')}
        <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. Habilidades: Base Nacional Comum Curricular (MEC). Dados estruturados: bncc.dev (CC BY 4.0).</div></div>`;
    }).join('');
  }

  /* ---------- ações ---------- */
  const rerender = () => { PS.save(); PS.render(); };
  const ACT = {
    'open-lesson': (el) => { PS.ui.drawer = el.dataset.id; PS.render(); },
    'close-drawer': () => { PS.ui.drawer = null; rerender(); },
    'close-modal': () => { PS.ui.modal = null; PS.render(); },
    draft: () => { const L = PS.compute().lessons.find((x) => x.id === PS.ui.drawer); fillDraft(L); rerender(); PS.toast('Rascunho criado. Revise e adapte à sua turma.'); },
    'set-status': (el) => { const L = PS.compute().lessons.find((x) => x.id === PS.ui.drawer); const d = ensureLesson(L); d.status = el.dataset.val; if (el.dataset.val === 'done') PS.ui.drawer = null; rerender(); PS.toast(el.dataset.val === 'done' ? 'Aula registrada como dada.' : 'Plano marcado como pronto.'); },
    'copy-lesson': (el) => {
      const C = PS.compute(), L = C.lessons.find((x) => x.id === PS.ui.drawer), src = ensureLesson(L);
      const target = (C.byAtrib[el.dataset.to] || []).find((x) => x.date >= L.date && PS.lessonStatus(x) === 'none');
      if (!target) { PS.toast('Não há aula sem plano dessa turma a partir desta data.'); return; }
      PS.state.aulas[target.id] = Object.assign({}, src, { status: 'draft', obs: '' });
      PS.save(); PS.toast(`Copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome} em ${D.fmtDay(target.date)}.`);
    },
    'draft-week': () => {
      const C = PS.compute(), ws = PS.ui.week, we = D.add(ws, 6);
      let n = 0; C.lessons.filter((L) => L.date >= ws && L.date <= we && PS.lessonStatus(L) === 'none').forEach((L) => { fillDraft(L); n++; });
      rerender(); PS.toast(`${n} rascunho(s) criados. Abra cada aula para revisar.`);
    },
    week: (el) => { const v = Number(el.dataset.val); PS.ui.week = v === 0 ? D.weekStart(focusDate()) : D.add(PS.ui.week, 7 * v); PS.render(); },
    'plan-tab': (el) => { PS.ui.planAtrib = el.dataset.id; PS.render(); },
    'hab-toggle': (el) => el.classList.toggle('open'),
    'hab-move': (el) => {
      const pl = PS.planFor(PS.ui.planAtrib), p = Number(el.dataset.p), dir = Number(el.dataset.dir), c = el.dataset.code;
      pl.periodos[p] = pl.periodos[p].filter((x) => x !== c);
      if (dir > 0) pl.periodos[p + 1].unshift(c); else pl.periodos[p - 1].push(c);
      rerender();
    },
    'hab-remove': (el) => { const pl = PS.planFor(PS.ui.planAtrib), p = Number(el.dataset.p); pl.periodos[p] = pl.periodos[p].filter((x) => x !== el.dataset.code); pl.removidas.push(el.dataset.code); rerender(); },
    'hab-restore': (el) => {
      const pl = PS.planFor(PS.ui.planAtrib), c = el.dataset.code; pl.removidas = pl.removidas.filter((x) => x !== c);
      const fd = focusDate(), C = PS.compute(); pl.periodos[C.info[fd]?.p ?? 0].push(c); rerender();
    },
    'add-hab': (el) => { PS.ui.modal = { type: 'pick', p: Number(el.dataset.p), q: '', all: false }; PS.render(); setTimeout(() => document.getElementById('pick-q')?.focus(), 30); },
    'pick-all': (el) => { PS.ui.modal.all = el.checked; PS.render(); },
    'pick-hab': (el) => { const pl = PS.planFor(PS.ui.planAtrib); pl.periodos[PS.ui.modal.p].push(el.dataset.code); rerender(); PS.toast(`${el.dataset.code} adicionada.`); },
    redistribute: () => { if (!confirm('Redistribuir as habilidades desta turma? Suas mudanças manuais neste planejamento serão perdidas.')) return; PS.distribute(PS.state, PS.ui.planAtrib); rerender(); },
    'copy-plan': (el) => { const src = PS.planFor(PS.ui.planAtrib); PS.state.plan[el.dataset.to] = JSON.parse(JSON.stringify(src)); rerender(); PS.toast(`Planejamento copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome}.`); },
    'print-plan': () => { PS.state.flags.exportou = true; PS.save(); printHTML(planDoc([PS.ui.planAtrib])); },
    'print-all': () => { PS.state.flags.exportou = true; PS.save(); printHTML(planDoc(PS.state.atribs.map((a) => a.id))); },
    'print-grade': () => {
      const st = PS.state, p = st.profile, days = [...p.dias].sort();
      const turnos = Object.keys(PS.TURNOS).filter((t) => st.turmas.some((x) => x.turno === t));
      printHTML(`<h1>Grade horária ${PS.year(st)} · Prof. ${esc(p.nome)}</h1>${turnos.map((tu) => `<h2>${PS.TURNOS[tu].nome}</h2><table><thead><tr><th>Horário</th>${days.map((d) => `<th>${PS.DOW_LONG[d]}</th>`).join('')}</tr></thead><tbody>${PS.slotTimes(tu, p.duracao).map((tm, i) => `<tr><td>${tm}</td>${days.map((d) => { const a = PS.atrib(st.grade[PS.slotKey(d, tu, i)]); return `<td>${a ? esc(PS.atribLabel(a)) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`).join('')}<div class="pfoot">Gerado com ProfSimple.</div>`);
    },
    cell: (el) => { PS.ui.modal = { type: 'cell', key: el.dataset.key }; PS.render(); },
    'set-cell': (el) => { const k = PS.ui.modal.key; if (el.dataset.atrib) PS.state.grade[k] = el.dataset.atrib; else delete PS.state.grade[k]; PS.state.unplaced = {}; PS.ui.modal = null; rerender(); },
    'auto-grade': () => { if (!confirm('Reorganizar a grade automaticamente? Suas mudanças manuais na grade serão substituídas.')) return; PS.autoGrade(PS.state); rerender(); PS.toast('Grade reorganizada.'); },
    'bncc-more': () => { PS.ui.bncc.limit += 40; PS.render(); },
    'bncc-add': (el) => { PS.ui.modal = { type: 'bncc-add', code: el.dataset.code }; PS.render(); },
    'bncc-add-to': (el) => { const pl = PS.planFor(el.dataset.atrib); pl.periodos[Number(el.dataset.p)].push(PS.ui.modal.code); rerender(); PS.toast('Adicionada ao planejamento.'); },
    'ev-add': () => {
      const date = document.getElementById('ev-date').value, nome = document.getElementById('ev-nome').value.trim(), semAula = document.getElementById('ev-sem').checked;
      if (!date || !nome) { PS.toast('Informe a data e o nome do evento.'); return; }
      PS.state.cal.eventos.push({ id: PS.uid(), date, nome, semAula }); PS.state.cal.eventos.sort((a, b) => a.date.localeCompare(b.date)); rerender();
    },
    'ev-del': (el) => { PS.state.cal.eventos = PS.state.cal.eventos.filter((e) => e.id !== el.dataset.id); rerender(); },
    'apply-atribs': () => { PS.autoGrade(PS.state); PS._cache = null; PS.state.atribs.forEach((a) => PS.distribute(PS.state, a.id)); rerender(); PS.toast('Grade e planejamento atualizados.'); },
    'redo-ob': () => { if (!confirm('Refazer o onboarding? Sua grade, planejamento e planos de aula serão recriados.')) return; const prev = PS.state.profile; PS.startOnboarding(Object.assign({}, prev, { demo: false })); },
    reset: () => { if (!confirm('Apagar todos os seus dados deste navegador?')) return; PS.reset(); location.hash = '#/onboarding'; PS.route(); },
    'export-json': () => {
      const blob = new Blob([JSON.stringify(PS.state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `profsimple-${PS.year(PS.state)}.json`; a.click();
    },
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || !PS.state) return;
    if (el.dataset.act === 'pick-all' && e.type === 'click') { /* tratado no change */ }
    const fn = ACT[el.dataset.act]; if (fn && el.dataset.act !== 'pick-all') { e.preventDefault(); fn(el, e); }
  });
  let saveT;
  document.addEventListener('input', (e) => {
    const el = e.target; if (!PS.state) return;
    if (el.dataset.field && PS.ui.drawer) {
      const L = PS.compute().lessons.find((x) => x.id === PS.ui.drawer); const d = ensureLesson(L);
      d[el.dataset.field] = el.value; clearTimeout(saveT); saveT = setTimeout(PS.save, 300);
    } else if (el.dataset.bncc === 'q') {
      PS.ui.bncc.q = el.value; PS.ui.bncc.limit = 40;
      clearTimeout(saveT); saveT = setTimeout(() => { PS.render(); const i = document.querySelector('[data-bncc="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220);
    } else if (el.id === 'pick-q') {
      PS.ui.modal.q = el.value;
      clearTimeout(saveT); saveT = setTimeout(() => { PS.render(); const i = document.getElementById('pick-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220);
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!PS.state) return;
    const st = PS.state, p = st.profile;
    if (el.dataset.act === 'pick-all') { ACT['pick-all'](el); return; }
    if (el.dataset.hab && PS.ui.drawer) {
      const L = PS.compute().lessons.find((x) => x.id === PS.ui.drawer); const d = ensureLesson(L);
      const set = new Set(d.habs || []); if (el.checked) set.add(el.dataset.hab); else set.delete(el.dataset.hab);
      d.habs = [...set]; PS.save();
    } else if (el.dataset.bncc && el.dataset.bncc !== 'q') {
      PS.ui.bncc[el.dataset.bncc] = el.value; if (el.dataset.bncc === 'etapa') { PS.ui.bncc.comp = ''; PS.ui.bncc.ano = ''; } PS.ui.bncc.limit = 40; PS.render();
    } else if (el.dataset.cal) {
      const k = el.dataset.cal;
      if (k === 'hol') { const s = new Set(st.cal.ignorar); if (el.checked) s.delete(el.dataset.date); else s.add(el.dataset.date); st.cal.ignorar = [...s]; }
      else if (k === 'pend') { const C = PS.compute(); const ends = C.periods.slice(0, -1).map((pr) => pr.to); ends[Number(el.dataset.i)] = el.value; for (let i = 1; i < ends.length; i++) if (ends[i] <= ends[i - 1]) ends[i] = D.add(ends[i - 1], 7); st.cal.periodEnds = ends; }
      else if (k === 'divisao') { p.divisao = el.value; st.cal.periodEnds = null; }
      else { if (!el.value) return; p[k] = el.value; if (k === 'inicio' || k === 'fim') st.cal.periodEnds = null; }
      if (p.fim <= p.inicio) { PS.toast('A data de fim precisa ser depois do início.'); return; }
      PS._cache = null; rerender();
    } else if (el.dataset.atrib) {
      const a = PS.atrib(el.dataset.atrib); a.aulas = Math.max(0, Math.min(15, Number(el.value) || 0)); PS.save();
    } else if (el.dataset.turma) {
      const t = PS.turma(el.dataset.turma); t.nome = el.value.trim() || t.nome; rerender();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && PS.state && (PS.ui.drawer || PS.ui.modal)) { PS.ui.drawer = null; PS.ui.modal = null; rerender(); }
  });

  /* ---------- boot ---------- */
  PS.loadBNCC().then(PS.route).catch((err) => {
    root().innerHTML = `<div class="boot"><div><b>Não foi possível carregar a BNCC.</b><br><span class="muted">Abra o app por um servidor web (não direto do arquivo). ${esc(err.message)}</span></div></div>`;
  });
})();
