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
    more: I('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    phone: I('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>'),
    clip: I('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6M9 18h3"/>'),
    print: I('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>', 'width="17" height="17"'),
    up: I('<path d="m18 15-6-6-6 6"/>', 'width="16" height="16"'),
    down: I('<path d="m6 9 6 6 6-6"/>', 'width="16" height="16"'),
    edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 'width="15" height="15"'),
  };

  PS.ui = { planAtrib: null, planFoco: null, diarioAtrib: null, week: null, drawer: null, modal: null, bncc: null, sheet: null };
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
  /* nomes na tela por etapa (spec 04, 2.5): telas de uma turma usam a etapa dela; telas gerais usam
     os da Infantil só quando todas as turmas são da Infantil */
  const etapaDe = (a) => { const x = typeof a === 'string' ? PS.atrib(a) : a; return x ? PS.turma(x.turmaId)?.etapa : null; };
  const TA = (a) => PS.termos(etapaDe(a));
  /* C1 · conteúdos relacionados do Médio: a etiqueta e os conteúdos, em letra menor, acima do texto oficial da habilidade.
     Sem negrito e sem cara de BNCC; nunca na coluna de habilidades do diário (07, seção 1.2) */
  const conteudosHTML = (lista) => (lista && lista.length ? `<div class="ct-rel"><span class="ct-tag">${esc(PS.CONTEUDOS_TAG)}</span><span class="ct-l">${lista.map(esc).join(' · ')}</span></div>` : '');
  const legalNoAr = () => !!(window.PS_CONFIG && PS_CONFIG.legal && PS_CONFIG.legal.publicado); // Termos e Privacidade publicados
  const soEI = () => !!PS.state && PS.state.turmas.length > 0 && PS.state.turmas.every((t) => t.etapa === 'EI');
  const temEI = () => !!PS.state && PS.state.turmas.some((t) => t.etapa === 'EI');
  const TG = () => PS.termos(soEI() ? 'EI' : 'EF');
  const aulasMenu = () => (soEI() ? 'Propostas' : temEI() ? 'Aulas e propostas' : 'Aulas');

  /* ---------- roteamento ---------- */
  PS.route = () => {
    if (!PS.B) return;
    // volta do pagamento do Stripe: app.html?assinatura=1 (sem depender de # no endereço de retorno)
    if (/[?&]assinatura=1\b/.test(location.search)) history.replaceState(null, '', location.pathname + '#/assinatura');
    const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
    if (hash === 'demo') { PS.setDemo(true); PS.buildFromProfile(PS.demoProfile()); PS.state.flags = {}; PS.save(); PS.generating(PS.state); history.replaceState(null, '', '#/gerando'); return; }
    if (hash === 'entrar') { PS.setDemo(false); PS.cloud.renderLogin(); return; }
    if (hash === 'assinatura') { PS.setDemo(false); PS.plano.renderRetorno(); return; }
    if (hash === 'assinar') { // botão "Assinar o Pro" do site
      PS.setDemo(false); history.replaceState(null, '', PS.load() ? '#/inicio' : '#/comecar'); PS.route();
      if (PS.plano.isPro()) PS.toast('Você já é Pro. Está tudo liberado.'); else PS.plano.upsell('geral');
      return;
    }
    if (hash === 'onboarding' || hash === 'comecar') PS.setDemo(false);
    const st = PS.load();
    if (!st) { PS.startOnboarding(); return; }
    if (hash === 'onboarding' || hash === 'comecar') {
      if (st.profile.demo) { PS.startOnboarding(); return; }
      // já existe um ano letivo: não recomeça sem querer (ex.: "Começar grátis" do site)
      history.replaceState(null, '', '#/inicio'); PS.render();
      PS.toast('Você já tem um ano letivo salvo. Para recomeçar do zero, use Perfil > Refazer as perguntas iniciais.');
      return;
    }
    PS.render();
  };
  window.addEventListener('hashchange', () => {
    PS.ui.drawer = null; PS.ui.modal = null; PS.ui.sheet = null;
    if (!/^#\/?planejamento\b/.test(location.hash)) PS.ui.planFoco = null; // destaque do "Ver no Planejamento" só vale lá
    PS.route();
  });

  const NAV = [
    ['inicio', 'Início', 'home'], ['grade', 'Grade horária', 'grid'], ['planejamento', 'Planejamento', 'layers'],
    ['aulas', 'Aulas', 'book'], ['diario', 'Chamada e diário', 'clip'], ['calendario', 'Calendário', 'cal'], ['bncc', 'BNCC', 'search'], ['perfil', 'Perfil', 'user'],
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
        ${NAV.map(([id, nome, ic]) => `${id === 'perfil' ? '<div class="nav-sep"></div>' : ''}<a class="nav-a ${page === id || (!VIEWS[page] && id === 'inicio') ? 'on' : ''}" href="#/${id}">${PS.ICON[ic]}${id === 'aulas' ? aulasMenu() : nome}</a>`).join('')}
        <div class="side-foot"><strong>Prof. ${esc(p.nome || '')}</strong><span class="muted">Ano letivo ${PS.year(st)} · ${p.uf || ''}</span>${p.demo && !PS.isDemo() ? '<div style="margin-top:8px"><span class="demo-pill">Modo demonstração</span></div>' : ''}${PS.cloud.sideHTML()}${PS.plano.sideHTML()}</div>
      </aside>
      <main class="main"><header class="mtop"><a class="logo" href="#/inicio"><span class="logo-owl" data-owl data-owl-view="logo" aria-hidden="true"></span><span>Prof<b>Simple</b></span></a>${PS.cloud.mobileHTML()}</header>${demoBar()}${view()}</main></div>
      ${tabbar(page)}
      ${PS.ui.drawer ? drawer() : ''}${PS.ui.modal ? modal() : ''}${PS.ui.sheet ? moreSheet() : ''}`;
  };

  /* ---------- celular: barra inferior + "Mais" ---------- */
  const MAIS = [['diario', 'Chamada e diário', 'clip'], ['grade', 'Grade horária', 'grid'], ['bncc', 'BNCC', 'search'], ['perfil', 'Perfil e conta', 'user']];
  function tabbar(page) {
    const cur = VIEWS[page] ? page : 'inicio';
    const tabs = [['inicio', 'Início', 'home'], ['aulas', soEI() ? 'Propostas' : 'Aulas', 'book'], ['planejamento', 'Planejamento', 'layers'], ['calendario', 'Calendário', 'cal']];
    const maisOn = !!PS.ui.sheet || MAIS.some(([id]) => id === cur);
    return `<nav class="tabbar" aria-label="Menu principal">${tabs.map(([id, nome, ic]) => `<a class="tab-a ${cur === id && !PS.ui.sheet ? 'on' : ''}" href="#/${id}" ${cur === id ? 'aria-current="page"' : ''}>${PS.ICON[ic]}<span>${nome}</span></a>`).join('')}
      <button type="button" class="tab-a ${maisOn ? 'on' : ''}" data-act="open-more" aria-haspopup="dialog">${PS.ICON.more}<span>Mais</span></button></nav>`;
  }
  /* instalar como app (PWA): Android/Chrome mostra o pedido do sistema; no iPhone, explicamos o caminho */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  window.addEventListener('appinstalled', () => { installEvt = null; });
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function installHTML() {
    if (standalone()) return '';
    if (installEvt) return `<button type="button" class="sheet-a" data-act="install">${PS.ICON.phone}<span>Instalar o app no celular</span>${PS.ICON.right}</button>`;
    if (isIOS()) return `<div class="sheet-tip">${PS.ICON.phone}<span>Para usar como app: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</span></div>`;
    return '';
  }
  function moreSheet() {
    const st = PS.state, p = st.profile;
    return `<div class="overlay" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Mais opções">
      <div class="sheet-grab" aria-hidden="true"></div>
      <div class="sheet-who"><div><b>Prof. ${esc(p.nome || '')}</b><div class="muted">Ano letivo ${PS.year(st)}${p.uf ? ` · ${p.uf}` : ''}</div></div><button class="icon-btn close-x" data-act="close-sheet" aria-label="Fechar">${PS.ICON.x}</button></div>
      ${MAIS.map(([id, nome, ic]) => `<a class="sheet-a" href="#/${id}" data-act="sheet-go">${PS.ICON[ic]}<span>${nome}</span>${PS.ICON.right}</a>`).join('')}
      ${installHTML()}
      <div class="sheet-foot">${PS.cloud.sideHTML()}${PS.plano.sideHTML()}</div>
      ${legalNoAr() ? '<p class="sheet-legal muted"><a href="termos.html" target="_blank" rel="noopener">Termos</a> · <a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="reembolso.html" target="_blank" rel="noopener">Reembolso</a></p>' : ''}</div>`;
  }
  /* faixa da demonstração: sempre visível (computador e celular) */
  function demoBar() {
    if (!PS.state.profile.demo) return '';
    const real = PS.isDemo() && PS.hasRealData();
    return `<div class="demo-bar" role="status"><span>👀 <b>Você está na demonstração</b>, com a Prof. Ana de exemplo. ${real ? 'Seu ano letivo está guardado e não muda.' : 'O que você mexer aqui não vale para o seu ano.'}</span>
      ${real ? '<button type="button" class="btn btn-primary btn-sm" data-cloud="exit-demo">Voltar para o meu ano</button>' : '<a class="btn btn-primary btn-sm" href="#/comecar">Começar o meu</a>'}</div>`;
  }

  /* ---------- helpers de UI ---------- */
  const statusBadge = (s, T = PS.termos('EF')) => `<span class="badge ${PS.STATUS[s][1]}">${T.status[s]}</span>`;
  const lessonCodes = (L) => { const a = PS.lessonData(L); return a && a.habs && a.habs.length ? a.habs : PS.suggest(L); };
  const lessonTitle = (L) => {
    const a = PS.lessonData(L);
    if (a && a.tema) return a.tema;
    if (PS.ehOutro(PS.atrib(L.atribId))) { const item = PS.itemDaAula(L); return item ? item.texto : 'Sem conteúdo planejado'; } // B1
    const c = lessonCodes(L)[0]; const it = c && PS.B.byCode[c];
    return it ? `${it.c} · ${PS.temaDe(it, PS.atrib(L.atribId)?.comp)}` : TA(L.atribId).semPlanejado;
  };
  const periodLabel = (i) => PS.compute().periods[i]?.nome || '';
  /* de onde vem a aula (Pedagógico 06, seção 1): "1º bimestre · aula 2 de 4 desta habilidade", por etapa */
  const origemCurta = (L) => PS.textosAula(etapaDe(L.atribId)).origem(PS.origemDaAula(L));
  function origemHTML(L, comLink = true) {
    const o = PS.origemDaAula(L), X = PS.textosAula(etapaDe(L.atribId)), it = o.code && PS.B.byCode[o.code], selo = X.selo(o), bloco = X.bloco(o);
    const t = PS.turma(PS.atrib(L.atribId).turmaId), ajudaDupla = bloco ? `<br><br>${X.dupla.ajuda(t.etapa === 'EF' && t.ano <= 5)}` : '';
    if (o.outro) { // B1: o conteúdo do professor no lugar da habilidade, com a etiqueta "sem habilidade da BNCC"
      const XO = X.outro, link = comLink ? `<button type="button" class="linkbtn origem-a" data-act="ver-plan" data-atrib="${L.atribId}" data-p="${o.p}" data-item="${o.item ? o.item.id : ''}">${o.vazio ? XO.abrirPlanejamento : X.verPlanejamento}</button>` : '';
      return `<div class="origem ${o.vazio ? 'vazio' : ''}"><div class="origem-top"><div class="origem-t">${esc(X.origem(o))}</div>
          <details class="origem-ajuda"><summary aria-label="Por que esta aula?">ⓘ</summary><p>${XO.ajuda}${ajudaDupla}</p></details></div>
        ${bloco ? `<span class="origem-selo origem-dupla">${bloco}</span>` : ''}
        ${o.item ? `<div class="origem-h origem-outro"><span class="outro-tag">${XO.etiqueta(o.item)}</span><span class="outro-txt">${esc(o.item.texto)}${o.item.codigo ? ` <span class="item-cod" title="Código da rede">${esc(o.item.codigo)}</span>` : ''}</span></div>` : `<div class="origem-h">${XO.vazio}</div>`}${link}</div>`;
    }
    const link = comLink ? `<button type="button" class="linkbtn origem-a" data-act="ver-plan" data-atrib="${L.atribId}" data-p="${o.p}" data-code="${o.code || ''}">${o.vazio ? X.abrirPlanejamento : X.verPlanejamento}</button>` : '';
    return `<div class="origem ${o.vazio ? 'vazio' : ''}"><div class="origem-top"><div class="origem-t">${esc(X.origem(o))}</div>
        <details class="origem-ajuda"><summary aria-label="Por que esta ${TA(L.atribId).aula}?">ⓘ</summary><p>${X.ajuda}${ajudaDupla}</p></details></div>
      ${selo ? `<span class="origem-selo">${selo}</span>` : ''}${bloco ? `<span class="origem-selo origem-dupla">${bloco}</span>` : ''}
      ${it && !o.vazio ? `<div class="origem-h"><span class="code">${it.c}</span> ${esc(it.t)}</div>` : ''}${link}</div>`;
  }

  /* ---------- Início ---------- */
  const TIPS = [
    'Planeje a semana, não só a aula. Olhe as próximas aulas de cada turma juntas: fica mais fácil dar sequência.',
    'Combine as regras da turma na primeira semana e retome sempre. Combinados claros poupam tempo de aula.',
    'Termine cada aula com uma pergunta de saída. Em 2 minutos você descobre quem aprendeu e quem precisa de retomada.',
    'Turmas do mesmo ano podem usar o mesmo plano, com ajustes. Use “Copiar para outra turma” no plano de aula.',
    'Depois de cada aula, anote em uma linha o que funcionou. No ano que vem, seu planejamento já começa pronto.',
  ];
  const TIPS_EI = [
    'Prepare o espaço antes da proposta: materiais ao alcance das crianças já são metade do convite.',
    'Anote uma fala ou uma descoberta por dia. Em pouco tempo, você tem um retrato do desenvolvimento de cada criança.',
    'Os momentos de cuidado (chegada, alimentação, higiene, sono) também são momentos de aprendizagem: planeje-os com a mesma atenção.',
  ];
  function viewInicio() {
    const st = PS.state, p = st.profile, C = PS.compute(), T = TG(), ei = soEI();
    const fd = focusDate(), today = D.today();
    const total = C.lessons.length;
    const ready = C.lessons.filter((L) => ['ready', 'done'].includes(PS.lessonStatus(L))).length;
    const done = C.lessons.filter((L) => PS.lessonStatus(L) === 'done').length;
    const temPlano = PS.temAlgumPlano(); // a frase do planejamento some depois do 1º plano (rascunho ou escrito)
    let planned = 0, worked = 0;
    st.atribs.filter((a) => !PS.ehOutro(a)).forEach((a) => { planned += PS.planFor(a.id).periodos.flat().length; worked += PS.workedCodes(a.id).size; }); // B1: "Outros" não tem habilidade da BNCC
    const perWeek = Object.keys(st.grade).length;
    const startsIn = D.diff(today, p.inicio);
    const sub = startsIn > 0 ? `Seu ano letivo começa em <b>${startsIn} dias</b> (${D.fmtY(p.inicio)}). Ótimo momento para deixar tudo pronto.` : `Hoje é ${D.fmtDay(today)} · ${periodLabel(C.info[fd]?.p ?? 0)}.`;
    const next = C.lessons.filter((L) => L.date >= fd && !PS.ehContinuacao(L)).slice(0, 7); // aula dupla junta: uma linha
    const firstWeek = C.lessons.filter((L) => L.date < D.add(D.weekStart(C.days[0] || p.inicio), 7));
    const map = { anual: 'plan', grade: 'grade', aula: 'semana', bncc: 'bncc', tempo: 'semana' };
    const ent = PS.entregas(p), FREQ = { semanal: 'toda semana', quinzenal: 'a cada 15 dias', mensal: 'todo mês' }; // entrega à coordenação
    const all = {
      grade: ['Confira sua grade horária', 'Ajuste os horários com um clique', '#/grade', !!st.flags.gradeVista],
      plan: [`Revise o planejamento do 1º ${PS.DIVISOES[p.divisao].nome}`, ei ? 'Os objetivos já estão distribuídos' : 'As habilidades já estão distribuídas', '#/planejamento', !!st.flags.planVisto],
      semana: [`Planeje a primeira semana de ${T.aulas}`, `${firstWeek.filter((L) => PS.lessonStatus(L) !== 'none').length} de ${firstWeek.length} ${T.aulas} com plano`, '#/aulas', firstWeek.length > 0 && firstWeek.every((L) => PS.lessonStatus(L) !== 'none')],
      cal: ['Adicione feriados e eventos da sua rede', 'Conselhos de classe, reuniões, feriados locais', '#/calendario', !!st.flags.calVisto],
      bncc: [ei ? 'Conheça os objetivos dos seus grupos' : 'Conheça as habilidades dos seus anos', 'Busque por código, tema ou palavra', '#/bncc', !!st.flags.bnccVisto],
      docs: ['Exporte o planejamento anual para a coordenação', 'PDF pronto para entregar', '#/planejamento', !!st.flags.exportou],
      docsPeriodo: [`Exporte o planejamento e ${ei ? 'as propostas' : 'os planos de aula'} do ${PS.DIVISOES[p.divisao].nome}`, `Um PDF por ${PS.DIVISOES[p.divisao].nome}, a partir do planejamento anual`, '#/planejamento', !!st.flags.exportouPeriodo],
      docsSemana: [`Exporte ${ei ? 'as propostas' : 'os planos de aula'} da semana`, `Você entrega ${ent.filter((x) => FREQ[x]).map((x) => FREQ[x]).join(', ')}`, '#/aulas', !!st.flags.exportouSemana],
    };
    const docs = ent.includes('nao') ? [] : ['docs', ...(ent.includes('periodo') ? ['docsPeriodo'] : []), ...(ent.some((x) => FREQ[x]) ? ['docsSemana'] : [])];
    const order = [...new Set([...p.desafios.map((d) => (d === 'docs' ? docs[0] : map[d])), 'grade', 'plan', 'semana', 'cal', 'bncc', ...docs])].filter((k) => k && all[k]);
    const tips = ei ? TIPS_EI : TIPS, tip = tips[new Date().getDate() % tips.length];
    return `<div class="v-inicio"><div class="page-head"><div><h1>Olá, ${esc(p.nome)}!</h1><p>${sub}</p></div>
      <div class="page-actions"><a class="btn btn-primary" href="#/aulas">Planejar ${T.aulas}</a></div></div>
      ${PS.cloud.bannerHTML()}
      <div class="grid-4">
        <div class="card stat"><div class="stat-l">${T.Aulas} no ano</div><div class="stat-v">${total} <small>· ${perWeek}/semana</small></div><div class="bar"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></div><div class="muted" style="font-size:12.5px;margin-top:6px">${done} ${ei ? 'realizadas' : 'dadas'} até agora</div></div>
        <div class="card stat"><div class="stat-l">${ei ? 'Propostas prontas' : 'Aulas com plano pronto'}</div><div class="stat-v">${ready} <small>de ${total}</small></div><div class="bar giz"><i style="width:${total ? Math.round((ready / total) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">${ei ? 'Objetivos da BNCC trabalhados' : 'Habilidades da BNCC trabalhadas'}</div><div class="stat-v">${worked} <small>de ${planned}</small></div><div class="bar coral"><i style="width:${planned ? Math.round((worked / planned) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">Dias letivos previstos</div><div class="stat-v">${C.days.length} <small>/ 200 da LDB</small></div><div class="bar"><i style="width:${Math.min(100, Math.round((C.days.length / 200) * 100))}%"></i></div></div>
      </div>
      <div class="grid-2 mt">
        <div class="card card-pad"><div class="card-head"><div><h3>Próximas ${T.aulas}</h3>${temPlano ? '' : `<div class="muted inicio-frase" style="font-size:13px">${PS.fraseInicio(temEI(), ei)}</div>`}</div><a class="btn btn-ghost btn-sm" href="#/aulas">Ver semana</a></div>
          ${next.length ? next.map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a); return `<div class="lesson-row" data-act="open-lesson" data-id="${L.id}">
            <div class="lr-time"><b>${D.fmtDay(L.date)}</b>${L.time.split('–')[0]}</div>
            <div><div class="lr-t"><span class="swatch" style="background:${c.bar};margin-right:6px"></span>${esc(PS.atribLabel(a))}</div><div class="lr-d">${esc(lessonTitle(L))}</div><div class="lr-o">${esc(origemCurta(L))}</div></div>
            ${statusBadge(PS.lessonStatus(L), TA(a))}</div>`; }).join('') : `<p class="muted">Nenhuma ${T.aula} encontrada. Confira sua grade e o calendário.</p>`}
        </div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card card-pad"><h3>Seus primeiros passos</h3><div class="muted" style="font-size:13px;margin-bottom:10px">Na ordem do que mais te preocupa</div>
            <div class="check-list">${order.map((k) => { const [t, d, href, ok] = all[k]; return `<a class="check-item ${ok ? 'done' : ''}" href="${href}"><span class="ci"></span><span><div class="ct">${t}</div><div class="cd">${d}</div></span></a>`; }).join('')}</div></div>
          ${isBeginner() ? `<div class="tip tip-sofia"><div class="tip-owl" data-owl data-owl-view="head" data-owl-pose="wink" data-owl-delay="700"></div><div><h4>Dica da Sofia</h4><p>${tip}</p></div></div>` : ''}
        </div>
      </div></div>`;
  }

  /* ---------- Grade ---------- */
  function viewGrade() {
    const st = PS.state, p = st.profile;
    const turnos = Object.keys(PS.TURNOS).filter((t) => p.turnos.includes(t) || st.turmas.some((x) => x.turno === t));
    const days = [...p.dias].sort();
    const unplaced = Object.entries(st.unplaced || {}).filter(([id, n]) => n > 0 && PS.atrib(id));
    return `<div class="page-head"><div><h1>Grade horária</h1><p>${Object.keys(st.grade).length} ${TG().aulas} por semana. Clique em um horário para trocar a turma ou deixar vago.</p></div>
      <div class="page-actions"><button class="btn btn-ghost" data-act="auto-grade">Reorganizar automaticamente</button><button class="btn btn-light" data-act="print-grade">Imprimir</button></div></div>
      <div class="card card-pad"><div class="legend">${st.atribs.map((a) => { const c = PS.color(a), n = PS.gradeCount(st, a.id); return `<span class="legend-i"><span class="swatch" style="background:${c.bar}"></span>${esc(PS.atribLabel(a))} <span class="muted">${n}/${a.aulas}</span>${n < a.aulas ? ' ⚠️' : ''}</span>`; }).join('')}</div>
      ${unplaced.length ? `<div class="callout">⚠️ <span>${unplaced.map(([id, n]) => `${esc(PS.atribLabel(PS.atrib(id)))}: faltam ${n} aula(s)`).join(' · ')}. Adicione manualmente em um horário vago ou revise as aulas por semana no Perfil.</span></div>` : ''}</div>
      ${turnos.map((tu) => {
        const times = PS.slotTimes(tu, p.duracao, p), cfg = PS.TURNOS[tu], hor = PS.turnoHorario(tu, p);
        return `<div class="card card-pad mt"><div class="turno-title">${cfg.nome} <span class="muted" style="font-weight:600;font-size:13px">· ${TG().aulas} de ${p.duracao} min · ${hor.intervalo ? `intervalo de ${hor.intervalo} min` : 'sem intervalo'} · <a href="#/perfil" data-act="ir-horarios">mudar horários</a></span></div>
        <div class="grade-wrap"><table class="grade"><thead><tr><th></th>${days.map((d) => `<th>${PS.DOW_LONG[d]}</th>`).join('')}</tr></thead><tbody>
        ${times.map((tm, i) => `<tr><td class="time">${tm}</td>${days.map((d) => {
          const key = PS.slotKey(d, tu, i), a = PS.atrib(st.grade[key]);
          if (!a) return `<td><div class="cell" data-act="cell" data-key="${key}"><div class="plus">+</div></div></td>`;
          const c = PS.color(a), t = PS.turma(a.turmaId);
          return `<td><div class="cell filled" style="background:${c.bg};color:${c.fg}" data-act="cell" data-key="${key}"><div class="c1">${esc(t.nome)}</div><div class="c2">${esc(PS.nomeAtrib(a))}</div></div></td>`;
        }).join('')}</tr>${i + 1 === cfg.intervaloApos && i + 1 < cfg.n && hor.intervalo ? `<tr class="break"><td></td><td colspan="${days.length}"><div class="brk">Intervalo</div></td></tr>` : ''}`).join('')}
        </tbody></table></div></div>`;
      }).join('')}`;
  }

  /* ---------- Planejamento ---------- */
  function viewPlanejamento() {
    const st = PS.state, C = PS.compute();
    if (!st.atribs.length) return `<div class="page-head"><div><h1>Planejamento anual</h1><p>Você ainda não tem turmas com aulas. Ajuste no Perfil.</p></div></div>`;
    if (!PS.atrib(PS.ui.planAtrib)) PS.ui.planAtrib = (st.atribs.find((x) => PS.plano.atribLiberada(x.id)) || st.atribs[0]).id;
    const a = PS.atrib(PS.ui.planAtrib), t = PS.turma(a.turmaId), pl = PS.planFor(a.id);
    const livre = PS.plano.atribLiberada(a.id), pro = PS.plano.isPro();
    const T = TA(a), et = t.etapa, div = PS.DIVISOES[st.profile.divisao].nome, outro = PS.ehOutro(a);
    const sub = outro ? `Componente fora da BNCC: a BNCC não tem habilidades para ele. Digite ou cole os conteúdos de cada ${div}, na ordem em que você vai trabalhar. O ProfSimple distribui os conteúdos pelas aulas, como faz com as habilidades, e não inventa nenhum.`
      : et === 'EI' ? `Objetivos de aprendizagem e desenvolvimento em foco em cada ${div}, com os 5 campos de experiência em todos. Os objetivos voltam ao longo do ano nas brincadeiras e na rotina.`
      : et === 'EM' ? 'Sugestão do ProfSimple: a BNCC não diz em que série cada habilidade do Ensino Médio entra. Dividimos as habilidades que combinam com o seu componente entre as 3 séries, sem repetir. Ajuste ao currículo da sua rede.'
      : `Uma distribuição inicial das habilidades da BNCC por ${div}, na proporção das suas aulas. É um ponto de partida: ajuste à ordem do currículo da sua rede ou do seu livro.`;
    const worked = PS.workedCodes(a.id);
    const lessons = C.byAtrib[a.id] || [];
    const nH = pl.periodos.flat().length;
    const siblings = st.atribs.filter((x) => x.id !== a.id && PS.chaveComp(x) === PS.chaveComp(a) && PS.turma(x.turmaId).anoKey === t.anoKey);
    const foco = PS.ui.planFoco && PS.ui.planFoco.atribId === a.id ? PS.ui.planFoco : null; // veio do "Ver no Planejamento"
    const nAulas = (n) => (n ? `${n} ${n === 1 ? T.aula : T.aulas}` : `sem ${T.aula}`);
    return `<div class="page-head"><div><h1>Planejamento anual ${PS.year(st)}</h1><p>${sub}</p></div>
      <div class="page-actions">${livre && !outro ? '<button class="btn btn-ghost" data-act="redistribute">Redistribuir</button>' : ''}${pro ? '<button class="btn btn-light" data-act="print-all">Exportar todas as turmas</button><button class="btn btn-primary" data-act="print-plan">Exportar PDF</button>' : '<button class="btn btn-light" data-pro="pdf">🔒 Exportar PDF</button>'}</div></div>
      <div class="tabs">${st.atribs.map((x) => `<button class="tab ${x.id === a.id ? 'on' : ''}" data-act="plan-tab" data-id="${x.id}"><span class="swatch" style="background:${PS.color(x).bar}"></span>${esc(PS.atribLabel(x))}${PS.plano.atribLiberada(x.id) ? '' : ' 🔒'}</button>`).join('')}</div>
      ${livre ? '' : `<div class="card card-pad lock-card"><div class="lock-ic">🔒</div><div><h3>O planejamento de ${esc(t.nome)} é do Pro</h3><p class="muted">No plano Grátis, você planeja 1 turma, com todos os componentes dela: <b>${esc(PS.turma(PS.plano.turmaGratis())?.nome || '')}</b>. Dá para trocar qual é no Perfil.</p><div class="lock-teaser">${C.periods.map((pr) => `<span class="mini">${pr.nome}: ${PS.sequencia(a.id, pr.i).length} ${outro ? 'conteúdos' : T.habs} · ${lessons.filter((L) => L.p === pr.i).length} ${T.aulas}</span>`).join('')}</div><button class="btn btn-giz" data-pro="turma">Conhecer o Pro</button></div></div>`}
      ${livre && outro ? planOutroHTML(a, t, C, lessons, pro, siblings, foco) : ''}
      ${livre && !outro ? `
      ${et === 'EM' ? '<div class="tip" style="margin-bottom:16px"><div><h4>Dica</h4><p>Cada habilidade do Médio é ampla: use várias aulas para ela, com temas que você detalha a partir do currículo e do livro.</p></div></div>' : ''}
      <div class="card card-pad" style="margin-bottom:16px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <div><div class="stat-l">${T.Habs} no ano</div><div class="stat-v" style="font-size:24px">${nH}</div></div>
        <div><div class="stat-l">${T.Aulas} no ano</div><div class="stat-v" style="font-size:24px">${lessons.length}</div></div>
        <div style="flex:1;min-width:200px"><div class="stat-l">${et === 'EI' ? 'Trabalhados (propostas marcadas como realizadas)' : 'Trabalhadas (aulas marcadas como dadas)'}</div><div class="bar coral"><i style="width:${nH ? Math.round((worked.size / nH) * 100) : 0}%"></i></div><div class="muted" style="font-size:12.5px;margin-top:4px">${worked.size} de ${nH}</div></div>
        ${siblings.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => pro ? `<button class="btn btn-ghost btn-sm" data-act="copy-plan" data-to="${s.id}">Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>`).join('')}</div>` : ''}
      </div>
      ${et !== 'EI' && PS.blocos(a.id).length ? (() => { const XB = PS.textosAula(et).dupla; return `<label class="card card-pad dupla-sempre"><input type="checkbox" data-dupla-sempre="${a.id}" ${a.separarDuplas ? 'checked' : ''}><span><b>${XB.sempreSeparar}</b><small class="muted">${XB.sempreAjuda}</small></span></label>`; })() : ''}
      <div class="periods">${C.periods.map((pr) => {
        const codes = pl.periodos[pr.i] || [];
        const nA = lessons.filter((L) => L.p === pr.i).length;
        const porHab = PS.aulasPorHab(a.id, pr.i); // a mesma conta do "aula X de Y" do plano de aula
        return `<div class="period ${foco && foco.p === pr.i ? 'foco' : ''}" id="periodo-${pr.i}"><div class="period-h"><h3>${pr.nome}</h3><div class="pm">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${pr.dias.length} dias letivos</div>
          <div class="pexp">${pro ? `<button type="button" class="linkbtn" data-act="print-plan-periodo" data-p="${pr.i}">Planejamento (PDF)</button><button type="button" class="linkbtn" data-act="print-aulas-periodo" data-p="${pr.i}">${T.Aulas === 'Propostas' ? 'Propostas' : 'Planos de aula'} (PDF)</button>` : `<button type="button" class="linkbtn" data-pro="pdf">🔒 Planejamento (PDF)</button><button type="button" class="linkbtn" data-pro="pdf">🔒 ${T.Aulas === 'Propostas' ? 'Propostas' : 'Planos de aula'} (PDF)</button>`}</div>
          <div class="pr"><span class="mini">${nA} ${T.aulas}</span><span class="mini">${codes.length} ${T.habs}</span>${codes.length ? `<span class="mini">≈ ${(nA / codes.length).toFixed(1).replace('.', ',')} ${et === 'EI' ? 'propostas/objetivo' : 'aulas/hab.'}</span>` : ''}</div></div>
          ${codes.map((c, j) => { const it = PS.B.byCode[c]; if (!it) return ''; return `<div class="hab ${worked.has(c) ? 'worked' : ''} ${foco && foco.p === pr.i && foco.code === c ? 'foco' : ''}" data-code="${c}"><div class="hab-top"><span class="hab-id"><span class="code hab-code">${it.c}${worked.has(c) ? ' ✓' : ''}</span>${et === 'EI' ? '' : `<span class="hab-n ${porHab[c] ? '' : 'zero'}">${nAulas(porHab[c] || 0)}</span>`}</span><span class="hab-act">
            <button class="icon-btn" title="Mover para o período anterior" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="-1" ${pr.i === 0 ? 'disabled' : ''}>${PS.ICON.left}</button>
            <button class="icon-btn" title="Mover para o próximo período" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="1" ${pr.i === C.periods.length - 1 ? 'disabled' : ''}>${PS.ICON.right}</button>
            <button class="icon-btn" title="Remover do planejamento" data-act="hab-remove" data-code="${c}" data-p="${pr.i}">${PS.ICON.x}</button></span></div>
            ${conteudosHTML(PS.conteudosDe(c, a.comp))}<div class="hab-t" data-act="hab-toggle">${esc(it.t)}</div><div class="hab-u">${esc(it.u)}${it.y.length > 1 && it.c.startsWith('EF') ? ` · compartilhada (${it.y[0]}º–${it.y[it.y.length - 1]}º)` : ''}</div></div>`; }).join('')}
          <button class="add-hab" data-act="add-hab" data-p="${pr.i}">+ Adicionar ${T.hab}</button></div>`;
      }).join('')}</div>
      ${pl.removidas.length ? `<details class="card card-pad mt"><summary style="cursor:pointer;font-weight:700">${et === 'EI' ? 'Objetivos removidos' : 'Habilidades removidas'} (${pl.removidas.length})</summary><div style="margin-top:10px">${pl.removidas.map((c) => `<div class="hol-row"><span class="code hab-code">${c}</span><span class="hn">${esc(PS.B.byCode[c]?.t || '')}</span><button class="btn btn-ghost btn-xs" data-act="hab-restore" data-code="${c}">Devolver</button></div>`).join('')}</div></details>` : ''}` : ''}`;
  }

  /* ---------- B1 · Planejamento de um componente "Outros": conteúdos do professor por período (desenho 10, B1, item 2) ---------- */
  function planOutroHTML(a, t, C, lessons, pro, siblings, foco) {
    const pl = PS.planFor(a.id), X = PS.textosAula(t.etapa).outro, feitos = PS.itensTrabalhados(a.id), nI = pl.itens.flat().length;
    const nAulas = (n) => (n ? `${n} ${n === 1 ? 'aula' : 'aulas'}` : 'sem aula');
    return `<div class="card card-pad" style="margin-bottom:16px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <div><div class="stat-l">Conteúdos no ano</div><div class="stat-v" style="font-size:24px">${nI}</div></div>
        <div><div class="stat-l">Aulas no ano</div><div class="stat-v" style="font-size:24px">${lessons.length}</div></div>
        <div style="flex:1;min-width:200px"><div class="stat-l">Trabalhados (aulas marcadas como dadas)</div><div class="bar coral"><i style="width:${nI ? Math.round((feitos.size / nI) * 100) : 0}%"></i></div><div class="muted" style="font-size:12.5px;margin-top:4px">${feitos.size} de ${nI}</div></div>
        ${siblings.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => pro ? `<button class="btn btn-ghost btn-sm" data-act="copy-plan" data-to="${s.id}">Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>`).join('')}</div>` : ''}
      </div>
      ${t.etapa === 'EM' ? itinerarioHTML(a) : ''}
      ${PS.blocos(a.id).length ? (() => { const XB = PS.textosAula(t.etapa).dupla; return `<label class="card card-pad dupla-sempre"><input type="checkbox" data-dupla-sempre="${a.id}" ${a.separarDuplas ? 'checked' : ''}><span><b>${XB.sempreSeparar}</b><small class="muted">${XB.sempreAjuda}</small></span></label>`; })() : ''}
      <div class="periods">${C.periods.map((pr) => {
        const itens = pl.itens[pr.i] || [], nA = lessons.filter((L) => L.p === pr.i).length, porItem = PS.aulasPorItem(a.id, pr.i), ultimo = pr.i === C.periods.length - 1;
        return `<div class="period ${foco && foco.p === pr.i ? 'foco' : ''}" id="periodo-${pr.i}"><div class="period-h"><h3>${pr.nome}</h3><div class="pm">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${pr.dias.length} dias letivos</div>
          <div class="pexp">${pro ? `<button type="button" class="linkbtn" data-act="print-plan-periodo" data-p="${pr.i}">Planejamento (PDF)</button><button type="button" class="linkbtn" data-act="print-aulas-periodo" data-p="${pr.i}">Planos de aula (PDF)</button>` : '<button type="button" class="linkbtn" data-pro="pdf">🔒 Planejamento (PDF)</button><button type="button" class="linkbtn" data-pro="pdf">🔒 Planos de aula (PDF)</button>'}</div>
          <div class="pr"><span class="mini">${nA} aulas</span><span class="mini">${itens.length} ${itens.length === 1 ? 'conteúdo' : 'conteúdos'}</span>${itens.length ? `<span class="mini">≈ ${(nA / itens.length).toFixed(1).replace('.', ',')} aulas/conteúdo</span>` : ''}</div></div>
          ${itens.length ? '' : `<p class="muted item-vazio">${X.vazio}</p>`}
          ${itens.map((it, j) => `<div class="hab item ${feitos.has(it.id) ? 'worked' : ''} ${foco && foco.p === pr.i && foco.item === it.id ? 'foco' : ''}" data-item="${it.id}"><div class="hab-top"><span class="hab-id"><span class="item-n">${j + 1}.</span><span class="hab-n ${porItem[it.id] ? '' : 'zero'}">${nAulas(porItem[it.id] || 0)}</span>${it.codigo ? `<span class="item-cod" title="Código da rede">${esc(it.codigo)}</span>` : ''}${feitos.has(it.id) ? '<span class="hab-code">✓</span>' : ''}</span></div>
            <div class="item-t">${esc(it.texto)}</div>
            <div class="item-meta"><span class="item-tag">${X.etiqueta(it)}</span></div>
            <div class="item-rel">${it.relacionadas.map((c) => `<span class="code hab-code" title="${esc(PS.B.byCode[c]?.t || '')}">${c}</span>`).join('')}${it.relacionadas.length ? ' <span class="muted">(relacionadas)</span> ' : ''}<button type="button" class="linkbtn" data-act="item-rel" data-item="${it.id}">${it.relacionadas.length ? 'Mudar' : 'Relacionar habilidades da BNCC'}</button></div>
            <div class="item-acts">
              <button class="icon-btn" title="Subir" aria-label="Subir" data-act="item-move" data-item="${it.id}" data-dir="-1" ${j === 0 ? 'disabled' : ''}>${PS.ICON.up}</button>
              <button class="icon-btn" title="Descer" aria-label="Descer" data-act="item-move" data-item="${it.id}" data-dir="1" ${j === itens.length - 1 ? 'disabled' : ''}>${PS.ICON.down}</button>
              <button class="icon-btn" title="Mover para o período anterior" aria-label="Mover para o período anterior" data-act="item-move" data-item="${it.id}" data-periodo="${pr.i - 1}" ${pr.i === 0 ? 'disabled' : ''}>${PS.ICON.left}</button>
              <button class="icon-btn" title="Mover para o próximo período" aria-label="Mover para o próximo período" data-act="item-move" data-item="${it.id}" data-periodo="${pr.i + 1}" ${ultimo ? 'disabled' : ''}>${PS.ICON.right}</button>
              <button class="icon-btn" title="Editar" aria-label="Editar" data-act="item-editar" data-item="${it.id}">${PS.ICON.edit}</button>
              <button class="icon-btn" title="Remover" aria-label="Remover" data-act="item-del" data-item="${it.id}">${PS.ICON.x}</button></div></div>`).join('')}
          <div class="item-add"><button class="add-hab" data-act="item-novo" data-p="${pr.i}">+ Adicionar conteúdo</button><button class="add-hab" data-act="item-colar" data-p="${pr.i}">Colar uma lista</button></div></div>`;
      }).join('')}</div>`;
  }
  /* Médio: eixo estruturante e competências comuns (Res. CNE/CEB nº 4/2025), com o texto da norma; opcionais, como etiquetas */
  function itinerarioHTML(a) {
    const I = PS.ITINERARIOS, comp = a.competencias || [], e = a.eixo && I.eixos.find((x) => x.n === a.eixo);
    return `<div class="card card-pad itin" style="margin-bottom:16px"><h3>Itinerário formativo <span class="muted" style="font-weight:600;font-size:13px">(opcional)</span></h3>
      <p class="muted itin-sub">Etiquetas do componente, com o texto da ${esc(I.fonte.norma)}. Não são habilidades da BNCC.</p>
      <div class="field"><label for="itin-eixo">Eixo estruturante</label><select id="itin-eixo" class="select" data-itin-eixo="${a.id}"><option value="">Nenhum</option>${I.eixos.map((x) => `<option value="${x.n}" ${a.eixo === x.n ? 'selected' : ''}>${esc(PS.rotuloEixo(x.n))}</option>`).join('')}</select>
        ${e ? `<p class="itin-desc"><b>${esc(e.nome)}:</b> ${esc(PS.eixoDescricao(e.n))}</p>` : ''}</div>
      <details class="itin-det" ${comp.length ? 'open' : ''}><summary>Competências comuns <span class="muted">(${comp.length} de ${I.competencias.length})</span></summary>
        <div class="itin-comp">${I.competencias.map((x) => `<label><input type="checkbox" data-itin-comp="${a.id}" value="${x.n}" ${comp.includes(x.n) ? 'checked' : ''}><span><b>${PS.rotuloCompetencia(x.n)}.</b> ${esc(x.texto)}</span></label>`).join('')}</div></details>
      <p class="muted itin-fonte">Fonte: ${esc(I.fonte.norma)}, ${esc(I.fonte.publicacao)} (eixos: ${esc(I.fonte.eixos)}; competências: Anexo).</p></div>`;
  }
  /* Perfil: componentes fora da BNCC (criar e editar). Só aparece com turmas do Fundamental ou do Médio. */
  const gruposOutros = () => { const vistos = new Map(); PS.state.atribs.filter(PS.ehOutro).forEach((a) => { const k = PS.chaveComp(a); if (!vistos.has(k)) vistos.set(k, []); vistos.get(k).push(a); }); return [...vistos.values()]; };
  function outrosPerfilHTML() {
    const st = PS.state; if (!st.turmas.some((t) => t.etapa !== 'EI')) return '';
    const gs = gruposOutros();
    return `<div class="card card-pad mt" id="outros-perfil"><div class="card-head"><div><h3>Componentes fora da BNCC</h3><div class="muted" style="font-size:13px">Parte diversificada ou itinerários, com nome livre. Os conteúdos ficam no Planejamento: o ProfSimple não inventa conteúdos.</div></div></div>
      ${gs.length ? `<div class="tbl-scroll"><table class="tbl outros-tbl"><thead><tr><th>Componente</th><th>Área mais próxima</th><th>Turmas</th></tr></thead><tbody>${gs.map((g) => { const a = g[0]; return `<tr><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span><b>${esc(PS.nomeAtrib(a))}</b>${a.eixo ? `<div class="muted" style="font-size:12.5px">${esc(PS.rotuloEixo(a.eixo))}</div>` : ''}<div class="outro-acts-l"><button class="btn btn-ghost btn-sm" data-act="outro-editar" data-id="${a.id}">Editar</button><button class="btn btn-ghost btn-sm" data-act="plan-ir" data-id="${a.id}">Conteúdos</button></div></td><td>${esc(PS.nomeArea(a.area))}</td><td>${g.map((x) => esc(PS.turma(x.turmaId)?.nome || '')).join(', ')}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted" style="font-size:14px">Nenhum ainda.</p>'}
      <button class="add-hab outro-novo" data-act="outro-novo">+ Adicionar componente fora da BNCC</button></div>`;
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
    // período da semana vista (semana sem aula: o período que contém a semana)
    const pSem = pIdx ?? C.periods.find((pr) => ws <= pr.to && D.add(ws, 6) >= pr.from)?.i;
    const XA = PS.textosAula(soEI() ? 'EI' : 'EF');
    const semPlanoP = pSem === undefined ? 0 : PS.aulasSemPlano(PS.aulasDoPeriodo(pSem)).length;
    const btnPeriodo = pSem === undefined ? '' : PS.plano.isPro()
      ? `<button class="btn btn-light" data-act="draft-period" data-p="${pSem}" ${semPlanoP ? '' : 'disabled'}>${XA.rascunhosPeriodo(periodLabel(pSem))}</button>`
      : `<button class="btn btn-light" data-pro="periodo">🔒 ${XA.rascunhosPeriodo(periodLabel(pSem))}</button>`;
    return `<div class="page-head"><div><h1>${aulasMenu()}</h1><p>${soEI() ? 'Cada proposta já vem com um objetivo sugerido pelo seu planejamento. Clique para montar a proposta.' : 'Cada aula já vem com a habilidade sugerida pelo seu planejamento. Clique para montar o plano.'}</p></div>
      <div class="page-actions">${PS.plano.isPro() ? `<button class="btn btn-light" data-act="print-week" ${weekLessons.length ? '' : 'disabled'}>${PS.ICON.print}Exportar a semana (PDF)</button><button class="btn btn-primary" data-act="draft-week" ${weekLessons.length === withPlan ? 'disabled' : ''}>Gerar rascunhos da semana</button>${btnPeriodo}` : `${PS.plano.contadorHTML()}<button class="btn btn-light" data-pro="pdf">🔒 Exportar a semana (PDF)</button><button class="btn btn-primary" data-pro="semana">🔒 Gerar rascunhos da semana</button>${btnPeriodo}`}</div></div>
      <div class="card card-pad" style="margin-bottom:14px"><div class="week-nav">
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="-1">${PS.ICON.left} Anterior</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="0">Hoje</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="1">Próxima ${PS.ICON.right}</button>
        <div class="week-title">Semana de ${D.fmt(days[0])} a ${D.fmt(days[days.length - 1])}${pIdx !== undefined ? ` · ${periodLabel(pIdx)}` : ''}</div>
        <span class="muted" style="font-size:13.5px;font-weight:600;margin-left:auto">${withPlan} de ${weekLessons.length} ${TG().aulas} com plano</span></div></div>
      <div class="week" style="--days:${days.length}">${days.map((d) => {
        const inf = C.info[d], ls = C.byDate[d] || [];
        let body;
        if (!inf) body = `<div class="day-off">Fora do ano letivo</div>`;
        else if (inf.kind !== 'letivo') body = `<div class="day-off">${esc(inf.label || 'Sem aula')}</div>`;
        else if (!ls.length) body = `<div class="day-off">Sem ${TG().aulas} suas neste dia</div>`;
        else body = ls.filter((L) => !PS.ehContinuacao(L)).map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a), bl = PS.blocoDaAula(L); return `<div class="lcard" style="--c:${c.bar}" data-act="open-lesson" data-id="${L.id}">
          <div class="lc1"><span>${PS.horaDaAula(L)}</span>${bl && bl.junto ? `<span class="lc-dupla">${bl.n === 2 ? 'Aula dupla' : `${bl.n} aulas seguidas`}</span>` : ''}</div><div class="lc2">${esc(PS.atribLabel(a))}</div><div class="lc3">${esc(lessonTitle(L))}</div><div class="lc4">${PS.plano.atribLiberada(L.atribId) ? statusBadge(PS.lessonStatus(L), TA(L.atribId)) : PS.plano.lockBadge()}</div></div>`; }).join('');
        const evs = inf?.eventos?.filter((e) => !e.semAula) || [];
        return `<div class="day ${d === today ? 'today' : ''}"><div class="day-h"><b>${PS.DOW_LONG[D.dow(d)]}</b><span>${D.fmt(d)}</span></div>${evs.map((e) => `<div class="mini" style="align-self:flex-start">📌 ${esc(e.nome)}</div>`).join('')}${body}</div>`;
      }).join('')}</div>${orfaosHTML()}`;
  }
  /* planos guardados sem aula (a grade ou o calendário mudou): nada se perde */
  function orfaosHTML() {
    const lista = PS.planosSemAula();
    if (!lista.length) return '';
    return `<div class="card card-pad mt" id="planos-sem-aula"><div class="card-head"><div><h3>Planos sem aula (${lista.length})</h3><div class="muted" style="font-size:13px">A grade ou o calendário mudou e estes planos ficaram sem uma aula da turma. Eles estão guardados: abra para copiar o que quiser para outra aula, ou apague.</div></div></div>
      <table class="tbl"><tbody>${lista.map((o) => { const a = PS.atrib(o.a.atribId); return `<tr><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(a ? PS.atribLabel(a) : 'Turma removida')}</td><td class="muted">era ${D.fmtDay(o.origem.slice(0, 10))}</td><td>${esc(o.a.tema || '(sem tema)')}</td><td>${statusBadge(o.a.status, TA(o.a.atribId))}</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-ghost btn-sm" data-act="orfao-ver" data-k="${esc(o.k)}">Abrir</button> <button class="btn btn-ghost btn-sm" data-act="orfao-del" data-k="${esc(o.k)}" style="color:var(--coral)">Apagar</button></td></tr>`; }).join('')}</tbody></table></div>`;
  }

  /* drawer do plano de aula */
  function drawer() {
    const C = PS.compute(), L0 = C.byId[PS.ui.drawer];
    if (!L0) return '';
    const L = PS.aulaPrincipal(L0); // aula dupla junta: o plano é o da 1ª aula
    const st = PS.state, a = PS.atrib(L.atribId), t = PS.turma(a.turmaId), data = PS.lessonData(L) || {};
    const sugg = PS.suggest(L), codes = data.habs && data.habs.length ? data.habs : sugg;
    const pl = PS.planFor(a.id), periodCodes = pl.periodos[L.p] || [];
    const list = [...new Set([...codes, ...periodCodes])];
    const status = PS.lessonStatus(L);
    const siblings = st.atribs.filter((x) => x.id !== a.id && PS.chaveComp(x) === PS.chaveComp(a) && PS.turma(x.turmaId).anoKey === t.anoKey);
    const bloqueio = PS.plano.motivoBloqueio(L);
    const XO = PS.ehOutro(a) ? PS.textosAula(t.etapa).outro : null; // B1: habilidades só como relacionadas
    if (XO) { const item = PS.itemDaAula(L); list.splice(0, list.length, ...new Set([...codes, ...((item && item.relacionadas) || [])])); }
    if (bloqueio) return lockedDrawer(L, a, data, sugg, bloqueio);
    const nova = !PS.lessonData(L) && !PS.plano.isPro();
    const T = TA(a), ei = t.etapa === 'EI', fase = PS.faseDaAula(L), ed = fase.editavel;
    // aula dada: o plano fica só para leitura (para mudar, "Desfazer"); "Depois da aula" continua aberto
    const f = (k, label, rows = 3, ph = '') => (ed || k === 'obs'
      ? `<div class="field"><label>${label}</label><textarea class="textarea" rows="${rows}" data-field="${k}" placeholder="${ph}">${esc(data[k] || '')}</textarea></div>`
      : data[k] ? `<div class="field"><label>${label}</label><p class="ro" data-ro="${k}">${esc(data[k])}</p></div>` : '');
    return `<div class="overlay" data-act="close-drawer"></div><aside class="drawer" role="dialog" aria-label="${T.Plano}">
      <div class="drawer-h" style="position:relative"><button class="icon-btn close-x" data-act="close-drawer" aria-label="Fechar">${PS.ICON.x}</button>
        <div style="display:flex;gap:8px;align-items:center"><span class="swatch" style="background:${PS.color(a).bar}"></span><span class="muted" style="font-weight:650;font-size:13px">${D.fmtDay(L.date)} · ${PS.horaDaAula(L)}</span></div>
        <h2>${esc(PS.atribLabel(a))}</h2><span class="fase-badge">${statusBadge(status, T)}</span></div>
      <div class="drawer-b">
        ${nova ? `<div class="muted plan-next">Plano Grátis: esta ${T.aula} será o plano ${PS.plano.usados() + 1} de ${PS.plano.LIMITE} de ${PS.plano.mesNome()}. Só conta quando você escrever ou gerar o rascunho.</div>` : ''}
        ${origemHTML(L)}
        ${duplaHTML(L, ed)}
        ${fase.status === 'done' ? `<p class="muted fase-dica">${PS.textosAula(t.etapa).leituraDada}</p>` : ''}
        ${ed ? `<div class="field"><label>${T.tema}</label><input class="input" data-field="tema" value="${esc(data.tema || '')}" placeholder="${ei ? 'Ex.: Brincadeiras com água e potes' : 'Ex.: Frações equivalentes'}"></div>
        <div class="field"><label>${XO ? XO.codesLabel : T.codesLabel}</label>${XO && !list.length ? `<p class="muted rel-vazio">${XO.semRelacionadas} <button type="button" class="linkbtn" data-act="ver-plan" data-atrib="${a.id}" data-p="${L.p}" data-item="${PS.itemDaAula(L)?.id || ''}">${PS.textosAula(t.etapa).verPlanejamento}</button></p>` : `<div class="hab-pick">${list.map((c) => `<label><input type="checkbox" data-hab="${c}" ${codes.includes(c) ? 'checked' : ''}><span><span class="code hab-code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}</span></label>`).join('')}</div>`}</div>`
          : `${data.tema ? `<div class="field"><label>${T.tema}</label><p class="ro" data-ro="tema">${esc(data.tema)}</p></div>` : ''}
        <div class="field"><label>${XO ? XO.codesLabel : T.codesLabel}</label>${codes.map((c) => `<p class="ro"><span class="code hab-code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}${XO ? ` <span class="muted">(${XO.relacionada})</span>` : ''}</p>`).join('') || '<p class="ro">—</p>'}</div>`}
        <div class="no-alunos" role="note">Não escreva nomes ou dados de alunos.</div>
        ${conteudosHTML(PS.conteudosDosCodigos(codes, a.comp))}
        ${f('objetivos', T.objetivos, 3, T.objetivosPh)}
        ${f('metodologia', ei ? T.metodologia : 'Sequência didática', 6, ei ? 'Acolhida, experiência, encerramento…' : 'Abertura, desenvolvimento, fechamento…')}
        ${f('recursos', T.recursos, 2)}
        ${f('avaliacao', T.avaliacao, 2)}
        ${T.tarefa ? f('tarefa', T.tarefa, 2) : ''}
        ${f('obs', T.depois, 2, T.depoisPh)}
        ${siblings.length ? `<div class="field"><label>Reaproveitar este plano</label><div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => PS.plano.isPro() ? `<button class="btn btn-ghost btn-sm" data-act="copy-lesson" data-to="${s.id}">Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(PS.turma(s.turmaId).nome)}</button>`).join('')}</div></div>` : ''}
      </div>
      ${faseHTML(L)}</aside>`;
  }
  /* aula dupla (B3, 07, seção 3.4): separar, juntar e o aviso de tempos, embaixo do destaque. Na aula dada, só leitura. */
  function duplaHTML(L, ed) {
    const a = PS.atrib(L.atribId), t = PS.turma(a.turmaId); if (t.etapa === 'EI') return '';
    const X = PS.textosAula(t.etapa).dupla, b = PS.blocoDaAula(L), av = PS.avisoTempo(L);
    let h = '';
    if (b && ed) {
      const planos = PS.planosDoBloco(L), dada = planos.some((x) => x.a.status === 'done'), esc0 = (PS.state.duplas || {})[b.principal];
      if (b.junto) h += `<button type="button" class="linkbtn dupla-a" data-act="dupla-separar">${X.separar}</button>`;
      else if (a.separarDuplas) h += `<p class="muted dupla-nota">${X.sempre}</p>`;
      else if (!dada) {
        const nota = esc0 === 'separar' ? X.separadas : planos.length ? X.comPlano : b.intervalo ? X.intervalo : X.separadas;
        h += `<p class="muted dupla-nota">${nota}</p><button type="button" class="linkbtn dupla-a" data-act="dupla-juntar">${planos.length ? X.juntarPlanos : X.juntar(b.n)}</button>${planos.length > 1 ? `<p class="muted dupla-nota">${X.somar}</p>` : ''}`;
      }
    }
    if (av) h += `<div class="callout dupla-tempo"><span>⏱</span><span>${X.tempo(av)} <button type="button" class="linkbtn" data-act="ajustar-tempos">${X.ajustar(av)}</button><small class="muted dupla-nota">${X.ajustarAjuda}</small></span></div>`;
    return h ? `<div class="dupla-bar">${h}</div>` : '';
  }
  /* uma ação principal por fase (Pedagógico 06, seção 2); a secundária fica discreta à esquerda. Nenhuma apaga o que foi escrito. */
  function faseHTML(L) {
    const X = PS.textosAula(etapaDe(L.atribId)), f = PS.faseDaAula(L);
    const btn = (acao, cls, extra = '') => `<button type="button" class="btn ${cls}" data-act="fase" data-val="${acao}" ${extra}>${X.acao[acao]}</button>`;
    // cada texto de apoio fica embaixo do botão que ele explica
    const notaSec = f.secundario === 'completar' ? X.ajudaCompletar : '', notaMain = f.status === 'none' && f.principal === 'gerar' ? X.ouEscreva : '';
    const sec = f.secundario === 'desfazer' ? `<button type="button" class="linkbtn fase-sec" data-act="fase" data-val="desfazer">${X.acao.desfazer}</button>`
      : f.secundario ? btn(f.secundario, 'btn-ghost btn-sm fase-sec', notaSec ? 'aria-describedby="fase-nota-sec"' : '') : '';
    let main = '';
    if (f.principal) main = btn(f.principal, `${f.principal === 'gerar' ? 'btn-giz' : 'btn-primary'} fase-main`, notaMain ? 'aria-describedby="fase-nota-main"' : '');
    else if (f.status === 'done') main = `<span class="fase-feita">✓ ${X.dadaEm(f.date)}</span>`;
    else if (f.status === 'ready') main = `<span class="fase-espera">${X.prontaAntes(f.date)}</span>`;
    const esq = sec ? `<div class="fase-col">${sec}${notaSec ? `<div class="fase-nota" id="fase-nota-sec">${notaSec}</div>` : ''}</div>` : '<span></span>';
    const dir = main ? `<div class="fase-col dir">${main}${notaMain ? `<div class="fase-nota" id="fase-nota-main">${notaMain}</div>` : ''}</div>` : '';
    return `<div class="drawer-f fase-${f.status}" data-fase="${f.status}" data-principal="${f.principal || ''}">${esq}${dir}</div>`;
  }
  /* escreveu na aula sem plano: o plano nasce como rascunho; troca só o rodapé e o selo, sem tirar o foco do campo */
  function atualizarFase(L) {
    const dr = document.querySelector('.drawer'); if (!dr) return;
    const T = TA(L.atribId), s = PS.faseDaAula(L).status;
    const ft = dr.querySelector('.drawer-f'); if (ft && ft.dataset.fase !== s) ft.outerHTML = faseHTML(L);
    const bd = dr.querySelector('.fase-badge'); if (bd) bd.innerHTML = statusBadge(s, T);
  }
  /* drawer trancado (turma fora do Grátis ou limite do mês): mostra a sugestão e o que já existe, sem editar */
  function lockedDrawer(L, a, data, sugg, motivo) {
    const TT = TA(a), ei = etapaDe(a) === 'EI';
    const T = { tema: 'Tema', objetivos: 'Objetivos', metodologia: ei ? TT.metodologia : 'Sequência didática', recursos: TT.recursos, avaliacao: TT.avaliacao, tarefa: 'Tarefa de casa', obs: ei ? 'Depois da proposta' : 'Depois da aula' };
    const has = Object.keys(T).filter((k) => data[k]);
    const msg = motivo === 'turma'
      ? `${ei ? 'A proposta de experiência' : 'O plano de aula'} desta turma é do Pro. No Grátis, você planeja 1 turma: <b>${esc(PS.turma(PS.plano.turmaGratis())?.nome || '')}</b> (dá para trocar no Perfil).`
      : `Você já criou os ${PS.plano.LIMITE} planos de aula de ${PS.plano.mesNome()} no plano Grátis. A contagem recomeça em ${PS.plano.proximoMes()}. Os planos que você já fez continuam abertos para editar.`;
    return `<div class="overlay" data-act="close-drawer"></div><aside class="drawer" role="dialog" aria-label="${TT.Plano}">
      <div class="drawer-h" style="position:relative"><button class="icon-btn close-x" data-act="close-drawer" aria-label="Fechar">${PS.ICON.x}</button>
        <div style="display:flex;gap:8px;align-items:center"><span class="swatch" style="background:${PS.color(a).bar}"></span><span class="muted" style="font-weight:650;font-size:13px">${D.fmtDay(L.date)} · ${PS.horaDaAula(L)}</span></div>
        <h2>${esc(PS.atribLabel(a))}</h2>${PS.plano.lockBadge()}</div>
      <div class="drawer-b">
        ${origemHTML(L, false)}
        <div class="card card-pad lock-card"><div class="lock-ic">🔒</div><div><p style="margin-top:0">${msg}</p><button class="btn btn-giz" data-pro="${motivo}">Conhecer o Pro</button></div></div>
        ${has.length ? `<div class="field"><label>O que já está neste plano</label>${has.map((k) => `<p class="ro"><b>${T[k]}:</b> ${esc(data[k])}</p>`).join('')}</div>` : ''}
      </div></aside>`;
  }
  /* aviso depois de mudar a grade: quantos planos foram junto com a turma e quantos ficaram guardados */
  const avisoPlanos = (r, base) => {
    const partes = [base];
    if (r.movidos) partes.push(`${r.movidos} ${r.movidos === 1 ? 'plano foi' : 'planos foram'} junto com a turma para outro horário.`);
    if (r.semAula) partes.push(`${r.semAula} ${r.semAula === 1 ? 'ficou guardado' : 'ficaram guardados'} em ${aulasMenu()} > Planos sem aula.`);
    PS.toast(partes.join(' '));
  };
  const ensureLesson = (L) => {
    const why = PS.plano.motivoBloqueio(L);
    if (why) { PS.plano.upsell(why); return null; }
    if (!PS.lessonData(L)) {
      PS.setLessonData(L, { status: 'draft', habs: PS.suggest(L), tema: '', objetivos: '', metodologia: '', recursos: '', avaliacao: '', tarefa: '', obs: '' });
      PS.plano.registrarCriacao(PS.idDoPlano(L)); // conta 1 no mês em que o plano foi criado (aula dupla junta: 1 por bloco)
    }
    return PS.lessonData(L);
  };
  const aulaAberta = () => { const L = PS.compute().byId[PS.ui.drawer]; return L && PS.aulaPrincipal(L); };
  const contaCriacao = (L) => PS.plano.registrarCriacao(PS.idDoPlano(L)); // rascunhos em lote contam no mês, como um por um

  /* ---------- Chamada e diário (Pedagógico 06, seções 3.3 e 3.4): nenhum dado de aluno ---------- */
  const DIARIO_NOME = 'Chamada e diário';
  function viewDiario() {
    const st = PS.state, C = PS.compute();
    if (!st.atribs.length) return `<div class="page-head"><div><h1>${DIARIO_NOME}</h1><p>Você ainda não tem turmas com aulas. Ajuste no Perfil.</p></div></div>`;
    if (!PS.atrib(PS.ui.diarioAtrib)) PS.ui.diarioAtrib = st.atribs[0].id;
    const a = PS.atrib(PS.ui.diarioAtrib), et = etapaDe(a), T = TA(a), X = PS.textosAula(et), XF = X.folha, XD = X.diario;
    const pf = PS.prefsFolha(a.id), okCh = PS.plano.liberado('chamada'), okDi = PS.plano.liberado('diario');
    const dias = PS.diarioPorDia(a.id), r = PS.resumoDiario(a.id);
    const sr = r.semRegistro, srTxt = sr.slice(0, 12).map(D.fmt).join(', ') + (sr.length > 12 ? ` e mais ${sr.length - 12}` : '');
    return `<div class="page-head"><div><h1>${DIARIO_NOME}</h1><p>A folha de chamada com as datas das suas ${TG().aulas} e o registro do que já foi dado, para imprimir ou salvar em PDF. Nenhum dado de aluno fica no app: os nomes você escreve à mão na folha.</p></div></div>
      <div class="tabs">${st.atribs.map((x) => `<button class="tab ${x.id === a.id ? 'on' : ''}" data-act="diario-tab" data-id="${x.id}"><span class="swatch" style="background:${PS.color(x).bar}"></span>${esc(PS.atribLabel(x))}</button>`).join('')}</div>
      <div class="card card-pad" id="folha-chamada"><div class="card-head"><div><h3>Folha de chamada</h3><div class="muted" style="font-size:13px">${XF.sub}</div></div></div>
        <div class="folha-prefs">
          <div class="field"><label>${XF.colunas}</label><div class="seg" role="group" aria-label="${XF.colunas}"><button type="button" class="seg-b ${pf.coluna === 'aula' ? 'on' : ''}" data-act="folha-coluna" data-val="aula" aria-pressed="${pf.coluna === 'aula'}">${XF.porAula}</button><button type="button" class="seg-b ${pf.coluna === 'dia' ? 'on' : ''}" data-act="folha-coluna" data-val="dia" aria-pressed="${pf.coluna === 'dia'}">${XF.porDia}</button></div></div>
          <div class="field"><label for="folha-linhas">${XF.linhas}</label><input type="number" class="num-in" id="folha-linhas" data-folha="linhas" min="${PS.FOLHA.minLinhas}" max="${PS.FOLHA.maxLinhas}" value="${pf.linhas}" inputmode="numeric"><div class="muted folha-ajuda">${XF.linhasAjuda}</div></div>
        </div>
        <div class="ch-list">${C.periods.map((pr) => { const fo = PS.folhaChamada(a.id, pr.i); return `<div class="ch-row"><div><b>${pr.nome}</b><div class="muted">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${XF.resumo(fo)}</div></div>${okCh ? `<button class="btn btn-light btn-sm" data-act="print-chamada" data-p="${pr.i}" ${fo.colunas.length ? '' : 'disabled'}>${PS.ICON.print}Folha (PDF)</button>` : `<button class="btn btn-light btn-sm" data-pro="chamada">🔒 Folha (PDF)</button>`}</div>`; }).join('')}</div>
        <p class="muted folha-aviso">${XF.aviso}</p></div>
      <div class="card card-pad mt" id="diario"><div class="card-head"><div><h3>${XD.titulo}</h3><div class="muted" style="font-size:13px">${XD.sub}</div></div>${dias.length ? (okDi ? `<button class="btn btn-light btn-sm" data-act="print-diario">${PS.ICON.print}Diário (PDF)</button>` : `<button class="btn btn-light btn-sm" data-pro="diario">🔒 Diário (PDF)</button>`) : ''}</div>
        <div class="dia-resumo"><span class="mini">${XD.resumo(r)}</span></div>
        ${dias.length ? dias.map((d) => `<div class="dia-item"><div class="dia-d"><b>${D.fmtDay(d.date)}</b><span class="muted">${periodLabel(d.p)}${et !== 'EI' && d.aulas > 1 ? ` · ${XD.aulas(d.aulas, d.seguidas)}` : ''}</span></div>
          <div class="dia-x"><div class="dia-t">${esc(d.temas.join('; ') || '—')}</div>${d.habs.length ? `<div class="dia-c">${d.habs.map((c) => `<span class="code hab-code">${c}</span>`).join('')}${d.relacionadas ? '<span class="muted rel-lab">(relacionadas)</span>' : ''}</div>` : ''}${d.obs.length ? `<div class="dia-o muted">${esc(d.obs.join(' / '))}</div>` : ''}</div>
          <button type="button" class="btn btn-ghost btn-xs dia-copiar" data-act="copiar-dia" data-date="${d.date}">${XD.copiar}</button></div>`).join('') : `<p class="muted">${XD.vazio}</p>`}
        ${sr.length ? `<div class="callout dia-sem"><span>📌</span><span><b>${XD.semRegistro}:</b> ${srTxt}. ${XD.semRegistroAjuda}</span></div>` : ''}
      </div>`;
  }

  /* ---------- BNCC ---------- */
  function viewBNCC() {
    const st = PS.state;
    if (!PS.ui.bncc) {
      const a = st.atribs[0], t = a && PS.turma(a.turmaId);
      PS.ui.bncc = { q: '', etapa: t ? t.etapa : 'EF', comp: a && !PS.ehOutro(a) ? a.comp : '', ano: t ? String(t.ano) : '', limit: 40 };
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
    const canAdd = (it) => st.atribs.some((a) => !PS.ehOutro(a) && PS.comp(a.comp).pools.includes(it.k) && it.y.includes(PS.turma(a.turmaId).ano) && PS.turma(a.turmaId).etapa === it.c.slice(0, 2));
    const anoLbl = (n) => f.etapa === 'EI' ? PS.EI_GRUPOS[n] : `${n}º ano`;
    return `<div class="page-head"><div><h1>BNCC</h1><p>As ${PS.B.items.length.toLocaleString('pt-BR')} habilidades e objetivos de aprendizagem e desenvolvimento da BNCC, pesquisáveis.</p></div></div>
      <div class="card card-pad"><div class="filters">
        <input class="input" placeholder="Buscar por código, palavra ou tema (ex.: frações, EF06MA07)" data-bncc="q" value="${esc(f.q)}">
        <select class="select" data-bncc="etapa">${[['EI', 'Educação Infantil'], ['EF', 'Ensino Fundamental'], ['EM', 'Ensino Médio']].map(([v, t]) => `<option value="${v}" ${f.etapa === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="select" data-bncc="comp"><option value="">Todos os componentes</option>${comps.map((c) => `<option value="${c.id}" ${f.comp === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
        <select class="select" data-bncc="ano" ${anos.length ? '' : 'disabled'}><option value="">${anos.length ? 'Todos os anos' : 'Sem seriação (1ª–3ª)'}</option>${anos.map((n) => `<option value="${n}" ${f.ano === String(n) ? 'selected' : ''}>${anoLbl(n)}</option>`).join('')}</select>
      </div>
      <div class="muted" style="font-size:13px;margin-bottom:6px">${res.length} resultado(s)</div>
      ${res.slice(0, f.limit).map((it) => `<div class="bncc-item"><div><span class="code hab-code">${it.c}</span><div class="bncc-meta">${f.etapa === 'EM' ? '1ª–3ª série' : it.y.map(anoLbl).join(', ')}</div></div>
        <div><div class="bncc-t">${esc(it.t)}</div><div class="bncc-meta">${esc(it.u)}${it.o.length ? ` · ${esc(it.o.join('; '))}` : ''}</div></div>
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
    return `<div class="page-head"><div><h1>Calendário letivo ${PS.year(st)}</h1><p><b>${C.days.length} dias letivos</b> previstos (mínimo da LDB: 200). ${PS.temFeriadoUF(p) ? `Feriados nacionais e estaduais (${esc(p.uf)}) já descontados.` : 'Feriados nacionais já descontados.'}</p></div></div>
      <div class="grid-2b">
        <div class="card card-pad"><h3>Datas do ano letivo</h3><div class="muted" style="font-size:13px;margin-bottom:12px">Use o calendário oficial da sua rede, se já tiver.</div>
          <div class="row"><div class="field"><label>Início</label><input type="date" class="input" data-cal="inicio" value="${p.inicio}"></div><div class="field"><label>Fim</label><input type="date" class="input" data-cal="fim" value="${p.fim}"></div></div>
          <div class="row" style="margin-top:10px"><div class="field"><label>Recesso: início</label><input type="date" class="input" data-cal="recessoIni" value="${p.recessoIni || ''}"></div><div class="field"><label>Recesso: fim</label><input type="date" class="input" data-cal="recessoFim" value="${p.recessoFim || ''}"></div></div>
          <div class="field" style="margin-top:10px"><label>Divisão do ano</label><select class="select" data-cal="divisao">${Object.keys(PS.DIVISOES).map((k) => `<option value="${k}" ${p.divisao === k ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}s</option>`).join('')}</select></div>
          <div class="tbl-scroll mt"><table class="tbl"><thead><tr><th>Período</th><th>Início</th><th>Fim</th><th>Dias</th></tr></thead><tbody>
          ${C.periods.map((pr) => `<tr><td><b>${pr.nome}</b></td><td>${D.fmt(pr.inicio)}</td><td>${pr.i < C.periods.length - 1 ? `<input type="date" class="input" style="padding:6px 8px;font-size:13px" data-cal="pend" data-i="${pr.i}" value="${pr.to}">` : D.fmt(pr.fim)}</td><td>${pr.dias.length}</td></tr>`).join('')}
          </tbody></table></div></div>
        <div class="card card-pad"><h3>Feriados e eventos</h3><div class="muted" style="font-size:13px;margin-bottom:8px">Desmarque o que não for folga na sua rede. Adicione feriados locais, conselhos e reuniões.</div>
          ${hols.map((h) => `<div class="hol-row"><input type="checkbox" class="toggle" data-cal="hol" data-date="${h.date}" ${st.cal.ignorar.includes(h.date) ? '' : 'checked'}><span class="hd">${D.fmtDay(h.date)}</span><span class="hn">${esc(h.nome)} <span class="muted" style="font-size:12px">${h.tipo}</span>${h.aviso ? `<span class="hol-aviso">${esc(h.aviso)}</span>` : ''}</span></div>`).join('')}
          ${st.cal.eventos.map((e) => `<div class="hol-row"><span style="width:16px">📌</span><span class="hd">${D.fmtDay(e.date)}</span><span class="hn">${esc(e.nome)} ${e.semAula ? '<span class="badge b-none">sem aula</span>' : ''}</span><button class="icon-btn" data-act="ev-del" data-id="${e.id}">${PS.ICON.x}</button></div>`).join('')}
          <div class="row" style="margin-top:12px;align-items:flex-end"><div class="field" style="flex:0 0 150px;min-width:140px"><label>Data</label><input type="date" class="input" id="ev-date" min="${p.inicio}" max="${p.fim}"></div><div class="field"><label>Evento</label><input class="input" id="ev-nome" placeholder="Ex.: Conselho de classe"></div></div>
          <div class="no-alunos" role="note" style="margin-top:8px">Não escreva nomes ou dados de alunos.</div>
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
  const turnosEmUso = () => { const st = PS.state; return Object.keys(PS.TURNOS).filter((t) => st.profile.turnos.includes(t) || st.turmas.some((x) => x.turno === t)); };
  function horariosHTML() {
    const p = PS.state.profile, turnos = turnosEmUso(), avisos = PS.avisosHorario(p, turnos);
    return `<div class="card card-pad mt" id="horarios"><h3>Horários da escola</h3><div class="muted" style="font-size:13px">Mudar o horário só muda as horas mostradas. A grade e os planos continuam iguais.</div>
      <div class="hor-list">${turnos.map((tu) => {
        const cfg = PS.TURNOS[tu], h = PS.turnoHorario(tu, p), f = PS.turnoFaixa(tu, p);
        const opts = [...new Set([...PS.INTERVALOS, h.intervalo])].sort((x, y) => x - y);
        return `<div class="hor-row"><div class="hor-nome"><b>${cfg.nome}</b><span class="muted">${cfg.n} ${TG().aulas} de ${p.duracao} min, das ${PS.hhmm(f.a)} às ${PS.hhmm(f.b)}${h.intervalo ? ` · intervalo depois da ${cfg.intervaloApos}ª` : ', sem intervalo'}</span></div>
          <label class="hor-f">Primeira ${TG().aula}<input type="time" class="input" data-hor="inicio" data-turno="${tu}" value="${h.inicio}" aria-label="Primeira ${TG().aula}, ${cfg.nome}"></label>
          <label class="hor-f">Intervalo<select class="select" data-hor="intervalo" data-turno="${tu}" aria-label="Intervalo, ${cfg.nome}">${opts.map((m) => `<option value="${m}" ${m === h.intervalo ? 'selected' : ''}>${m ? `${m} min` : 'Sem intervalo'}</option>`).join('')}</select></label></div>`;
      }).join('')}</div>
      ${avisos.length ? `<div class="callout">⚠️ <span>${avisos.map(esc).join(' ')} Confira o horário de início.</span></div>` : ''}</div>`;
  }
  function viewPerfil() {
    const st = PS.state, p = st.profile;
    const EXP = { comecando: 'Vou começar agora', menos1: 'Menos de 1 ano', '1a3': '1 a 3 anos', '3a5': '3 a 5 anos', mais5: 'Mais de 5 anos' };
    const ENT = { semanal: 'Semanal', quinzenal: 'Quinzenal', mensal: 'Mensal', periodo: `Por ${PS.DIVISOES[p.divisao].nome}`, anual: 'Planejamento anual', nao: 'Não entrega' };
    return `<div class="page-head"><div><h1>Perfil</h1><p>Suas respostas às perguntas iniciais e as turmas que você leciona.</p></div>
      <div class="page-actions"><button class="btn btn-ghost" data-act="redo-ob">Refazer as perguntas iniciais</button></div></div>
      <div class="grid-2b">
        <div class="card card-pad"><h3>Sobre você</h3><table class="tbl"><tbody>
          <tr><td class="muted">Nome</td><td><b>${esc(p.nome)}</b></td></tr>
          <tr><td class="muted">Experiência</td><td>${EXP[p.experiencia] || '—'}</td></tr>
          <tr><td class="muted">Rede(s)</td><td>${p.redes.map((r) => r[0].toUpperCase() + r.slice(1)).join(', ') || '—'}</td></tr>
          <tr><td class="muted">Estado</td><td>${p.uf || '—'}</td></tr>
          <tr><td class="muted">Aulas de</td><td>${p.duracao} min · ${p.dias.map((d) => PS.DOW[d]).join(', ')}</td></tr>
          <tr><td class="muted">Entrega à coordenação</td><td>${PS.entregas(p).map((x) => ENT[x]).join(', ') || '—'}</td></tr>
        </tbody></table></div>
        <div class="card card-pad"><h3>Seus dados</h3>${PS.cloud.dataCardHTML() ?? `<p class="muted" style="font-size:14px">Seus dados ficam salvos só neste navegador. Nenhum dado de aluno é coletado.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-act="export-json">Baixar uma cópia dos meus dados</button><button class="btn btn-ghost btn-sm" data-restore>Restaurar de um arquivo</button><button class="btn btn-ghost btn-sm" data-act="reset" style="color:var(--coral)">Apagar tudo e recomeçar</button></div>`}
          <p class="muted" style="font-size:12.5px;margin-top:16px">${legalNoAr() ? '<a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> · <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a> · <a href="reembolso.html" target="_blank" rel="noopener">Cancelamento e reembolso</a><br>' : ''}Habilidades: BNCC (MEC). Dados estruturados por <a href="https://github.com/bncc-dev/bncc-dados" target="_blank" rel="noopener">bncc.dev</a> (CC BY 4.0).</p></div>
      </div>
      ${PS.plano.cardHTML()}
      ${horariosHTML()}
      ${outrosPerfilHTML()}
      <div class="card card-pad mt"><div class="card-head"><div><h3>Turmas e aulas por semana</h3><div class="muted" style="font-size:13px">Mudou a atribuição? Ajuste aqui e reorganize a grade.</div></div><button class="btn btn-primary btn-sm" data-act="apply-atribs">Aplicar e reorganizar grade</button></div>
        <div class="tbl-scroll"><table class="tbl"><thead><tr><th>Turma</th><th>Turno</th><th>${soEI() ? TG().comp : 'Componente'}</th><th>${TG().porSemana}</th><th>Na grade</th></tr></thead><tbody>
        ${st.atribs.map((a) => { const t = PS.turma(a.turmaId); return `<tr><td><input class="input" style="padding:6px 10px;max-width:140px" data-turma="${t.id}" value="${esc(t.nome)}"></td><td>${PS.TURNOS[t.turno].nome}</td><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(PS.nomeAtrib(a))}</td><td><input type="number" min="0" max="15" class="num-in" data-atrib="${a.id}" value="${a.aulas}"></td><td>${PS.gradeCount(st, a.id)}</td></tr>`; }).join('')}
        </tbody></table></div></div>`;
  }

  const VIEWS = { inicio: viewInicio, grade: viewGrade, planejamento: viewPlanejamento, aulas: viewAulas, diario: viewDiario, bncc: viewBNCC, calendario: viewCalendario, perfil: viewPerfil };

  /* ---------- modais ---------- */
  function modal() {
    const m = PS.ui.modal, st = PS.state;
    if (m.type === 'cell') {
      const [, turno] = m.key.split('|');
      const opts = st.atribs.filter((a) => PS.turma(a.turmaId).turno === turno);
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>${PS.DOW_LONG[Number(m.key.split('|')[0])]} · ${PS.slotTimes(turno, st.profile.duracao, st.profile)[Number(m.key.split('|')[2])]}</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b" style="display:flex;flex-direction:column;gap:8px">${opts.map((a) => `<button class="opt" data-act="set-cell" data-atrib="${a.id}"><span class="swatch" style="background:${PS.color(a).bar};width:14px;height:14px;margin-top:3px"></span><span><div class="opt-t">${esc(PS.atribLabel(a))}</div><div class="opt-d">${PS.gradeCount(st, a.id)} de ${a.aulas} aulas na grade</div></span></button>`).join('')}
        <button class="opt" data-act="set-cell" data-atrib=""><span class="box"></span><span><div class="opt-t">Deixar vago</div></span></button></div></div>`;
    }
    if (m.type === 'orfao') {
      const o = PS.planosSemAula().find((x) => x.k === m.k); if (!o) { PS.ui.modal = null; return ''; }
      const a = PS.atrib(o.a.atribId), T = TA(o.a.atribId);
      const campos = [['tema', T.tema], ['objetivos', T.objetivos], ['metodologia', etapaDe(o.a.atribId) === 'EI' ? T.metodologia : 'Sequência didática'], ['recursos', T.recursos], ['avaliacao', T.avaliacao], ['tarefa', 'Tarefa de casa'], ['obs', T.depois]].filter(([k]) => o.a[k]);
      return `<div class="overlay" data-act="close-modal"></div><div class="modal" role="dialog" aria-label="Plano guardado"><div class="modal-h"><div><h3>${esc(a ? PS.atribLabel(a) : 'Plano guardado')}</h3><div class="muted" style="font-size:13px">Era a ${T.aula} de ${D.fmtDay(o.origem.slice(0, 10))}. Selecione e copie o texto para outra ${T.aula}.</div></div><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b">${(o.a.habs || []).length ? `<p><b>${T.codesLabel}:</b> ${o.a.habs.map((c) => `<span class="code">${c}</span>`).join(' ')}</p>` : ''}${campos.map(([k, label]) => `<p class="ro" style="white-space:pre-wrap"><b>${label}:</b> ${esc(o.a[k])}</p>`).join('') || '<p class="muted">Este plano está vazio.</p>'}
        <div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="btn btn-ghost btn-sm" data-act="orfao-del" data-k="${esc(o.k)}" style="color:var(--coral)">Apagar este plano</button></div></div></div>`;
    }
    if (m.type === 'tema-dada') { // Pedagógico 06, 2.3, regra 4
      const L = PS.compute().lessons.find((x) => x.id === m.id); if (!L) { PS.ui.modal = null; return ''; }
      const X = PS.textosAula(etapaDe(L.atribId));
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="tema-dada-t"><div class="modal-h"><h3 id="tema-dada-t">${X.pergunta} <span class="muted" style="font-weight:600">${X.perguntaSub}</span></h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><textarea class="textarea" id="tema-dada" rows="3" maxlength="2000">${esc(m.tema || '')}</textarea>
        <div class="no-alunos" role="note" style="margin-top:8px">${X.semNomes}</div>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">${X.cancelar}</button><button type="button" class="btn btn-primary" data-act="tema-dada-ok">${X.salvarDada}</button></div></div></div>`;
    }
    if (m.type === 'confirma-periodo') { // Pedagógico 06, 2.4
      const X = PS.textosAula(soEI() ? 'EI' : 'EF'), pr = PS.compute().periods[m.p];
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="periodo-t"><div class="modal-h"><h3 id="periodo-t">${X.rascunhosPeriodo(pr.nome)}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><p style="margin-top:0">${X.confirmaPeriodo(m.n, pr.nome)}</p>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">${X.cancelar}</button><button type="button" class="btn btn-primary" data-act="periodo-ok">${X.botaoPeriodo(m.n)}</button></div></div></div>`;
    }
    if (m.type === 'pick') {
      const a = PS.atrib(PS.ui.planAtrib), t = PS.turma(a.turmaId), pl = PS.planFor(a.id), T = TA(a);
      const used = new Set(pl.periodos.flat());
      const match = (it) => !used.has(it.c) && PS.casaBusca(it, m.q || ''); // código, texto e conteúdos relacionados
      let pool, tag = {};
      if (t.etapa === 'EM' && !m.all) { // Médio: o banco do componente, das 3 séries, com a série sugerida
        const banco = PS.emPool(a.comp); banco.forEach((x) => { tag[x.c] = x.serie ? `sugerida para a ${x.serie}ª série` : 'todas as séries'; });
        pool = banco.map((x) => PS.B.byCode[x.c]).filter((it) => it && match(it));
      } else pool = PS.B.items.filter((it) => PS.comp(a.comp).pools.includes(it.k) && (m.all || t.etapa === 'EM' || it.y.includes(t.ano)) && match(it));
      const outros = t.etapa === 'EM' ? 'Incluir toda a área' : T.pickOutros;
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>Adicionar ao ${PS.compute().periods[m.p].nome} · ${esc(PS.atribLabel(a))}</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b"><div class="row" style="align-items:center"><input class="input" id="pick-q" placeholder="${T.pick}" value="${esc(m.q || '')}"><label style="flex:0 0 auto;display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" class="toggle" data-act="pick-all" ${m.all ? 'checked' : ''}> ${outros}</label></div>
        <div style="margin-top:10px">${pool.slice(0, 60).map((it) => `<div class="bncc-item" style="grid-template-columns:100px 1fr auto"><span class="code hab-code">${it.c}</span><div class="bncc-t" style="font-size:13.5px">${conteudosHTML(PS.conteudosDe(it.c, a.comp))}${esc(it.t)}<div class="bncc-meta">${esc(it.u)}${tag[it.c] ? ` · ${tag[it.c]}` : ''}</div></div><button class="btn btn-ghost btn-xs" data-act="pick-hab" data-code="${it.c}">Adicionar</button></div>`).join('') || `<p class="muted">${t.etapa === 'EI' ? 'Nenhum objetivo disponível' : 'Nenhuma habilidade disponível'} com esse filtro.</p>`}</div></div></div>`;
    }
    if (m.type === 'bncc-add') {
      const it = PS.B.byCode[m.code];
      const opts = st.atribs.filter((a) => !PS.ehOutro(a) && PS.comp(a.comp).pools.includes(it.k) && it.y.includes(PS.turma(a.turmaId).ano) && PS.turma(a.turmaId).etapa === it.c.slice(0, 2));
      const C = PS.compute();
      return `<div class="overlay" data-act="close-modal"></div><div class="modal"><div class="modal-h"><h2>Adicionar <span class="code">${it.c}</span> ao planejamento</h2><button class="icon-btn" data-act="close-modal">${PS.ICON.x}</button></div>
        <div class="modal-b"><p class="bncc-t">${esc(it.t)}</p>${opts.map((a) => { const pl = PS.planFor(a.id); const inP = pl.periodos.findIndex((x) => x.includes(it.c)); if (!PS.plano.atribLiberada(a.id)) return `<div class="hol-row"><span class="hn"><b>${esc(PS.atribLabel(a))}</b></span><button class="btn btn-ghost btn-xs" data-pro="turma">🔒 Pro</button></div>`; return `<div class="hol-row"><span class="hn"><b>${esc(PS.atribLabel(a))}</b>${inP >= 0 ? ` <span class="badge b-done">já no ${C.periods[inP].nome}</span>` : ''}</span>${C.periods.map((pr) => `<button class="btn btn-ghost btn-xs" data-act="bncc-add-to" data-atrib="${a.id}" data-p="${pr.i}" ${inP >= 0 ? 'disabled' : ''}>${pr.i + 1}º</button>`).join('')}</div>`; }).join('')}</div></div>`;
    }
    /* B1 · conteúdo de um componente "Outros": adicionar ou editar (texto e código da rede) */
    if (m.type === 'item') {
      const a = PS.atrib(PS.ui.planAtrib), f = m.id ? PS.acharItem(a.id, m.id) : null; if (!a || (m.id && !f)) { PS.ui.modal = null; return ''; }
      const pr = PS.compute().periods[f ? f.p : m.p], it = f ? f.item : { texto: '', codigo: '' };
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="item-t"><div class="modal-h"><h3 id="item-t">${f ? 'Editar conteúdo' : `Adicionar conteúdo ao ${pr.nome}`}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><p class="muted" style="margin-top:0">${esc(PS.atribLabel(a))}</p>
        <div class="field"><label for="item-texto">Conteúdo</label><textarea class="textarea" id="item-texto" rows="2" maxlength="300" placeholder="Ex.: Juros simples">${esc(it.texto)}</textarea></div>
        <div class="field" style="margin-top:10px"><label for="item-codigo">Código da rede <span class="muted">(opcional)</span></label><input class="input" id="item-codigo" maxlength="20" placeholder="Ex.: EMIFMAT01" value="${esc(it.codigo || '')}"><div class="muted folha-ajuda">Fica como está, sem converter. Um código da BNCC entra como habilidade relacionada.</div></div>
        <div class="no-alunos" role="note" style="margin-top:8px">Não escreva nomes ou dados de alunos.</div>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">Cancelar</button><button type="button" class="btn btn-primary" data-act="item-ok">${f ? 'Salvar' : 'Adicionar'}</button></div></div></div>`;
    }
    if (m.type === 'colar') {
      const a = PS.atrib(PS.ui.planAtrib), pr = PS.compute().periods[m.p]; if (!a || !pr) { PS.ui.modal = null; return ''; }
      return `<div class="overlay" data-act="close-modal"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="colar-t"><div class="modal-h"><h3 id="colar-t">Colar a lista do ${pr.nome}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><p class="muted" style="margin-top:0">${esc(PS.atribLabel(a))} · um conteúdo por linha, na ordem em que você vai trabalhar. Os números e marcadores do começo da linha saem.</p>
        <div class="callout" style="margin-top:0"><span>⚠️</span><span><b>Não cole nomes de alunos.</b> Cole só a lista de conteúdos do seu planejamento.</span></div>
        <textarea class="textarea" id="colar-texto" rows="9" style="margin-top:12px" placeholder="Juros simples&#10;Juros compostos (EM13MAT303)&#10;EMIFMAT01 - Orçamento familiar"></textarea>
        <p class="muted folha-ajuda">Um código idêntico a um da BNCC entra como habilidade relacionada daquele conteúdo. Outro código no começo da linha (como EMIF ou o da sua rede) fica como “código da rede”, sem converter. O texto colado não fica guardado: só os conteúdos.</p>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">Cancelar</button><button type="button" class="btn btn-primary" data-act="colar-ok">Adicionar os conteúdos</button></div></div></div>`;
    }
    /* relacionar habilidades da BNCC a um conteúdo (07, 4.3, item 1): busca no texto oficial e nos conteúdos do C1, começando
       pelo nome do componente; só entra o que o professor escolhe, até 5 */
    if (m.type === 'rel') {
      const a = PS.atrib(PS.ui.planAtrib), f = a && PS.acharItem(a.id, m.id); if (!f) { PS.ui.modal = null; return ''; }
      const t = PS.turma(a.turmaId), sel = f.item.relacionadas, cheio = sel.length >= PS.MAX_RELACIONADAS;
      const pool = PS.B.items.filter((it) => it.c.slice(0, 2) === t.etapa && (t.etapa === 'EM' || m.all || it.y.includes(t.ano)) && !sel.includes(it.c) && PS.casaBusca(it, m.q || ''));
      const linha = (it, on) => `<div class="bncc-item rel-linha"><span class="code hab-code">${it.c}</span><div class="bncc-t">${conteudosHTML(PS.conteudosDe(it.c, ''))}${esc(it.t)}</div>${on ? `<button class="btn btn-ghost btn-xs" data-act="rel-del" data-code="${it.c}">Tirar</button>` : `<button class="btn btn-ghost btn-xs" data-act="rel-add" data-code="${it.c}" ${cheio ? 'disabled' : ''}>Relacionar</button>`}</div>`;
      return `<div class="overlay" data-act="close-modal"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="rel-t"><div class="modal-h"><div><h3 id="rel-t">Habilidades da BNCC relacionadas</h3><div class="muted" style="font-size:13px">${esc(f.item.texto)} · opcional, até ${PS.MAX_RELACIONADAS}. O ProfSimple não liga nenhuma sozinho.</div></div><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b">${sel.length ? `<div class="rel-sel">${sel.map((c) => PS.B.byCode[c]).filter(Boolean).map((it) => linha(it, true)).join('')}</div>` : ''}
        <div class="row" style="align-items:center;margin-top:${sel.length ? 12 : 0}px"><input class="input" id="rel-q" placeholder="Buscar por palavra ou código (ex.: juros)" value="${esc(m.q || '')}">${t.etapa === 'EF' ? `<label style="flex:0 0 auto;display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" class="toggle" data-rel-all="1" ${m.all ? 'checked' : ''}> Incluir outros anos</label>` : ''}</div>
        <div style="margin-top:10px">${pool.slice(0, 40).map((it) => linha(it, false)).join('') || '<p class="muted">Nenhuma habilidade com esse texto. Tente uma palavra do conteúdo.</p>'}</div></div></div>`;
    }
    /* Perfil: criar ou editar um componente fora da BNCC */
    if (m.type === 'outro') {
      const st = PS.state, a = m.id && PS.atrib(m.id), anos = [...new Set(st.turmas.filter((t) => t.etapa !== 'EI').map((t) => t.anoKey))];
      const areas = [...Object.entries(PS.AREAS_OUTRO).map(([k, v]) => [k, v.nome]), ['', PS.AREA_OUTRA]];
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="outro-t"><div class="modal-h"><h3 id="outro-t">${a ? 'Editar componente' : 'Componente fora da BNCC'}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b">
        <div class="field"><label for="outro-nome">Nome do componente</label><input class="input" id="outro-nome" maxlength="60" placeholder="Ex.: Matemática Financeira" value="${esc(a ? a.nome : '')}"></div>
        <div class="field" style="margin-top:10px"><label for="outro-area">Área mais próxima</label><select class="select" id="outro-area">${areas.map(([k, nm]) => `<option value="${k}" ${(a ? a.area || '' : '') === k ? 'selected' : ''}>${nm}</option>`).join('')}</select><div class="muted folha-ajuda">Só escolhe as estratégias do rascunho e a pergunta de saída.</div></div>
        ${a ? '' : `<div class="field" style="margin-top:10px"><label>Aulas por semana</label><table class="tbl outro-aulas"><tbody>${anos.map((k) => `<tr><td>${PS.anoLabel(k)} <span class="muted">(${st.turmas.filter((t) => t.anoKey === k).map((t) => esc(t.nome)).join(', ')})</span></td><td style="width:90px"><input type="number" min="0" max="15" class="num-in" data-outro-aulas="${k}" value="${anos.length === 1 ? 2 : 0}" aria-label="Aulas por semana, ${PS.anoLabel(k)}"></td></tr>`).join('')}</tbody></table><div class="muted folha-ajuda">Coloque 0 nos anos em que você não dá este componente. As aulas entram nos horários vagos da grade; o resto da grade não muda.</div></div>`}
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">Cancelar</button><button type="button" class="btn btn-primary" data-act="outro-ok">${a ? 'Salvar' : 'Criar componente'}</button></div></div></div>`;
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
  function planDoc(atribIds, soP = null) { // soP: só um período (o planejamento do bimestre sai do anual)
    const st = PS.state, p = st.profile, C = PS.compute(), periodos = soP === null ? C.periods : C.periods.filter((pr) => pr.i === soP);
    return atribIds.map((id, n) => {
      const a = PS.atrib(id), pl = PS.planFor(id), lessons = C.byAtrib[id] || [], T = TA(a), ei = etapaDe(a) === 'EI';
      if (PS.ehOutro(a)) return planOutroDoc(a, n, soP, periodos);
      return `<div class="${n ? 'pbreak' : ''}"><h1>${soP === null ? `Planejamento anual ${PS.year(st)}` : `Planejamento do ${periodos[0].nome} de ${PS.year(st)}`} · ${esc(PS.compNome(a.comp))} · ${esc(PS.turma(a.turmaId).nome)}</h1>
        <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)} · ${p.uf} · ${C.periods.length} ${PS.DIVISOES[p.divisao].nome}s · ${C.days.length} dias letivos · ${lessons.length} ${T.aulas} previstas</div>
        ${periodos.map((pr) => `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)}) · ${lessons.filter((L) => L.p === pr.i).length} ${T.aulas}</h2>
          <table><thead><tr><th style="width:90px">Código</th><th>${ei ? 'Objetivo (BNCC)' : 'Habilidade (BNCC)'}</th><th style="width:200px">${ei ? 'Campo de experiência' : 'Unidade temática / objeto de conhecimento'}</th></tr></thead><tbody>
          ${(pl.periodos[pr.i] || []).map((c) => { const it = PS.B.byCode[c]; return `<tr><td>${c}</td><td>${esc(it?.t || '')}${ctPDF(PS.conteudosDe(c, a.comp))}</td><td>${esc(it?.u || '')}${it?.o.length ? ' · ' + esc(it.o.join('; ')) : ''}</td></tr>`; }).join('') || `<tr><td colspan="3">Sem ${T.habs} neste período.</td></tr>`}
          </tbody></table>`).join('')}
        <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. Habilidades: Base Nacional Comum Curricular (MEC). Dados estruturados: bncc.dev (CC BY 4.0).</div></div>`;
    }).join('');
  }
  /* B1 · planejamento de um componente "Outros" no PDF (desenho 10, B1, item 7): Conteúdo · Origem · Habilidades relacionadas */
  function planOutroDoc(a, n, soP, periodos) {
    const st = PS.state, p = st.profile, C = PS.compute(), pl = PS.planFor(a.id), lessons = C.byAtrib[a.id] || [], X = PS.textosAula(etapaDe(a)).outro, I = PS.ITINERARIOS;
    const origem = (it) => `${it.origem === 'escola' ? 'Definido pela escola' : 'Definido por você'}${it.codigo ? `<br>Código da rede: ${esc(it.codigo)}` : ''}`;
    const rel = (it) => it.relacionadas.map((c) => `<b>${c}</b> ${esc(PS.B.byCode[c]?.t || '')} (${X.relacionada})`).join('<br>') || '—';
    const comp = a.competencias || [], itin = a.comp === 'em:OUT' && (a.eixo || comp.length)
      ? `<div class="pitin">${a.eixo ? `<p><b>Eixo estruturante:</b> ${esc(PS.rotuloEixo(a.eixo))}: ${esc(PS.eixoDescricao(a.eixo))}</p>` : ''}${comp.length ? `<p><b>Competências comuns:</b></p><ul>${comp.map((k) => `<li><b>${PS.rotuloCompetencia(k)}.</b> ${esc(I.competencias.find((x) => x.n === k).texto)}</li>`).join('')}</ul>` : ''}</div>` : '';
    return `<div class="${n ? 'pbreak' : ''}"><h1>${soP === null ? `Planejamento anual ${PS.year(st)}` : `Planejamento do ${periodos[0].nome} de ${PS.year(st)}`} · ${esc(PS.nomeAtrib(a))} · ${esc(PS.turma(a.turmaId).nome)}</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)} · ${p.uf} · Componente fora da BNCC · ${C.periods.length} ${PS.DIVISOES[p.divisao].nome}s · ${C.days.length} dias letivos · ${lessons.length} aulas previstas</div>${itin}
      ${periodos.map((pr) => `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)}) · ${lessons.filter((L) => L.p === pr.i).length} aulas</h2>
        <table><thead><tr><th>Conteúdo</th><th style="width:150px">Origem</th><th style="width:240px">Habilidades da BNCC relacionadas</th></tr></thead><tbody>
        ${(pl.itens[pr.i] || []).map((it) => `<tr><td>${esc(it.texto)}</td><td>${origem(it)}</td><td>${rel(it)}</td></tr>`).join('') || '<tr><td colspan="3">Sem conteúdos neste período.</td></tr>'}
        </tbody></table>`).join('')}
      <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. Componente fora da BNCC: os conteúdos são do professor ou da escola. Habilidades relacionadas: Base Nacional Comum Curricular (MEC).${itin ? ` Eixo e competências: ${esc(I.fonte.norma)}.` : ''}</div></div>`;
  }
  const REDE = { municipal: 'Rede municipal', estadual: 'Rede estadual', federal: 'Rede federal', particular: 'Escola particular', naosei: '' };
  const redesDe = (p) => p.redes.map((r) => REDE[r]).filter(Boolean).join(', ');
  /* C1 no PDF: "Conteúdos (sugestão do ProfSimple)", separado do texto da BNCC */
  const CT_PDF = 'Conteúdos (sugestão do ProfSimple)';
  const ctPDF = (lista) => (lista && lista.length ? `<div class="pct">${CT_PDF}: ${lista.map(esc).join(' · ')}</div>` : '');
  /* um plano de aula no PDF (o mesmo visual na semana e no período) */
  function blocoAula(L, titulo) {
    const a = PS.atrib(L.atribId), T = TA(a), ei = etapaDe(a) === 'EI', data = PS.lessonData(L) || {};
    const codes = data.habs && data.habs.length ? data.habs : PS.suggest(L), ct = PS.conteudosDosCodigos(codes, a.comp);
    const campos = [['tema', T.tema], ['objetivos', T.objetivos], ['metodologia', ei ? T.metodologia : 'Sequência didática'], ['recursos', T.recursos], ['avaliacao', T.avaliacao], ...(T.tarefa ? [['tarefa', T.tarefa]] : []), ['obs', T.depois]].filter(([k]) => data[k]);
    const XO = PS.ehOutro(a) ? PS.textosAula(etapaDe(a)).outro : null, item = XO && PS.itemDaAula(L); // B1
    return `<div class="plesson"><h3>${titulo} <span class="pst">${T.status[PS.lessonStatus(L)]}</span></h3><table><tbody>
      ${item ? `<tr><th>Conteúdo</th><td>${esc(item.texto)}${item.codigo ? ` (código da rede: ${esc(item.codigo)})` : ''}<br><small>${XO.etiqueta(item)}</small></td></tr>` : ''}
      <tr><th>${XO ? 'Habilidades da BNCC relacionadas' : T.codesLabel}</th><td>${codes.map((c) => `<b>${c}</b> ${esc(PS.B.byCode[c]?.t || '')}${XO ? ` (${XO.relacionada})` : ''}`).join('<br>') || '—'}</td></tr>
      ${ct.length ? `<tr><th>${CT_PDF}</th><td>${ct.map(esc).join(' · ')}</td></tr>` : ''}
      ${campos.map(([k, label]) => `<tr><th>${label}</th><td style="white-space:pre-wrap">${esc(data[k])}</td></tr>`).join('') || `<tr><th>${T.Plano}</th><td>Ainda sem plano.</td></tr>`}
      </tbody></table></div>`;
  }
  /* planos de aula da semana, dia a dia: o documento que a coordenação costuma pedir */
  function weekDoc() {
    const st = PS.state, p = st.profile, C = PS.compute(), ws = PS.ui.week;
    const days = [...p.dias].sort().map((d) => D.add(ws, d - 1));
    const all = days.flatMap((d) => C.byDate[d] || []);
    const comPlano = all.filter((L) => PS.lessonStatus(L) !== 'none').length;
    const corpo = days.map((d) => {
      const ls = C.byDate[d] || [], inf = C.info[d];
      if (!ls.length) return inf && inf.kind !== 'letivo' ? `<h2>${PS.DOW_LONG[D.dow(d)]}, ${D.fmt(d)} · ${esc(inf.label || 'Sem aula')}</h2>` : '';
      return `<h2>${PS.DOW_LONG[D.dow(d)]}, ${D.fmt(d)}</h2>${ls.filter((L) => !PS.ehContinuacao(L)).map((L) => blocoAula(L, `${horaPDF(L)} · ${esc(PS.atribLabel(PS.atrib(L.atribId)))}`)).join('')}`;
    }).join('');
    return `<h1>${soEI() ? 'Propostas' : 'Planos de aula'} · semana de ${D.fmtY(days[0])} a ${D.fmtY(days[days.length - 1])}</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)}${p.uf ? ` · ${p.uf}` : ''} · ${all.length} ${TG().aulas} · ${comPlano} com plano</div>
      ${corpo || `<p>Sem ${TG().aulas} nesta semana.</p>`}
      <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. ${TG().Habs}: Base Nacional Comum Curricular (MEC).</div>`;
  }
  const horaPDF = (L) => { const o = PS.origemDaAula(L), bl = PS.textosAula(etapaDe(L.atribId)).bloco(o); return `${PS.horaDaAula(L)}${bl ? ` · ${bl}` : ''}`; };
  const origemNoPeriodo = (L) => { const o = PS.origemDaAula(L); return PS.textosAula(etapaDe(L.atribId)).origem(o).replace(`${o.periodo} · `, ''); };
  /* planos de aula do período de uma turma, aula a aula (D2), no mesmo visual da semana */
  function periodoAulasDoc(atribId, pi) {
    const st = PS.state, p = st.profile, C = PS.compute(), pr = C.periods[pi], a = PS.atrib(atribId), T = TA(a);
    const ls = (C.byAtrib[atribId] || []).filter((L) => L.p === pi), comPlano = ls.filter((L) => PS.lessonStatus(L) !== 'none').length;
    const lp = ls.filter((L) => !PS.ehContinuacao(L)); // aula dupla junta: um plano por bloco
    const corpo = lp.map((L, i) => `${i === 0 || lp[i - 1].date !== L.date ? `<h2>${PS.DOW_LONG[D.dow(L.date)]}, ${D.fmt(L.date)}</h2>` : ''}${blocoAula(L, `${horaPDF(L)} · ${esc(origemNoPeriodo(L))}`)}`).join('');
    return `<h1>${T.Aulas === 'Propostas' ? 'Propostas' : 'Planos de aula'} · ${esc(PS.atribLabel(a))} · ${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)})</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)}${p.uf ? ` · ${p.uf}` : ''} · ${ls.length} ${T.aulas} · ${comPlano} com plano</div>
      ${corpo || `<p>Sem ${T.aulas} neste período.</p>`}
      <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. ${T.Habs}: Base Nacional Comum Curricular (MEC).</div>`;
  }

  /* cabeçalho da folha e do diário (Pedagógico 06, 3.3): escola em branco, professor, turma, turno e componente */
  function cabecalhoTurma(a, atribs = [a.id]) {
    const p = PS.state.profile, t = PS.turma(a.turmaId), ei = t.etapa === 'EI';
    const comps = atribs.map((id) => PS.nomeAtrib(PS.atrib(id)));
    return `<div class="pcab"><span>Escola: ______________________________</span><span>Professor(a): ${esc(p.nome)}</span>
      <span>Turma: ${esc(t.nome)} · ${PS.TURNOS[t.turno]?.nome || ''}${ei ? ` · Grupo: ${esc(PS.EI_GRUPOS[t.ano] || '')}` : ` · ${comps.length > 1 ? 'Componentes' : 'Componente'}: ${esc(comps.join(', '))}`}</span></div>`;
  }
  /* folha de chamada de um período: A4 deitado, colunas Nº e Nome em branco, uma coluna por aula ou por dia, Faltas */
  function chamadaDoc(atribId, p) {
    const a = PS.atrib(atribId), X = PS.textosAula(etapaDe(a)), XF = X.folha, fo = PS.folhaChamada(atribId, p);
    const ano = (fo.inicio || PS.state.profile.inicio).slice(0, 4), nP = fo.paginas.length;
    const altura = Math.max(3.4, Math.min(7, 140 / fo.totalLinhas)).toFixed(1); // as linhas cabem numa folha
    const rot = (c) => `${D.fmt(c.date)}${c.noDia > 1 ? ` (${c.n})` : ''}`;
    return `<style>@page { size: A4 landscape; margin: 9mm; }</style>` + fo.paginas.map((pg, i) => `<div class="pchamada ${i ? 'pbreak' : ''}">
      <h1>${XF.titulo(fo, ano)}${nP > 1 ? ` <span class="pst">· folha ${i + 1} de ${nP}</span>` : ''}</h1>
      ${cabecalhoTurma(a, fo.atribs)}<div class="pcab"><span>Legenda da sua escola: ______________________________</span></div>
      <table><thead><tr><th class="pc-n">Nº</th><th class="pc-nome">Nome</th>${pg.map((c) => `<th class="pc-d"><span>${rot(c)}</span></th>`).join('')}${'<th class="pc-d"></th>'.repeat(fo.porPagina - pg.length)}<th class="pc-f">Faltas</th></tr></thead>
      <tbody>${Array.from({ length: fo.totalLinhas }, () => `<tr style="height:${altura}mm"><td></td><td></td>${'<td></td>'.repeat(fo.porPagina)}<td></td></tr>`).join('')}</tbody></table>
      <div class="prod"><span>${XF.previstas(fo)}</span><span>Observações: ______________________________</span><span>Assinatura: ______________________________</span></div>
      <div class="pfoot">${XF.aviso} Datas pela grade horária e pelo calendário letivo do ProfSimple: confira com o calendário da escola. Gerado em ${D.fmtY(D.today())}.</div></div>`).join('');
  }
  /* diário do conteúdo dado da turma: por período, uma linha por dia (aula dupla junta), previstas, dadas e sem registro */
  function diarioDoc(atribId) {
    const a = PS.atrib(atribId), et = etapaDe(a), ei = et === 'EI', X = PS.textosAula(et), XD = X.diario, C = PS.compute();
    const dias = PS.diarioPorDia(atribId), tot = PS.resumoDiario(atribId);
    const temObs = dias.some((d) => d.obs.length);
    const cols = XD.cols.filter((_, i) => i < 4 || temObs);
    const linha = (d) => {
      const habs = d.habs.map((c) => `<b>${c}</b> ${esc(PS.B.byCode[c]?.t || '')}${d.relacionadas ? ' (relacionada)' : ''}`).join('<br>') || '—';
      const campos = [...new Set(d.habs.map(PS.campoEI).filter(Boolean))].join('; ') || '—';
      const cel = ei ? [D.fmtDay(d.date), esc(d.temas.join('; ') || '—'), campos, habs] : [D.fmtDay(d.date), XD.aulas(d.aulas, d.seguidas), esc(d.temas.join('; ') || '—'), habs];
      if (temObs) cel.push(`<span style="white-space:pre-wrap">${esc(d.obs.join('\n'))}</span>`);
      return `<tr>${cel.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    };
    const blocos = C.periods.map((pr) => {
      const ds = dias.filter((d) => d.p === pr.i), r = PS.resumoDiario(atribId, D.today(), pr.i);
      if (!ds.length && !r.semRegistro.length) return '';
      return `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)})</h2>
        ${ds.length ? `<table class="pdiario"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${ds.map(linha).join('')}</tbody></table>` : ''}
        <div class="prod"><span>${XD.resumo(r)}</span>${r.semRegistro.length ? `<span><b>${XD.semRegistro}:</b> ${r.semRegistro.map(D.fmt).join(', ')}</span>` : ''}</div>`;
    }).join('');
    return `<h1>${XD.titulo} · ${PS.year(PS.state)}</h1>${cabecalhoTurma(a)}
      ${blocos || `<p>${XD.vazio}</p>`}
      <div class="prod"><span>No ano: ${XD.resumo(tot)}</span><span>Assinatura: ______________________________</span></div>
      <div class="pfoot">${X.folha.aviso} Gerado com ProfSimple em ${D.fmtY(D.today())}. Habilidades: Base Nacional Comum Curricular (MEC).</div>`;
  }
  /* copiar para a área de transferência (com plano B para navegador sem permissão) */
  async function copiarTexto(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) { /* segue para o plano B */ }
    const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); return ok;
  }
  PS.docs = { chamada: chamadaDoc, diario: diarioDoc, semana: weekDoc, periodoAulas: periodoAulasDoc, planejamento: planDoc }; // para os testes e para gerar os PDFs de exemplo

  /* ---------- ações ---------- */
  const rerender = () => { PS.save(); PS.render(); };
  const ACT = {
    'open-lesson': (el) => { const L = PS.compute().byId[el.dataset.id]; PS.ui.drawer = L ? PS.aulaPrincipal(L).id : el.dataset.id; PS.render(); },
    /* aula dupla (B3): separar, juntar (soma os textos, nada se apaga) e ajustar os tempos (só os números) */
    'dupla-separar': () => { const L = aulaAberta(); if (!L || !PS.separarBloco(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.separou); },
    'dupla-juntar': () => { const L = aulaAberta(); if (!L || !PS.juntarBloco(L)) { PS.render(); return; } PS.ui.drawer = PS.aulaPrincipal(L).id; rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.juntou); },
    'ajustar-tempos': () => { const L = aulaAberta(); if (!L || !PS.ajustarTempos(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.ajustou); },
    'close-drawer': () => { PS.ui.drawer = null; rerender(); },
    'close-modal': () => { PS.ui.modal = null; PS.render(); },
    /* fases do plano (item B): gerar e completar só preenchem campos vazios; as outras só mudam o status */
    fase: (el) => {
      const L = aulaAberta(); if (!L) return;
      const acao = el.dataset.val, X = PS.textosAula(etapaDe(L.atribId));
      if (acao === 'gerar' || acao === 'completar') {
        if (!ensureLesson(L)) return; // limite do Grátis: mostra o Pro
        const n = PS.completarRascunho(L);
        rerender(); PS.toast(acao === 'gerar' ? X.toast.gerado : X.toast.completou(n));
        return;
      }
      if (acao === 'dada') {
        if (!PS.faseDaAula(L).podeDar) { PS.render(); return; }
        const why = PS.plano.motivoBloqueio(L); if (why) { PS.plano.upsell(why); return; } // limite do Grátis antes de perguntar
        if (PS.precisaTema(L)) { PS.ui.modal = { type: 'tema-dada', id: L.id, tema: PS.sugestaoTema(L) }; PS.render(); setTimeout(() => document.getElementById('tema-dada')?.focus(), 30); return; }
        if (!ensureLesson(L)) return;
        PS.marcarDada(L); rerender(); PS.toast(X.toast.dada); return;
      }
      if (!PS.mudarFase(L, acao)) { PS.render(); return; }
      rerender(); PS.toast(X.toast[acao]);
    },
    /* "O que você trabalhou nesta aula?" (tema vazio): salva no tema e marca como dada */
    'tema-dada-ok': () => {
      const m = PS.ui.modal, L = m && PS.compute().lessons.find((x) => x.id === m.id); if (!L) return;
      const tema = document.getElementById('tema-dada')?.value || '';
      PS.ui.modal = null;
      if (!ensureLesson(L)) { PS.render(); return; }
      PS.marcarDada(L, tema); rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).toast.dada);
    },
    'ver-plan': (el) => {
      const atribId = el.dataset.atrib, p = Number(el.dataset.p);
      PS.ui.planAtrib = atribId; PS.ui.planFoco = { atribId, p, code: el.dataset.code || null, item: el.dataset.item || null }; PS.ui.drawer = null;
      if (/^#\/?planejamento\b/.test(location.hash)) PS.render(); else location.hash = '#/planejamento';
      setTimeout(() => (document.querySelector('.hab.foco') || document.getElementById(`periodo-${p}`))?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }), 150);
    },
    'copy-lesson': (el) => {
      if (!PS.plano.isPro()) { PS.plano.upsell('copiar'); return; }
      const C = PS.compute(), L = C.lessons.find((x) => x.id === PS.ui.drawer), src = ensureLesson(L);
      const target = (C.byAtrib[el.dataset.to] || []).find((x) => x.date >= L.date && PS.lessonStatus(x) === 'none');
      if (!target) { PS.toast('Não há aula sem plano dessa turma a partir desta data.'); return; }
      PS.setLessonData(target, Object.assign({}, src, { status: 'draft', obs: '' }));
      PS.save(); PS.toast(`Copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome} em ${D.fmtDay(target.date)}.`);
    },
    'draft-week': () => {
      if (!PS.plano.isPro()) { PS.plano.upsell('semana'); return; }
      const C = PS.compute(), ws = PS.ui.week, we = D.add(ws, 6);
      const n = PS.gerarRascunhos(C.lessons.filter((L) => L.date >= ws && L.date <= we), contaCriacao);
      rerender(); PS.toast(`${n} rascunho(s) criados. Abra cada ${TG().aula} para revisar.`);
    },
    /* rascunhos do período inteiro (item D): só aulas sem plano, sempre como rascunho, depois de confirmar */
    'draft-period': (el) => {
      if (!PS.plano.isPro()) { PS.plano.upsell('periodo'); return; }
      const p = Number(el.dataset.p), pr = PS.compute().periods[p]; if (!pr) return;
      const X = PS.textosAula(soEI() ? 'EI' : 'EF'), n = PS.aulasSemPlano(PS.aulasDoPeriodo(p)).length;
      if (!n) { PS.toast(X.nadaPeriodo(pr.nome)); return; }
      PS.ui.modal = { type: 'confirma-periodo', p, n }; PS.render();
    },
    'periodo-ok': () => {
      const m = PS.ui.modal; if (!m || !PS.plano.isPro()) return;
      const n = PS.gerarRascunhos(PS.aulasDoPeriodo(m.p), contaCriacao); // de novo na hora: só as que continuam sem plano
      PS.ui.modal = null; rerender(); PS.toast(PS.textosAula(soEI() ? 'EI' : 'EF').geradosPeriodo(n));
    },
    /* chamada e diário (item C) */
    'diario-tab': (el) => { PS.ui.diarioAtrib = el.dataset.id; PS.render(); },
    'print-chamada': (el) => { if (!PS.plano.liberado('chamada')) { PS.plano.upsell('chamada'); return; } printHTML(chamadaDoc(PS.ui.diarioAtrib, Number(el.dataset.p))); },
    'print-diario': () => { if (!PS.plano.liberado('diario')) { PS.plano.upsell('diario'); return; } printHTML(diarioDoc(PS.ui.diarioAtrib)); },
    'folha-coluna': (el) => { PS.setPrefsFolha(PS.ui.diarioAtrib, { coluna: el.dataset.val }); rerender(); },
    'copiar-dia': async (el) => {
      const d = PS.diarioPorDia(PS.ui.diarioAtrib).find((x) => x.date === el.dataset.date); if (!d) return;
      const txt = PS.textoDoDia(d), X = PS.textosAula(etapaDe(PS.ui.diarioAtrib));
      if (await copiarTexto(txt)) PS.toast(X.diario.copiado); else window.prompt('Copie o texto:', txt);
    },
    week: (el) => {
      const v = Number(el.dataset.val); PS.ui.week = v === 0 ? D.weekStart(focusDate()) : D.add(PS.ui.week, 7 * v); PS.render();
      if (v === 0 && innerWidth <= 640) requestAnimationFrame(() => document.querySelector('.day.today')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    },
    'print-week': () => { if (!PS.plano.isPro()) { PS.plano.upsell('pdf'); return; } PS.state.flags.exportouSemana = true; PS.save(); printHTML(weekDoc()); },
    'print-plan-periodo': (el) => { if (!PS.plano.isPro()) { PS.plano.upsell('pdf'); return; } PS.state.flags.exportouPeriodo = true; PS.save(); printHTML(planDoc([PS.ui.planAtrib], Number(el.dataset.p))); },
    'print-aulas-periodo': (el) => { if (!PS.plano.isPro()) { PS.plano.upsell('pdf'); return; } PS.state.flags.exportouPeriodo = true; PS.save(); printHTML(periodoAulasDoc(PS.ui.planAtrib, Number(el.dataset.p))); },
    'open-more': () => { PS.ui.sheet = 'mais'; PS.render(); },
    'close-sheet': () => { PS.ui.sheet = null; PS.render(); },
    'sheet-go': (el) => { const h = el.getAttribute('href'); PS.ui.sheet = null; if (location.hash === h) PS.render(); else location.hash = h; },
    install: async () => {
      if (!installEvt) return;
      const ev = installEvt; installEvt = null; ev.prompt();
      const r = await ev.userChoice.catch(() => ({}));
      PS.ui.sheet = null; PS.render();
      if (r.outcome === 'accepted') PS.toast('Pronto! O ProfSimple está na sua tela inicial.');
    },
    'plan-tab': (el) => { PS.ui.planAtrib = el.dataset.id; PS.ui.planFoco = null; PS.render(); },
    'hab-toggle': (el) => el.classList.toggle('open'),
    'hab-move': (el) => {
      if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return;
      const pl = PS.planFor(PS.ui.planAtrib), p = Number(el.dataset.p), dir = Number(el.dataset.dir), c = el.dataset.code;
      pl.periodos[p] = pl.periodos[p].filter((x) => x !== c);
      if (dir > 0) pl.periodos[p + 1].unshift(c); else pl.periodos[p - 1].push(c);
      rerender();
    },
    'hab-remove': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; const pl = PS.planFor(PS.ui.planAtrib), p = Number(el.dataset.p); pl.periodos[p] = pl.periodos[p].filter((x) => x !== el.dataset.code); pl.removidas.push(el.dataset.code); rerender(); },
    'hab-restore': (el) => {
      const pl = PS.planFor(PS.ui.planAtrib), c = el.dataset.code; pl.removidas = pl.removidas.filter((x) => x !== c);
      const fd = focusDate(), C = PS.compute(); pl.periodos[C.info[fd]?.p ?? 0].push(c); rerender();
    },
    'add-hab': (el) => { PS.ui.modal = { type: 'pick', p: Number(el.dataset.p), q: '', all: false }; PS.render(); setTimeout(() => document.getElementById('pick-q')?.focus(), 30); },
    'pick-all': (el) => { PS.ui.modal.all = el.checked; PS.render(); },
    'pick-hab': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; const pl = PS.planFor(PS.ui.planAtrib); pl.periodos[PS.ui.modal.p].push(el.dataset.code); rerender(); PS.toast(`${el.dataset.code} adicionada.`); },
    redistribute: () => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; if (!confirm('Redistribuir as habilidades desta turma? Suas mudanças manuais neste planejamento serão perdidas.')) return; PS.distribute(PS.state, PS.ui.planAtrib); rerender(); },
    'copy-plan': (el) => { if (!PS.plano.isPro()) { PS.plano.upsell('copiar'); return; } const src = PS.planFor(PS.ui.planAtrib); PS.state.plan[el.dataset.to] = JSON.parse(JSON.stringify(src)); rerender(); PS.toast(`Planejamento copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome}.`); },
    'print-plan': () => { if (!PS.plano.isPro()) { PS.plano.upsell('pdf'); return; } PS.state.flags.exportou = true; PS.save(); printHTML(planDoc([PS.ui.planAtrib])); },
    'print-all': () => { if (!PS.plano.isPro()) { PS.plano.upsell('pdf'); return; } PS.state.flags.exportou = true; PS.save(); printHTML(planDoc(PS.state.atribs.map((a) => a.id))); },
    'print-grade': () => { // com as cores da tela (print-color-adjust: exact no CSS de impressão)
      const st = PS.state, p = st.profile, days = [...p.dias].sort();
      const turnos = Object.keys(PS.TURNOS).filter((t) => st.turmas.some((x) => x.turno === t));
      const cel = (a) => { if (!a) return '<td></td>'; const c = PS.color(a); return `<td class="pcor" style="background:${c.bg};color:${c.fg};border-left:4px solid ${c.bar}"><b>${esc(PS.turma(a.turmaId).nome)}</b><br>${esc(PS.nomeAtrib(a))}</td>`; };
      printHTML(`<h1>Grade horária ${PS.year(st)} · Prof. ${esc(p.nome)}</h1>${turnos.map((tu) => `<h2>${PS.TURNOS[tu].nome}</h2><table class="pgrade"><thead><tr><th>Horário</th>${days.map((d) => `<th>${PS.DOW_LONG[d]}</th>`).join('')}</tr></thead><tbody>${PS.slotTimes(tu, p.duracao, p).map((tm, i) => `<tr><td>${tm}</td>${days.map((d) => cel(PS.atrib(st.grade[PS.slotKey(d, tu, i)]))).join('')}</tr>`).join('')}</tbody></table>`).join('')}<div class="pfoot">Gerado com ProfSimple.</div>`);
    },
    cell: (el) => { PS.ui.modal = { type: 'cell', key: el.dataset.key }; PS.render(); },
    'set-cell': (el) => { const k = PS.ui.modal.key; if (el.dataset.atrib) PS.state.grade[k] = el.dataset.atrib; else delete PS.state.grade[k]; PS.state.unplaced = {}; PS.ui.modal = null; const r = PS.remapAulas(PS.state); rerender(); avisoPlanos(r, 'Horário trocado.'); },
    'auto-grade': () => { if (!confirm('Reorganizar a grade automaticamente? Suas trocas manuais na grade serão substituídas. Os planos de aula vão junto com cada turma, e o planejamento anual não muda.')) return; PS.autoGrade(PS.state); const r = PS.remapAulas(PS.state); rerender(); avisoPlanos(r, 'Grade reorganizada.'); },
    'bncc-more': () => { PS.ui.bncc.limit += 40; PS.render(); },
    'bncc-add': (el) => { PS.ui.modal = { type: 'bncc-add', code: el.dataset.code }; PS.render(); },
    'bncc-add-to': (el) => { if (!PS.plano.atribLiberada(el.dataset.atrib)) { PS.plano.upsell('turma'); return; } const pl = PS.planFor(el.dataset.atrib); pl.periodos[Number(el.dataset.p)].push(PS.ui.modal.code); rerender(); PS.toast('Adicionada ao planejamento.'); },
    'ev-add': () => {
      const date = document.getElementById('ev-date').value, nome = document.getElementById('ev-nome').value.trim(), semAula = document.getElementById('ev-sem').checked;
      if (!date || !nome) { PS.toast('Informe a data e o nome do evento.'); return; }
      PS.state.cal.eventos.push({ id: PS.uid(), date, nome, semAula }); PS.state.cal.eventos.sort((a, b) => a.date.localeCompare(b.date)); rerender();
    },
    'ev-del': (el) => { PS.state.cal.eventos = PS.state.cal.eventos.filter((e) => e.id !== el.dataset.id); rerender(); },
    'apply-atribs': () => {
      if (!confirm('Reorganizar a grade com as novas aulas por semana? Suas trocas manuais na grade serão substituídas. Os planos de aula vão junto com cada turma, e o planejamento anual que você editou não muda.')) return;
      PS.autoGrade(PS.state); const r = PS.remapAulas(PS.state); // planejamento anual: só é criado para quem ainda não tem (PS.planFor)
      rerender(); avisoPlanos(r, 'Grade atualizada. O planejamento anual não mudou.');
    },
    'orfao-ver': (el) => { PS.ui.modal = { type: 'orfao', k: el.dataset.k }; PS.render(); },
    'orfao-del': (el) => {
      const x = PS.planosSemAula().find((o) => o.k === el.dataset.k); if (!x) return;
      if (!confirm('Apagar este plano guardado? Não dá para desfazer.')) return;
      if (x.guardado) delete PS.state.semAula[x.k]; else delete PS.state.aulas[x.k];
      PS.ui.modal = null; rerender(); PS.toast('Plano apagado.');
    },
    'ir-horarios': () => { location.hash = '#/perfil'; PS.route(); setTimeout(() => { const c = document.getElementById('horarios'); if (c) { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); const i = c.querySelector('input'); if (i) i.focus({ preventScroll: true }); } }, 60); },
    'redo-ob': () => { if (!confirm('Refazer as perguntas iniciais? Sua grade, planejamento e planos de aula serão recriados.')) return; const prev = PS.state.profile; PS.startOnboarding(Object.assign({}, prev, { demo: false })); },
    reset: () => { if (!confirm(PS.cloud.user ? 'Apagar seu ano letivo e recomeçar do zero? Quando você responder de novo às perguntas iniciais, o novo ano substitui o que está salvo na sua conta.' : 'Apagar todos os seus dados deste navegador?')) return; PS.reset(); location.hash = '#/comecar'; PS.route(); },
    /* B1 · componentes fora da BNCC: conteúdos por período (adicionar, colar, mover, editar, remover, relacionar) e o componente */
    'item-novo': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; PS.ui.modal = { type: 'item', p: Number(el.dataset.p), id: null }; PS.render(); setTimeout(() => document.getElementById('item-texto')?.focus(), 30); },
    'item-editar': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; PS.ui.modal = { type: 'item', id: el.dataset.item }; PS.render(); setTimeout(() => document.getElementById('item-texto')?.focus(), 30); },
    'item-ok': () => {
      const m = PS.ui.modal, id = PS.ui.planAtrib; if (!m || !PS.plano.atribLiberada(id)) return;
      const texto = document.getElementById('item-texto')?.value || '', cod = (document.getElementById('item-codigo')?.value || '').trim();
      if (!texto.trim()) { PS.toast('Escreva o conteúdo.'); return; }
      const bncc = PS.B.byCode[cod.toUpperCase()] ? cod.toUpperCase() : null; // código idêntico a um da BNCC: habilidade relacionada
      if (m.id) {
        const f = PS.acharItem(id, m.id); if (!f) return;
        PS.editItem(id, m.id, Object.assign({ texto, codigo: bncc ? '' : cod }, bncc ? { relacionadas: [...f.item.relacionadas, bncc] } : {}));
      } else if (!PS.addItem(id, m.p, { texto, codigo: bncc ? '' : cod, relacionadas: bncc ? [bncc] : [] })) { PS.toast(`Este período já tem ${PS.MAX_ITENS} conteúdos.`); return; }
      PS.ui.modal = null; rerender(); PS.toast(m.id ? 'Conteúdo salvo.' : 'Conteúdo adicionado.');
    },
    'item-colar': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; PS.ui.modal = { type: 'colar', p: Number(el.dataset.p) }; PS.render(); setTimeout(() => document.getElementById('colar-texto')?.focus(), 30); },
    'colar-ok': () => {
      const m = PS.ui.modal; if (!m || !PS.plano.atribLiberada(PS.ui.planAtrib)) return;
      const r = PS.colarLista(PS.ui.planAtrib, m.p, document.getElementById('colar-texto')?.value || '');
      if (!r.adicionados && !r.cortados) { PS.toast('Nenhum conteúdo encontrado no texto colado.'); return; }
      PS.ui.modal = null; rerender();
      PS.toast(`${r.adicionados} ${r.adicionados === 1 ? 'conteúdo adicionado' : 'conteúdos adicionados'}.${r.ignoradas ? ` ${r.ignoradas} ${r.ignoradas === 1 ? 'linha só com código ficou' : 'linhas só com código ficaram'} de fora.` : ''}${r.cortados ? ` ${r.cortados} passaram do limite de ${PS.MAX_ITENS} neste período.` : ''}`);
    },
    'item-move': (el) => {
      if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return;
      const mov = el.dataset.dir ? { dir: Number(el.dataset.dir) } : { periodo: Number(el.dataset.periodo) };
      if (PS.moverItem(PS.ui.planAtrib, el.dataset.item, mov)) rerender();
    },
    'item-del': (el) => {
      if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return;
      const f = PS.acharItem(PS.ui.planAtrib, el.dataset.item); if (!f) return;
      if (!confirm(`Remover “${f.item.texto}” do planejamento? Os planos de aula que você já escreveu não mudam.`)) return;
      PS.removerItem(PS.ui.planAtrib, el.dataset.item); rerender(); PS.toast('Conteúdo removido.');
    },
    'item-rel': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; PS.ui.modal = { type: 'rel', id: el.dataset.item, q: PS.nomeAtrib(PS.atrib(PS.ui.planAtrib)), all: false }; PS.render(); setTimeout(() => document.getElementById('rel-q')?.focus(), 30); },
    'rel-add': (el) => { const m = PS.ui.modal, f = m && PS.acharItem(PS.ui.planAtrib, m.id); if (!f) return; PS.editItem(PS.ui.planAtrib, m.id, { relacionadas: [...f.item.relacionadas, el.dataset.code] }); rerender(); },
    'rel-del': (el) => { const m = PS.ui.modal, f = m && PS.acharItem(PS.ui.planAtrib, m.id); if (!f) return; PS.editItem(PS.ui.planAtrib, m.id, { relacionadas: f.item.relacionadas.filter((c) => c !== el.dataset.code) }); rerender(); },
    'outro-novo': () => { PS.ui.modal = { type: 'outro', id: null }; PS.render(); setTimeout(() => document.getElementById('outro-nome')?.focus(), 30); },
    'outro-editar': (el) => { PS.ui.modal = { type: 'outro', id: el.dataset.id }; PS.render(); setTimeout(() => document.getElementById('outro-nome')?.focus(), 30); },
    'outro-ok': () => {
      const m = PS.ui.modal; if (!m) return;
      const nome = document.getElementById('outro-nome')?.value || '', area = document.getElementById('outro-area')?.value || '';
      if (!nome.trim()) { PS.toast('Escreva o nome do componente.'); return; }
      if (m.id) { PS.editOutro(m.id, { nome, area }); PS.ui.modal = null; rerender(); PS.toast('Componente atualizado.'); return; }
      const aulas = {}; document.querySelectorAll('[data-outro-aulas]').forEach((i) => { aulas[i.dataset.outroAulas] = Number(i.value) || 0; });
      const r = PS.addOutro({ nome, area, aulas });
      if (!r) { PS.toast('Coloque pelo menos 1 aula por semana em algum ano.'); return; }
      PS.ui.modal = null; PS.ui.planAtrib = r.atribs[0].id; PS.ui.planFoco = null; PS.save();
      if (/^#\/?planejamento\b/.test(location.hash)) PS.render(); else location.hash = '#/planejamento';
      PS.toast(`${r.outro.nome}: ${r.faltam ? `${r.faltam} ${r.faltam === 1 ? 'aula não coube' : 'aulas não couberam'} nos horários vagos. Ajuste na Grade horária.` : 'as aulas entraram nos horários vagos da grade.'} Agora coloque os conteúdos.`);
    },
    'plan-ir': (el) => { PS.ui.planAtrib = el.dataset.id; PS.ui.planFoco = null; if (/^#\/?planejamento\b/.test(location.hash)) PS.render(); else location.hash = '#/planejamento'; },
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
      const L = aulaAberta(); const novo = !PS.lessonData(L); const d = ensureLesson(L); if (!d) { el.value = ''; return; }
      d[el.dataset.field] = el.value; clearTimeout(saveT); saveT = setTimeout(PS.save, 300);
      if (novo) atualizarFase(L);
    } else if (el.dataset.bncc === 'q') {
      PS.ui.bncc.q = el.value; PS.ui.bncc.limit = 40;
      clearTimeout(saveT); saveT = setTimeout(() => { PS.render(); const i = document.querySelector('[data-bncc="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220);
    } else if (el.id === 'rel-q' && PS.ui.modal) { // B1: busca de habilidades relacionadas
      PS.ui.modal.q = el.value;
      clearTimeout(saveT); saveT = setTimeout(() => { PS.render(); const i = document.getElementById('rel-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220);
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
      const L = aulaAberta(); const novo = !PS.lessonData(L); const d = ensureLesson(L); if (!d) { el.checked = !el.checked; return; }
      const set = new Set(d.habs || []); if (el.checked) set.add(el.dataset.hab); else set.delete(el.dataset.hab);
      d.habs = [...set]; PS.save();
      if (novo) atualizarFase(L);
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
    } else if (el.dataset.folha === 'linhas' && PS.ui.diarioAtrib) {
      PS.setPrefsFolha(PS.ui.diarioAtrib, { linhas: el.value }); rerender();
    } else if (el.dataset.duplaSempre) { // B3: "Sempre separar as aulas duplas nesta turma"
      const a = PS.atrib(el.dataset.duplaSempre); if (!a) return;
      if (el.checked) a.separarDuplas = true; else delete a.separarDuplas;
      rerender();
    } else if (el.dataset.itinEixo) { // B1 · Médio: eixo estruturante (Res. CNE/CEB nº 4/2025)
      if (!PS.plano.atribLiberada(el.dataset.itinEixo)) return;
      PS.editOutro(el.dataset.itinEixo, { eixo: Number(el.value) || null }); rerender();
    } else if (el.dataset.itinComp) { // competências comuns: salva sem redesenhar (a lista fica aberta)
      const id = el.dataset.itinComp; if (!PS.plano.atribLiberada(id)) { el.checked = !el.checked; return; }
      const sel = [...document.querySelectorAll(`[data-itin-comp="${id}"]`)].filter((i) => i.checked).map((i) => Number(i.value));
      PS.editOutro(id, { competencias: sel }); PS.save();
      const s = document.querySelector('.itin-det summary .muted'); if (s) s.textContent = `(${sel.length} de ${PS.ITINERARIOS.competencias.length})`;
    } else if (el.dataset.relAll && PS.ui.modal) {
      PS.ui.modal.all = el.checked; PS.render();
    } else if (el.dataset.atrib) {
      const a = PS.atrib(el.dataset.atrib); a.aulas = Math.max(0, Math.min(15, Number(el.value) || 0)); PS.save();
    } else if (el.dataset.turma) {
      const t = PS.turma(el.dataset.turma); t.nome = el.value.trim() || t.nome; rerender();
    } else if (el.dataset.hor && PS.TURNOS[el.dataset.turno]) {
      const tu = el.dataset.turno, h = PS.turnoHorario(tu, p);
      if (el.dataset.hor === 'inicio') {
        if (!PS.HORA.test(el.value)) return; // ainda digitando ou apagado: espera um horário completo
        h.inicio = el.value;
      } else h.intervalo = Math.max(0, Math.min(60, Math.round(Number(el.value) || 0)));
      if (!p.horarios || typeof p.horarios !== 'object') p.horarios = {};
      p.horarios[tu] = h;
      PS._cache = null; rerender();
      PS.toast('Horário atualizado. A grade e os planos não mudaram.');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && PS.state && PS.ui.modal && PS.ui.drawer) { PS.ui.modal = null; PS.render(); return; } // pergunta por cima do plano: fecha só ela
    if (e.key === 'Escape' && PS.state && (PS.ui.drawer || PS.ui.modal || PS.ui.sheet)) { PS.ui.drawer = null; PS.ui.modal = null; PS.ui.sheet = null; rerender(); }
  });

  /* ---------- restaurar de um arquivo (backup JSON) ---------- */
  const summarize = (st) => `Prof. ${st.profile.nome || '—'} · ${st.turmas.length} turma(s) · ${Object.values(st.aulas || {}).filter((a) => a && a.status && a.status !== 'none').length} plano(s) de aula · ano letivo ${String(st.profile.inicio).slice(0, 4)}`;
  PS.restoreFromFile = () => {
    let inp = document.getElementById('restore-file');
    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'file'; inp.id = 'restore-file'; inp.accept = '.json,application/json'; inp.hidden = true;
      document.body.appendChild(inp);
      inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) PS.restoreFile(f); });
    }
    inp.click();
  };
  PS.restoreFile = async (file) => {
    const help = '\n\nUse o arquivo baixado em Perfil > "Baixar uma cópia dos meus dados".';
    if (file.size > 10e6) { alert(`Esse arquivo é grande demais para ser uma cópia de segurança do ProfSimple (máximo de 10 MB).${help}`); return false; }
    let st;
    try { st = PS.validateState(JSON.parse(await file.text())); } catch (e) {
      alert(`Não foi possível restaurar "${file.name}".\n\n${e instanceof SyntaxError ? 'O arquivo não é uma cópia de segurança do ProfSimple.' : e.message}${help}`);
      return false;
    }
    const cur = PS.realState();
    const msg = cur
      ? `Substituir seu ano letivo atual pelo do arquivo?\n\nAtual: ${summarize(cur)}\nArquivo: ${summarize(st)}\n\nO atual será substituído${PS.cloud.user ? ', também na sua conta' : ''}. Para guardar o atual, cancele e use antes "Baixar uma cópia dos meus dados".`
      : `Restaurar este ano letivo?\n\n${summarize(st)}`;
    if (!confirm(msg)) return false;
    if (cur) { try { localStorage.setItem('profsimple:backup', JSON.stringify(cur)); } catch (e) { /* sem espaço: segue */ } }
    PS.setDemo(false);
    if (PS.OB) PS.OB.a = null; // se estava no onboarding, sai dele
    Object.assign(PS.ui, { drawer: null, modal: null, planAtrib: null, planFoco: null, diarioAtrib: null, week: null, bncc: null });
    PS.state = st; PS._cache = null; PS.save();
    if (location.hash !== '#/inicio') location.hash = '#/inicio'; else PS.route();
    PS.toast('Pronto! Seu ano letivo foi restaurado do arquivo.');
    return true;
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-restore]'); if (!el) return;
    e.preventDefault(); PS.restoreFromFile();
  });

  /* ---------- app offline (PWA) ----------
     Em produção (https) registra o sw.js: o app abre sem internet depois da primeira visita.
     Em localhost só com ?sw=1, para não servir arquivo antigo durante o desenvolvimento;
     sem ?sw=1, desfaz o registro de um teste anterior (vale a partir da próxima abertura).
     PS_CONFIG.appOffline = false desliga também em produção. Só mexe no registro desta pasta:
     no github.io, outros projetos do mesmo usuário dividem o mesmo endereço. */
  if ('serviceWorker' in navigator) {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const ligado = (window.PS_CONFIG || {}).appOffline !== false;
    if (ligado && ((location.protocol === 'https:' && !local) || (local && /[?&]sw=1\b/.test(location.search)))) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    } else if (local || !ligado) {
      const pasta = new URL('./', location.href).href;
      navigator.serviceWorker.getRegistrations().then((rs) => rs.filter((r) => r.scope === pasta).forEach((r) => r.unregister())).catch(() => {});
      if (window.caches) caches.keys().then((ks) => ks.filter((k) => k.startsWith('ps-')).forEach((k) => caches.delete(k))).catch(() => {});
    }
  }

  /* ---------- boot ---------- */
  Promise.all([PS.loadBNCC(), PS.cloud.init()]).then(PS.route).catch((err) => {
    root().innerHTML = `<div class="boot"><div><b>Não foi possível carregar a BNCC.</b><br><span class="muted">Abra o app por um servidor web (não direto do arquivo). ${esc(err.message)}</span></div></div>`;
  });
})();
