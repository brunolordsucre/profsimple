/* ProfSimple · material da aula: piloto de Matemática (6º ano e 1ª série do Médio). Desenho aprovado pelo HoP em 05/12
   (launch/engenharia/16-desenho-material-da-aula.md), com os dados do Pedagógico (launch/pedagogico/09-material-da-aula.md).
   - Slides para projetar (capa + 4 a 6 telas + saída) e folha de atividades com gabarito. Dados fixos, sem IA ao vivo.
   - Só entra o que o Pedagógico marcou como "revisado" (site/assets/material/, um arquivo por habilidade, carregado quando
     o plano abre e guardado pelo sw.js para usar sem internet).
   - Para teste (HoP, 05/12): app.html?material=rascunho mostra também os rascunhos (site/assets/material/rascunho/), com o
     selo "Rascunho · ainda não conferido por professor". A escolha fica no navegador; ?material=off desliga. Sem o
     parâmetro, o app nem busca o rascunho.
   - Sem edição na v1 (nenhum campo novo no documento). No só leitura, o cartão aparece e as ações abrem a tela de assinar.
   - A turma não vê selo: a capa e a folha dos estudantes saem sem "Rascunho". O selo fica no cartão, nas notas e no gabarito. */
'use strict';
(function () {
  const esc = PS.esc;
  const M = PS.material = {};
  let dev = false;
  try {
    const q = new URLSearchParams(location.search).get('material');
    if (q === 'rascunho') localStorage.setItem('profsimple:dev-material', q);
    else if (q) localStorage.removeItem('profsimple:dev-material');
    dev = localStorage.getItem('profsimple:dev-material') === 'rascunho';
  } catch (e) { /* sem localStorage */ }

  M.AVISO = 'Material de apoio, conferido por professores. Revise antes da aula: pode haver erros.';
  /* HoP 05/12: com o material em rascunho (link de teste), o aviso não diz "conferido por professores" */
  M.AVISO_RASCUNHO = 'Material de apoio. Revise antes da aula: pode haver erros.';
  const aviso = (mat) => (mat && mat.rascunhoDev ? M.AVISO_RASCUNHO : M.AVISO);
  M.AVISO_ERRO = 'Achou um? Toque em Avisar erro.';
  M.SELO = 'Rascunho · revise antes da aula';
  M.SELO_TESTE = 'Rascunho · ainda não conferido por professor';
  const teste = (mat) => (mat && mat.rascunhoDev ? ` · ${M.SELO_TESTE}` : '');
  /* Jurídico 06, 2.1: a frase da tela do material */
  M.IA = 'Os slides e as atividades são preparados pela equipe do ProfSimple, que pode usar ferramentas de inteligência artificial como apoio, e conferidos por professores antes de entrar no app. O app não usa IA ao vivo e não envia seus dados a ferramentas de IA.';

  /* ---------- dados ---------- */
  M.indice = null; // código -> { v, data, dir, rascunho }
  const dados = {}; // código -> dados da habilidade (ou a promessa)
  const json = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  let carregando = null;
  M.carregar = () => carregando || (carregando = (async () => {
    const out = {};
    const add = (j, dir, rascunho) => { Object.entries((j && j.habilidades) || {}).forEach(([c, x]) => { out[c] = Object.assign({}, x, { dir, rascunho }); }); };
    if (dev) add(await json('assets/material/rascunho/indice.json'), 'assets/material/rascunho', true);
    add(await json('assets/material/indice.json'), 'assets/material', false); // o revisado vale mais que o rascunho
    M.indice = out;
    return out;
  })());
  M.habilidade = (code) => {
    const x = M.indice && M.indice[code];
    if (!x) return Promise.resolve(null);
    if (!dados[code]) dados[code] = json(`${x.dir}/mat/${code}.json?v=${x.v}`).then((d) => { dados[code] = d; return d; });
    return Promise.resolve(dados[code]);
  };
  const pronta = (code) => (dados[code] && !(dados[code] instanceof Promise) ? dados[code] : null);

  /* ---------- qual material vai em cada aula (09, seção 3) ---------- */
  /* U = slides de S + folha de G; variantes G′ e A′ usam G2 e A2 (sem elas, G e A); bloco = os momentos em ordem */
  M.momentosDaAula = (L) => {
    const P = PS.aulaPrincipal(L), a = PS.atrib(P.atribId), t = a && PS.turma(a.turmaId);
    if (!t || t.etapa === 'EI' || PS.ehOutro(a)) return null;
    const o = PS.origemDaAula(P);
    if (!o.code) return null;
    const lista = [];
    if (o.dentro && o.pos) for (let pos = o.pos; pos <= Math.max(o.pos, o.posFim); pos++) lista.push(Object.assign({ pos, total: o.total }, PS.momentoDaAula(pos, o.total)));
    else lista.push({ pos: 0, total: 0, m: 'U', v: 0 });
    return { code: o.code, o, lista };
  };
  const chave = (d, m, v, parte) => {
    if (m === 'U') return parte === 'slides' ? 'S' : 'G';
    const k = v ? `${m}2` : m;
    return d.momentos[k] ? k : m;
  };
  const NOME = (m, v) => `${(PS.MOMENTOS[m] || {}).nome || m}${v ? ' (variante)' : ''}`;
  M.nomeMomentos = (info) => info.lista.map((x) => NOME(x.m, x.v)).join(' + ');

  /* pergunta de saída: a da linha "Fechamento" do plano; se o professor apagou, a do rascunho do ProfSimple */
  const SAIDA = /pergunta de saída: “([^”]+)”/;
  M.perguntaSaida = (L) => {
    const P = PS.aulaPrincipal(L), d = PS.planoDaAula(P), m = d && d.metodologia && d.metodologia.match(SAIDA);
    if (m) return m[1];
    const r = PS.draft(P, PS.suggest(P)), m2 = r && r.metodologia && r.metodologia.match(SAIDA);
    return m2 ? m2[1] : '';
  };
  M.temaDaAula = (L) => { const P = PS.aulaPrincipal(L), d = PS.planoDaAula(P); return (d && d.tema) || PS.draft(P, PS.suggest(P)).tema || ''; };

  /* monta o material da aula: telas (capa, conteúdo, saída) e folhas */
  M.montar = (L, d) => {
    const info = M.momentosDaAula(L); if (!info || !d) return null;
    const o = info.o, total = o.total;
    const pos = o.pos ? (o.posFim > o.pos ? `aulas ${o.pos} a ${o.posFim} de ${total}` : `aula ${o.pos} de ${total}`) : '';
    const telas = [{ tipo: 'capa', titulo: M.temaDaAula(L), texto: [info.code, pos ? `${pos} desta habilidade` : ''].filter(Boolean).join(' · ') }];
    const folhas = [], vistas = new Set();
    info.lista.forEach((x) => {
      const ks = chave(d, x.m, x.v, 'slides'), kf = chave(d, x.m, x.v, 'folha'), mom = NOME(x.m, x.v);
      (d.momentos[ks].slides || []).forEach((s) => telas.push(Object.assign({}, s, { momento: mom, k: ks })));
      if (!vistas.has(kf)) { vistas.add(kf); folhas.push(Object.assign({}, d.momentos[kf].folha, { momento: mom, k: kf })); }
    });
    telas.push({ tipo: 'saida', titulo: 'Pergunta de saída', texto: M.perguntaSaida(L) });
    const questoes = folhas.reduce((n, f) => n + f.secoes.reduce((m, s) => m + s.questoes.length, 0), 0);
    return { info, d, telas, folhas, questoes, ref: `${info.code} · ${M.nomeMomentos(info)}`, ficha: d.ficha };
  };

  /* ---------- figuras (desenhadas a partir de números; referência: svgFigura do material-aula.js do Pedagógico) ---------- */
  const fmt = (x) => {
    if (typeof x !== 'number' || !isFinite(x)) return String(x);
    const neg = x < 0; let [i, dd] = String(+Math.abs(x).toFixed(10)).split('.');
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + i + (dd ? ',' + dd : '');
  };
  M.fmt = fmt;
  M.svgFigura = (f) => {
    const W = 520, H = f.tipo === 'reta' ? 90 : 230, svg = (s) => `<svg class="mfig" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(f.titulo || 'figura')}">${f.titulo && f.tipo !== 'reta' ? `<text x="10" y="16" font-size="13" font-weight="700">${esc(f.titulo)}</text>` : ''}${s}</svg>`;
    if (f.tipo === 'reta') {
      const n = Math.round((f.ate - f.de) / f.passo), x = (v) => 30 + ((v - f.de) / (f.ate - f.de)) * (W - 60);
      let s = `<line x1="20" y1="45" x2="${W - 20}" y2="45" stroke="#142231" stroke-width="2"/>`;
      for (let i = 0; i <= n; i++) {
        const v = f.de + i * f.passo, ext = i === 0 || i === n || f.rotular === 'todos' || Math.abs(v - Math.round(v)) < 1e-9;
        s += `<line x1="${x(v)}" y1="${ext ? 37 : 40}" x2="${x(v)}" y2="${ext ? 53 : 50}" stroke="#142231" stroke-width="${ext ? 2 : 1}"/>`;
        if (ext && f.rotular !== 'nenhum') s += `<text x="${x(v)}" y="70" font-size="13" text-anchor="middle">${fmt(+v.toFixed(6))}</text>`;
      }
      (f.marcas || []).forEach((m) => { s += `<circle cx="${x(m.valor)}" cy="45" r="5" fill="#1d5c4f"/><text x="${x(m.valor)}" y="28" font-size="14" font-weight="700" text-anchor="middle" fill="#1d5c4f">${esc(m.rotulo || fmt(m.valor))}</text>`; });
      return svg(s);
    }
    if (f.tipo === 'setores') {
      let a0 = -Math.PI / 2, s = ''; const cores = ['#1d5c4f', '#f4c542', '#3d7fd9', '#e8664a', '#81b29a', '#9b72cf'];
      f.valores.forEach((v, i) => {
        const a1 = a0 + (v / 100) * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0, p = (a) => `${(130 + 90 * Math.cos(a)).toFixed(2)},${(115 + 90 * Math.sin(a)).toFixed(2)}`;
        s += `<path d="M130,115 L${p(a0)} A90,90 0 ${big} 1 ${p(a1)} Z" fill="${cores[i % 6]}" stroke="#fff"/><rect x="260" y="${30 + i * 26}" width="14" height="14" fill="${cores[i % 6]}"/><text x="282" y="${42 + i * 26}" font-size="13">${esc(f.rotulos[i])} (${fmt(v)}%)</text>`;
        a0 = a1;
      });
      return svg(s);
    }
    const min = f.eixoMin ?? 0, max = f.eixoMax ?? Math.max(...f.valores) * (min ? 1.02 : 1.15), x0 = 60, y0 = 190, h = 150, w = W - 80;
    const y = (v) => y0 - ((v - min) / (max - min)) * h, n = f.valores.length;
    let s = `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0}" stroke="#142231"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - h - 10}" stroke="#142231"/>`;
    for (let i = 0; i <= 5; i++) { const v = min + ((max - min) * i) / 5; s += `<text x="${x0 - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end">${fmt(+v.toFixed(1))}</text><line x1="${x0 - 3}" y1="${y(v)}" x2="${x0}" y2="${y(v)}" stroke="#142231"/>`; }
    if (min) s += `<text x="${x0 + 4}" y="${y0 - 4}" font-size="10" fill="#5f6f7f">eixo começa em ${fmt(min)}</text>`;
    if (f.tipo === 'barras') f.valores.forEach((v, i) => { const bw = (w / n) * 0.6, bx = x0 + (w / n) * i + (w / n) * 0.2; s += `<rect x="${bx}" y="${y(v)}" width="${bw}" height="${y0 - y(v)}" fill="#1d5c4f"/><text x="${bx + bw / 2}" y="${y(v) - 5}" font-size="12" text-anchor="middle">${fmt(v)}</text><text x="${bx + bw / 2}" y="${y0 + 16}" font-size="12" text-anchor="middle">${esc(f.rotulos[i])}</text>`; });
    else {
      const px = (i) => x0 + (w / (n - 1 || 1)) * i * 0.9 + w * 0.05;
      s += `<polyline fill="none" stroke="#1d5c4f" stroke-width="3" points="${f.valores.map((v, i) => `${px(i)},${y(v)}`).join(' ')}"/>`;
      f.valores.forEach((v, i) => { s += `<circle cx="${px(i)}" cy="${y(v)}" r="4" fill="#1d5c4f"/><text x="${px(i)}" y="${y(v) - 8}" font-size="11" text-anchor="middle">${fmt(v)}</text><text x="${px(i)}" y="${y0 + 16}" font-size="12" text-anchor="middle">${esc(f.rotulos[i])}</text>`; });
    }
    return svg(s);
  };
  const tabela = (t) => `<table class="mtab"><thead><tr>${t.cab.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.linhas.map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  /* ---------- uma tela ---------- */
  const ROTULO = { pergunta: 'Pergunta', explicacao: 'Explicação', exemplo: 'Exemplo', pratica: 'Prática', resumo: 'Resumo' };
  M.telaHTML = (s) => {
    if (s.tipo === 'capa') return `<section class="mslide capa"><div class="ms-k">ProfSimple</div><h2>${esc(s.titulo)}</h2><p>${esc(s.texto)}</p></section>`;
    if (s.tipo === 'saida') return `<section class="mslide saida"><div class="ms-k">Para terminar</div><h2>${esc(s.titulo)}</h2><p class="ms-q">${esc(s.texto)}</p></section>`;
    return `<section class="mslide t-${esc(s.tipo)}"><div class="ms-k">${esc(ROTULO[s.tipo] || s.tipo)}</div><h2>${esc(s.titulo)}</h2>
      ${s.texto ? `<p>${esc(s.texto)}</p>` : ''}${s.itens && s.itens.length ? `<ul>${s.itens.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${s.passos ? `<ol class="ms-passos">${s.passos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${s.tabela ? tabela(s.tabela) : ''}${s.figura ? M.svgFigura(s.figura) : ''}
      ${s.sofia ? `<div class="ms-sofia"><img src="assets/img/sofia-3d/head.png?v=1" alt=""><span>${esc(s.sofia)}</span></div>` : ''}</section>`;
  };

  /* ---------- folha (estudantes) e gabarito (professor) ---------- */
  const letra = (i) => String.fromCharCode(97 + i);
  const questaoHTML = (q, n, gab) => {
    const extra = gab ? '' : `${q.tabela ? tabela(q.tabela) : ''}${q.figura ? M.svgFigura(q.figura) : ''}`;
    const corpo = q.itens
      ? `<ol class="mf-itens" type="a">${q.itens.map((x, i) => `<li><span>${esc(x.texto)}</span>${gab ? `<div class="mf-gab"><b>${letra(i)})</b> ${x.aberta || q.aberta ? 'Resposta esperada: ' : ''}${esc(x.resposta)}</div>` : '<div class="mf-linha"></div>'}</li>`).join('')}</ol>`
      : gab ? `<div class="mf-gab">${q.aberta ? 'Resposta esperada: ' : ''}${esc(q.resposta)}</div>` : `<div class="mf-linha"></div>${q.aberta ? '<div class="mf-linha"></div>' : ''}`;
    return `<div class="mf-q"><b class="mf-n">${n}.</b><div><p>${esc(q.enunciado)}</p>${extra}${corpo}</div></div>`;
  };
  const rodape = (mat, f, comAviso) => `<div class="mf-rod">ProfSimple · ${esc(mat.info.code)} · ${esc(f.momento)} · versão ${mat.ficha.versao} · ${PS.d.fmtY(mat.ficha.data)}${comAviso ? ` · ${aviso(mat)}${teste(mat)}` : ''}</div>`; // o selo de teste só no gabarito: a folha dos estudantes sai limpa
  M.folhaHTML = (mat, f) => {
    let n = 0;
    return `<div class="mfolha"><div class="mf-cab"><span>Nome: ______________________________</span><span>Turma: ________</span><span>Data: ____/____</span></div>
      <h2>${esc(f.titulo)}</h2>${f.instrucoes ? `<p class="mf-inst">${esc(f.instrucoes)}</p>` : ''}
      ${f.secoes.map((s) => `<div class="mf-sec">${f.secoes.length > 1 || s.titulo !== 'Exercícios' ? `<h3>${esc(s.titulo)}</h3>` : ''}${s.instrucoes ? `<p class="mf-inst">${esc(s.instrucoes)}</p>` : ''}${s.questoes.map((q) => questaoHTML(q, ++n, false)).join('')}</div>`).join('')}
      ${rodape(mat, f, false)}</div>`;
  };
  M.gabaritoHTML = (mat, f) => {
    let n = 0;
    return `<div class="mgab"><div class="mg-selo">${esc(M.SELO)}</div><h2>Gabarito (para o professor)</h2><p class="mf-inst">${esc(f.titulo)} · ${esc(mat.info.code)} · ${esc(f.momento)}</p>
      ${f.secoes.map((s) => `<div class="mf-sec">${f.secoes.length > 1 ? `<h3>${esc(s.titulo)}</h3>` : ''}${s.questoes.map((q) => questaoHTML(q, ++n, true)).join('')}</div>`).join('')}
      ${rodape(mat, f, true)}</div>`;
  };

  /* ---------- contato do "Avisar erro" (some sem contato no config.js) ---------- */
  M.avisarErroURL = (mat, onde = '') => {
    const c = (window.PS_CONFIG && PS_CONFIG.contato) || {};
    const txt = `Erro no material ${mat.ref} (versão ${mat.ficha.versao})${onde ? `, ${onde}` : ''}: `;
    if (c.email) return `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(`Erro no material ${mat.info.code} (versão ${mat.ficha.versao})`)}&body=${encodeURIComponent(txt)}`;
    if (c.whatsapp) return `https://wa.me/${encodeURIComponent(String(c.whatsapp).replace(/\D/g, ''))}?text=${encodeURIComponent(txt)}`;
    return '';
  };

  /* ---------- cartão no plano de aula ---------- */
  M.cardHTML = (L) => {
    const info = M.momentosDaAula(L);
    if (info && M.indice && !M.indice[info.code]) return ''; // sem material desta habilidade
    return info ? `<div class="mat-slot" data-mat-slot="${esc(PS.aulaPrincipal(L).id)}"></div>` : '';
  };
  const cartao = (L, mat) => {
    const f = mat.ficha, erro = M.avisarErroURL(mat), conf = f.conferencia || {};
    return `<div class="mat-card" data-mat-card="${esc(info0(L))}">
      ${mat.rascunhoDev ? `<div class="mat-dev"><b>${esc(M.SELO_TESTE)}</b>. Material de teste: só aparece com o link de teste.</div>` : ''}
      <div class="mat-h"><h3>Material da aula</h3><span class="mat-selo">${esc(M.SELO)}</span></div>
      <div class="mat-n"><span><b>Slides</b> · ${mat.telas.length} telas</span><span><b>Folha</b> · ${mat.questoes} ${mat.questoes === 1 ? 'questão' : 'questões'}</span></div>
      <div class="mat-m muted">${esc(mat.ref)}</div>
      <div class="mat-acts"><button type="button" class="btn btn-primary btn-sm" data-mat="apresentar">▶ Apresentar</button><button type="button" class="btn btn-light btn-sm" data-mat="folha">Folha de atividades</button></div>
      <div class="mat-print">Imprimir: <button type="button" class="linkbtn" data-mat="imprimir-slides">slides</button> · <button type="button" class="linkbtn" data-mat="imprimir-folha">folha com gabarito</button></div>
      <p class="mat-aviso">${aviso(mat)}${erro ? ` ${M.AVISO_ERRO}` : ''}</p>
      <div class="mat-v">Versão ${f.versao} · ${PS.d.fmtY(f.data)}${erro ? ` · <a href="${esc(erro)}" target="_blank" rel="noopener" data-mat-erro>Avisar erro</a>` : ''}</div>
      <details class="mat-sobre"><summary>Sobre este material</summary>
        <p><b>Autor:</b> ${esc(f.autor)}</p>
        <p><b>Conferido por:</b> ${f.revisor ? `${esc(f.revisor)}${conf.professor ? `, em ${PS.d.fmtY(conf.professor)}` : ''}` : 'ainda não conferido por professor'}</p>
        <p><b>Fontes:</b> ${f.fontes.map(esc).join('; ')}</p>
        ${f.imagens ? `<p><b>Imagens:</b> ${esc(f.imagens)}</p>` : ''}
        <p>${esc(M.IA)}</p></details></div>`;
  };
  const info0 = (L) => PS.aulaPrincipal(L).id;
  M.materialDaAula = async (L) => {
    await M.carregar();
    const info = M.momentosDaAula(L); if (!info) return null;
    const d = await M.habilidade(info.code); if (!d) return null;
    const mat = M.montar(L, d); if (mat) mat.rascunhoDev = !!(M.indice[info.code] && M.indice[info.code].rascunho);
    return mat;
  };
  /* preenche os cartões que estão na tela (o plano de aula aberto) */
  M.hidratar = () => {
    document.querySelectorAll('[data-mat-slot]').forEach(async (slot) => {
      const L = PS.compute().byId[slot.dataset.matSlot]; if (!L) return;
      const mat = await M.materialDaAula(L);
      if (mat && slot.isConnected && !slot.firstChild) slot.innerHTML = cartao(L, mat);
    });
    M.preBaixarSemana();
  };
  /* na semana, já baixa os arquivos das habilidades dela (a aula funciona na escola sem Wi-Fi) */
  M.preBaixarSemana = async () => {
    if (!/^#\/?aulas\b/.test(location.hash) || !PS.ui.week || !PS.state) return;
    await M.carregar();
    const C = PS.compute(), codes = new Set();
    for (let i = 0; i < 7; i++) (C.byDate[PS.d.add(PS.ui.week, i)] || []).forEach((L) => { const x = M.momentosDaAula(L); if (x && M.indice[x.code]) codes.add(x.code); });
    codes.forEach((c) => M.habilidade(c));
  };

  /* ---------- Apresentar (tela cheia) ---------- */
  let show = null;
  M.apresentar = (mat, inicio = 0) => {
    M.fecharApresentacao();
    const box = document.createElement('div');
    box.className = 'mat-show'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Apresentar o material da aula');
    const erro = M.avisarErroURL(mat);
    box.innerHTML = `<div class="ms-bar"><span class="ms-ref">${esc(mat.ref)}</span>${mat.rascunhoDev ? `<span class="ms-teste">${esc(M.SELO_TESTE)}</span>` : ''}<span class="ms-cont" aria-live="polite"></span>
      <button type="button" class="ms-b" data-ms="notas" aria-pressed="false">Notas</button>${erro ? `<a class="ms-b" href="${esc(erro)}" target="_blank" rel="noopener" data-mat-erro>Avisar erro</a>` : ''}<button type="button" class="ms-b" data-ms="fechar" aria-label="Fechar">✕</button></div>
      <div class="ms-palco"><div class="ms-quadro"></div><button type="button" class="ms-nav ant" data-ms="ant" aria-label="Tela anterior">‹</button><button type="button" class="ms-nav prox" data-ms="prox" aria-label="Próxima tela">›</button></div>
      <div class="ms-notas" hidden></div>`;
    document.body.appendChild(box);
    show = { mat, i: Math.max(0, Math.min(inicio, mat.telas.length - 1)), box, notas: false };
    M.irPara(show.i);
    escalar();
    try { if (box.requestFullscreen) box.requestFullscreen().catch(() => {}); } catch (e) { /* sem tela cheia */ }
  };
  M.irPara = (i) => {
    if (!show) return;
    const n = show.mat.telas.length; show.i = Math.max(0, Math.min(n - 1, i));
    const s = show.mat.telas[show.i], b = show.box;
    b.querySelector('.ms-quadro').innerHTML = M.telaHTML(s);
    b.querySelector('.ms-cont').textContent = `${show.i + 1}/${n}`;
    const notas = s.notas || (s.tipo === 'capa' ? `${M.SELO}. ${aviso(show.mat)}` : s.tipo === 'saida' ? 'Peça a cada estudante que responda no caderno ou num papel. Use as respostas para começar a próxima aula.' : '');
    const nb = b.querySelector('.ms-notas'); nb.innerHTML = `<b>Para o professor:</b> ${esc(notas || 'sem notas nesta tela.')}`; nb.hidden = !show.notas;
    b.querySelector('[data-ms="ant"]').disabled = show.i === 0; b.querySelector('[data-ms="prox"]').disabled = show.i === n - 1;
  };
  M.telaAtual = () => (show ? show.i : -1);
  M.fecharApresentacao = () => {
    if (!show) return;
    show.box.remove(); show = null;
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* já saiu */ }
  };
  /* o slide é desenhado em 1280 × 720 e escalado para caber na tela (TV, projetor ou celular deitado) */
  function escalar() {
    if (!show) return;
    const p = show.box.querySelector('.ms-palco'), q = show.box.querySelector('.ms-quadro');
    const k = Math.min(p.clientWidth / 1280, p.clientHeight / 720);
    q.style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  window.addEventListener('resize', escalar);

  /* ---------- folha na tela ---------- */
  M.abrirFolha = (mat) => {
    M.fecharFolha();
    const box = document.createElement('div');
    box.className = 'mat-folha-modal';
    box.innerHTML = `<div class="overlay" data-mf="fechar"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mf-t">
      <div class="modal-h"><h2 id="mf-t">Folha de atividades</h2><button class="icon-btn" data-mf="fechar" aria-label="Fechar">${PS.ICON.x}</button></div>
      <div class="modal-b">${mat.rascunhoDev ? `<div class="mat-dev"><b>${esc(M.SELO_TESTE)}</b></div>` : ''}<div class="mf-tela">${mat.folhas.map((f) => M.folhaHTML(mat, f)).join('')}</div>
        <div class="mf-gab-tela" hidden>${mat.folhas.map((f) => M.gabaritoHTML(mat, f)).join('')}</div>
        <div class="modal-acts"><button type="button" class="btn btn-ghost" data-mf="gabarito" aria-expanded="false">Ver gabarito</button><button type="button" class="btn btn-primary" data-mat="imprimir-folha">Imprimir a folha (com o gabarito numa página separada)</button></div></div></div>`;
    document.body.appendChild(box);
  };
  M.fecharFolha = () => document.querySelectorAll('.mat-folha-modal').forEach((b) => b.remove());

  /* ---------- impressão ---------- */
  M.docSlides = (mat, porPagina = 1) => {
    const pag = [];
    for (let i = 0; i < mat.telas.length; i += porPagina) pag.push(mat.telas.slice(i, i + porPagina));
    const rod = `<div class="mp-rod">ProfSimple · ${esc(mat.ref)} · versão ${mat.ficha.versao} · ${PS.d.fmtY(mat.ficha.data)} · ${aviso(mat)}${teste(mat)}</div>`;
    return `<style>@page { size: A4 ${porPagina === 1 ? 'landscape' : 'portrait'}; margin: 8mm; }</style>` + pag.map((g, n) => `<div class="mp-pag mp-${porPagina} ${n ? 'pbreak' : ''}">
      ${g.map((s) => `<div class="mp-slide"><div class="mp-moldura"><div class="mp-quadro">${M.telaHTML(s)}</div></div>${s.notas ? `<div class="mp-notas"><b>Para o professor:</b> ${esc(s.notas)}</div>` : ''}</div>`).join('')}${rod}</div>`).join('');
  };
  M.docFolha = (mat) => `<style>@page { size: A4 portrait; margin: 12mm; }</style>${mat.folhas.map((f, i) => `<div class="${i ? 'pbreak' : ''}">${M.folhaHTML(mat, f)}</div>`).join('')}${mat.folhas.map((f) => `<div class="pbreak">${M.gabaritoHTML(mat, f)}</div>`).join('')}`;

  /* ---------- eventos ---------- */
  const aulaAberta = () => PS.ui.drawer && PS.compute().byId[PS.ui.drawer];
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-mat]');
    if (b) {
      e.preventDefault();
      if (PS.plano && PS.plano.soLeitura()) { M.fecharFolha(); PS.plano.upsell('leitura'); return; } // só leitura: o material é da assinatura
      const L = aulaAberta(); if (!L) return;
      const mat = await M.materialDaAula(L); if (!mat) return;
      const act = b.dataset.mat;
      if (act === 'apresentar') M.apresentar(mat);
      else if (act === 'folha') M.abrirFolha(mat);
      else if (act === 'imprimir-slides') PS.imprimir(M.docSlides(mat, 1));
      else if (act === 'imprimir-folha') { M.fecharFolha(); PS.imprimir(M.docFolha(mat)); }
      return;
    }
    const s = e.target.closest('[data-ms]');
    if (s && show) {
      const a = s.dataset.ms;
      if (a === 'fechar') M.fecharApresentacao();
      else if (a === 'ant') M.irPara(show.i - 1);
      else if (a === 'prox') M.irPara(show.i + 1);
      else if (a === 'notas') { show.notas = !show.notas; s.setAttribute('aria-pressed', String(show.notas)); show.box.querySelector('.ms-notas').hidden = !show.notas; }
      return;
    }
    if (show && e.target.closest('.ms-palco')) { // toque na metade esquerda volta; na direita, avança
      const r = show.box.querySelector('.ms-palco').getBoundingClientRect();
      M.irPara(show.i + (e.clientX < r.left + r.width * 0.3 ? -1 : 1));
      return;
    }
    const f = e.target.closest('[data-mf]');
    if (f) {
      if (f.dataset.mf === 'fechar') M.fecharFolha();
      else if (f.dataset.mf === 'gabarito') { const g = document.querySelector('.mf-gab-tela'), ab = g.hidden; g.hidden = !ab; f.setAttribute('aria-expanded', String(ab)); f.textContent = ab ? 'Esconder gabarito' : 'Ver gabarito'; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (show) {
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); M.irPara(show.i + 1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); M.irPara(show.i - 1); }
      else if (e.key === 'Escape') M.fecharApresentacao();
      else if (e.key === 'n' || e.key === 'N') show.box.querySelector('[data-ms="notas"]').click();
    } else if (e.key === 'Escape' && document.querySelector('.mat-folha-modal')) M.fecharFolha();
  });
  let x0 = null; // deslizar o dedo
  document.addEventListener('touchstart', (e) => { if (show && e.target.closest('.ms-palco')) x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!show || x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { e.preventDefault(); M.irPara(show.i + (dx < 0 ? 1 : -1)); }
  });
  document.addEventListener('fullscreenchange', () => setTimeout(escalar, 50));
})();
