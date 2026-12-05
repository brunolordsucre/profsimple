/* ProfSimple · plano Grátis x Pro
   Regras do Grátis (decisões do D1):
   - grade e calendário completos;
   - planejamento anual e planos de aula de 1 turma (todos os componentes dela);
   - 10 planos de aula por mês: cada aula que ganha plano conta 1 no mês em que o plano foi criado;
   - "Gerar rascunhos da semana" e "do período", PDF do planejamento e copiar entre turmas são do Pro (a grade imprime no Grátis);
   - folha de chamada e diário do conteúdo dado: liberados no Grátis por enquanto (P.SO_PRO, decisão do Bruno).
   O Pro vem da conta (my_entitlement no Supabase). Na demonstração, tudo fica liberado para mostrar o app.
   Nada é apagado quando o plano muda: o que fica de fora só fica trancado até assinar. */
'use strict';
(function () {
  const CFG = window.PS_CONFIG || {};
  const CK = CFG.checkout || {};
  const esc = PS.esc;
  const LIMITE = 10;
  const INTENT = 'profsimple:quero-pro';
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* sem sessionStorage */ } } };

  const P = PS.plano = { LIMITE };
  const st = () => PS.state;
  const lim = () => { const s = st(); if (!s.limites) s.limites = { criados: {} }; if (!s.limites.criados) s.limites.criados = {}; return s.limites; };

  P.isDemo = () => PS.isDemo() || !!(st() && st().profile.demo);
  P.isPro = () => P.isDemo() || !!(PS.cloud && PS.cloud.isPro && PS.cloud.isPro());

  /* turma do Grátis: a escolhida no Perfil, ou a primeira */
  P.turmaGratis = () => { const s = st(), id = s.limites && s.limites.turma; return s.turmas.some((t) => t.id === id) ? id : (s.turmas[0] && s.turmas[0].id); };
  P.setTurmaGratis = (id) => { if (st().turmas.some((t) => t.id === id)) lim().turma = id; };
  P.turmaLiberada = (turmaId) => P.isPro() || turmaId === P.turmaGratis();
  P.atribLiberada = (atribId) => { const a = PS.atrib(atribId); return !!a && P.turmaLiberada(a.turmaId); };

  /* contagem do mês (no fuso do aparelho) */
  P.mes = () => PS.d.today().slice(0, 7);
  P.mesNome = (m = P.mes()) => PS.MONTHS_LONG[Number(m.slice(5, 7)) - 1];
  P.proximoMes = () => { const [y, m] = P.mes().split('-').map(Number); return m === 12 ? `1º de janeiro` : `1º de ${PS.MONTHS_LONG[m]}`; };
  P.usados = () => { const c = st().limites && st().limites.criados && st().limites.criados[P.mes()]; return Array.isArray(c) ? c.length : 0; };
  P.restantes = () => Math.max(0, LIMITE - P.usados());

  /* pode criar o plano desta aula? editar um plano que já existe nunca conta */
  P.motivoBloqueio = (L) => {
    if (P.isPro()) return null;
    if (!P.atribLiberada(L.atribId)) return 'turma';
    if (PS.lessonData(L)) return null;
    if (P.usados() >= LIMITE) return 'limite';
    return null;
  };
  P.registrarCriacao = (lessonId) => {
    const c = lim().criados, m = P.mes();
    if (!c[m]) c[m] = [];
    if (!c[m].includes(lessonId)) c[m].push(lessonId);
  };

  /* recursos que podem virar do Pro, sem mexer nas telas: true = só no Pro (o botão mostra 🔒 e a tela do Pro).
     Hoje os dois ficam liberados no Grátis, até o Bruno decidir. */
  P.SO_PRO = { chamada: false, diario: false };
  P.liberado = (recurso) => P.isPro() || !P.SO_PRO[recurso];
  const soEI = () => !!st() && st().turmas.length > 0 && st().turmas.every((t) => t.etapa === 'EI');
  const aula = () => (soEI() ? 'proposta' : 'aula');
  const div = () => { const s = st(); return (s && s.profile && PS.DIVISOES[s.profile.divisao] && PS.DIVISOES[s.profile.divisao].nome) || 'bimestre'; };

  /* ---------- tela "Assine o Pro" ---------- */
  const MOTIVOS = {
    turma: ['O planejamento de outras turmas é do Pro', () => `No Grátis, você planeja 1 turma com todos os componentes dela: <b>${esc(PS.turma(P.turmaGratis())?.nome || '')}</b>. Dá para trocar qual é no Perfil. A grade e o calendário continuam completos.`],
    limite: [() => `Você usou os ${LIMITE} planos de aula de ${P.mesNome()}`, () => `No Grátis, a contagem recomeça em ${P.proximoMes()}. Os planos que você já fez continuam abertos para editar.`],
    semana: ['Rascunhos da semana em 1 clique é do Pro', () => `No Grátis, você gera o rascunho de cada aula, um por vez, dentro dos ${LIMITE} planos do mês.`],
    periodo: ['Rascunhos do período inteiro é do Pro', () => `Com o Pro, você gera de uma vez o rascunho de todas as ${aula()}s sem plano do período e depois revisa cada uma. No Grátis, você gera o rascunho de cada ${aula()}, um por vez, dentro dos ${LIMITE} planos do mês.`],
    chamada: ['Folha de chamada em PDF é do Pro', () => `Com o Pro, você imprime ou salva em PDF a folha de chamada de cada turma, com as datas de todas as ${aula()}s do período.`],
    diario: [() => (soEI() ? 'Registro das propostas realizadas em PDF é do Pro' : 'Diário do conteúdo dado em PDF é do Pro'), () => (soEI() ? 'Com o Pro, você imprime ou salva em PDF o registro das propostas realizadas de cada turma, com a data, o tema e os objetivos.' : 'Com o Pro, você imprime ou salva em PDF o registro das aulas dadas de cada turma, com a data, o tema e as habilidades.')],
    pdf: ['Exportar em PDF para a coordenação é do Pro', () => `Com o Pro, você exporta o planejamento anual, o planejamento do ${div()} e ${soEI() ? 'as propostas' : 'os planos de aula'} da semana ou do ${div()} inteiro. No Grátis, a grade horária pode ser impressa ou salva em PDF.`],
    copiar: ['Copiar entre turmas é do Pro', () => 'Com o Pro, você copia o planejamento anual e os planos de aula para outra turma do mesmo ano e ajusta o que for diferente.'],
    geral: ['Conheça o ProfSimple Pro', () => 'Para ter o ano inteiro planejado, em todas as turmas.'],
    continuar: ['Continuar para o pagamento', () => 'Pronto, você entrou. Escolha o plano para ir ao pagamento.'],
  };
  const BENEFICIOS = ['Todas as suas turmas, com planejamento anual e planos de aula', 'Planos de aula ilimitados', 'Rascunhos da semana ou do período inteiro em 1 clique', () => `Exportar em PDF para a coordenação: planejamento anual, do ${div()} e ${soEI() ? 'propostas' : 'planos de aula'}`, 'Copiar planos entre turmas'];
  const val = (v) => (typeof v === 'function' ? v() : v);

  P.contatoHTML = () => {
    const c = CFG.contato || {}, out = [];
    if (c.whatsapp) out.push(`<a href="https://wa.me/${encodeURIComponent(String(c.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>`);
    if (c.email) out.push(`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
    return out.join(' ou ');
  };
  const checkoutAberto = () => !!(PS.cloud && PS.cloud.configured && (CK.mensal || CK.anual));

  P.upsell = (motivo = 'geral') => {
    P.fechar();
    if (!P.isDemo()) window.PS_METRICAS && PS_METRICAS.track('upsell_' + motivo);
    const [t, d] = MOTIVOS[motivo] || MOTIVOS.geral;
    const box = document.createElement('div');
    box.className = 'pro-modal'; box.dataset.motivo = motivo;
    const aberto = checkoutAberto(), contato = P.contatoHTML();
    const botoes = aberto
      ? `${CK.anual ? `<button class="btn btn-giz" data-pro="anual">Assinar o anual · ${esc(CK.precoAnual || '')}/ano</button>` : ''}${CK.mensal ? `<button class="btn btn-primary" data-pro="mensal">Assinar o mensal · ${esc(CK.precoMensal || '')}/mês</button>` : ''}`
      : '';
    box.innerHTML = `<div class="overlay" data-pro="fechar"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="pro-t">
      <div class="modal-h"><h2 id="pro-t">${motivo === 'geral' || motivo === 'continuar' ? '⭐' : '🔒'} ${esc(val(t))}</h2><button class="icon-btn" data-pro="fechar" aria-label="Fechar">${PS.ICON.x}</button></div>
      <div class="modal-b">
        <p style="margin-top:0">${val(d)}</p>
        <div class="pro-box"><div class="pro-h"><b>ProfSimple Pro</b>${CK.precoMensal ? `<span>${esc(CK.precoMensal)}/mês${CK.precoAnual ? ` ou ${esc(CK.precoAnual)}/ano` : ''}</span>` : ''}</div>
          <ul>${BENEFICIOS.map((b) => `<li>${val(b)}</li>`).join('')}</ul></div>
        ${aberto ? '' : `<div class="callout info" style="margin-top:12px"><span>ℹ️</span><span>A assinatura ainda não está aberta.${contato ? ` Quer avisar que tem interesse? Fale com a gente: ${contato}.` : ' Volte em breve.'}</span></div>`}
        ${aberto && PS.cloud && !PS.cloud.user ? '<p class="muted" style="font-size:13px;margin:12px 0 0">Para assinar, você entra com o seu e-mail primeiro: o Pro fica ligado à sua conta e o seu ano letivo vai junto.</p>' : ''}
        <div class="pro-acts">${botoes}<button class="btn btn-ghost" data-pro="fechar">Agora não</button></div>
        ${aberto ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Cancele quando quiser. 7 dias para pedir reembolso, sem perguntas.<br>Ao assinar, você aceita os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="reembolso.html" target="_blank" rel="noopener">Política de Cancelamento e Reembolso</a>.</p>' : ''}
      </div></div>`;
    document.body.appendChild(box);
    setTimeout(() => box.querySelector('[data-pro="anual"],[data-pro="mensal"],[data-pro="fechar"].btn')?.focus(), 30);
  };
  P.fechar = () => document.querySelectorAll('.pro-modal').forEach((b) => b.remove());

  /* ---------- pagamento (link da plataforma, configurado em config.js) ---------- */
  P.urlCheckout = (ciclo) => {
    const tpl = CK[ciclo]; if (!tpl) return null;
    const u = PS.cloud.user;
    return tpl.replace(/\{email\}/g, encodeURIComponent(u.email || '')).replace(/\{uid\}/g, encodeURIComponent(u.id));
  };
  P.assinar = (ciclo) => {
    if (!checkoutAberto() || !CK[ciclo]) { P.upsell('geral'); return; }
    if (!PS.cloud.user) { ss.set(INTENT, ciclo); P.fechar(); location.hash = '#/entrar'; return; }
    ss.set(INTENT, null);
    window.PS_METRICAS && PS_METRICAS.track('checkout_' + ciclo);
    location.href = P.urlCheckout(ciclo);
  };
  /* gerenciar o cartão ou cancelar: portal do cliente do Stripe (link em config.js) */
  P.urlPortal = () => {
    const u = PS.cloud && PS.cloud.user;
    if (!CK.portal || !u) return null;
    return CK.portal.replace(/\{email\}/g, encodeURIComponent(u.email || ''));
  };
  P.querPro = () => ss.get(INTENT);
  /* depois de entrar, retoma a assinatura com um clique (não redireciona sozinho para o pagamento) */
  P.retomar = () => { if (ss.get(INTENT) && PS.cloud && PS.cloud.user) { ss.set(INTENT, null); if (!P.isPro()) P.upsell('continuar'); } };

  /* volta do pagamento: #/assinatura (configurar como "página de obrigado" na plataforma) */
  P.renderRetorno = () => {
    const root = document.getElementById('root');
    const cloud = PS.cloud;
    const box = (body) => { root.innerHTML = `<div class="auth"><div class="auth-card"><a class="logo" href="index.html"><span>Prof<b>Simple</b></span></a>${body}</div></div>`; };
    if (!cloud.configured) { box('<h1>Assinatura</h1><p class="muted">As contas ainda não estão ligadas neste endereço.</p><a class="btn btn-primary" href="#/inicio">Ir para o app</a>'); return; }
    if (!cloud.user) { ss.set(INTENT, null); box('<h1>Quase lá</h1><p>Entre com <b>o mesmo e-mail que você usou no pagamento</b> para ligar o Pro à sua conta.</p><a class="btn btn-primary" href="#/entrar">Entrar</a>'); return; }
    const tick = async (n) => {
      if (location.hash.replace(/^#\/?/, '') !== 'assinatura') return;
      await cloud.refreshPlan();
      if (cloud.isPro()) { window.PS_METRICAS && PS_METRICAS.track('pro_confirmado'); box(`<h1>Pronto! Seu Pro está ativo 🎉</h1><p>Todas as turmas, planos ilimitados, rascunhos da semana, PDF e copiar entre turmas já estão liberados.</p><a class="btn btn-primary" href="#/inicio">Ir para o meu ano letivo</a>`); return; }
      if (n >= 30) {
        const contato = P.contatoHTML();
        box(`<h1>Ainda confirmando</h1><p>Ainda não recebemos a confirmação da plataforma de pagamento. Isso pode levar alguns minutos. Pode continuar usando o app: o Pro liga sozinho quando a confirmação chegar.</p><p class="muted" style="font-size:13.5px">Pagou com outro e-mail? Entre com ele, ou ${contato ? `fale com a gente: ${contato}` : 'fale com a gente'}.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-pro="recheck">Verificar de novo</button><a class="btn btn-ghost" href="#/inicio">Ir para o app</a></div>`);
        return;
      }
      setTimeout(() => tick(n + 1), 4000);
    };
    box('<h1>Confirmando seu pagamento…</h1><p class="muted">Isso costuma levar poucos segundos. Não feche esta página.</p><div class="spin" aria-hidden="true"></div>');
    tick(0);
  };

  /* ---------- pedaços de tela ---------- */
  P.lockBadge = () => '<span class="badge b-pro" title="Recurso do Pro">🔒 Pro</span>';
  P.sideHTML = () => {
    if (P.isDemo()) return '';
    if (P.isPro()) return '<div class="plan-line"><span class="badge b-pro">Pro</span></div>';
    return `<div class="plan-line"><span class="muted">Plano Grátis</span> · <button type="button" class="linkbtn" data-pro="geral">Conhecer o Pro</button></div>`;
  };
  P.contadorHTML = () => {
    if (P.isPro()) return '';
    const u = P.usados();
    return `<span class="mini plan-count ${u >= LIMITE ? 'cheio' : ''}" title="Planos de aula criados em ${P.mesNome()} no plano Grátis">${Math.min(u, LIMITE)} de ${LIMITE} planos de aula em ${P.mesNome()}</span>`;
  };
  P.cardHTML = () => {
    if (P.isDemo()) return '';
    const s = st();
    if (P.isPro()) return `<div class="card card-pad mt"><h3>Seu plano: Pro</h3><p class="muted" style="font-size:14px;margin-bottom:0">Todas as turmas, planos de aula ilimitados, rascunhos da semana, PDF e copiar entre turmas.</p></div>`;
    return `<div class="card card-pad mt"><div class="card-head"><div><h3>Seu plano: Grátis</h3><div class="muted" style="font-size:13px">Grade e calendário completos. Planejamento e planos de aula de 1 turma.</div></div><button class="btn btn-giz btn-sm" data-pro="geral">Conhecer o Pro</button></div>
      <div class="row" style="align-items:center;gap:12px;flex-wrap:wrap">
        <label style="font-weight:650;font-size:14px" for="turma-gratis">Turma liberada no Grátis</label>
        <select class="select" id="turma-gratis" style="width:auto;padding:7px 10px" ${s.turmas.length < 2 ? 'disabled' : ''}>${s.turmas.map((t) => `<option value="${t.id}" ${t.id === P.turmaGratis() ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</select>
        ${P.contadorHTML()}</div></div>`;
  };

  /* ---------- eventos ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-pro]'); if (!el) return;
    const a = el.dataset.pro; e.preventDefault();
    if (a === 'fechar') P.fechar();
    else if (a === 'mensal' || a === 'anual') P.assinar(a);
    else if (a === 'recheck') P.renderRetorno();
    else P.upsell(a);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.pro-modal')) P.fechar(); });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'turma-gratis' || !PS.state) return;
    const t = PS.turma(e.target.value); if (!t) return;
    if (!confirm(`Liberar ${t.nome} no plano Grátis? O planejamento e os planos das outras turmas ficam guardados, mas trancados até você assinar o Pro.`)) { e.target.value = P.turmaGratis(); return; }
    P.setTurmaGratis(t.id); PS.ui.planAtrib = null; PS.save(); PS.render(); PS.toast(`${t.nome} liberada no plano Grátis.`);
  });
})();
