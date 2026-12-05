/* ProfSimple · onboarding com 15 perguntas */
'use strict';
(function () {
  const esc = PS.esc;

  /* datas padrão do próximo ano letivo */
  function defaultDates() {
    const now = new Date();
    const y = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
    let ini = `${y}-02-01`; while (PS.d.dow(ini) !== 1) ini = PS.d.add(ini, 1);
    let fim = `${y}-12-12`; while (PS.d.dow(fim) !== 5) fim = PS.d.add(fim, -1);
    let rIni = `${y}-07-08`; while (PS.d.dow(rIni) !== 1) rIni = PS.d.add(rIni, 1);
    return { inicio: ini, fim, recessoIni: rIni, recessoFim: PS.d.add(rIni, 11) };
  }
  PS.countLetivos = (p) => {
    if (!p.inicio || !p.fim || p.fim < p.inicio) return 0;
    const hol = new Set();
    for (let y = Number(p.inicio.slice(0, 4)); y <= Number(p.fim.slice(0, 4)); y++) PS.holidays(y, p.uf, p.redes).forEach((h) => hol.add(h.date));
    const sab = (p.dias || []).includes(6);
    let n = 0;
    for (let d = p.inicio; d <= p.fim; d = PS.d.add(d, 1)) {
      const w = PS.d.dow(d);
      if (w === 0 || (w === 6 && !sab) || hol.has(d)) continue;
      if (p.recessoIni && p.recessoFim && d >= p.recessoIni && d <= p.recessoFim) continue;
      n++;
    }
    return n;
  };

  const ETAPAS = [
    { id: 'EI', t: 'Educação Infantil', d: 'Creche e pré-escola', anos: ['EI1', 'EI2', 'EI3'] },
    { id: 'EF1', t: 'Fundamental · Anos iniciais', d: '1º ao 5º ano', anos: ['EF1', 'EF2', 'EF3', 'EF4', 'EF5'] },
    { id: 'EF2', t: 'Fundamental · Anos finais', d: '6º ao 9º ano', anos: ['EF6', 'EF7', 'EF8', 'EF9'] },
    { id: 'EM', t: 'Ensino Médio', d: '1ª à 3ª série', anos: ['EM1', 'EM2', 'EM3'] },
  ];
  const BLOCKS = ['Sobre você', 'O que você ensina', 'Sua rotina', 'Seu ano letivo', 'Seus objetivos'];
  const WHY = [
    ['Por que perguntamos?', 'Seu momento de carreira define quanto o ProfSimple vai te guiar. Rede e estado ajudam a montar o calendário.'],
    ['De onde vêm as habilidades?', 'Cruzamos suas respostas com as 1.580 habilidades e objetivos de aprendizagem e desenvolvimento da BNCC.'],
    ['O que fazemos com isso?', 'Com dias, turnos, turmas e aulas por semana, montamos sua grade horária automaticamente.'],
    ['Por que o calendário?', 'Contamos seus dias letivos (a LDB exige no mínimo 200) e dividimos o ano em períodos.'],
    ['Quase lá!', 'Sua primeira tela vai priorizar o que mais te preocupa agora.'],
  ];

  const opt = (key, val, t, d, on, radio) => `<button type="button" class="opt ${radio ? 'radio' : ''} ${on ? 'on' : ''}" data-ob="${radio ? 'single' : 'multi'}" data-key="${key}" data-val="${esc(val)}"><span class="box"></span><span><div class="opt-t">${t}</div>${d ? `<div class="opt-d">${d}</div>` : ''}</span></button>`;
  const chip = (key, val, t, on) => `<button type="button" class="chipbtn ${on ? 'on' : ''}" data-ob="multi" data-key="${key}" data-val="${esc(val)}">${t}</button>`;

  const soEI = (a) => a.anos.length > 0 && a.anos.every((k) => k.startsWith('EI')); // todas as turmas da Infantil
  function anosDisponiveis(a) { return ETAPAS.filter((e) => a.etapas.includes(e.id)).flatMap((e) => e.anos); }
  function compsDisponiveis(a) {
    const seen = new Map();
    a.anos.forEach((k) => PS.compsForAno(k).forEach((c) => seen.set(c.id, c)));
    return [...seen.values()];
  }
  function sanitize(a) {
    a.entrega = PS.entregas(a); // perfil antigo (texto) vira lista
    const anos = anosDisponiveis(a); a.anos = a.anos.filter((k) => anos.includes(k));
    const comps = compsDisponiveis(a).map((c) => c.id); a.comps = a.comps.filter((c) => comps.includes(c));
    // B1 · componentes fora da BNCC: só nos anos escolhidos, e nunca na Infantil
    if (!Array.isArray(a.outros)) a.outros = [];
    a.outros.forEach((o) => { o.anos = (o.anos || []).filter((k) => a.anos.includes(k) && !k.startsWith('EI')); });
    if (a.anos.some((k) => k.startsWith('EI')) && !a.comps.includes('ei:ALL')) a.comps.push('ei:ALL');
    a.anos.forEach((k) => {
      const t = a.turmasPorAno[k] || (a.turmasPorAno[k] = { qtd: 1, turno: a.turnos[0] || 'manha' });
      if (!a.turnos.includes(t.turno)) t.turno = a.turnos[0] || 'manha';
    });
  }

  const Q = [
    { b: 0, q: () => 'Como você quer ser chamado(a)?', help: 'É assim que o ProfSimple vai falar com você.',
      render: (a) => `<input class="input input-xl" id="ob-nome" data-ob="text" data-key="nome" placeholder="Ex.: Ana" value="${esc(a.nome)}" autocomplete="given-name" maxlength="40">`,
      valid: (a) => a.nome.trim().length > 0, focus: '#ob-nome' },
    { b: 0, q: (a) => `Há quanto tempo você dá aula, ${esc(a.nome.trim() || 'prof')}?`, help: 'Se você está começando, vamos te guiar passo a passo, com dicas no caminho.', auto: true,
      render: (a) => `<div class="opt-grid">${[
        ['comecando', 'Vou começar agora', 'Primeiro ano em sala'], ['menos1', 'Menos de 1 ano', ''], ['1a3', '1 a 3 anos', ''], ['3a5', '3 a 5 anos', ''], ['mais5', 'Mais de 5 anos', ''],
      ].map(([v, t, d]) => opt('experiencia', v, t, d, a.experiencia === v, true)).join('')}</div>`,
      valid: (a) => !!a.experiencia },
    { b: 0, q: () => 'Em que tipo de escola você leciona?', help: 'Pode marcar mais de uma: muitos professores trabalham em duas redes.',
      render: (a) => `<div class="opt-grid">${[
        ['municipal', 'Rede municipal', 'Prefeitura'], ['estadual', 'Rede estadual', 'Secretaria de Educação do estado'], ['federal', 'Rede federal', 'Institutos federais, colégios de aplicação'], ['particular', 'Escola particular', ''], ['naosei', 'Ainda não sei', 'Aguardando atribuição de aulas'],
      ].map(([v, t, d]) => opt('redes', v, t, d, a.redes.includes(v))).join('')}</div>`,
      valid: (a) => a.redes.length > 0 },
    { b: 0, q: () => 'Em qual estado fica sua escola?', help: 'Usamos para o calendário. Os feriados nacionais e os do seu estado já entram automaticamente; os da sua cidade você adiciona depois.',
      render: (a) => `<select class="select input-xl" data-ob="select" data-key="uf"><option value="">Selecione o estado</option>${PS.UFS.map((u) => `<option ${a.uf === u ? 'selected' : ''}>${u}</option>`).join('')}</select>`,
      valid: (a) => !!a.uf },

    { b: 1, q: () => 'Para qual etapa você dá aula?', help: 'Marque todas as etapas em que você vai lecionar este ano.',
      render: (a) => `<div class="opt-grid">${ETAPAS.map((e) => opt('etapas', e.id, e.t, e.d, a.etapas.includes(e.id))).join('')}</div>`,
      valid: (a) => a.etapas.length > 0 },
    { b: 1, q: () => 'Quais anos ou séries?', help: 'Selecione os anos das suas turmas. A quantidade de turmas vem depois.',
      render: (a) => ETAPAS.filter((e) => a.etapas.includes(e.id)).map((e) => `<div class="chipgroup"><h4>${e.t}</h4><div class="chips">${e.anos.map((k) => chip('anos', k, PS.anoLabel(k), a.anos.includes(k))).join('')}</div></div>`).join(''),
      valid: (a) => a.anos.length > 0 },
    { b: 1, q: () => 'Quais componentes curriculares você ensina?', help: 'A lista segue a BNCC para os anos que você escolheu.',
      render: (a) => {
        const cs = compsDisponiveis(a);
        const groups = { EF: 'Ensino Fundamental', EM: 'Ensino Médio', EI: 'Educação Infantil' };
        return Object.entries(groups).map(([et, nome]) => {
          const list = cs.filter((c) => c.etapa === et); if (!list.length) return '';
          if (et === 'EI') return `<div class="chipgroup"><h4>${nome}</h4><div class="chips"><span class="chipbtn on">Campos de experiência (todos)</span></div><p class="ob-hint">Na Educação Infantil, a BNCC organiza o trabalho em 5 campos de experiência, e todos entram em todos os bimestres. Em vez de aulas, o ProfSimple sugere propostas de experiência, com observação e registro, sem nota.</p></div>`;
          return `<div class="chipgroup"><h4>${nome}</h4><div class="chips">${list.map((c) => chip('comps', c.id, c.nome, a.comps.includes(c.id))).join('')}</div></div>`;
        }).join('') + outrosBox(a) + (a.anos.some((k) => k.startsWith('EM')) ? `<div class="callout info"><span>ℹ️</span><span>No Ensino Médio, a BNCC organiza as habilidades por área e não diz em que série cada uma entra. O ProfSimple sugere as habilidades que combinam com o seu componente e as divide entre a 1ª, a 2ª e a 3ª série, sem repetir. É uma sugestão: ajuste ao currículo da sua rede.</span></div>` : '');
      },
      valid: (a) => a.comps.length > 0 || a.outros.some((o) => o.anos.length > 0) },

    { b: 2, q: () => 'Em quais dias e turnos você dá aula?', help: 'Considere todas as escolas onde você trabalha.',
      render: (a) => `<div class="chipgroup"><h4>Dias da semana</h4><div class="chips">${[1, 2, 3, 4, 5, 6].map((d) => `<button type="button" class="chipbtn ${a.dias.includes(d) ? 'on' : ''}" data-ob="multi-num" data-key="dias" data-val="${d}">${PS.DOW_LONG[d]}</button>`).join('')}</div></div>
        <div class="chipgroup"><h4>Turnos</h4><div class="chips">${Object.entries(PS.TURNOS).map(([k, t]) => chip('turnos', k, t.nome, a.turnos.includes(k))).join('')}</div></div>`,
      valid: (a) => a.dias.length > 0 && a.turnos.length > 0 },
    { b: 2, q: () => 'Quantas turmas você tem de cada ano?', help: 'Criamos as turmas com letras (A, B, C…). Você pode renomear depois.',
      render: (a) => `<table class="tbl-ob"><thead><tr><th>Ano / série</th><th>Turmas</th><th>Turno</th><th>Ficará assim</th></tr></thead><tbody>${a.anos.map((k) => {
        const t = a.turmasPorAno[k];
        return `<tr><td><b>${PS.anoLabel(k)}</b></td>
          <td><span class="stepper"><button type="button" data-ob="qtd" data-key="${k}" data-val="-1">−</button><span>${t.qtd}</span><button type="button" data-ob="qtd" data-key="${k}" data-val="1">+</button></span></td>
          <td><select class="select" style="width:auto;padding:7px 10px" data-ob="turno" data-key="${k}">${a.turnos.map((tu) => `<option value="${tu}" ${t.turno === tu ? 'selected' : ''}>${PS.TURNOS[tu].nome}</option>`).join('')}</select></td>
          <td class="muted">${Array.from({ length: t.qtd }, (_, i) => PS.turmaNome(k, 'ABCDEFGHIJ'[i])).join(', ')}</td></tr>`;
      }).join('')}</tbody></table>`,
      valid: () => true },
    { b: 2, q: (a) => (soEI(a) ? 'Quantas propostas por semana você planeja para cada turma?' : 'Quantas aulas por semana cada turma tem com você?'), help: 'Por componente. Coloque 0 se você não dá aquele componente para aquele ano.',
      render: (a) => {
        const rows = [];
        a.anos.forEach((k) => PS.compsForAno(k).filter((c) => a.comps.includes(c.id)).forEach((c) => {
          const key = `${k}|${c.id}`;
          if (a.aulasPorAnoComp[key] === undefined) a.aulasPorAnoComp[key] = PS.DEFAULT_AULAS[c.id] ?? 2;
          const qtd = a.turmasPorAno[k].qtd;
          rows.push(`<tr><td><b>${PS.anoLabel(k)}</b> <span class="muted">· ${qtd} turma${qtd > 1 ? 's' : ''}</span></td><td>${esc(c.nome)}</td><td><input title="${PS.termos(k.slice(0, 2)).porSemana}"  type="number" min="0" max="15" class="num-in" data-ob="aulas" data-key="${key}" value="${a.aulasPorAnoComp[key]}"></td></tr>`);
        }));
        a.outros.forEach((o) => o.anos.forEach((k) => { // B1: componentes fora da BNCC
          const key = `${k}|outro:${o.id}`, qtd = a.turmasPorAno[k].qtd;
          if (a.aulasPorAnoComp[key] === undefined) a.aulasPorAnoComp[key] = 2;
          rows.push(`<tr><td><b>${PS.anoLabel(k)}</b> <span class="muted">· ${qtd} turma${qtd > 1 ? 's' : ''}</span></td><td>${esc(o.nome)} <span class="muted">(fora da BNCC)</span></td><td><input title="Aulas/semana" type="number" min="0" max="15" class="num-in" data-ob="aulas" data-key="${key}" value="${a.aulasPorAnoComp[key]}"></td></tr>`);
        }));
        return `<table class="tbl-ob"><thead><tr><th>Ano</th><th>Componente</th><th>${soEI(a) ? 'Propostas/semana' : a.anos.some((k) => k.startsWith('EI')) ? 'Aulas ou propostas/semana' : 'Aulas/semana'}</th></tr></thead><tbody>${rows.join('')}</tbody></table><div id="ob-cap">${capacity(a)}</div>`;
      },
      valid: (a) => Object.entries(a.aulasPorAnoComp).some(([k, v]) => v > 0 && a.anos.includes(k.split('|')[0])) },
    { b: 2, q: (a) => (soEI(a) ? 'Quanto tempo você reserva para cada proposta planejada?' : 'Quanto tempo dura cada aula?'), help: (a) => (soEI(a) ? 'Usamos só para montar a grade. Na Educação Infantil, a proposta segue o interesse das crianças.' : 'Usamos para montar os horários e dividir o tempo do plano de aula.'),
      render: (a) => `<div class="opt-grid">${[40, 45, 50, 60].map((m) => opt('duracao', m, `${m} minutos`, '', a.duracao === m, true)).join('')}</div>${horariosBox(a)}`,
      valid: (a) => !!a.duracao },

    { b: 3, q: () => 'Como sua escola divide o ano letivo?', help: 'Se ainda não souber, escolha bimestres. Dá para mudar depois.', auto: true,
      render: (a) => `<div class="opt-grid">${[['bimestre', 'Bimestres', '4 períodos'], ['trimestre', 'Trimestres', '3 períodos'], ['semestre', 'Semestres', '2 períodos']].map(([v, t, d]) => opt('divisao', v, t, d, a.divisao === v, true)).join('')}</div>`,
      valid: (a) => !!a.divisao },
    { b: 3, q: () => 'Quando começa e termina seu ano letivo?', help: 'Já preenchemos datas típicas. Ajuste pelo calendário oficial da sua rede, se já tiver.',
      render: (a) => `<div class="row">
          <div class="field"><label>Início das aulas</label><input type="date" class="input" data-ob="date" data-key="inicio" value="${a.inicio}"></div>
          <div class="field"><label>Fim das aulas</label><input type="date" class="input" data-ob="date" data-key="fim" value="${a.fim}"></div></div>
        <div class="row" style="margin-top:14px">
          <div class="field"><label>Recesso de julho: início</label><input type="date" class="input" data-ob="date" data-key="recessoIni" value="${a.recessoIni}"></div>
          <div class="field"><label>Recesso de julho: fim</label><input type="date" class="input" data-ob="date" data-key="recessoFim" value="${a.recessoFim}"></div></div>
        <div id="ob-letivos">${letivosBox(a)}</div>`,
      valid: (a) => a.inicio && a.fim && a.fim > a.inicio },
    { b: 3, q: () => 'Você precisa entregar seu planejamento para a coordenação?', help: 'Marque todas as entregas que você faz. Assim deixamos pronto o documento de cada uma.',
      render: (a) => `<div class="opt-grid">${[['semanal', 'Sim, toda semana'], ['quinzenal', 'Sim, a cada 15 dias'], ['mensal', 'Sim, todo mês'], ['periodo', 'Sim, a cada bimestre ou trimestre'], ['anual', 'Sim, o planejamento anual'], ['nao', 'Não preciso entregar']].map(([v, t]) => opt('entrega', v, t, '', a.entrega.includes(v))).join('')}</div>`,
      valid: (a) => a.entrega.length > 0 },

    { b: 4, q: () => 'O que mais te preocupa agora?', help: 'Escolha até 3. Sua primeira tela vai priorizar isso.',
      render: (a) => `<div class="opt-grid">${[
        ['anual', 'Montar o planejamento anual', 'Distribuir a BNCC no ano'], ['grade', 'Organizar grade e turmas', 'Saber onde estar e quando'], ['aula', 'Planejar aula por aula', 'Sair do improviso'],
        ['bncc', 'Garantir que cubro a BNCC', 'Não deixar habilidade para trás'], ['tempo', 'Ganhar tempo', 'Planejar em menos horas'], ['docs', 'Documentos para a coordenação', 'Entregar no prazo e no formato'],
      ].map(([v, t, d]) => opt('desafios', v, t, d, a.desafios.includes(v))).join('')}</div>`,
      valid: (a) => a.desafios.length > 0 },
  ];
  PS.OB_QUESTIONS = Q;

  /* B1 · "+ Outro componente (fora da BNCC)" (desenho 10, B1, item 1): nome livre, área mais próxima e os anos.
     As aulas por semana entram na pergunta de sempre. A Infantil não tem: só aparece com anos do Fundamental ou do Médio. */
  function outrosBox(a) {
    const anos = a.anos.filter((k) => !k.startsWith('EI')); if (!anos.length) return '';
    const n = OB.novo, lista = a.outros.map((o) => `<span class="chipbtn on outro-chip">${esc(o.nome)}${o.anos.length ? ` <span class="muted">· ${o.anos.map(PS.anoLabel).join(', ')}</span>` : ' <span class="muted">· escolha um ano</span>'}<button type="button" class="outro-x" data-ob="outro-del" data-key="${o.id}" aria-label="Tirar ${esc(o.nome)}">✕</button></span>`).join('');
    const form = n ? `<div class="outro-form" role="group" aria-label="Novo componente fora da BNCC">
        <label class="field"><span>Nome do componente</span><input class="input" id="ob-outro-nome" data-ob="outro-nome" maxlength="60" placeholder="Ex.: Matemática Financeira" value="${esc(n.nome)}"></label>
        <label class="field"><span>Área mais próxima</span><select class="select" data-ob="outro-area">${[...Object.entries(PS.AREAS_OUTRO).map(([k, v]) => [k, v.nome]), ['', PS.AREA_OUTRA]].map(([k, nm]) => `<option value="${k}" ${n.area === k ? 'selected' : ''}>${nm}</option>`).join('')}</select></label>
        <p class="ob-hint" style="margin:0">A área só escolhe as estratégias do rascunho e a pergunta de saída.</p>
        ${anos.length > 1 ? `<div><span class="outro-l">Anos</span><div class="chips">${anos.map((k) => `<button type="button" class="chipbtn ${n.anos.includes(k) ? 'on' : ''}" data-ob="outro-ano" data-val="${k}">${PS.anoLabel(k)}</button>`).join('')}</div></div>` : ''}
        <div class="outro-acts"><button type="button" class="btn btn-ghost btn-sm" data-ob="outro-cancelar">Cancelar</button><button type="button" class="btn btn-primary btn-sm" data-ob="outro-add" ${n.nome.trim() && n.anos.length ? '' : 'disabled'}>Adicionar</button></div></div>`
      : `<button type="button" class="linkbtn outro-abrir" data-ob="outro-abrir">+ Outro componente (fora da BNCC)</button>`;
    return `<div class="chipgroup outros-ob"><h4>Fora da BNCC</h4><p class="ob-hint" style="margin:0 0 8px">Componentes da parte diversificada ou dos itinerários, como Matemática Financeira ou Robótica. Os conteúdos você coloca depois, no Planejamento: o ProfSimple não inventa conteúdos.</p>${lista ? `<div class="chips">${lista}</div>` : ''}${form}</div>`;
  }
  function capacity(a) {
    const per = {};
    a.anos.forEach((k) => {
      const t = a.turmasPorAno[k];
      const vale = (comp) => a.comps.includes(comp) || (comp.startsWith('outro:') && (a.outros || []).some((o) => `outro:${o.id}` === comp && o.anos.includes(k)));
      const sum = Object.entries(a.aulasPorAnoComp).filter(([key]) => key.startsWith(k + '|') && vale(key.split('|')[1])).reduce((s, [, v]) => s + (Number(v) || 0), 0);
      per[t.turno] = (per[t.turno] || 0) + sum * t.qtd;
    });
    const parts = Object.entries(per).map(([tu, n]) => {
      const cap = a.dias.length * PS.TURNOS[tu].n;
      return { tu, n, cap, ok: n <= cap };
    });
    const total = parts.reduce((s, x) => s + x.n, 0);
    const bad = parts.filter((x) => !x.ok);
    if (bad.length) return `<div class="callout"><span>⚠️</span><span>${bad.map((x) => `No turno da ${PS.TURNOS[x.tu].nome.toLowerCase()} cabem ${x.cap} aulas na semana e você informou ${x.n}.`).join(' ')} Ajuste agora ou depois na grade.</span></div>`;
    return `<div class="callout ok"><span>✓</span><span><b>${total} aulas por semana</b> no total. Cabem na sua grade.</span></div>`;
  }
  /* horário de início e intervalo de cada turno escolhido (padrão já preenchido) */
  function horPrev(a, tu) {
    const cfg = PS.TURNOS[tu], f = PS.turnoFaixa(tu, a), h = PS.turnoHorario(tu, a);
    return `${cfg.n} ${soEI(a) ? 'propostas' : 'aulas'}, das ${PS.hhmm(f.a)} às ${PS.hhmm(f.b)}${h.intervalo ? '' : ', sem intervalo'}`;
  }
  function horAvisos(a) {
    const av = PS.avisosHorario(a, a.turnos);
    return av.length ? `<div class="callout"><span>⚠️</span><span>${av.map(esc).join(' ')} Confira o horário de início.</span></div>` : '';
  }
  function horariosBox(a) {
    const turnos = Object.keys(PS.TURNOS).filter((t) => a.turnos.includes(t)), aula = soEI(a) ? 'proposta' : 'aula';
    return `<div class="chipgroup" style="margin-top:22px"><h4>Horário da escola</h4><p class="ob-hint" style="margin:0">Já deixamos um horário comum. Ajuste se o da sua escola for diferente.</p>
      <div class="hor-list">${turnos.map((tu) => {
        const h = PS.turnoHorario(tu, a), opts = [...new Set([...PS.INTERVALOS, h.intervalo])].sort((x, y) => x - y);
        return `<div class="hor-row"><div class="hor-nome"><b>${PS.TURNOS[tu].nome}</b><span class="muted" id="ob-hor-${tu}">${horPrev(a, tu)}</span></div>
          <label class="hor-f">Primeira ${aula}<input type="time" class="input" data-ob="hor-inicio" data-key="${tu}" value="${h.inicio}" aria-label="Primeira ${aula}, ${PS.TURNOS[tu].nome}"></label>
          <label class="hor-f">Intervalo<select class="select" data-ob="hor-int" data-key="${tu}" aria-label="Intervalo, ${PS.TURNOS[tu].nome}">${opts.map((m) => `<option value="${m}" ${m === h.intervalo ? 'selected' : ''}>${m ? `${m} min` : 'Sem intervalo'}</option>`).join('')}</select></label></div>`;
      }).join('')}</div><div id="ob-hor-av">${horAvisos(a)}</div></div>`;
  }
  function setHorario(a, tu, campo, val) {
    if (!PS.TURNOS[tu]) return;
    const h = PS.turnoHorario(tu, a);
    if (campo === 'inicio') { if (!PS.HORA.test(val)) return; h.inicio = val; } else h.intervalo = Math.max(0, Math.min(60, Math.round(Number(val) || 0)));
    if (!a.horarios || typeof a.horarios !== 'object') a.horarios = {};
    a.horarios[tu] = h;
    const c = document.getElementById(`ob-hor-${tu}`); if (c) c.innerHTML = horPrev(a, tu);
    const v = document.getElementById('ob-hor-av'); if (v) v.innerHTML = horAvisos(a);
  }
  function letivosBox(a) {
    const n = PS.countLetivos(a);
    const ok = n >= 200;
    return `<div class="callout ${ok ? 'ok' : ''}" style="align-items:center"><div class="counter-big">${n}</div><div><b>dias letivos previstos</b><br>${ok ? 'Estimativa acima do mínimo de 200 dias da LDB. Confira com o calendário oficial da sua rede.' : 'Abaixo dos 200 dias exigidos pela LDB. Confira as datas ou o calendário da sua rede.'} Já descontamos fins de semana, feriados nacionais${PS.temFeriadoUF(a) ? ' e estaduais' : ''} e o recesso.</div></div>`;
  }

  /* ---------- controlador ---------- */
  const OB = PS.OB = { step: 0, a: null };
  PS.startOnboarding = (prefill) => {
    OB.step = 0;
    window.PS_METRICAS && PS_METRICAS.track('onb_inicio');
    OB.a = Object.assign({ nome: '', experiencia: '', redes: [], uf: '', etapas: [], anos: [], comps: [], dias: [1, 2, 3, 4, 5], turnos: ['manha'], turmasPorAno: {}, aulasPorAnoComp: {}, duracao: 50, divisao: 'bimestre', entrega: [], desafios: [], outros: [] }, defaultDates(), prefill || {});
    OB.a.outros = (OB.a.outros || []).map((o) => Object.assign({}, o, { anos: (o.anos || []).slice() })); OB.novo = null;
    renderOB();
  };
  function renderOB() {
    const a = OB.a, q = Q[OB.step];
    sanitize(a);
    const root = document.getElementById('root');
    const pct = Math.round((OB.step / Q.length) * 100);
    const owlPose = OB.step === 0 ? 'wave' : OB.step === Q.length - 1 ? 'cheer' : (q.b === 1 || q.b === 3) ? 'think' : 'idle';
    const keepOwl = root.querySelector('.ob-owl[data-owl-ready]');
    root.innerHTML = `<div class="ob">
      <aside class="ob-side">
        <a class="logo" href="index.html"><span>Prof<b>Simple</b></span></a>
        <div class="ob-steps">${BLOCKS.map((b, i) => `<div class="ob-step ${i === q.b ? 'on' : ''} ${i < q.b ? 'done' : ''}"><span class="dot">${i < q.b ? '✓' : i + 1}</span>${b}</div>`).join('')}</div>
        <div class="ob-sofia"><div class="ob-bubble${OB._owlStep !== OB.step ? ' pop' : ''}"><strong>${WHY[q.b][0]}</strong>${WHY[q.b][1]}</div><div class="ob-owl" data-owl data-owl-pose="${owlPose}"></div></div>
      </aside>
      <main class="ob-main">
        <div class="ob-top">
          ${OB.step > 0 ? `<button class="btn btn-ghost btn-sm" data-ob="back">← Voltar</button>` : `<a class="btn btn-ghost btn-sm" href="index.html">← Site</a>`}
          <div class="ob-progress"><i style="width:${pct}%"></i></div>
          <div class="ob-count">${OB.step + 1} de ${Q.length}</div>
        </div>
        <section class="ob-body" key="${OB.step}">
          <div class="ob-kicker">${BLOCKS[q.b]}</div>
          <h1 class="ob-q">${q.q(a)}</h1>
          <p class="ob-help">${typeof q.help === 'function' ? q.help(OB.a) : q.help}</p>
          <div id="ob-ans">${q.render(a)}</div>
          ${avisoTeste()}
        </section>
        <div class="ob-foot">
          <span class="ob-hint">${OB.step === 0 ? 'Leva uns 4 minutos. Tudo pode ser editado depois.<br>Tem uma cópia de segurança? <button type="button" class="linkbtn" data-restore>Restaurar de um arquivo</button>' : 'Pressione Enter para continuar'}</span>
          <button class="btn btn-primary btn-lg" data-ob="next" ${q.valid(a) ? '' : 'disabled'}>${OB.step === Q.length - 1 ? 'Gerar meu ano letivo' : 'Continuar →'}</button>
        </div>
      </main></div>`;
    if (window.Owl) {
      const fresh = root.querySelector('.ob-owl');
      if (keepOwl && fresh) fresh.replaceWith(keepOwl);
      else Owl.autoMount(root);
      if (OB._owlStep !== OB.step) {
        OB._owlStep = OB.step;
        const ow = root.querySelector('.ob-owl');
        if (ow) {
          if (keepOwl) Owl.pose(ow, owlPose);
          Owl.talk(ow, true); setTimeout(() => Owl.talk(ow, false), 1300);
        }
      }
    }
    if (q.focus) { const el = root.querySelector(q.focus); if (el) { el.focus(); el.setSelectionRange?.(el.value.length, el.value.length); } }
  }
  function refreshNext() {
    const btn = document.querySelector('[data-ob="next"]');
    if (btn) btn.disabled = !Q[OB.step].valid(OB.a);
  }
  function next() {
    if (!Q[OB.step].valid(OB.a)) return;
    if (OB.step < Q.length - 1) { OB.step++; renderOB(); window.scrollTo(0, 0); } else finish();
  }
  /* o ano salvo do professor (não o da demonstração), para o aviso do teste e para manter o dia em que ele montou o ano */
  const anoSalvo = () => { try { const r = JSON.parse(localStorage.getItem(PS.KEY) || 'null'); return r && r.profile && !r.profile.demo ? r : null; } catch (e) { return null; } };
  /* teste de 7 dias (Jurídico 06, 1.2, aviso 1): antes de começar, na 1ª e na última pergunta. Só com as vendas abertas e
     para quem ainda não montou o ano ("Refazer as perguntas" não reinicia o teste) */
  function avisoTeste() {
    if (!PS.plano || !PS.plano.vendasAbertas() || PS.isDemo() || anoSalvo() || (OB.step !== 0 && OB.step !== Q.length - 1)) return '';
    return `<div class="callout info ob-teste" role="note"><span>🗓️</span><span>${PS.plano.textos.antes()}</span></div>`;
  }
  function finish() {
    const p = JSON.parse(JSON.stringify(OB.a));
    p.nome = p.nome.trim();
    p.outros = (p.outros || []).filter((o) => o.anos.length); // B1: componente sem ano não vira turma
    PS.setDemo(false); // o ano montado aqui é do professor, não da demonstração
    const antes = anoSalvo();
    const st = PS.buildFromProfile(p);
    if (antes && antes.createdAt) st.createdAt = antes.createdAt; // refazer as perguntas não reinicia o teste de 7 dias
    PS.save();
    OB.a = null;
    PS.generating(st);
  }
  PS.generating = (st) => {
    window.PS_METRICAS && PS_METRICAS.track(PS.isDemo() ? 'demo_inicio' : 'onb_fim');
    const C = PS.compute();
    const nAulas = st.atribs.reduce((s, a) => s + PS.gradeCount(st, a.id), 0);
    // habilidades diferentes: 6º A e 6º B contam as mesmas uma vez só (03, seção 5)
    const nHabs = new Set(st.atribs.flatMap((a) => PS.planFor(a.id).periodos.flat())).size;
    const ei = st.turmas.length > 0 && st.turmas.every((t) => t.etapa === 'EI');
    PS.save();
    const steps = [
      `Criando ${st.turmas.length} turma${st.turmas.length > 1 ? 's' : ''}`,
      `Montando sua grade: ${nAulas} ${ei ? 'propostas' : 'aulas'} por semana`,
      `Contando ${C.days.length} dias letivos (feriados e recesso descontados)`,
      `Distribuindo ${nHabs} ${ei ? 'objetivos' : 'habilidades'} da BNCC em ${C.periods.length} ${PS.DIVISOES[st.profile.divisao].nome}s`,
      `Sugerindo um roteiro para ${C.lessons.length} ${ei ? 'propostas' : 'aulas'} do ano`,
    ];
    document.getElementById('root').innerHTML = `<div class="gen"><div class="gen-card">
      <div class="gen-head"><div class="gen-owl" data-owl data-owl-pose="think"></div><div class="gen-say" id="genSay">Deixa comigo!</div></div>
      <h2>Montando seu ano letivo${st.profile.nome ? ', ' + esc(st.profile.nome) : ''}…</h2><p>Em segundos, o que levaria uma semana pedagógica inteira.</p>
      <div class="gen-list">${steps.map((s) => `<div class="gen-item"><span class="tick">✓</span>${esc(s)}</div>`).join('')}</div></div></div>`;
    const items = document.querySelectorAll('.gen-item');
    const owl = document.querySelector('.gen-owl');
    if (window.Owl && owl) { Owl.autoMount(document.getElementById('root')); Owl.talk(owl, true); }
    items.forEach((el, i) => setTimeout(() => el.classList.add('on'), 350 + i * 420));
    const done = 350 + items.length * 420;
    setTimeout(() => {
      if (window.Owl && owl) { Owl.talk(owl, false); Owl.pose(owl, 'cheer'); }
      const say = document.getElementById('genSay'); if (say) say.textContent = 'Prontinho! 🎉';
    }, done - 200);
    setTimeout(() => { location.hash = '#/inicio'; PS.route(); }, done + 1100);
  };

  function addOutroOB() {
    const a = OB.a, n = OB.novo; if (!n) return;
    const nome = n.nome.replace(/\s+/g, ' ').trim().slice(0, 60); if (!nome || !n.anos.length) return;
    a.outros.push({ id: PS.uid(), nome, area: PS.AREAS_OUTRO[n.area] ? n.area : null, anos: n.anos.slice() });
    OB.novo = null; renderOB();
  }
  /* eventos */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ob]'); if (!t || !OB.a) return;
    const a = OB.a, act = t.dataset.ob, key = t.dataset.key, val = t.dataset.val;
    if (act === 'single') {
      a[key] = key === 'duracao' ? Number(val) : val; renderOB();
      if (Q[OB.step].auto) setTimeout(next, 260);
    } else if (act === 'multi' || act === 'multi-num') {
      const v = act === 'multi-num' ? Number(val) : val;
      const arr = a[key]; const i = arr.indexOf(v);
      if (key === 'entrega' && i < 0) { if (v === 'nao') arr.length = 0; else if (arr.includes('nao')) arr.splice(arr.indexOf('nao'), 1); } // "não preciso" exclui as outras
      if (i >= 0) arr.splice(i, 1); else {
        if (key === 'desafios' && arr.length >= 3) arr.shift();
        arr.push(v);
      }
      renderOB();
    } else if (act === 'outro-abrir') {
      OB.novo = { nome: '', area: '', anos: a.anos.filter((k) => !k.startsWith('EI')) }; renderOB(); setTimeout(() => document.getElementById('ob-outro-nome')?.focus(), 20);
    } else if (act === 'outro-cancelar') { OB.novo = null; renderOB();
    } else if (act === 'outro-ano' && OB.novo) {
      const arr = OB.novo.anos, i = arr.indexOf(val); if (i >= 0) arr.splice(i, 1); else arr.push(val); renderOB();
    } else if (act === 'outro-add') { addOutroOB();
    } else if (act === 'outro-del') {
      a.outros = a.outros.filter((o) => o.id !== key);
      Object.keys(a.aulasPorAnoComp).forEach((k) => { if (k.endsWith(`|outro:${key}`)) delete a.aulasPorAnoComp[k]; });
      renderOB();
    } else if (act === 'qtd') {
      const tp = a.turmasPorAno[key]; tp.qtd = Math.max(1, Math.min(10, tp.qtd + Number(val))); renderOB();
    } else if (act === 'next') next();
    else if (act === 'back') { OB.step = Math.max(0, OB.step - 1); renderOB(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target.closest('[data-ob]'); if (!t || !OB.a) return;
    const a = OB.a, act = t.dataset.ob, key = t.dataset.key;
    if (act === 'text') a[key] = t.value;
    else if (act === 'outro-nome' && OB.novo) { OB.novo.nome = t.value; const btn = document.querySelector('[data-ob="outro-add"]'); if (btn) btn.disabled = !(t.value.trim() && OB.novo.anos.length); }
    else if (act === 'aulas') { a.aulasPorAnoComp[key] = Math.max(0, Math.min(15, Number(t.value) || 0)); const c = document.getElementById('ob-cap'); if (c) c.innerHTML = capacity(a); }
    else if (act === 'date') { a[key] = t.value; const c = document.getElementById('ob-letivos'); if (c) c.innerHTML = letivosBox(a); }
    else if (act === 'hor-inicio') setHorario(a, key, 'inicio', t.value);
    refreshNext();
  });
  document.addEventListener('change', (e) => {
    const t = e.target.closest('[data-ob]'); if (!t || !OB.a) return;
    const a = OB.a, act = t.dataset.ob, key = t.dataset.key;
    if (act === 'select') { a[key] = t.value; refreshNext(); }
    else if (act === 'outro-area' && OB.novo) OB.novo.area = t.value;
    else if (act === 'turno') { a.turmasPorAno[key].turno = t.value; renderOB(); }
    else if (act === 'hor-inicio') setHorario(a, key, 'inicio', t.value);
    else if (act === 'hor-int') setHorario(a, key, 'intervalo', t.value);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !OB.a || !document.querySelector('.ob')) return;
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (e.target.dataset && (e.target.dataset.ob === 'outro-nome' || e.target.dataset.ob === 'outro-area')) { addOutroOB(); return; } // B1: Enter no nome adiciona o componente
    next();
  });
})();
