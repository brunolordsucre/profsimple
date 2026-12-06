/* ProfSimple · teste de 7 dias e assinatura (decisão do Bruno, 05/12; HoP 07bdae9d, parte 2). Não há mais plano Grátis.
   - 7 dias corridos com tudo liberado, sem cartão, contados a partir do dia em que o professor monta o ano
     (st.createdAt, que "Refazer as perguntas" mantém). Dia 1 = o dia em que montou; do 8º dia em diante, só leitura.
   - Só leitura: o professor vê o ano, o planejamento e os planos, mas não edita, não exporta e não gera nada, até assinar.
     Nada é apagado. Continuam funcionando (LGPD, art. 18, § 5º): "Baixar uma cópia dos meus dados", "Apagar tudo e
     recomeçar" e, com conta, "Excluir minha conta".
   - Vendas fechadas (sem link de pagamento em config.js): o prazo não bloqueia nada e nenhum aviso do teste aparece.
   - Link de pagamento sem checkout.abertura válida: idem, com um aviso no console (trava do dia da abertura, doc 15).
   - Avisos (Jurídico 06, 1.2, aprovados pelo HoP): antes de começar (perguntas iniciais), contador discreto durante o
     teste, aviso 1 ou 2 dias antes do fim e, no 8º dia, a tela com o preço e a garantia.
   - A demonstração não muda: tudo liberado. A assinatura vem da conta (my_entitlement no Supabase).
   O prazo fica no documento local por enquanto (createdAt): com conta, ele passa a vir do servidor
   (launch/engenharia/15-aulas-prontas-e-teste.md). */
'use strict';
(function () {
  const CFG = window.PS_CONFIG || {};
  const CK = CFG.checkout || {};
  const esc = PS.esc;
  const DIAS_TESTE = 7;
  const INTENT = 'profsimple:quero-pro';
  const VISTO = 'profsimple:aviso-leitura';
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* sem sessionStorage */ } } };
  const pad = (n) => String(n).padStart(2, '0');
  const diaLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const P = PS.plano = { DIAS_TESTE };
  const st = () => PS.state;

  P.isDemo = () => PS.isDemo() || !!(st() && st().profile.demo);
  P.assinante = () => !!(PS.cloud && PS.cloud.isPro && PS.cloud.isPro());
  P.vendasAbertas = () => !!(PS.cloud && PS.cloud.configured && (CK.mensal || CK.anual));
  const checkoutAberto = P.vendasAbertas;

  /* o teste: dia em que o ano foi montado (no fuso do aparelho), dias corridos e quantos faltam (7 no 1º dia, 0 no 8º) */
  /* quem montou o ano antes da abertura das vendas começa o teste no dia da abertura (checkout.abertura, HoP 9ec8a49f) */
  /* data de verdade (AAAA-MM-DD que existe no calendário: 2027-02-30 não vale) */
  P.abertura = () => { const a = String(CK.abertura || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(a)) return ''; const d = new Date(`${a}T12:00:00`); return !isNaN(d) && diaLocal(d) === a ? a : ''; };
  /* trava do dia em que as vendas abrem (Jurídico, HoP; doc 15): com link de pagamento e sem abertura válida, o prazo
     não vale e nada é bloqueado; senão, quem montou o ano há mais de 7 dias cairia no só leitura no 1º dia de vendas */
  let avisouAbertura = false;
  const aberturaOk = () => {
    if (P.abertura()) return true;
    if (!avisouAbertura) { avisouAbertura = true; try { console.warn('ProfSimple: link de pagamento preenchido em config.js sem a data de abertura das vendas (abertura, AAAA-MM-DD). O teste de 7 dias não vale e nada é bloqueado até a data ser preenchida.'); } catch (e) { /* sem console */ } }
    return false;
  };
  P.inicioTeste = (s = st()) => {
    const d = s && s.createdAt ? new Date(s.createdAt) : null, montou = d && !isNaN(d) ? diaLocal(d) : PS.d.today(), ab = P.abertura();
    return ab && ab > montou ? ab : montou;
  };
  P.fimTeste = (s = st()) => PS.d.add(P.inicioTeste(s), DIAS_TESTE - 1); // o 7º dia, o último liberado
  P.faltam = (s = st(), hoje = PS.d.today()) => Math.max(0, Math.min(DIAS_TESTE, DIAS_TESTE - PS.d.diff(P.inicioTeste(s), hoje)));
  const valeOPrazo = () => !!st() && !P.isDemo() && P.vendasAbertas() && !P.assinante() && aberturaOk();
  P.emTeste = () => valeOPrazo() && P.faltam() > 0;
  P.soLeitura = () => valeOPrazo() && P.faltam() === 0;
  /* tudo liberado? (o nome ficou do antigo Pro: as telas usam para PDF, copiar e criar) */
  P.isPro = () => !P.soLeitura();
  /* sem trancar turma nem contar planos: as funções ficam para as telas e para o app do celular */
  P.turmaLiberada = () => true;
  P.atribLiberada = (atribId) => !!PS.atrib(atribId);
  P.liberado = () => !P.soLeitura();
  P.motivoBloqueio = () => (P.soLeitura() ? 'leitura' : null);
  P.registrarCriacao = () => {};

  const soEI = () => !!st() && st().turmas.length > 0 && st().turmas.every((t) => t.etapa === 'EI');
  const aulas = () => (soEI() ? 'propostas' : 'aulas');
  const precos = () => (CK.precoMensal ? `${esc(CK.precoMensal)}/mês${CK.precoAnual ? ` ou ${esc(CK.precoAnual)}/ano` : ''}` : '');
  const legalNoAr = () => !!(CFG.legal && CFG.legal.publicado);
  const fmt = (iso) => PS.d.fmt(iso);

  /* ---------- textos (linguagem do Growth 07 e do Jurídico 06, 1.2) ---------- */
  P.textos = {
    antes: () => `Você tem 7 dias corridos com tudo liberado, sem cartão. No fim, não cobramos nada automaticamente. Depois do 7º dia, você continua vendo o que criou, mas para criar e editar precisa assinar${precos() ? `: ${precos()}` : ''}.${legalNoAr() ? ' Ao começar, você aceita os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.' : ''}`,
    contador: (n) => `Teste: ${n === 1 ? 'último dia' : `faltam ${n} dias`}`,
    quaseFim: (n, fim) => `Seu teste termina ${n === 1 ? 'hoje' : `em ${fmt(fim)}`}. Nada será apagado. Para continuar criando e editando, assine.`,
    leitura: 'Só leitura: seu teste de 7 dias terminou. Nada foi apagado.',
    leituraDrawer: () => `Só leitura: para editar ${soEI() ? 'esta proposta' : 'este plano'}, assine.`,
    semPlanoLeitura: () => `${soEI() ? 'Esta proposta não tem plano salvo' : 'Esta aula não tem plano salvo'}. Com a assinatura, o rascunho do ProfSimple aparece aqui de novo.`,
  };
  const MOTIVOS = {
    leitura: ['Seu teste de 7 dias terminou', () => `Nada foi apagado. Você continua vendo o seu ano, o planejamento e ${soEI() ? 'as propostas que salvou' : 'os planos de aula que salvou'}, e pode exportar em PDF o que salvou. Para editar, criar ${aulas()} e usar os rascunhos do ProfSimple, assine. No Perfil, você pode baixar uma cópia dos seus dados ou apagar tudo${PS.cloud && PS.cloud.user ? ' e excluir a sua conta' : ''}.`],
    geral: ['Assine o ProfSimple', () => `Para ter o ano inteiro organizado, em todas as turmas.${P.emTeste() ? ` Você está no teste, com tudo liberado: ${P.faltam() === 1 ? 'hoje é o último dia' : `faltam ${P.faltam()} dias`}.` : ''}`],
    continuar: ['Continuar para o pagamento', () => 'Pronto, você entrou. Escolha o plano para ir ao pagamento.'],
  };
  /* a mesma lista do cartão de preço do site (Growth 08, versão a; "em cada aula": a regra tem exceção nos "Outros" sem conteúdo) */
  const BENEFICIOS = ['<b>Avaliar:</b> sugestão de avaliação em cada aula e, no Fundamental e no Médio, pergunta de saída', '<b>Planejar:</b> grade, calendário letivo e planejamento anual pela BNCC, em todas as turmas e redes', '<b>Criar as aulas:</b> rascunho do plano em cada aula, para você revisar', '<b>Chamada:</b> folha de chamada para imprimir, sem nomes de alunos, e diário do conteúdo dado', 'Planejamento e grade em PDF para a coordenação', 'Copiar planos entre turmas'];

  P.contatoHTML = () => {
    const c = CFG.contato || {}, out = [];
    if (c.whatsapp) out.push(`<a href="https://wa.me/${encodeURIComponent(String(c.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>`);
    if (c.email) out.push(`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
    return out.join(' ou ');
  };

  /* tela de assinar. No modo só leitura, qualquer motivo vira a tela do 8º dia (preço, renovação, cancelamento e garantia). */
  P.upsell = (motivo = 'geral') => {
    P.fechar();
    if (P.soLeitura() && motivo !== 'continuar') motivo = 'leitura';
    else if (!MOTIVOS[motivo]) motivo = 'geral';
    if (!P.isDemo()) window.PS_METRICAS && PS_METRICAS.track('upsell_' + motivo);
    const [t, d] = MOTIVOS[motivo];
    const box = document.createElement('div');
    box.className = 'pro-modal'; box.dataset.motivo = motivo;
    const aberto = checkoutAberto(), contato = P.contatoHTML();
    const botoes = aberto
      ? `${CK.anual ? `<button class="btn btn-giz" data-pro="anual">Assinar o anual · ${esc(CK.precoAnual || '')}/ano</button>` : ''}${CK.mensal ? `<button class="btn btn-primary" data-pro="mensal">Assinar o mensal · ${esc(CK.precoMensal || '')}/mês</button>` : ''}`
      : '';
    box.innerHTML = `<div class="overlay" data-pro="fechar"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="pro-t">
      <div class="modal-h"><h2 id="pro-t">${esc(t)}</h2><button class="icon-btn" data-pro="fechar" aria-label="Fechar">${PS.ICON.x}</button></div>
      <div class="modal-b">
        <p style="margin-top:0">${d()}</p>
        <div class="pro-box"><div class="pro-h"><b>ProfSimple</b>${precos() ? `<span>${precos()}</span>` : ''}</div>
          <ul>${BENEFICIOS.map((b) => `<li>${b}</li>`).join('')}</ul></div>
        ${aberto ? '' : `<div class="callout info" style="margin-top:12px"><span>ℹ️</span><span>A assinatura ainda não está aberta.${contato ? ` Quer avisar que tem interesse? Fale com a gente: ${contato}.` : ' Volte em breve.'}</span></div>`}
        ${aberto && PS.cloud && !PS.cloud.user ? '<p class="muted" style="font-size:13px;margin:12px 0 0">Para assinar, você entra com o seu e-mail primeiro: a assinatura fica ligada à sua conta e o seu ano letivo vai junto.</p>' : ''}
        <div class="pro-acts">${botoes}<button class="btn btn-ghost" data-pro="fechar">Agora não</button></div>
        ${aberto ? `<p class="muted" style="font-size:12.5px;margin:10px 0 0">A assinatura renova sozinha a cada mês ou a cada ano. Cancele quando quiser. 7 dias para pedir reembolso depois de assinar.${legalNoAr() ? '<br>Ao assinar, você aceita os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="reembolso.html" target="_blank" rel="noopener">Política de Cancelamento e Reembolso</a>.' : ''}</p>` : ''}
      </div></div>`;
    document.body.appendChild(box);
    setTimeout(() => box.querySelector('[data-pro="anual"],[data-pro="mensal"],[data-pro="fechar"].btn')?.focus(), 30);
  };
  P.fechar = () => document.querySelectorAll('.pro-modal').forEach((b) => b.remove());
  /* no 8º dia, a tela abre sozinha uma vez por sessão */
  P.avisoLeitura = () => { if (P.soLeitura() && !ss.get(VISTO) && !document.querySelector('.pro-modal')) { ss.set(VISTO, '1'); P.upsell('leitura'); } };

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
  P.retomar = () => { if (ss.get(INTENT) && PS.cloud && PS.cloud.user) { ss.set(INTENT, null); if (!P.assinante()) P.upsell('continuar'); } };

  /* volta do pagamento: #/assinatura (configurar como "página de obrigado" na plataforma) */
  P.renderRetorno = () => {
    const root = document.getElementById('root');
    const cloud = PS.cloud;
    const box = (body) => { root.innerHTML = `<div class="auth"><div class="auth-card"><a class="logo" href="index.html"><span>Prof<b>Simple</b></span></a>${body}</div></div>`; };
    if (!cloud.configured) { box('<h1>Assinatura</h1><p class="muted">As contas ainda não estão ligadas neste endereço.</p><a class="btn btn-primary" href="#/inicio">Ir para o app</a>'); return; }
    if (!cloud.user) { ss.set(INTENT, null); box('<h1>Quase lá</h1><p>Entre com <b>o mesmo e-mail que você usou no pagamento</b> para ligar a assinatura à sua conta.</p><a class="btn btn-primary" href="#/entrar">Entrar</a>'); return; }
    const tick = async (n) => {
      if (location.hash.replace(/^#\/?/, '') !== 'assinatura') return;
      await cloud.refreshPlan();
      if (cloud.isPro()) { window.PS_METRICAS && PS_METRICAS.track('pro_confirmado'); box(`<h1>Pronto! Sua assinatura está ativa 🎉</h1><p>Você já pode editar, criar ${aulas()} e exportar em PDF, em todas as turmas.</p><a class="btn btn-primary" href="#/inicio">Ir para o meu ano letivo</a>`); return; }
      if (n >= 30) {
        const contato = P.contatoHTML();
        box(`<h1>Ainda confirmando</h1><p>Ainda não recebemos a confirmação da plataforma de pagamento. Isso pode levar alguns minutos. Pode continuar usando o app: a assinatura liga sozinha quando a confirmação chegar.</p><p class="muted" style="font-size:13.5px">Pagou com outro e-mail? Entre com ele, ou ${contato ? `fale com a gente: ${contato}` : 'fale com a gente'}.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-pro="recheck">Verificar de novo</button><a class="btn btn-ghost" href="#/inicio">Ir para o app</a></div>`);
        return;
      }
      setTimeout(() => tick(n + 1), 4000);
    };
    box('<h1>Confirmando seu pagamento…</h1><p class="muted">Isso costuma levar poucos segundos. Não feche esta página.</p><div class="spin" aria-hidden="true"></div>');
    tick(0);
  };

  /* ---------- pedaços de tela ---------- */
  P.lockBadge = () => '<span class="badge b-pro" title="Só leitura">🔒</span>';
  /* contador discreto, aviso do fim e faixa do só leitura (nada com as vendas fechadas, na demonstração ou com assinatura) */
  P.barraHTML = () => {
    if (P.soLeitura()) return `<div class="teste-bar leitura" role="status"><span>🔒 ${P.textos.leitura}</span><button type="button" class="btn btn-primary btn-sm" data-pro="leitura">Assinar</button></div>`;
    if (!P.emTeste()) return '';
    const n = P.faltam();
    if (n <= 2) return `<div class="teste-bar fim" role="status"><span>⏳ ${P.textos.quaseFim(n, P.fimTeste())}</span><button type="button" class="btn btn-primary btn-sm" data-pro="geral">Assinar</button></div>`;
    return `<div class="teste-bar" role="status"><span class="muted">${P.textos.contador(n)}</span><button type="button" class="linkbtn" data-pro="geral">Assinar</button></div>`;
  };
  P.sideHTML = () => {
    if (P.isDemo() || !P.vendasAbertas()) return '';
    if (P.assinante()) return '<div class="plan-line"><span class="badge b-pro">Assinante</span></div>';
    if (P.soLeitura()) return '<div class="plan-line"><span class="muted">Só leitura</span> · <button type="button" class="linkbtn" data-pro="leitura">Assinar</button></div>';
    return `<div class="plan-line"><span class="muted">${P.textos.contador(P.faltam())}</span> · <button type="button" class="linkbtn" data-pro="geral">Assinar</button></div>`;
  };
  P.contadorHTML = () => '';
  P.cardHTML = () => {
    if (P.isDemo() || !P.vendasAbertas()) return '';
    if (P.assinante()) return '<div class="card card-pad mt"><h3>Sua assinatura está ativa</h3><p class="muted" style="font-size:14px;margin-bottom:0">Tudo liberado, em todas as turmas.</p></div>';
    const txt = P.soLeitura() ? `${P.textos.leitura} Para editar, criar ${aulas()} e usar os rascunhos do ProfSimple, assine.` : `${P.textos.contador(P.faltam())}, com tudo liberado, até ${PS.d.fmtY(P.fimTeste())}. Depois, você continua vendo o que montou; para editar e criar ${aulas()}, é só assinar.`;
    return `<div class="card card-pad mt"><div class="card-head"><div><h3>${P.soLeitura() ? 'Só leitura' : 'Teste de 7 dias'}</h3><div class="muted" style="font-size:13px">${txt}</div></div><button class="btn btn-giz btn-sm" data-pro="${P.soLeitura() ? 'leitura' : 'geral'}">Assinar</button></div></div>`;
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
})();
