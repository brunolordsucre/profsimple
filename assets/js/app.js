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
    if (!PS.isDemo() && PS.temVersaoNova()) { PS.renderVersaoNova(); return; } // documento de versão mais nova (proteção de versão)
    if (hash === 'entrar') { PS.setDemo(false); PS.cloud.renderLogin(); return; }
    if (hash === 'assinatura') { PS.setDemo(false); PS.plano.renderRetorno(); return; }
    if (hash === 'assinar') { // botão "Assinar" do site
      PS.setDemo(false); history.replaceState(null, '', PS.load() ? '#/inicio' : '#/comecar'); PS.route();
      if (PS.plano.assinante()) PS.toast('Sua assinatura está ativa. Está tudo liberado.'); else PS.plano.upsell('geral');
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
  /* proteção de versão: o documento guardado (ou o da conta) é de uma versão mais nova do ProfSimple */
  PS.temVersaoNova = () => { if (PS.versaoNova) return true; try { return PS.docNovo(JSON.parse(localStorage.getItem(PS.KEY))); } catch (e) { return false; } };
  PS.renderVersaoNova = () => {
    PS.versaoNova = true; PS.state = null; PS._cache = null;
    document.getElementById('root').innerHTML = `<div class="auth"><div class="auth-card versao-nova"><a class="logo" href="index.html"><span>Prof<b>Simple</b></span></a>
      <h1>Atualize a página para ver a versão nova</h1><p>O seu ano letivo foi salvo numa versão mais nova do ProfSimple. Nada foi apagado.</p>
      <button type="button" class="btn btn-primary" data-versao-nova>Atualizar a página</button></div></div>`;
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-versao-nova]')) location.reload(); });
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
      <main class="main"><header class="mtop"><a class="logo" href="#/inicio"><span class="logo-owl" data-owl data-owl-view="logo" aria-hidden="true"></span><span>Prof<b>Simple</b></span></a>${PS.cloud.mobileHTML()}</header>${demoBar()}${PS.plano.barraHTML()}${view()}</main></div>
      ${tabbar(page)}
      ${PS.ui.drawer ? drawer() : ''}${PS.ui.modal ? modal() : ''}${PS.ui.sheet ? moreSheet() : ''}`;
    soLeituraNaTela();
    if (PS.material) PS.material.hidratar(); // parte 3: o cartão "Material da aula" no plano aberto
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
  /* S2 · selo da aula: "Não houve aula" (cinza, b-skip) no lugar da fase; a aula de avaliação mantém a fase e ganha o selo */
  const X2 = (L) => PS.textosAula(etapaDe(L.atribId)).s2;
  const badgeAula = (L, T = TA(L.atribId)) => {
    const m = PS.marcaDaAula(L);
    if (m && m.tipo === 'naoHouve') return `<span class="badge b-skip">${X2(L).selo}</span>`;
    return `${statusBadge(PS.lessonStatus(L), T)}${m ? ` <span class="badge b-aval">${X2(L).seloAvaliacao}</span>` : ''}`;
  };
  const nomeT = (a) => PS.nomeTurma(PS.turma(a.turmaId));
  const lessonTitle = (L) => {
    const m = PS.marcaDaAula(L);
    if (m && m.tipo === 'naoHouve') return PS.textosAula(etapaDe(L.atribId)).diario.naoHouve(PS.textoMotivo(m)); // S2
    const a = PS.lessonData(L);
    if (m && !(a && a.tema)) return X2(L).avaliacao;
    if (a && a.tema) return a.tema;
    const r = !a && PS.rascunhoAuto(L); // aula criada pelo ProfSimple: o tema do rascunho (só das aulas que aparecem)
    if (r && r.tema) return PS.ehOutro(PS.atrib(L.atribId)) ? r.tema : `${r.habs[0]} · ${r.tema}`;
    if (PS.ehOutro(PS.atrib(L.atribId))) { const item = PS.itemDaAula(L); return item ? item.texto : 'Sem conteúdo planejado'; } // B1
    const c = lessonCodes(L)[0]; const it = c && PS.B.byCode[c];
    return it ? `${it.c} · ${PS.temaDe(it, PS.atrib(L.atribId)?.comp)}` : TA(L.atribId).semPlanejado;
  };
  const periodLabel = (i) => PS.compute().periods[i]?.nome || '';
  /* de onde vem a aula (Pedagógico 06, seção 1): "1º bimestre · aula 2 de 4 desta habilidade", por etapa */
  const origemCurta = (L) => PS.textosAula(etapaDe(L.atribId)).origem(PS.origemDaAula(L));
  function origemHTML(L, comLink = true, conteudos = '') {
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
    // visual do mockup da home: a habilidade em cima; a origem da aula ("1º bimestre · aula 3 de 6", "Ver no Planejamento") discreta embaixo
    const sug = t.etapa === 'EI' ? 'Objetivo sugerido' : 'Habilidade sugerida';
    return `<div class="origem ${o.vazio ? 'vazio' : ''}">
      ${conteudos}${it && !o.vazio ? `<div class="origem-h" title="${esc(it.c + ' · ' + it.t)}"><b class="origem-rot">${sug}:</b> <span class="code">${it.c}</span> · ${esc(it.t)}</div>` : ''}
      <div class="origem-meta"><div class="origem-top"><div class="origem-t">${esc(X.origem(o))}</div>
        <details class="origem-ajuda"><summary aria-label="Por que esta ${TA(L.atribId).aula}?">ⓘ</summary><p>${X.ajuda}${ajudaDupla}</p></details></div>
      ${selo ? `<span class="origem-selo">${selo}</span>` : ''}${bloco ? `<span class="origem-selo origem-dupla">${bloco}</span>` : ''}${link}</div></div>`;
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
    const revisada = (L) => ['ready', 'done'].includes(PS.lessonStatus(L)); // pronta ou dada: o que o professor marcou
    const ready = C.lessons.filter(revisada).length;
    const done = C.lessons.filter((L) => PS.lessonStatus(L) === 'done').length;
    const temPlano = PS.temAlgumPlano(); // a frase do planejamento some depois do 1º plano (rascunho ou escrito)
    let planned = 0, worked = 0;
    const vistosPl = new Set(); // S1: cada planejamento conta uma vez; trabalhadas = as de qualquer turma dele
    st.atribs.filter((a) => !PS.ehOutro(a)).forEach((a) => { const k = PS.chavePlano(a); if (vistosPl.has(k)) return; vistosPl.add(k); const g = PS.atribsDoPlano(k); planned += PS.planFor(a.id).periodos.flat().length; worked += new Set(g.flatMap((x) => [...PS.workedCodes(x.id)])).size; }); // B1: "Outros" não tem habilidade da BNCC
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
      semana: [`Revise a primeira semana de ${T.aulas}`, PS.textosAula(ei ? 'EI' : 'EF').revisar(firstWeek.filter(revisada).length, firstWeek.length), '#/aulas', firstWeek.length > 0 && firstWeek.every(revisada)],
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
        <div class="card stat"><div class="stat-l">${ei ? 'Propostas marcadas como prontas' : 'Aulas marcadas como prontas'}</div><div class="stat-v">${ready} <small>de ${total}</small></div><div class="bar giz"><i style="width:${total ? Math.round((ready / total) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">${ei ? 'Objetivos da BNCC trabalhados' : 'Habilidades da BNCC trabalhadas'}</div><div class="stat-v">${worked} <small>de ${planned}</small></div><div class="bar coral"><i style="width:${planned ? Math.round((worked / planned) * 100) : 0}%"></i></div></div>
        <div class="card stat"><div class="stat-l">Dias letivos previstos</div><div class="stat-v">${C.days.length} <small>/ 200 da LDB</small></div><div class="bar"><i style="width:${Math.min(100, Math.round((C.days.length / 200) * 100))}%"></i></div></div>
      </div>
      <div class="grid-2 mt">
        <div class="card card-pad"><div class="card-head"><div><h3>Próximas ${T.aulas}</h3>${temPlano ? '' : `<div class="muted inicio-frase" style="font-size:13px">${PS.fraseInicio(temEI(), ei)}</div>`}</div><a class="btn btn-ghost btn-sm" href="#/aulas">Ver semana</a></div>
          ${next.length ? next.map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a); return `<div class="lesson-row" data-act="open-lesson" data-id="${L.id}">
            <div class="lr-time"><b>${D.fmtDay(L.date)}</b>${L.time.split('–')[0]}</div>
            <div><div class="lr-t"><span class="swatch" style="background:${c.bar};margin-right:6px"></span>${esc(PS.atribLabel(a))}</div><div class="lr-d">${esc(lessonTitle(L))}</div><div class="lr-o">${esc(origemCurta(L))}</div></div>
            ${badgeAula(L, TA(a))}</div>`; }).join('') : `<p class="muted">Nenhuma ${T.aula} encontrada. Confira sua grade e o calendário.</p>`}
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
  /* S1 · as abas são os planejamentos (da série, com a escola quando há turmas de escolas diferentes, ou próprio da turma) */
  const planosDaTela = () => { const vistos = new Map(); PS.state.atribs.forEach((a) => { const k = PS.chavePlano(a); if (!vistos.has(k)) vistos.set(k, a); }); return [...vistos.keys()].map((chave) => ({ chave, atribs: PS.atribsDoPlano(chave) })); };
  const rotuloPlano = (atribs) => {
    const a = atribs[0], t = PS.turma(a.turmaId), comp = PS.ehOutro(a) ? PS.nomeAtrib(a) : PS.compNome(a.comp);
    if (a.planoProprio) return `${comp} · ${nomeT(a)}`;
    const e = PS.escolasDiferentes() && t.escolaId && PS.escola(t.escolaId);
    return `${comp} · ${PS.anoLabel(t.anoKey)}${e ? ` · ${e.nome}` : ''}`;
  };
  /* turmas do planejamento: aulas no ano, "Esta turma usa um planejamento próprio", unificar; avisos da conversão e do ritmo */
  function planoTurmasHTML(a, grupo, C, X1) {
    const st = PS.state, serie = PS.chaveSerie(a), daSerie = PS.atribsDoPlano(serie);
    const n = (x) => (C.byAtrib[x.id] || []).length, T = TA(a);
    const linhas = grupo.map((x) => `<div class="pt-row"><span class="swatch" style="background:${PS.color(x).bar}"></span><b>${esc(nomeT(x))}</b><span class="muted">${n(x)} ${T.aulas} no ano</span>
      ${grupo.length > 1 || x.planoProprio ? `<label class="pt-proprio"><input type="checkbox" data-proprio="${x.id}" ${x.planoProprio ? 'checked' : ''}><span>${X1.proprio}</span></label>` : ''}</div>`).join('');
    const unif = a.planoProprio && daSerie.length ? `<button type="button" class="btn btn-ghost btn-sm" data-act="unificar" data-id="${a.id}">${esc(X1.usarTambem(daSerie.map(nomeT)))}</button>` : '';
    const av = ((st.avisos || {}).conversao || []).find((x) => x.chave === serie && x.atribs.some((id) => grupo.some((g) => g.id === id)));
    const conv = av ? `<div class="callout plano-aviso conv-aviso"><span>ℹ️</span><span>${esc(X1.conversao(av.atribs.map((id) => nomeT(PS.atrib(id)))))}<span class="conv-acts">${av.atribs.map((id) => `<button type="button" class="btn btn-ghost btn-sm" data-act="unificar" data-id="${id}" data-ids="${av.atribs.join(',')}">${esc(X1.unificarUsando(nomeT(PS.atrib(id))))}</button>`).join('')}<button type="button" class="btn btn-ghost btn-sm" data-act="manter-separados" data-chave="${esc(serie)}">${X1.manter}</button></span></span></div>` : '';
    const r = grupo.length > 1 ? PS.avisoRitmo(PS.chavePlano(a)) : null;
    const ritmo = r ? `<div class="callout plano-aviso ritmo-aviso"><span>⚖️</span><span>${esc(X1.ritmo({ mais: nomeT(r.mais), nMais: r.nMais, menos: nomeT(r.menos), nMenos: r.nMenos }))}</span></div>` : '';
    return `${conv}${ritmo}<div class="card card-pad plano-turmas">${linhas}${unif ? `<div class="pt-acts">${unif}</div>` : ''}</div>`;
  }
  /* S2-7 · o que ficou sem aula no período, por turma: "Levar para o 2º bimestre" (fora do último) e "Deixar assim" */
  function fimHTML(grupo, pr, C, outro) {
    const X2p = PS.textosAula(etapaDe(grupo[0])).s2, prox = C.periods[pr.i + 1];
    const itens = grupo.flatMap((x) => PS.fimDoPeriodo(x.id, pr.i).semAula.map((c) => ({ x, c })));
    if (!itens.length) return '';
    const nome = (x, c) => { if (!outro) return `<span class="code hab-code">${esc(c)}</span>`; const f = PS.acharItem(x.id, c); return `<span class="fim-txt">${esc(f ? f.item.texto : c)}</span>`; };
    return `<div class="fim-periodo">${itens.map(({ x, c }) => `<div class="fim-item">${nome(x, c)} · <span>${esc(X2p.ficouSemAula(nomeT(x), grupo.length > 1))}</span>
      <span class="fim-acts">${prox ? `<button type="button" class="linkbtn" data-act="fim-levar" data-id="${x.id}" data-p="${pr.i}" data-c="${esc(c)}">${X2p.levar(prox.nome)}</button>` : ''}<button type="button" class="linkbtn" data-act="fim-deixar" data-id="${x.id}" data-p="${pr.i}" data-c="${esc(c)}">${X2p.deixar}</button></span></div>`).join('')}</div>`;
  }
  /* "Não trabalhadas no ano" (S2-7): o que o professor deixou assim e o que ficou sem aula no último período */
  function naoTrabalhadasHTML(grupo, outro) {
    const X2p = PS.textosAula(etapaDe(grupo[0])).s2;
    const l = grupo.flatMap((x) => PS.naoTrabalhadas(x.id).map((y) => Object.assign({ x }, y)));
    if (!l.length) return '';
    const nome = (x, c) => { if (!outro) return `<span class="code hab-code">${esc(c)}</span> ${esc(PS.B.byCode[c]?.t || '')}`; const f = PS.acharItem(x.id, c); return esc(f ? f.item.texto : c); };
    return `<details class="card card-pad mt nao-trab" open><summary style="cursor:pointer;font-weight:700">${X2p.naoTrabalhadas} (${l.length})</summary><p class="muted" style="font-size:13px">${X2p.reposicao(outro)}</p>
      ${l.map(({ x, c, p }) => `<div class="hol-row"><span class="hn">${nome(x, c)}</span><span class="muted">${esc(nomeT(x))} · ${esc(periodLabel(p))}</span></div>`).join('')}</details>`;
  }
  /* A2 (Pedagógico 12, S1-5) · "Trabalhadas": com 2 turmas ou mais, uma barra por turma ("6º A: 1 de 30"); cada turma anda com as próprias aulas */
  const barraTrab = (n, total) => `<div class="bar coral"><i style="width:${total ? Math.min(100, Math.round((n / total) * 100)) : 0}%"></i></div>`;
  function trabalhadasHTML(grupo, total, nDe, nGrupo, X1) {
    if (grupo.length < 2) return `${barraTrab(nGrupo, total)}<div class="muted" style="font-size:12.5px;margin-top:4px">${nGrupo} de ${total}</div>`;
    return `<div class="trab-turmas">${grupo.map((x) => { const n = Math.min(nDe(x), total); return `<div class="trab-t"><span class="muted">${esc(X1.trabalhadasTurma(nomeT(x), n, total))}</span>${barraTrab(n, total)}</div>`; }).join('')}</div>`;
  }
  /* B3 por turma: "Sempre separar as aulas duplas" vira uma linha para cada turma do planejamento */
  function duplaSempreHTML(grupo, et) {
    const XB = PS.textosAula(et).dupla, com = grupo.filter((x) => PS.blocos(x.id).length);
    return com.map((x) => `<label class="card card-pad dupla-sempre"><input type="checkbox" data-dupla-sempre="${x.id}" ${x.separarDuplas ? 'checked' : ''}><span><b>${grupo.length > 1 ? `${esc(nomeT(x))}: ` : ''}${XB.sempreSeparar}</b><small class="muted">${XB.sempreAjuda}</small></span></label>`).join('');
  }
  function viewPlanejamento() {
    const st = PS.state, C = PS.compute();
    if (!st.atribs.length) return `<div class="page-head"><div><h1>Planejamento anual</h1><p>Você ainda não tem turmas com aulas. Ajuste no Perfil.</p></div></div>`;
    if (!PS.atrib(PS.ui.planAtrib)) PS.ui.planAtrib = (st.atribs.find((x) => PS.plano.atribLiberada(x.id)) || st.atribs[0]).id;
    const a = PS.atrib(PS.ui.planAtrib), t = PS.turma(a.turmaId), pl = PS.planFor(a.id), chave = PS.chavePlano(a), grupo = PS.atribsDoPlano(chave), multi = grupo.length > 1;
    const livre = PS.plano.atribLiberada(a.id), pro = PS.plano.isPro();
    const T = TA(a), et = t.etapa, div = PS.DIVISOES[st.profile.divisao].nome, outro = PS.ehOutro(a), X1 = PS.textosAula(et).s1;
    const sub = outro ? `Componente fora da BNCC: a BNCC não tem habilidades para ele. Digite ou cole os conteúdos de cada ${div}, na ordem em que você vai trabalhar. O ProfSimple distribui os conteúdos pelas aulas, como faz com as habilidades, e não inventa nenhum.`
      : et === 'EI' ? `Objetivos de aprendizagem e desenvolvimento em foco em cada ${div}, com os 5 campos de experiência em todos. Os objetivos voltam ao longo do ano nas brincadeiras e na rotina.`
      : et === 'EM' ? 'Sugestão do ProfSimple: a BNCC não diz em que série cada habilidade do Ensino Médio entra. Dividimos as habilidades que combinam com o seu componente entre as 3 séries, sem repetir. Ajuste ao currículo da sua rede.'
      : `Uma distribuição inicial das habilidades da BNCC por ${div}, na proporção das suas aulas. É um ponto de partida: ajuste à ordem do currículo da sua rede ou do seu livro.`;
    const worked = new Set(grupo.flatMap((x) => [...PS.workedCodes(x.id)]));
    const lessons = C.byAtrib[a.id] || [], aulasDe = (x, p) => (C.byAtrib[x.id] || []).filter((L) => p === undefined || L.p === p).length;
    const nH = pl.periodos.flat().length;
    const siblings = st.atribs.filter((x) => x.id !== a.id && PS.chaveComp(x) === PS.chaveComp(a) && PS.turma(x.turmaId).anoKey === t.anoKey && PS.chavePlano(x) !== chave); // S1-14: só turmas com outro planejamento
    const foco = PS.ui.planFoco && grupo.some((x) => x.id === PS.ui.planFoco.atribId) ? PS.ui.planFoco : null; // veio do "Ver no Planejamento"
    const nAulas = (n) => (n ? `${n} ${n === 1 ? T.aula : T.aulas}` : `sem ${T.aula}`);
    const vale = a.planoProprio ? X1.proprioDe(nomeT(a)) : X1.vale(grupo.map(nomeT));
    const nAno = multi ? grupo.map((x) => `${esc(nomeT(x))}: ${aulasDe(x)}`).join(' · ') : String(lessons.length);
    return `<div class="page-head"><div><h1>Planejamento anual ${PS.year(st)}</h1><p>${sub}</p></div>
      <div class="page-actions">${livre && !outro ? '<button class="btn btn-ghost" data-act="redistribute">Redistribuir</button>' : ''}<button class="btn btn-light" data-act="print-all">Exportar todas as turmas</button><button class="btn btn-primary" data-act="print-plan">Exportar PDF</button></div></div>
      <div class="tabs">${planosDaTela().map((g) => `<button class="tab ${g.chave === chave ? 'on' : ''}" data-act="plan-tab" data-id="${g.atribs[0].id}"><span class="swatch" style="background:${PS.color(g.atribs[0]).bar}"></span>${esc(rotuloPlano(g.atribs))}${PS.plano.atribLiberada(g.atribs[0].id) ? '' : ' 🔒'}</button>`).join('')}</div>
      <p class="plano-vale"><b>${esc(rotuloPlano(grupo))}</b> · ${esc(vale)}</p>
      ${livre ? planoTurmasHTML(a, grupo, C, X1) : ''}
      ${livre && outro ? planOutroHTML(a, t, C, lessons, pro, siblings, foco, grupo) : ''}
      ${livre && !outro ? `
      ${et === 'EM' ? '<div class="tip" style="margin-bottom:16px"><div><h4>Dica</h4><p>Cada habilidade do Médio é ampla: use várias aulas para ela, com temas que você detalha a partir do currículo e do livro.</p></div></div>' : ''}
      <div class="card card-pad" style="margin-bottom:16px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <div><div class="stat-l">${T.Habs} no ano</div><div class="stat-v" style="font-size:24px">${nH}</div></div>
        <div><div class="stat-l">${T.Aulas} no ano</div><div class="stat-v" style="font-size:${multi ? 16 : 24}px">${nAno}</div></div>
        <div style="flex:1;min-width:200px"><div class="stat-l">${et === 'EI' ? 'Trabalhados (propostas marcadas como realizadas)' : 'Trabalhadas (aulas marcadas como dadas)'}</div>${trabalhadasHTML(grupo, nH, (x) => PS.workedCodes(x.id).size, worked.size, X1)}</div>
        ${siblings.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => pro ? `<button class="btn btn-ghost btn-sm" data-act="copy-plan" data-to="${s.id}">Copiar para ${esc(nomeT(s))}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(nomeT(s))}</button>`).join('')}</div>` : ''}
      </div>
      ${et !== 'EI' ? duplaSempreHTML(grupo, et) : ''}
      <div class="periods">${C.periods.map((pr) => {
        const codes = pl.periodos[pr.i] || [];
        const nA = lessons.filter((L) => L.p === pr.i).length;
        const porT = grupo.map((x) => ({ x, por: PS.aulasPorHab(x.id, pr.i), feito: PS.workedCodes(x.id), perdeu: (() => { const f = PS.fimDoPeriodo(x.id, pr.i); return Object.fromEntries([...f.perdeu.map((y) => [y.c, y.eram]), ...f.semAula.map((c) => [c, f.eram[c]])]); })() }));
        const porHab = porT[grupo.indexOf(a)].por; // a mesma conta do "aula X de Y" do plano de aula
        const numeros = (c) => (multi ? `<span class="hab-n hab-nt">${porT.map((y) => `<span class="${y.por[c] ? '' : 'zero'}">${esc(X1.porTurma(nomeT(y.x), y.por[c] || 0, y.feito.has(c), y.perdeu[c]))}</span>`).join(' · ')}</span>`
          : `<span class="hab-n ${porHab[c] ? '' : 'zero'}">${nAulas(porHab[c] || 0)}${porT[0].perdeu[c] ? ` (eram ${porT[0].perdeu[c]})` : ''}</span>`);
        const pmA = multi ? grupo.map((x) => `${esc(nomeT(x))}: ${aulasDe(x, pr.i)}`).join(' · ') + ` ${T.aulas}` : `${nA} ${T.aulas}`;
        return `<div class="period ${foco && foco.p === pr.i ? 'foco' : ''}" id="periodo-${pr.i}"><div class="period-h"><h3>${pr.nome}</h3><div class="pm">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${pr.dias.length} dias letivos</div>
          <div class="pexp"><button type="button" class="linkbtn" data-act="print-plan-periodo" data-p="${pr.i}">Planejamento (PDF)</button><button type="button" class="linkbtn" data-act="print-aulas-periodo" data-p="${pr.i}">${T.Aulas === 'Propostas' ? 'Propostas' : 'Planos de aula'} (PDF)</button></div>
          <div class="pr"><span class="mini">${pmA}</span><span class="mini">${codes.length} ${T.habs}</span>${codes.length && !multi ? `<span class="mini">≈ ${(nA / codes.length).toFixed(1).replace('.', ',')} ${et === 'EI' ? 'propostas/objetivo' : 'aulas/hab.'}</span>` : ''}</div></div>
          ${fimHTML(grupo, pr, C, false)}
          ${codes.map((c, j) => { const it = PS.B.byCode[c]; if (!it) return ''; return `<div class="hab ${worked.has(c) ? 'worked' : ''} ${foco && foco.p === pr.i && foco.code === c ? 'foco' : ''}" data-code="${c}"><div class="hab-top"><span class="hab-id"><span class="code hab-code">${it.c}${worked.has(c) ? ' ✓' : ''}</span>${et === 'EI' ? '' : numeros(c)}</span><span class="hab-act">
            <button class="icon-btn" title="Mover para o período anterior" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="-1" ${pr.i === 0 ? 'disabled' : ''}>${PS.ICON.left}</button>
            <button class="icon-btn" title="Mover para o próximo período" data-act="hab-move" data-code="${c}" data-p="${pr.i}" data-dir="1" ${pr.i === C.periods.length - 1 ? 'disabled' : ''}>${PS.ICON.right}</button>
            <button class="icon-btn" title="Remover do planejamento" data-act="hab-remove" data-code="${c}" data-p="${pr.i}">${PS.ICON.x}</button></span></div>
            ${conteudosHTML(PS.conteudosDe(c, a.comp))}<div class="hab-t" data-act="hab-toggle">${esc(it.t)}</div><div class="hab-u">${esc(it.u)}${it.y.length > 1 && it.c.startsWith('EF') ? ` · compartilhada (${it.y[0]}º–${it.y[it.y.length - 1]}º)` : ''}</div></div>`; }).join('')}
          <button class="add-hab" data-act="add-hab" data-p="${pr.i}">+ Adicionar ${T.hab}</button></div>`;
      }).join('')}</div>
      ${naoTrabalhadasHTML(grupo, false)}
      ${pl.removidas.length ? `<details class="card card-pad mt"><summary style="cursor:pointer;font-weight:700">${et === 'EI' ? 'Objetivos removidos' : 'Habilidades removidas'} (${pl.removidas.length})</summary><div style="margin-top:10px">${pl.removidas.map((c) => `<div class="hol-row"><span class="code hab-code">${c}</span><span class="hn">${esc(PS.B.byCode[c]?.t || '')}</span><button class="btn btn-ghost btn-xs" data-act="hab-restore" data-code="${c}">Devolver</button></div>`).join('')}</div></details>` : ''}` : ''}`;
  }

  /* ---------- B1 · Planejamento de um componente "Outros": conteúdos do professor por período (desenho 10, B1, item 2) ---------- */
  function planOutroHTML(a, t, C, lessons, pro, siblings, foco, grupo = [a]) {
    const pl = PS.planFor(a.id), X = PS.textosAula(t.etapa).outro, feitos = new Set(grupo.flatMap((x) => [...PS.itensTrabalhados(x.id)])), nI = pl.itens.flat().length, multi = grupo.length > 1, X1 = PS.textosAula(t.etapa).s1;
    const nAulas = (n) => (n ? `${n} ${n === 1 ? 'aula' : 'aulas'}` : 'sem aula');
    return `<div class="card card-pad" style="margin-bottom:16px;display:flex;gap:24px;align-items:center;flex-wrap:wrap">
        <div><div class="stat-l">Conteúdos no ano</div><div class="stat-v" style="font-size:24px">${nI}</div></div>
        <div><div class="stat-l">Aulas no ano</div><div class="stat-v" style="font-size:24px">${lessons.length}</div></div>
        <div style="flex:1;min-width:200px"><div class="stat-l">Trabalhados (aulas marcadas como dadas)</div>${trabalhadasHTML(grupo, nI, (x) => PS.itensTrabalhados(x.id).size, feitos.size, X1)}</div>
        ${siblings.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => pro ? `<button class="btn btn-ghost btn-sm" data-act="copy-plan" data-to="${s.id}">Copiar para ${esc(nomeT(s))}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(nomeT(s))}</button>`).join('')}</div>` : ''}
      </div>
      ${t.etapa === 'EM' ? itinerarioHTML(a) : ''}
      ${duplaSempreHTML(grupo, t.etapa)}
      <div class="periods">${C.periods.map((pr) => {
        const itens = pl.itens[pr.i] || [], nA = lessons.filter((L) => L.p === pr.i).length, porItem = PS.aulasPorItem(a.id, pr.i), ultimo = pr.i === C.periods.length - 1;
        const porT = multi ? grupo.map((x) => ({ x, por: PS.aulasPorItem(x.id, pr.i), feito: PS.itensTrabalhados(x.id) })) : null;
        const numeros = (id) => (multi ? `<span class="hab-n hab-nt">${porT.map((y) => `<span class="${y.por[id] ? '' : 'zero'}">${esc(X1.porTurma(nomeT(y.x), y.por[id] || 0, y.feito.has(id)))}</span>`).join(' · ')}</span>` : `<span class="hab-n ${porItem[id] ? '' : 'zero'}">${nAulas(porItem[id] || 0)}</span>`);
        return `<div class="period ${foco && foco.p === pr.i ? 'foco' : ''}" id="periodo-${pr.i}"><div class="period-h"><h3>${pr.nome}</h3><div class="pm">${D.fmt(pr.inicio)} a ${D.fmt(pr.fim)} · ${pr.dias.length} dias letivos</div>
          <div class="pexp"><button type="button" class="linkbtn" data-act="print-plan-periodo" data-p="${pr.i}">Planejamento (PDF)</button><button type="button" class="linkbtn" data-act="print-aulas-periodo" data-p="${pr.i}">Planos de aula (PDF)</button></div>
          <div class="pr"><span class="mini">${nA} aulas</span><span class="mini">${itens.length} ${itens.length === 1 ? 'conteúdo' : 'conteúdos'}</span>${itens.length ? `<span class="mini">≈ ${(nA / itens.length).toFixed(1).replace('.', ',')} aulas/conteúdo</span>` : ''}</div></div>
          ${fimHTML(grupo, pr, C, true)}
          ${itens.length ? '' : `<p class="muted item-vazio">${X.vazio}</p>`}
          ${itens.map((it, j) => `<div class="hab item ${feitos.has(it.id) ? 'worked' : ''} ${foco && foco.p === pr.i && foco.item === it.id ? 'foco' : ''}" data-item="${it.id}"><div class="hab-top"><span class="hab-id"><span class="item-n">${j + 1}.</span>${numeros(it.id)}${it.codigo ? `<span class="item-cod" title="Código da rede">${esc(it.codigo)}</span>` : ''}${feitos.has(it.id) ? '<span class="hab-code">✓</span>' : ''}</span></div>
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
      }).join('')}</div>${naoTrabalhadasHTML(grupo, true)}`;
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
    const prontas = weekLessons.filter((L) => ['ready', 'done'].includes(PS.lessonStatus(L))).length;
    const pIdx = C.info[days.find((d) => C.info[d]?.kind === 'letivo')]?.p;
    const today = D.today();
    // período da semana vista (semana sem aula: o período que contém a semana)
    const pSem = pIdx ?? C.periods.find((pr) => ws <= pr.to && D.add(ws, 6) >= pr.from)?.i;
    const XA = PS.textosAula(soEI() ? 'EI' : 'EF');
    return `<div class="page-head"><div><h1>${aulasMenu()}</h1><p>${soEI() ? 'As propostas já vêm com um rascunho do ProfSimple, feito a partir do seu planejamento. Abra para revisar.' : 'As aulas já vêm com um rascunho do ProfSimple, feito a partir do seu planejamento. Abra para revisar.'}</p></div>
      <div class="page-actions"><button class="btn btn-light" data-act="print-week" ${weekLessons.length ? '' : 'disabled'}>${PS.ICON.print}Exportar a semana (PDF)</button></div></div>
      <div class="card card-pad" style="margin-bottom:14px"><div class="week-nav">
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="-1">${PS.ICON.left} Anterior</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="0">Hoje</button>
        <button class="btn btn-ghost btn-sm" data-act="week" data-val="1">Próxima ${PS.ICON.right}</button>
        <div class="week-title">Semana de ${D.fmt(days[0])} a ${D.fmt(days[days.length - 1])}${pIdx !== undefined ? ` · ${periodLabel(pIdx)}` : ''}</div>
        <span class="muted" style="font-size:13.5px;font-weight:600;margin-left:auto">${XA.revisar(prontas, weekLessons.length)}</span></div></div>
      <div class="week" style="--days:${days.length}">${days.map((d) => {
        const inf = C.info[d], ls = C.byDate[d] || [];
        let body;
        if (!inf) body = `<div class="day-off">Fora do ano letivo</div>`;
        else if (inf.kind !== 'letivo') body = `<div class="day-off">${esc(inf.label || 'Sem aula')}</div>`;
        else if (!ls.length) body = `<div class="day-off">Sem ${TG().aulas} suas neste dia</div>`;
        else body = ls.filter((L) => !PS.ehContinuacao(L)).map((L) => { const a = PS.atrib(L.atribId), c = PS.color(a), bl = PS.blocoDaAula(L); return `<div class="lcard" style="--c:${c.bar}" data-act="open-lesson" data-id="${L.id}">
          <div class="lc1"><span>${PS.horaDaAula(L)}</span>${bl && bl.junto ? `<span class="lc-dupla">${bl.n === 2 ? 'Aula dupla' : `${bl.n} aulas seguidas`}</span>` : ''}</div><div class="lc2">${esc(PS.atribLabel(a))}</div><div class="lc3">${esc(lessonTitle(L))}</div><div class="lc4">${badgeAula(L)}</div>${menuAulaHTML(L)}</div>`; }).join('');
        const evs = inf?.eventos?.filter((e) => !e.semAula) || [];
        return `<div class="day ${d === today ? 'today' : ''}"><div class="day-h"><b>${PS.DOW_LONG[D.dow(d)]}</b><span>${D.fmt(d)}</span></div>${evs.map((e) => `<div class="mini" style="align-self:flex-start">📌 ${esc(e.nome)}</div>`).join('')}${body}</div>`;
      }).join('')}</div>${orfaosHTML()}`;
  }
  /* S2-11 · menu da aula na semana: as mesmas ações do plano de aula ("Não houve aula", "Aula de avaliação" ou Desfazer) */
  function menuAulaHTML(L) {
    if (PS.plano.soLeitura()) return '';
    const P = PS.aulaPrincipal(L), X = PS.textosAula(etapaDe(L.atribId)), op = PS.opcoesSemAvanco(P), m = PS.marcaDaAula(P);
    const itens = m ? [['menu-desfazer', `${X.acao.desfazer}: ${(m.tipo === 'naoHouve' ? X.s2.naoHouve : X.s2.avaliacao).toLowerCase()}`]]
      : [op.naoHouve && ['menu-sem-aula', X.s2.naoHouve], op.avaliacao && ['menu-avaliacao', X.s2.avaliacao]].filter(Boolean);
    if (!itens.length) return '';
    const aberto = PS.ui.aulaMenu === P.id, nome = `${PS.atribLabel(PS.atrib(L.atribId))}, ${D.fmtDay(P.date)}`;
    return `<button type="button" class="lc-menu" data-act="aula-menu" data-id="${P.id}" aria-haspopup="menu" aria-expanded="${aberto}" aria-label="Mais ações: ${esc(nome)}">⋯</button>${aberto ? `<div class="lc-fundo" data-act="aula-menu-fechar"></div><div class="lc-pop" role="menu">${itens.map(([act, txt]) => `<button type="button" role="menuitem" data-act="${act}" data-id="${P.id}">${esc(txt)}</button>`).join('')}</div>` : ''}`;
  }
  /* planos guardados sem aula (a grade ou o calendário mudou): nada se perde */
  function orfaosHTML() {
    const lista = PS.planosSemAula(), marcas = PS.marcasSemAula().filter((m) => PS.atrib(m.atribId));
    if (!lista.length && !marcas.length) return '';
    const linhasMarca = marcas.map((m) => { const a = PS.atrib(m.atribId), X = PS.textosAula(etapaDe(a)); return `<tr class="marca-sem-aula"><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(PS.atribLabel(a))}</td><td class="muted">era ${D.fmtDay(m.id.slice(0, 10))}</td><td>${esc(m.tipo === 'naoHouve' ? X.diario.naoHouve(PS.textoMotivo(m)) : X.s2.avaliacao)}</td><td></td><td style="text-align:right"><button class="btn btn-ghost btn-sm" data-act="marca-del" data-id="${esc(m.id)}" style="color:var(--coral)">Apagar</button></td></tr>`; }).join('');
    return `<div class="card card-pad mt" id="planos-sem-aula"><div class="card-head"><div><h3>Planos sem aula (${lista.length + marcas.length})</h3><div class="muted" style="font-size:13px">A grade ou o calendário mudou e estes planos ficaram sem uma aula da turma. Eles estão guardados: abra para copiar o que quiser para outra aula, ou apague.</div></div></div>
      <table class="tbl"><tbody>${linhasMarca}${lista.map((o) => { const a = PS.atrib(o.a.atribId); return `<tr><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(a ? PS.atribLabel(a) : 'Turma removida')}</td><td class="muted">era ${D.fmtDay(o.origem.slice(0, 10))}</td><td>${esc(o.a.tema || '(sem tema)')}</td><td>${statusBadge(o.a.status, TA(o.a.atribId))}</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-ghost btn-sm" data-act="orfao-ver" data-k="${esc(o.k)}">Abrir</button> <button class="btn btn-ghost btn-sm" data-act="orfao-del" data-k="${esc(o.k)}" style="color:var(--coral)">Apagar</button></td></tr>`; }).join('')}</tbody></table></div>`;
  }

  /* drawer do plano de aula */
  /* sequência didática: os tempos de cada etapa em chips ("5 min · Abertura"), lidos do texto "1. Abertura (5 min): …" */
  const etapasDe = (txt) => String(txt || '').split('\n').map((l) => /^\s*\d+\.\s*([^(:]+?)\s*\((\d{1,3}) min\)/.exec(l)).filter(Boolean).map((m) => ({ nome: m[1].trim(), min: Number(m[2]) }));
  const etapasHTML = (txt) => { const e = etapasDe(txt); return e.length ? `<ol class="pl-etapas">${e.map((x) => `<li><span class="pl-min">${x.min} min</span><span>${esc(x.nome)}</span></li>`).join('')}</ol>` : ''; };
  PS.etapasDaSequencia = etapasDe; // para os testes
  function drawer() {
    const C = PS.compute(), L0 = C.byId[PS.ui.drawer];
    if (!L0) return '';
    const L = PS.aulaPrincipal(L0); // aula dupla junta: o plano é o da 1ª aula
    const st = PS.state, a = PS.atrib(L.atribId), t = PS.turma(a.turmaId), data = PS.planoDaAula(L) || {}; // sem plano salvo: o rascunho do ProfSimple
    const sugg = PS.suggest(L), codes = data.habs && data.habs.length ? data.habs : sugg;
    const pl = PS.planFor(a.id), periodCodes = pl.periodos[L.p] || [];
    const list = [...new Set([...codes, ...periodCodes])];
    const marca = PS.marcaDaAula(L), X2d = PS.textosAula(t.etapa).s2, X1d = PS.textosAula(t.etapa).s1;
    // "Copiar para outra turma" fica para as turmas com outro planejamento (S1-8); no mesmo planejamento, "Usar o plano do 6º A"
    const siblings = st.atribs.filter((x) => x.id !== a.id && PS.chaveComp(x) === PS.chaveComp(a) && PS.turma(x.turmaId).anoKey === t.anoKey && PS.chavePlano(x) !== PS.chavePlano(a));
    const XO = PS.ehOutro(a) ? PS.textosAula(t.etapa).outro : null; // B1: habilidades só como relacionadas
    if (XO) { const item = PS.itemDaAula(L); list.splice(0, list.length, ...new Set([...codes, ...((item && item.relacionadas) || [])])); }
    const ro = PS.plano.soLeitura(); // teste acabou, sem assinatura: o plano aparece, sem editar
    const T = TA(a), ei = t.etapa === 'EI', fase = PS.faseDaAula(L), ed = fase.editavel && !ro;
    // aula dada: o plano fica só para leitura (para mudar, "Desfazer"); "Depois da aula" continua aberto
    // cada campo é um cartão (visual do mockup da home, HoP bb102a85): no rascunho e na leitura, o texto; ao editar, o campo
    const f = (k, label, rows = 3, ph = '', antes = '') => (ed || (k === 'obs' && !ro)
      ? `<section class="pl-card pl-${k}"><label class="pl-card-t" for="pl-f-${k}">${label}</label>${antes}<textarea class="textarea" id="pl-f-${k}" rows="${rows}" data-field="${k}" placeholder="${ph}">${esc(data[k] || '')}</textarea></section>`
      : data[k] ? `<section class="pl-card pl-${k}"><h3 class="pl-card-t">${label}</h3>${antes}<p class="ro" data-ro="${k}">${esc(data[k])}</p></section>` : '');
    const ctHTML = conteudosHTML(PS.conteudosDosCodigos(codes, a.comp)); // C1 (Médio): acima do texto da habilidade, no quadro do topo
    const seqT = ei ? T.metodologia : `Sequência didática · ${PS.minutosDaAula(L)} min`;
    const cab = `<div class="overlay" data-act="close-drawer"></div><aside class="drawer drawer-plano" role="dialog" aria-label="${T.Plano}">
      <div class="drawer-h pl-head"><span class="swatch" style="background:${PS.color(a).bar}"></span><h2>${esc(PS.atribLabel(a))}</h2>
        <span class="muted pl-quando">${D.fmtDay(L.date)} · ${PS.horaDaAula(L)}</span><button class="icon-btn close-x" data-act="close-drawer" aria-label="Fechar">${PS.ICON.x}</button></div>`;
    // S2 · "não houve aula": a aula não tem plano nem campos (o plano, se havia, andou); só o registro e o Desfazer
    if (marca && marca.tipo === 'naoHouve') return `${cab}<div class="drawer-b">${semAvancoHTML(L, marca, X2d, ro)}</div>${ro ? `<div class="drawer-f fase-leitura"><span></span><span class="fase-badge">${badgeAula(L, T)}</span></div>` : faseHTML(L)}</aside>`;
    return `${cab}
      <div class="drawer-b">
        ${fase.auto ? `<div class="auto-selo" role="note"><b>${PS.textosAula(t.etapa).autoSelo}</b>${ro ? '' : `<span>${PS.textosAula(t.etapa).autoAjuda}</span>`}</div>` : ''}
        ${ro && !PS.lessonData(L) ? `<div class="callout info leitura-sem-plano" role="note"><span>🔒</span><span>${PS.plano.textos.semPlanoLeitura()}</span></div>` : ''}
        ${marca ? semAvancoHTML(L, marca, X2d, ro) : origemHTML(L, true, ctHTML)}
        ${marca && marca.tipo === 'naoHouve' ? '' : PS.material ? PS.material.cardHTML(L) : ''}
        ${marca && marca.tipo === 'naoHouve' ? '' : duplaHTML(L, ed)}
        ${ed ? paresHTML(L, X1d) : ''}
        ${fase.status === 'done' ? `<p class="muted fase-dica">${PS.textosAula(t.etapa).leituraDada}</p>` : ''}
        <div class="pl-grid">
          ${f('metodologia', seqT, 6, ei ? 'Acolhida, experiência, encerramento…' : 'Abertura, desenvolvimento, fechamento…', ei ? '' : etapasHTML(data.metodologia))}
          ${f('objetivos', T.objetivos, 3, T.objetivosPh)}
          ${f('avaliacao', T.avaliacao, 2)}
        </div>
        <section class="pl-card pl-tema">
        ${ed ? `<div class="field"><label>${T.tema}</label><input class="input" data-field="tema" value="${esc(data.tema || '')}" placeholder="${ei ? 'Ex.: Brincadeiras com água e potes' : 'Ex.: Frações equivalentes'}"></div>
        <div class="field"><label>${XO ? XO.codesLabel : T.codesLabel}</label>${XO && !list.length ? `<p class="muted rel-vazio">${XO.semRelacionadas} <button type="button" class="linkbtn" data-act="ver-plan" data-atrib="${a.id}" data-p="${L.p}" data-item="${PS.itemDaAula(L)?.id || ''}">${PS.textosAula(t.etapa).verPlanejamento}</button></p>` : `<div class="hab-pick">${list.map((c) => `<label><input type="checkbox" data-hab="${c}" ${codes.includes(c) ? 'checked' : ''}><span><span class="code hab-code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}</span></label>`).join('')}</div>`}</div>`
          : `${data.tema ? `<div class="field"><label>${T.tema}</label><p class="ro" data-ro="tema">${esc(data.tema)}</p></div>` : ''}
        <div class="field"><label>${XO ? XO.codesLabel : T.codesLabel}</label>${codes.map((c) => `<p class="ro"><span class="code hab-code">${c}</span> ${esc(PS.B.byCode[c]?.t || '')}${XO ? ` <span class="muted">(${XO.relacionada})</span>` : ''}</p>`).join('') || '<p class="ro">—</p>'}</div>`}
        ${marca ? ctHTML : ''}
        </section>
        <div class="no-alunos" role="note">Não escreva nomes ou dados de alunos.</div>
        ${f('recursos', T.recursos, 2)}
        ${T.tarefa ? f('tarefa', T.tarefa, 2) : ''}
        ${f('obs', T.depois, 2, T.depoisPh)}
        ${siblings.length && !ro && !(marca && marca.tipo === 'naoHouve') ? `<div class="field"><label>Reaproveitar este plano</label><div style="display:flex;gap:6px;flex-wrap:wrap">${siblings.map((s) => PS.plano.isPro() ? `<button class="btn btn-ghost btn-sm" data-act="copy-lesson" data-to="${s.id}">Copiar para ${esc(nomeT(s))}</button>` : `<button class="btn btn-ghost btn-sm" data-pro="copiar">🔒 Copiar para ${esc(nomeT(s))}</button>`).join('')}</div></div>` : ''}
      </div>
      ${ro ? `<div class="drawer-f fase-leitura"><span class="fase-espera">🔒 ${PS.plano.textos.leituraDrawer()}</span><button type="button" class="btn btn-primary fase-main" data-pro="leitura">Assinar</button><span class="fase-badge">${badgeAula(L, T)}</span></div>` : faseHTML(L)}</aside>`;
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
  /* S2 · aula marcada: "Não houve aula (motivo)" com "O plano foi para a aula de dd/mm"; avaliação com o selo e "Desfazer" */
  function semAvancoHTML(L, m, X2d, ro) {
    if (m.tipo === 'naoHouve') {
      const mv = (m.mov || []).find((x) => x[0] === L.id), para = mv && mv[1];
      const foi = !para ? '' : String(para).startsWith('semAula:') ? X2d.foiParaSemAula : X2d.foiPara(para.slice(0, 10));
      return `<div class="s2-marca s2-nao"><span class="s2-txt"><b>${esc(PS.textosAula(etapaDe(L.atribId)).diario.naoHouve(PS.textoMotivo(m)))}</b>${foi ? `<br><span class="muted">${esc(foi)}</span>` : ''}</span></div>`;
    }
    return `<div class="s2-marca s2-aval"><span class="badge b-aval">${X2d.seloAvaliacao}</span>${ro ? '' : `<button type="button" class="linkbtn" data-act="desfazer-marca">${PS.textosAula(etapaDe(L.atribId)).acao.desfazer}</button>`}</div>`;
  }
  /* S1-8 · "Usar o plano do 6º A": só as turmas do mesmo planejamento cuja aula par tem plano salvo */
  function paresHTML(L, X1d) {
    const pares = PS.paresComPlano(L); if (!pares.length) return '';
    return `<div class="pares-bar">${pares.map((x) => `<button type="button" class="btn btn-ghost btn-sm" data-act="usar-par" data-to="${x.atribId}">${esc(X1d.usarPlano(nomeT(PS.atrib(x.atribId))))}</button>`).join('')}</div>`;
  }
  /* uma ação principal por fase (Pedagógico 06, seção 2); a secundária fica discreta à esquerda. Nenhuma apaga o que foi escrito. */
  function faseHTML(L) {
    const X = PS.textosAula(etapaDe(L.atribId)), f = PS.faseDaAula(L);
    const btn = (acao, cls, extra = '') => `<button type="button" class="btn ${cls}" data-act="fase" data-val="${acao}" ${extra}>${X.acao[acao]}</button>`;
    // cada texto de apoio fica embaixo do botão que ele explica
    const notaSec = f.secundario === 'completar' ? X.ajudaCompletar : '', notaMain = '';
    let sec = f.secundario === 'desfazer' ? `<button type="button" class="linkbtn fase-sec" data-act="fase" data-val="desfazer">${X.acao.desfazer}</button>`
      : f.secundario ? btn(f.secundario, 'btn-ghost btn-sm fase-sec', notaSec ? 'aria-describedby="fase-nota-sec"' : '') : '';
    const op = PS.opcoesSemAvanco(L); // S2-11: "Não houve aula" e "Aula de avaliação", secundárias, ao lado de "Marcar como dada"
    if (op.naoHouve || op.avaliacao) sec += `<span class="s2-acts">${op.naoHouve ? `<button type="button" class="linkbtn s2-a" data-act="sem-aula">${X.s2.naoHouve}</button>` : ''}${op.avaliacao ? `<button type="button" class="linkbtn s2-a" data-act="avaliacao">${X.s2.avaliacao}</button>` : ''}</span>`;
    let main = '';
    if (f.principal) main = btn(f.principal, 'btn-primary fase-main', notaMain ? 'aria-describedby="fase-nota-main"' : '');
    else if (f.status === 'done') main = `<span class="fase-feita">✓ ${X.dadaEm(f.date)}</span>`;
    else if (f.status === 'ready') main = `<span class="fase-espera">${X.prontaAntes(f.date)}</span>`;
    else if (f.status === 'none') main = `<span class="fase-espera">${X.semBase(PS.ehOutro(PS.atrib(L.atribId)))}</span>`;
    const esq = sec ? `<div class="fase-col">${sec}${notaSec ? `<div class="fase-nota" id="fase-nota-sec">${notaSec}</div>` : ''}</div>` : '<span></span>';
    const dir = main ? `<div class="fase-col dir">${main}${notaMain ? `<div class="fase-nota" id="fase-nota-main">${notaMain}</div>` : ''}</div>` : '';
    return `<div class="drawer-f fase-${f.status}" data-fase="${f.status}" data-auto="${f.auto ? 1 : 0}" data-principal="${f.principal || ''}">${esq}${dir}<span class="fase-badge">${badgeAula(L)}</span></div>`;
  }
  /* escreveu na aula sem plano: o plano nasce como rascunho; troca só o rodapé e o selo, sem tirar o foco do campo */
  function atualizarFase(L) {
    const dr = document.querySelector('.drawer'); if (!dr) return;
    const T = TA(L.atribId), f = PS.faseDaAula(L), s = f.status;
    const ft = dr.querySelector('.drawer-f'); if (ft && (ft.dataset.fase !== s || ft.dataset.auto !== (f.auto ? '1' : '0'))) ft.outerHTML = faseHTML(L); // rascunho do ProfSimple → do professor: aparece o "Completar"
    const bd = dr.querySelector('.fase-badge'); if (bd) bd.innerHTML = badgeAula(L, T);
    if (PS.lessonData(L)) dr.querySelector('.auto-selo')?.remove(); // o rascunho virou do professor
  }
  /* aviso depois de mudar a grade: quantos planos foram junto com a turma e quantos ficaram guardados */
  const avisoPlanos = (r, base) => {
    const partes = [base];
    if (r.movidos) partes.push(`${r.movidos} ${r.movidos === 1 ? 'plano foi' : 'planos foram'} junto com a turma para outro horário.`);
    if (r.semAula) partes.push(`${r.semAula} ${r.semAula === 1 ? 'ficou guardado' : 'ficaram guardados'} em ${aulasMenu()} > Planos sem aula.`);
    PS.toast(partes.join(' '));
  };
  /* S2 · "Aula do 6º A marcada: não houve aula. Os 3 planos seguintes passaram uma aula para a frente."; sem empurrar, o aviso da S2-5 */
  const avisoMarca = (L, r, tipo, outras) => {
    const X2m = PS.textosAula(etapaDe(L.atribId)).s2;
    PS.toast(r.empurra ? X2m.marcada(nomeT(PS.atrib(L.atribId)), tipo, r.andaram, outras) : `${X2m.semEmpurrar}${outras ? ` ${X2m.tambem(outras)}` : ''}`);
  };
  const ensureLesson = (L) => {
    const why = PS.plano.motivoBloqueio(L);
    if (why) { PS.plano.upsell(why); return null; }
    if (!PS.lessonData(L)) {
      PS.materializar(L); // o rascunho do ProfSimple vira o plano do professor, com todos os campos
      PS.plano.registrarCriacao(PS.idDoPlano(L)); // conta 1 no mês em que o plano foi criado (aula dupla junta: 1 por bloco)
    }
    return PS.lessonData(L);
  };
  /* S1-4 · mover ou tirar uma habilidade já trabalhada: "Já trabalhada no 6º A (3 aulas dadas)", e o professor confirma */
  const confirmaTrabalhada = (c) => {
    const a = PS.atrib(PS.ui.planAtrib); if (!a) return false;
    const l = PS.trabalhadaEm(PS.chavePlano(a), c); if (!l.length) return true;
    return confirm(PS.textosAula(etapaDe(a)).s1.trabalhada(l.map((x) => ({ turma: nomeT(PS.atrib(x.atribId)), n: x.n }))));
  };
  const aulaAberta = () => { const L = PS.compute().byId[PS.ui.drawer]; return L && PS.aulaPrincipal(L); };

  /* ---------- Chamada e diário (Pedagógico 06, seções 3.3 e 3.4): nenhum dado de aluno ---------- */
  const DIARIO_NOME = 'Chamada e diário';
  function viewDiario() {
    const st = PS.state, C = PS.compute();
    if (!st.atribs.length) return `<div class="page-head"><div><h1>${DIARIO_NOME}</h1><p>Você ainda não tem turmas com aulas. Ajuste no Perfil.</p></div></div>`;
    if (!PS.atrib(PS.ui.diarioAtrib)) PS.ui.diarioAtrib = st.atribs[0].id;
    const a = PS.atrib(PS.ui.diarioAtrib), et = etapaDe(a), T = TA(a), X = PS.textosAula(et), XF = X.folha, XD = X.diario;
    const pf = PS.prefsFolha(a.id), okCh = true, okDi = true; // PDFs liberados também no só leitura (só com o que foi salvo)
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
        ${dias.length ? dias.map((d) => `<div class="dia-item ${d.naoHouve ? 'dia-nao' : ''}"><div class="dia-d"><b>${D.fmtDay(d.date)}</b><span class="muted">${periodLabel(d.p)}${et !== 'EI' && d.aulas > 1 ? ` · ${XD.aulas(d.aulas, d.seguidas)}` : ''}</span></div>
          <div class="dia-x"><div class="dia-t">${d.naoHouve ? `<span class="badge b-skip">${X.s2.selo}</span> ${esc(XD.naoHouve(d.motivo))}` : esc(d.temas.join('; ') || '—')}</div>${d.habs.length ? `<div class="dia-c">${d.habs.map((c) => `<span class="code hab-code">${c}</span>`).join('')}${d.relacionadas ? '<span class="muted rel-lab">(relacionadas)</span>' : ''}</div>` : ''}${d.obs.length ? `<div class="dia-o muted">${esc(d.obs.join(' / '))}</div>` : ''}</div>
          <button type="button" class="btn btn-ghost btn-xs dia-copiar" data-act="copiar-dia" data-date="${d.date}">${XD.copiar}</button></div>`).join('') : `<p class="muted">${XD.vazio}</p>`}
        ${sr.length ? `<div class="callout dia-sem"><span>📌</span><span><b>${XD.semRegistro}:</b> ${srTxt}. ${XD.semRegistroAjuda}</span></div>` : ''}
        ${r.naoHouve ? `<div class="callout dia-repos"><span>ℹ️</span><span>${XD.dicaReposicao}</span></div>` : ''}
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
        <div class="tbl-scroll"><table class="tbl"><thead><tr><th>Turma</th><th>Turno</th><th>Escola (opcional)</th><th>${soEI() ? TG().comp : 'Componente'}</th><th>${TG().porSemana}</th><th>Na grade</th></tr></thead><tbody>
        ${st.atribs.map((a, i) => { const t = PS.turma(a.turmaId), primeira = st.atribs.findIndex((x) => x.turmaId === t.id) === i; return `<tr><td><input class="input" style="padding:6px 10px;max-width:140px" data-turma="${t.id}" value="${esc(t.nome)}"></td><td>${PS.TURNOS[t.turno].nome}</td><td>${primeira ? escolaSelect(t) : ''}</td><td><span class="swatch" style="background:${PS.color(a).bar};margin-right:6px"></span>${esc(PS.nomeAtrib(a))}</td><td><input type="number" min="0" max="15" class="num-in" data-atrib="${a.id}" value="${a.aulas}"></td><td>${PS.gradeCount(st, a.id)}</td></tr>`; }).join('')}
        </tbody></table></div></div>
      ${escolasHTML()}`;
  }

  /* S1-16 · escola da turma: rótulo curto e opcional (até 40 caracteres), sem dado de aluno */
  function escolaSelect(t) {
    const es = PS.escolas();
    return `<select class="select escola-sel" data-escola-turma="${t.id}" aria-label="Escola ${esc(PS.artTurma(t.nome, 'de'))} (opcional)"><option value="">Sem escola</option>${es.map((e) => `<option value="${e.id}" ${t.escolaId === e.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}${es.length < PS.MAX_ESCOLAS ? '<option value="__nova">Nova escola…</option>' : ''}</select>`;
  }
  function escolasHTML() {
    const st = PS.state, es = PS.escolas(); if (!es.length) return '';
    return `<div class="card card-pad mt" id="escolas"><div class="card-head"><div><h3>Escolas</h3><div class="muted" style="font-size:13px">Turmas da mesma série em escolas diferentes ficam em planejamentos diferentes. Use só um nome curto, como “Escola 2” ou “CEF 01”. O app não pede outro dado da escola.</div></div></div>
      ${es.map((e) => { const usada = st.turmas.some((t) => t.escolaId === e.id); return `<div class="hol-row"><input class="input" style="padding:6px 10px;max-width:260px" maxlength="40" data-escola-nome="${e.id}" value="${esc(e.nome)}" aria-label="Nome da escola"><span class="muted">${esc(st.turmas.filter((t) => t.escolaId === e.id).map((t) => t.nome).join(', ') || 'Nenhuma turma')}</span><button class="btn btn-ghost btn-xs" data-act="escola-del" data-id="${e.id}" ${usada ? 'disabled aria-describedby="esc-del-' + e.id + '"' : ''}>Apagar</button>${usada ? `<small class="muted esc-del-motivo" id="esc-del-${e.id}">Para apagar, tire a escola das turmas.</small>` : ''}</div>`; }).join('')}
      ${es.length < PS.MAX_ESCOLAS ? '<button class="add-hab" data-act="escola-nova">+ Nova escola</button>' : ''}</div>`;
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
    if (m.type === 'sem-aula') { // S2-1, S2-12, S2-13: motivo (opcional), outras aulas do dia e o aviso do conteúdo
      const L = PS.compute().byId[m.id]; if (!L) { PS.ui.modal = null; return ''; }
      const a = PS.atrib(L.atribId), X = PS.textosAula(etapaDe(a)), X2m = X.s2, op = PS.opcoesSemAvanco(L);
      const outras = PS.MOTIVOS_DO_DIA.includes(m.motivo) ? PS.outrasDoDia(L) : [];
      const nomeAula = (x) => { const y = PS.atrib(x.atribId); return `${nomeT(y)} ${PS.nomeAtrib(y)}`; };
      const cap = (x) => x[0].toUpperCase() + x.slice(1);
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="sem-aula-t"><div class="modal-h"><div><h3 id="sem-aula-t">${X2m.naoHouve}</h3><div class="muted" style="font-size:13px">${esc(PS.atribLabel(a))} · ${D.fmtDay(L.date)}</div></div><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><fieldset class="s2-motivos"><legend>${X2m.motivo}</legend>${op.motivos.map((k) => `<label><input type="radio" name="s2-motivo" data-act="sem-aula-motivo" value="${k}" ${m.motivo === k ? 'checked' : ''}><span>${esc(cap(PS.MOTIVOS_SEM_AULA[k]))}</span></label>`).join('')}</fieldset>
        ${m.motivo === 'outro' ? `<input class="input" id="s2-outro" maxlength="60" placeholder="${X2m.outroPh}" value="${esc(m.outro || '')}">` : ''}
        ${outras.length ? `<fieldset class="s2-outras"><legend>${esc(X2m.outras)}</legend>${outras.map((x) => `<label><input type="checkbox" data-s2-outra="${x.id}" ${PS.OUTRAS_MARCADAS.includes(m.motivo) ? 'checked' : ''}><span>${esc(nomeAula(x))} · ${PS.horaDaAula(x)}</span></label>`).join('')}</fieldset>` : ''}
        <p class="muted s2-passa">${esc(X2m.passa(nomeT(a)))}</p>
        ${PS.sugereCalendario(L, m.motivo) ? `<p class="s2-cal"><a class="linkbtn" href="#/calendario" data-act="close-modal">${X2m.calendario}</a></p>` : ''}
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">${X.cancelar}</button><button type="button" class="btn btn-primary" data-act="sem-aula-ok">${X2m.naoHouve}</button></div></div></div>`;
    }
    if (m.type === 'tema-dada') { // Pedagógico 06, 2.3, regra 4
      const L = PS.compute().lessons.find((x) => x.id === m.id); if (!L) { PS.ui.modal = null; return ''; }
      const X = PS.textosAula(etapaDe(L.atribId));
      return `<div class="overlay" data-act="close-modal"></div><div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="tema-dada-t"><div class="modal-h"><h3 id="tema-dada-t">${X.pergunta} <span class="muted" style="font-weight:600">${X.perguntaSub}</span></h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${PS.ICON.x}</button></div>
        <div class="modal-b"><textarea class="textarea" id="tema-dada" rows="3" maxlength="2000">${esc(m.tema || '')}</textarea>
        <div class="no-alunos" role="note" style="margin-top:8px">${X.semNomes}</div>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-act="close-modal">${X.cancelar}</button><button type="button" class="btn btn-primary" data-act="tema-dada-ok">${X.salvarDada}</button></div></div></div>`;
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
  PS.imprimir = (html) => printHTML(html); // material da aula (material.js)
  function printHTML(html) {
    let pr = document.getElementById('print-root');
    if (!pr) { pr = document.createElement('div'); pr.id = 'print-root'; document.body.appendChild(pr); }
    pr.innerHTML = html;
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 50);
  }
  /* S1-15 · um bloco por planejamento: "Matemática · 6º ano · 6º A e 6º B", com as aulas de cada turma (por período e por
     habilidade); com escolas diferentes, a escola no cabeçalho (S1-16) */
  function planDoc(atribIds, soP = null) { // soP: só um período (o planejamento do bimestre sai do anual)
    const st = PS.state, p = st.profile, C = PS.compute(), periodos = soP === null ? C.periods : C.periods.filter((pr) => pr.i === soP);
    const chaves = [...new Set(atribIds.map((id) => PS.chavePlano(PS.atrib(id))))];
    return chaves.map((chave, n) => {
      const grupo = PS.atribsDoPlano(chave), a = grupo[0], id = a.id, pl = PS.planFor(id), T = TA(a), ei = etapaDe(a) === 'EI', multi = grupo.length > 1;
      if (PS.ehOutro(a)) return planOutroDoc(a, n, soP, periodos, grupo);
      const aulas = (x, pi) => (C.byAtrib[x.id] || []).filter((L) => pi === undefined || L.p === pi).length;
      const porTurma = (pi) => (multi ? grupo.map((x) => `${esc(nomeT(x))}: ${aulas(x, pi)}`).join(' · ') : String(aulas(a, pi)));
      const t = PS.turma(a.turmaId), e = PS.escolasDiferentes() && t.escolaId && PS.escola(t.escolaId);
      const titulo = `${esc(PS.compNome(a.comp))} · ${a.planoProprio ? '' : `${esc(PS.anoLabel(t.anoKey))} · `}${esc(PS.listaNomes(grupo.map((x) => PS.turma(x.turmaId).nome)))}${e ? ` · ${esc(e.nome)}` : ''}`;
      return `<div class="${n ? 'pbreak' : ''}"><h1>${soP === null ? `Planejamento anual ${PS.year(st)}` : `Planejamento do ${periodos[0].nome} de ${PS.year(st)}`} · ${titulo}</h1>
        <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)} · ${p.uf} · ${C.periods.length} ${PS.DIVISOES[p.divisao].nome}s · ${C.days.length} dias letivos · ${multi ? `${T.aulas} previstas: ${porTurma()}` : `${aulas(a)} ${T.aulas} previstas`}</div>
        ${periodos.map((pr) => { const por = grupo.map((x) => PS.aulasPorHab(x.id, pr.i)); return `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)}) · ${multi ? `${T.aulas}: ${porTurma(pr.i)}` : `${aulas(a, pr.i)} ${T.aulas}`}</h2>
          <table><thead><tr><th style="width:90px">Código</th><th>${ei ? 'Objetivo (BNCC)' : 'Habilidade (BNCC)'}</th><th style="width:200px">${ei ? 'Campo de experiência' : 'Unidade temática / objeto de conhecimento'}</th>${ei ? '' : `<th style="width:${multi ? 110 : 60}px">${T.Aulas}</th>`}</tr></thead><tbody>
          ${(pl.periodos[pr.i] || []).map((c) => { const it = PS.B.byCode[c]; return `<tr><td>${c}</td><td>${esc(it?.t || '')}${ctPDF(PS.conteudosDe(c, a.comp))}</td><td>${esc(it?.u || '')}${it?.o.length ? ' · ' + esc(it.o.join('; ')) : ''}</td>${ei ? '' : `<td>${multi ? grupo.map((x, k) => `${esc(nomeT(x))}: ${por[k][c] || 0}`).join('<br>') : por[0][c] || 0}</td>`}</tr>`; }).join('') || `<tr><td colspan="${ei ? 3 : 4}">Sem ${T.habs} neste período.</td></tr>`}
          </tbody></table>`; }).join('')}
        <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. Habilidades: Base Nacional Comum Curricular (MEC). Dados estruturados: bncc.dev (CC BY 4.0).</div></div>`;
    }).join('');
  }
  /* B1 · planejamento de um componente "Outros" no PDF (desenho 10, B1, item 7): Conteúdo · Origem · Habilidades relacionadas */
  function planOutroDoc(a, n, soP, periodos, grupo = [a]) {
    const st = PS.state, p = st.profile, C = PS.compute(), pl = PS.planFor(a.id), X = PS.textosAula(etapaDe(a)).outro, I = PS.ITINERARIOS;
    const turmas = esc(PS.listaNomes(grupo.map((x) => PS.turma(x.turmaId).nome)));
    const nA = (pi) => { const n = (x) => (C.byAtrib[x.id] || []).filter((L) => pi === undefined || L.p === pi).length; return grupo.length > 1 ? grupo.map((x) => `${esc(nomeT(x))}: ${n(x)}`).join(' · ') : String(n(a)); };
    const origem = (it) => `${it.origem === 'escola' ? 'Definido pela escola' : 'Definido por você'}${it.codigo ? `<br>Código da rede: ${esc(it.codigo)}` : ''}`;
    const rel = (it) => it.relacionadas.map((c) => `<b>${c}</b> ${esc(PS.B.byCode[c]?.t || '')} (${X.relacionada})`).join('<br>') || '—';
    const comp = a.competencias || [], itin = a.comp === 'em:OUT' && (a.eixo || comp.length)
      ? `<div class="pitin">${a.eixo ? `<p><b>Eixo estruturante:</b> ${esc(PS.rotuloEixo(a.eixo))}: ${esc(PS.eixoDescricao(a.eixo))}</p>` : ''}${comp.length ? `<p><b>Competências comuns:</b></p><ul>${comp.map((k) => `<li><b>${PS.rotuloCompetencia(k)}.</b> ${esc(I.competencias.find((x) => x.n === k).texto)}</li>`).join('')}</ul>` : ''}</div>` : '';
    return `<div class="${n ? 'pbreak' : ''}"><h1>${soP === null ? `Planejamento anual ${PS.year(st)}` : `Planejamento do ${periodos[0].nome} de ${PS.year(st)}`} · ${esc(PS.nomeAtrib(a))} · ${turmas}</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)} · ${p.uf} · Componente fora da BNCC · ${C.periods.length} ${PS.DIVISOES[p.divisao].nome}s · ${C.days.length} dias letivos · ${grupo.length > 1 ? `aulas previstas: ${nA()}` : `${nA()} aulas previstas`}</div>${itin}
      ${periodos.map((pr) => `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)}) · ${grupo.length > 1 ? `aulas: ${nA(pr.i)}` : `${nA(pr.i)} aulas`}</h2>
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
    const a = PS.atrib(L.atribId), T = TA(a), ei = etapaDe(a) === 'EI', data = PS.planoDaAula(L) || {}; // sem plano salvo: o rascunho do ProfSimple
    const marca = PS.marcaDaAula(L), X2b = PS.textosAula(etapaDe(a)).s2;
    if (marca && marca.tipo === 'naoHouve') return `<div class="plesson"><h3>${titulo} <span class="pst">${X2b.selo}</span></h3><table><tbody><tr><th>${T.Plano}</th><td>${esc(PS.textosAula(etapaDe(a)).diario.naoHouve(PS.textoMotivo(marca)))}</td></tr></tbody></table></div>`; // S2
    const codes = data.habs && data.habs.length ? data.habs : PS.suggest(L), ct = PS.conteudosDosCodigos(codes, a.comp);
    const campos = [['tema', T.tema], ['objetivos', T.objetivos], ['metodologia', ei ? T.metodologia : 'Sequência didática'], ['recursos', T.recursos], ['avaliacao', T.avaliacao], ...(T.tarefa ? [['tarefa', T.tarefa]] : []), ['obs', T.depois]].filter(([k]) => data[k]);
    const XO = PS.ehOutro(a) ? PS.textosAula(etapaDe(a)).outro : null, item = XO && PS.itemDaAula(L); // B1
    return `<div class="plesson"><h3>${titulo} <span class="pst">${data.auto ? `${T.status.draft} do ProfSimple` : T.status[PS.lessonStatus(L)]}${marca ? ` · ${X2b.seloAvaliacao}` : ''}</span></h3><table><tbody>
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
    const comPlano = all.filter((L) => ['ready', 'done'].includes(PS.lessonStatus(L))).length;
    const corpo = days.map((d) => {
      const ls = C.byDate[d] || [], inf = C.info[d];
      if (!ls.length) return inf && inf.kind !== 'letivo' ? `<h2>${PS.DOW_LONG[D.dow(d)]}, ${D.fmt(d)} · ${esc(inf.label || 'Sem aula')}</h2>` : '';
      return `<h2>${PS.DOW_LONG[D.dow(d)]}, ${D.fmt(d)}</h2>${ls.filter((L) => !PS.ehContinuacao(L)).map((L) => blocoAula(L, `${horaPDF(L)} · ${esc(PS.atribLabel(PS.atrib(L.atribId)))}`)).join('')}`;
    }).join('');
    return `<h1>${soEI() ? 'Propostas' : 'Planos de aula'} · semana de ${D.fmtY(days[0])} a ${D.fmtY(days[days.length - 1])}</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)}${p.uf ? ` · ${p.uf}` : ''} · ${all.length} ${TG().aulas} · ${comPlano} ${comPlano === 1 ? 'pronta ou dada' : 'prontas ou dadas'}</div>
      ${corpo || `<p>Sem ${TG().aulas} nesta semana.</p>`}
      <div class="pfoot">Gerado com ProfSimple em ${D.fmtY(D.today())}. ${TG().Habs}: Base Nacional Comum Curricular (MEC).</div>`;
  }
  const horaPDF = (L) => { const o = PS.origemDaAula(L), bl = PS.textosAula(etapaDe(L.atribId)).bloco(o); return `${PS.horaDaAula(L)}${bl ? ` · ${bl}` : ''}`; };
  const origemNoPeriodo = (L) => { const o = PS.origemDaAula(L); return PS.textosAula(etapaDe(L.atribId)).origem(o).replace(`${o.periodo} · `, ''); };
  /* planos de aula do período de uma turma, aula a aula (D2), no mesmo visual da semana */
  function periodoAulasDoc(atribId, pi) {
    const st = PS.state, p = st.profile, C = PS.compute(), pr = C.periods[pi], a = PS.atrib(atribId), T = TA(a);
    const ls = (C.byAtrib[atribId] || []).filter((L) => L.p === pi), comPlano = ls.filter((L) => ['ready', 'done'].includes(PS.lessonStatus(L))).length;
    const lp = ls.filter((L) => !PS.ehContinuacao(L)); // aula dupla junta: um plano por bloco
    const corpo = lp.map((L, i) => `${i === 0 || lp[i - 1].date !== L.date ? `<h2>${PS.DOW_LONG[D.dow(L.date)]}, ${D.fmt(L.date)}</h2>` : ''}${blocoAula(L, `${horaPDF(L)} · ${esc(origemNoPeriodo(L))}`)}`).join('');
    return `<h1>${T.Aulas === 'Propostas' ? 'Propostas' : 'Planos de aula'} · ${esc(PS.atribLabel(a))} · ${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)})</h1>
      <div class="pmeta">Prof. ${esc(p.nome)} · ${redesDe(p)}${p.uf ? ` · ${p.uf}` : ''} · ${ls.length} ${T.aulas} · ${comPlano} ${comPlano === 1 ? 'pronta ou dada' : 'prontas ou dadas'}</div>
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
    const rot = (c) => `${D.fmt(c.date)}${c.noDia > 1 ? ` (${c.n})` : ''}${c.naoHouve ? ` · ${XF.naoHouve}` : ''}`; // S2-10: a coluna continua, hachurada
    return `<style>@page { size: A4 landscape; margin: 9mm; }</style>` + fo.paginas.map((pg, i) => `<div class="pchamada ${i ? 'pbreak' : ''}">
      <h1>${XF.titulo(fo, ano)}${nP > 1 ? ` <span class="pst">· folha ${i + 1} de ${nP}</span>` : ''}</h1>
      ${cabecalhoTurma(a, fo.atribs)}<div class="pcab"><span>Legenda da sua escola: ______________________________</span></div>
      <table><thead><tr><th class="pc-n">Nº</th><th class="pc-nome">Nome</th>${pg.map((c) => `<th class="pc-d${c.naoHouve ? ' pc-nh' : ''}"><span>${rot(c)}</span></th>`).join('')}${'<th class="pc-d"></th>'.repeat(fo.porPagina - pg.length)}<th class="pc-f">Faltas</th></tr></thead>
      <tbody>${Array.from({ length: fo.totalLinhas }, () => `<tr style="height:${altura}mm"><td></td><td></td>${pg.map((c) => (c.naoHouve ? '<td class="pc-nh"></td>' : '<td></td>')).join('')}${'<td></td>'.repeat(fo.porPagina - pg.length)}<td></td></tr>`).join('')}</tbody></table>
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
      const tema = d.naoHouve ? esc(XD.naoHouve(d.motivo)) : esc(d.temas.join('; ') || '—'); // S2-9: sem tema e sem habilidades
      const cel = ei ? [D.fmtDay(d.date), tema, campos, habs] : [D.fmtDay(d.date), XD.aulas(d.aulas, d.seguidas), tema, habs];
      if (temObs) cel.push(`<span style="white-space:pre-wrap">${esc(d.obs.join('\n'))}</span>`);
      return `<tr>${cel.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    };
    const blocos = C.periods.map((pr) => {
      const ds = dias.filter((d) => d.p === pr.i), r = PS.resumoDiario(atribId, D.today(), pr.i);
      if (!ds.length && !r.semRegistro.length) return '';
      return `<h2>${pr.nome} (${D.fmtY(pr.inicio)} a ${D.fmtY(pr.fim)})</h2>
        ${ds.length ? `<table class="pdiario"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${ds.map(linha).join('')}</tbody></table>` : ''}
        <div class="prod"><span>${XD.resumo(r)}</span>${r.semRegistro.length ? `<span><b>${XD.semRegistro}:</b> ${r.semRegistro.map(D.fmt).join(', ')}</span>` : ''}${r.naoHouve ? `<span>${XD.dicaReposicao}</span>` : ''}</div>`;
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
  /* só leitura (teste de 7 dias acabou, sem assinatura): campos desligados, botões de editar escondidos (app.css) e a tela
     do 8º dia uma vez por sessão. O que ainda funciona: navegar, abrir aulas e planos, buscar na BNCC, e no Perfil
     "Baixar uma cópia dos meus dados", "Apagar tudo e recomeçar" e "Excluir minha conta" (LGPD, art. 18, § 5º). */
  const LEITURA_OK = new Set(['open-lesson', 'close-drawer', 'close-modal', 'ver-plan', 'diario-tab', 'week', 'open-more', 'close-sheet', 'sheet-go', 'plan-tab', 'bncc-more', 'orfao-ver', 'ir-horarios', 'plan-ir', 'copiar-dia', 'export-json', 'reset',
    'print-week', 'print-plan', 'print-all', 'print-plan-periodo', 'print-aulas-periodo', 'print-chamada', 'print-diario', 'print-grade']); // PDF só do que o professor salvou (HoP, 9ec8a49f)
  const BUSCA_OK = (el) => !!(el.dataset.bncc || el.id === 'rel-q' || el.id === 'pick-q' || el.dataset.relAll);
  /* as travas valem só nas telas do app (não no "Entrar", nas perguntas iniciais nem no retorno do pagamento) */
  const travaLeitura = () => PS.plano.soLeitura() && !!document.querySelector('#root > .shell');
  function soLeituraNaTela() {
    const ro = PS.plano.soLeitura();
    document.body.classList.toggle('so-leitura', ro);
    if (!ro) return;
    document.querySelectorAll('.main input, .main select, .main textarea, .drawer input, .drawer select, .drawer textarea').forEach((el) => { if (!BUSCA_OK(el)) el.disabled = true; });
    PS.plano.avisoLeitura();
  }
  PS.soLeituraOk = (act) => LEITURA_OK.has(act); // para os testes
  const ACT = {
    'open-lesson': (el) => { const L = PS.compute().byId[el.dataset.id]; PS.ui.drawer = L ? PS.aulaPrincipal(L).id : el.dataset.id; PS.render(); },
    /* aula dupla (B3): separar, juntar (soma os textos, nada se apaga) e ajustar os tempos (só os números) */
    'dupla-separar': () => { const L = aulaAberta(); if (!L || !PS.separarBloco(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.separou); },
    'dupla-juntar': () => { const L = aulaAberta(); if (!L || !PS.juntarBloco(L)) { PS.render(); return; } PS.ui.drawer = PS.aulaPrincipal(L).id; rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.juntou); },
    'ajustar-tempos': () => { const L = aulaAberta(); if (!L || !PS.ajustarTempos(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).dupla.toast.ajustou); },
    'close-drawer': () => { PS.ui.drawer = null; rerender(); },
    'close-modal': () => { PS.ui.modal = null; PS.render(); },
    /* fases do plano (item B): completar só preenche campos vazios; as outras só mudam o status (o rascunho do ProfSimple vira o plano) */
    fase: (el) => {
      const L = aulaAberta(); if (!L) return;
      const acao = el.dataset.val, X = PS.textosAula(etapaDe(L.atribId));
      if (acao === 'completar') {
        if (!ensureLesson(L)) return; // só leitura: mostra a tela de assinar
        const n = PS.completarRascunho(L);
        rerender(); PS.toast(X.toast.completou(n));
        return;
      }
      if (acao === 'dada') {
        if (!PS.faseDaAula(L).podeDar) { PS.render(); return; }
        const why = PS.plano.motivoBloqueio(L); if (why) { PS.plano.upsell(why); return; } // só leitura, antes de perguntar
        if (PS.precisaTema(L)) { PS.ui.modal = { type: 'tema-dada', id: L.id, tema: PS.sugestaoTema(L) }; PS.render(); setTimeout(() => document.getElementById('tema-dada')?.focus(), 30); return; }
        if (!ensureLesson(L)) return;
        PS.marcarDada(L); rerender(); PS.toast(X.toast.dada); return;
      }
      if (acao === 'pronta' && !ensureLesson(L)) return;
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
      const target = (C.byAtrib[el.dataset.to] || []).find((x) => x.date >= L.date && !PS.ehContinuacao(x) && !PS.lessonData(x)); // sem plano salvo (pode ter o rascunho do ProfSimple)
      if (!target) { PS.toast('Não há aula sem plano dessa turma a partir desta data.'); return; }
      PS.setLessonData(target, Object.assign({}, src, { status: 'draft', obs: '' }));
      PS.save(); PS.toast(`Copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome} em ${D.fmtDay(target.date)}.`);
    },
    /* S1-8 · "Usar o plano do 6º A": copia o da aula par como rascunho, sem as observações (pergunta antes de trocar um salvo) */
    'usar-par': (el) => {
      const L = aulaAberta(); if (!L) return;
      const par = PS.paresComPlano(L).find((x) => x.atribId === el.dataset.to); if (!par) { PS.render(); return; }
      const X1 = PS.textosAula(etapaDe(L.atribId)).s1, nome = nomeT(PS.atrib(par.atribId));
      if (PS.lessonData(L) && !confirm(X1.usarConfirma(nome))) return;
      if (PS.plano.motivoBloqueio(L)) { PS.plano.upsell(PS.plano.motivoBloqueio(L)); return; }
      PS.usarPlanoDaPar(L, par.L); rerender(); PS.toast(X1.usou(nome));
    },
    /* S2 · "Não houve aula" (folha de motivos) e "Aula de avaliação"; Desfazer volta os planos que andaram */
    'sem-aula': () => { const L = aulaAberta(); if (!L || !PS.opcoesSemAvanco(L).naoHouve) return; PS.ui.modal = { type: 'sem-aula', id: L.id, motivo: null, outro: '' }; PS.render(); },
    'sem-aula-motivo': (el) => { const m = PS.ui.modal; if (!m) return; m.outro = document.getElementById('s2-outro')?.value || m.outro; m.motivo = el.value; PS.render(); },
    'sem-aula-ok': () => {
      const m = PS.ui.modal, L = m && PS.compute().byId[m.id]; if (!L) return;
      const outro = document.getElementById('s2-outro')?.value || '', outras = [...document.querySelectorAll('[data-s2-outra]')].filter((x) => x.checked).map((x) => x.dataset.s2Outra);
      const r = PS.marcarDia(L, { motivo: m.motivo, outro }, outras);
      PS.ui.modal = null;
      if (!r[0].ok) { PS.render(); return; }
      rerender(); avisoMarca(L, r[0], PS.textosAula(etapaDe(L.atribId)).s2.naoHouve.toLowerCase(), r.length - 1);
    },
    avaliacao: () => {
      const L = aulaAberta(); if (!L) return;
      const r = PS.marcarSemAvanco(L, 'avaliacao'); if (!r.ok) { PS.render(); return; }
      rerender(); avisoMarca(L, r, PS.textosAula(etapaDe(L.atribId)).s2.avaliacao.toLowerCase(), 0);
    },
    'desfazer-marca': () => { const L = aulaAberta(); if (!L || !PS.desfazerSemAvanco(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).toast.desfazer); },
    'marca-del': (el) => {
      const m = (PS.state.semAvanco || {})[el.dataset.id]; if (!m) return;
      if (!confirm('Apagar esta marcação guardada? Não dá para desfazer.')) return;
      delete PS.state.semAvanco[el.dataset.id]; if (!Object.keys(PS.state.semAvanco).length) delete PS.state.semAvanco; rerender();
    },
    /* S1 · planejamento próprio, unificar e o aviso da conversão */
    unificar: (el) => {
      const a = PS.atrib(el.dataset.id); if (!a) return;
      const ids = el.dataset.ids ? el.dataset.ids.split(',') : null, X1 = PS.textosAula(etapaDe(a)).s1;
      const alvo = PS.state.atribs.filter((x) => PS.chaveSerie(x) === PS.chaveSerie(a) && (!ids || ids.includes(x.id) || !x.planoProprio || x.id === a.id));
      if (!confirm(X1.unificarConfirma(nomeT(a), alvo.map(nomeT), alvo.filter((x) => x.id !== a.id && PS.chavePlano(x) !== PS.chavePlano(a)).map(nomeT)))) return;
      PS.unificar(a.id, ids); PS.ui.planAtrib = a.id; rerender();
    },
    'aula-menu': (el) => { PS.ui.aulaMenu = PS.ui.aulaMenu === el.dataset.id ? null : el.dataset.id; PS.render(); },
    'aula-menu-fechar': () => { PS.ui.aulaMenu = null; PS.render(); },
    'menu-sem-aula': (el) => { const L = PS.compute().byId[el.dataset.id]; PS.ui.aulaMenu = null; if (!L || !PS.opcoesSemAvanco(L).naoHouve) { PS.render(); return; } PS.ui.modal = { type: 'sem-aula', id: L.id, motivo: null, outro: '' }; PS.render(); },
    'menu-avaliacao': (el) => { const L = PS.compute().byId[el.dataset.id]; PS.ui.aulaMenu = null; const r = L && PS.marcarSemAvanco(L, 'avaliacao'); if (!r || !r.ok) { PS.render(); return; } rerender(); avisoMarca(L, r, X2(L).avaliacao.toLowerCase(), 0); },
    'menu-desfazer': (el) => { const L = PS.compute().byId[el.dataset.id]; PS.ui.aulaMenu = null; if (!L || !PS.desfazerSemAvanco(L)) { PS.render(); return; } rerender(); PS.toast(PS.textosAula(etapaDe(L.atribId)).toast.desfazer); },
    'manter-separados': (el) => { PS.dispensarAvisoConversao(el.dataset.chave); rerender(); },
    /* S2-7 · fim do período */
    'fim-levar': (el) => { if (PS.levarParaProximo(el.dataset.id, Number(el.dataset.p), el.dataset.c)) rerender(); else PS.render(); },
    'fim-deixar': (el) => { PS.deixarAssim(el.dataset.id, Number(el.dataset.p), el.dataset.c); rerender(); },
    /* S1-16 · escolas (Perfil) */
    'escola-nova': () => { const n = prompt('Nome da escola (até 40 caracteres)'); if (!n) return; if (!PS.addEscola(n)) { PS.toast(`Até ${PS.MAX_ESCOLAS} escolas.`); return; } rerender(); },
    'escola-del': (el) => { if (!PS.apagarEscola(el.dataset.id)) { PS.toast('Esta escola ainda tem turmas.'); return; } rerender(); },
    /* chamada e diário (item C) */
    'diario-tab': (el) => { PS.ui.diarioAtrib = el.dataset.id; PS.render(); },
    'print-chamada': (el) => { printHTML(chamadaDoc(PS.ui.diarioAtrib, Number(el.dataset.p))); },
    'print-diario': () => { printHTML(diarioDoc(PS.ui.diarioAtrib)); },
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
    'print-week': () => { PS.state.flags.exportouSemana = true; PS.save(); printHTML(weekDoc()); },
    'print-plan-periodo': (el) => { PS.state.flags.exportouPeriodo = true; PS.save(); printHTML(planDoc([PS.ui.planAtrib], Number(el.dataset.p))); },
    'print-aulas-periodo': (el) => { PS.state.flags.exportouPeriodo = true; PS.save(); printHTML(periodoAulasDoc(PS.ui.planAtrib, Number(el.dataset.p))); },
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
      if (!confirmaTrabalhada(c)) return;
      pl.periodos[p] = pl.periodos[p].filter((x) => x !== c);
      if (dir > 0) pl.periodos[p + 1].unshift(c); else pl.periodos[p - 1].push(c);
      rerender();
    },
    'hab-remove': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib) || !confirmaTrabalhada(el.dataset.code)) return; const pl = PS.planFor(PS.ui.planAtrib), p = Number(el.dataset.p); pl.periodos[p] = pl.periodos[p].filter((x) => x !== el.dataset.code); pl.removidas.push(el.dataset.code); rerender(); },
    'hab-restore': (el) => {
      const pl = PS.planFor(PS.ui.planAtrib), c = el.dataset.code; pl.removidas = pl.removidas.filter((x) => x !== c);
      const fd = focusDate(), C = PS.compute(); pl.periodos[C.info[fd]?.p ?? 0].push(c); rerender();
    },
    'add-hab': (el) => { PS.ui.modal = { type: 'pick', p: Number(el.dataset.p), q: '', all: false }; PS.render(); setTimeout(() => document.getElementById('pick-q')?.focus(), 30); },
    'pick-all': (el) => { PS.ui.modal.all = el.checked; PS.render(); },
    'pick-hab': (el) => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; const pl = PS.planFor(PS.ui.planAtrib); pl.periodos[PS.ui.modal.p].push(el.dataset.code); rerender(); PS.toast(`${el.dataset.code} adicionada.`); },
    redistribute: () => { if (!PS.plano.atribLiberada(PS.ui.planAtrib)) return; if (!confirm('Redistribuir as habilidades deste planejamento? Suas mudanças manuais nele serão perdidas.')) return; PS.distribute(PS.state, PS.ui.planAtrib); rerender(); },
    'copy-plan': (el) => { if (!PS.plano.isPro()) { PS.plano.upsell('copiar'); return; } if (!PS.copiarPlanejamento(PS.ui.planAtrib, el.dataset.to)) return; PS.save(); rerender(); PS.toast(`Planejamento copiado para ${PS.turma(PS.atrib(el.dataset.to).turmaId).nome}.`); },
    'print-plan': () => { PS.state.flags.exportou = true; PS.save(); printHTML(planDoc([PS.ui.planAtrib])); },
    'print-all': () => { PS.state.flags.exportou = true; PS.save(); printHTML(planDoc(PS.state.atribs.map((a) => a.id))); },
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
    if (travaLeitura() && ACT[el.dataset.act] && !LEITURA_OK.has(el.dataset.act)) { e.preventDefault(); PS.plano.upsell('leitura'); return; } // só leitura
    if (el.dataset.act === 'pick-all' && e.type === 'click') { /* tratado no change */ }
    const fn = ACT[el.dataset.act]; if (fn && el.dataset.act !== 'pick-all') { e.preventDefault(); fn(el, e); }
  });
  let saveT;
  document.addEventListener('input', (e) => {
    const el = e.target; if (!PS.state) return;
    if (travaLeitura() && !BUSCA_OK(el)) return; // só leitura: o campo já vem desligado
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
    if (travaLeitura() && !BUSCA_OK(el)) { PS.render(); PS.plano.upsell('leitura'); return; } // só leitura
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
    } else if (el.dataset.proprio) { // S1-2: "Esta turma usa um planejamento próprio"
      const a = PS.atrib(el.dataset.proprio); if (!a) return;
      if (el.checked) { PS.ligarProprio(a.id); PS.ui.planAtrib = a.id; rerender(); return; }
      if (!confirm(PS.textosAula(etapaDe(a)).s1.voltarConfirma(nomeT(a)))) { el.checked = true; return; }
      PS.desligarProprio(a.id); PS.ui.planAtrib = a.id; rerender();
    } else if (el.dataset.escolaTurma) { // S1-16: escola da turma
      const t = PS.turma(el.dataset.escolaTurma); if (!t) return;
      let id = el.value;
      if (id === '__nova') { const n = prompt('Nome da escola (até 40 caracteres)'); const e = n && PS.addEscola(n); if (!e) { PS.render(); return; } id = e.id; }
      const X1 = PS.textosAula(t.etapa).s1, as = st.atribs.filter((x) => x.turmaId === t.id && !x.planoProprio);
      const chaveNova = (x) => `${t.anoKey}|${id && PS.escola(id) ? `e:${id}|` : ''}${PS.chaveComp(x)}`;
      const existe = as.some((x) => PS.atribsDoPlano(chaveNova(x)).some((y) => y.turmaId !== t.id));
      if (existe && !confirm(id ? X1.escolaConfirma(t.nome, t.anoKey, PS.escola(id).nome) : X1.escolaConfirmaSem(t.nome, t.anoKey))) { PS.render(); return; }
      PS.mudarEscola(t.id, id || null); rerender();
    } else if (el.dataset.escolaNome) {
      if (!PS.renomearEscola(el.dataset.escolaNome, el.value)) { PS.render(); return; } rerender();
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
    if (PS.plano.soLeitura()) { e.preventDefault(); PS.plano.upsell('leitura'); return; } // restaurar troca o ano: é editar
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
