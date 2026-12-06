/* ProfSimple · contas e nuvem (Supabase)
   - Login sem senha: código de 6 dígitos por e-mail (e link mágico, se aberto no mesmo navegador).
   - O app continua "local primeiro": tudo é salvo neste navegador na hora e enviado para a
     nuvem alguns segundos depois. Sem internet, nada se perde; sobe quando a conexão voltar.
   - Na primeira entrada, o que já estava neste navegador vai para a conta.
   - Duas cópias diferentes (dois aparelhos) → o professor escolhe qual manter.
   Sem configuração (assets/js/config.js vazio), nada disso liga e o app funciona como antes. */
'use strict';
(function () {
  const CFG = window.PS_CONFIG || {};
  const esc = PS.esc;
  const K = { meta: 'profsimple:sync', client: 'profsimple:client', backup: 'profsimple:backup', auth: 'profsimple:auth', localAt: 'profsimple:local-at', plan: 'profsimple:plan', legal: 'profsimple:legal', legalPend: 'profsimple:legal-pendente' };
  const LEGAL = Object.assign({ termos: '1.0', privacidade: '1.0' }, CFG.legal || {});
  const VENDOR = 'assets/vendor/supabase-js-2.120.0.min.js';

  const Cloud = PS.cloud = {
    configured: !!(CFG.supabaseUrl && CFG.supabaseAnonKey),
    sb: null, user: null, plan: { plan: 'free' }, status: 'off', syncedJson: null,
  };

  /* ---------- utilidades ---------- */
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* cheio ou bloqueado */ } };
  const readMeta = () => { try { return JSON.parse(lsGet(K.meta)) || {}; } catch { return {}; } };
  const writeMeta = (m) => lsSet(K.meta, JSON.stringify(m));
  const parse = (s) => { try { const v = JSON.parse(s); return v && v.profile ? v : null; } catch { return null; } };
  const hash = (s) => { // FNV-1a duplo: só para saber se a cópia local mudou desde a última sincronização
    let a = 0x811c9dc5, b = 0x1b873593;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822507); }
    return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${s.length.toString(36)}`;
  };
  const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));
  const clientId = () => {
    let c = lsGet(K.client);
    if (!c) { c = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : PS.uid() + PS.uid() + PS.uid(); lsSet(K.client, c); }
    return c;
  };
  const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tempo esgotado')), ms))]);
  const loadScript = (src) => new Promise((ok, no) => {
    if (window.supabase && window.supabase.createClient) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src)); document.head.appendChild(s);
  });
  const fmtWhen = (iso) => { try { const d = new Date(iso); return `${PS.pad(d.getDate())}/${PS.pad(d.getMonth() + 1)} às ${PS.pad(d.getHours())}:${PS.pad(d.getMinutes())}`; } catch { return ''; } };
  const onShell = () => !!document.querySelector('.shell');

  /* ---------- status (atualiza só os selos, sem redesenhar a tela) ---------- */
  const LABEL = {
    off: '', local: 'Só neste navegador', pending: 'Salvando…', saving: 'Salvando…', saved: 'Salvo na nuvem',
    offline: 'Sem internet · salvo neste aparelho', error: 'Não salvou na nuvem · tentar de novo', conflict: 'Escolha qual versão manter',
  };
  function setStatus(s) {
    Cloud.status = s;
    document.querySelectorAll('[data-sync]').forEach((el) => { el.className = `sync sync-${s}`; el.textContent = LABEL[s] || ''; el.title = s === 'error' ? 'Clique para tentar de novo' : ''; });
  }
  Cloud.statusHTML = () => `<button type="button" class="sync sync-${Cloud.status}" data-sync data-cloud="sync-now">${LABEL[Cloud.status] || ''}</button>`;

  /* ---------- inicialização (nunca trava o app) ---------- */
  Cloud.init = async () => {
    if (!Cloud.configured) { Cloud.status = 'off'; return; }
    const hadCode = new URLSearchParams(location.search).has('code');
    const linkErr = /error_code=|error=|error_description=/.test(location.hash + location.search); // link vencido/usado
    try {
      await timeout(loadScript(CFG.supabaseJs || VENDOR), 10000);
      Cloud.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { flowType: 'pkce', storageKey: K.auth, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      const { data } = await timeout(Cloud.sb.auth.getSession(), 10000);
      Cloud.user = (data && data.session && data.session.user) || null;
      if (hadCode || linkErr) history.replaceState(null, '', location.pathname + (linkErr ? '#/entrar' : (location.hash || '')));
      if ((hadCode && !Cloud.user) || linkErr) {
        Cloud.loginMsg = 'Esse link não funcionou neste navegador: ele só vale no mesmo navegador em que você pediu, e por 1 hora. Peça um código novo abaixo e digite os números aqui, sem tocar no link.';
        if (!location.hash.startsWith('#/entrar')) history.replaceState(null, '', location.pathname + '#/entrar');
      }
      Cloud.sb.auth.onAuthStateChange((ev, session) => { setTimeout(() => onAuth(ev, session), 0); });
      if (Cloud.user && hadCode) window.PS_METRICAS && PS_METRICAS.track('login'); // entrou pelo link do e-mail
      if (Cloud.user) {
        setStatus('saving');
        await timeout(afterSignIn(Cloud.user, 'boot'), 10000).catch((e) => { console.warn('[nuvem]', e); setStatus(navigator.onLine === false ? 'offline' : 'error'); scheduleRetry(); });
      } else setStatus('local');
    } catch (e) {
      console.warn('[nuvem] desligada nesta visita:', e);
      setStatus(Cloud.user ? 'offline' : 'local');
    }
  };

  async function onAuth(ev, session) {
    if (ev === 'SIGNED_OUT') {
      if (!Cloud.user) return; // saída pedida pelo professor já tratada em signOut()
      Cloud.user = null; Cloud.syncedJson = null; setStatus('local'); // sessão venceu: os dados ficam neste aparelho
      if (onShell()) PS.render();
      return;
    }
    if (session && session.user) {
      if (Cloud.user && Cloud.user.id === session.user.id) { Cloud.user = session.user; return; } // renovação de token
      await afterSignIn(session.user, 'event').catch((e) => { console.warn('[nuvem]', e); setStatus('error'); });
      goHome();
    }
  }

  let signing = null;
  function afterSignIn(user, why) {
    if (signing && signing.uid === user.id) return signing.p;
    Cloud.user = user;
    const cached = cachedPlan(user.id); if (cached) Cloud.plan = cached; // Pro continua liberado sem internet
    const p = (async () => {
      await reconcile(why);
      await loadPlan();
      await syncLegal(user, why).catch((e) => console.warn('[aceite]', e)); // nunca trava a entrada
      logAccess(user, why);
    })().finally(() => { signing = null; });
    signing = { uid: user.id, p };
    return p;
  }

  /* Registro de acesso (Marco Civil, art. 15). Desligado em config.js (registroAcesso: false) e no servidor.
     Ligado: grava entrada pelo código ou pelo link; app aberto com a sessão salva, no máximo 1 vez a cada 6 horas. */
  function logAccess(user, why) {
    if (!CFG.registroAcesso || !Cloud.sb) return;
    const source = why === 'login' ? 'login' : why === 'event' ? 'link' : 'sessao';
    const k = 'profsimple:acesso', last = Number(lsGet(k)) || 0;
    if (source === 'sessao' && Date.now() - last < 6 * 36e5) return;
    Cloud.sb.rpc('log_access', { p_source: source }).then(({ error }) => { if (!error) lsSet(k, String(Date.now())); }, () => {});
  }

  async function loadPlan() {
    try {
      const { data, error } = await Cloud.sb.rpc('my_entitlement').single();
      if (!error && data && Cloud.user) {
        const was = Cloud.isPro();
        Cloud.plan = data;
        lsSet(K.plan, data.plan === 'pro' ? JSON.stringify({ uid: Cloud.user.id, plan: data }) : null);
        if (was !== Cloud.isPro() && onShell()) PS.render(); // assinou, venceu ou foi reembolsado
      }
    } catch (e) { /* mantém o último plano conhecido */ }
  }
  /* último Pro conhecido deste usuário, enquanto não vence (com os 3 dias de tolerância do servidor) */
  function cachedPlan(uid) {
    try {
      const c = JSON.parse(lsGet(K.plan));
      if (!c || c.uid !== uid || !c.plan || c.plan.plan !== 'pro') return null;
      const until = Date.parse(c.plan.access_until);
      return until && until + 3 * 864e5 > Date.now() ? c.plan : null;
    } catch { return null; }
  }
  /* ---------- aceite dos Termos e da Política (versão + data, gravados na conta) ----------
     A frase "Ao entrar, você aceita…" aparece na tela de entrar. Quando o código é pedido, guardamos
     neste navegador qual versão estava na tela; ao entrar (pelo código ou pelo link), o aceite vai
     para a conta com a hora do servidor. Versão nova em config.js → aviso no Início. */
  const legalOk = (uid) => { try { const c = JSON.parse(lsGet(K.legal)); return !!c && c.uid === uid && c.termos === LEGAL.termos && c.privacidade === LEGAL.privacidade; } catch { return false; } };
  const legalSaved = (uid) => { lsSet(K.legal, JSON.stringify({ uid, termos: LEGAL.termos, privacidade: LEGAL.privacidade })); Cloud.legalPending = false; };
  async function acceptLegal(source) {
    const { data, error } = await Cloud.sb.rpc('accept_legal', { p_termos: LEGAL.termos, p_privacidade: LEGAL.privacidade, p_source: source });
    if (error || !Array.isArray(data) || data.length !== 2) throw error || new Error('aceite não gravado');
    legalSaved(Cloud.user.id); lsSet(K.legalPend, null);
  }
  async function syncLegal(user, why) {
    if (!Cloud.sb || legalOk(user.id)) return;
    let pend = null; try { pend = JSON.parse(lsGet(K.legalPend)); } catch { /* nada pendente */ }
    const viuAgora = pend && pend.email === String(user.email || '').toLowerCase() && pend.termos === LEGAL.termos
      && pend.privacidade === LEGAL.privacidade && Date.now() - pend.at < 3 * 36e5; // pediu o código há pouco, com a frase na tela
    if (viuAgora) return acceptLegal(why === 'login' ? 'login' : 'link');
    const { data, error } = await Cloud.sb.rpc('my_legal');
    if (error || !Array.isArray(data)) return; // sem conexão: confere na próxima visita
    const v = Object.fromEntries(data.map((r) => [r.doc, r.version]));
    if (v.termos === LEGAL.termos && v.privacidade === LEGAL.privacidade) { legalSaved(user.id); return; }
    Cloud.legalPending = true;
    if (onShell()) PS.render();
  }
  const legalLinks = () => '<a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>';

  Cloud.isPro = () => Cloud.plan && Cloud.plan.plan === 'pro';
  Cloud.refreshPlan = async () => { if (Cloud.user) { await loadPlan(); if (onShell()) PS.render(); } return Cloud.plan; };

  /* ---------- sincronização ---------- */
  async function reconcile(why) {
    const uid = Cloud.user.id, meta = readMeta();
    const { data: remote, error } = await Cloud.sb.from('teacher_state').select('state, rev, updated_at').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    if (remote && PS.docNovo(remote.state)) { Cloud.versaoNova = true; PS.renderVersaoNova(); return; } // versão mais nova na conta: não baixa nem envia
    let localJson = lsGet(PS.KEY), local = parse(localJson);
    if (local && local.profile.demo) { local = null; localJson = null; } // demonstração antiga não vai para a conta
    if (local && meta.uid && meta.uid !== uid) { lsSet(PS.KEY, null); lsSet(K.backup, null); local = null; localJson = null; } // cópia de outra conta
    const anon = !!local && !meta.uid;
    const dirty = !!local && (anon || hash(localJson) !== meta.hash);

    if (!remote) {
      if (local) return push({ toast: anon ? 'Pronto! O que estava neste navegador agora está salvo na sua conta.' : null });
      writeMeta({ uid, rev: null, hash: null }); setStatus('saved'); return;
    }
    if (!local) return adopt(remote, why === 'boot' ? null : 'Seus dados da conta foram carregados.');
    if (!dirty) {
      if (remote.rev !== meta.rev) return adopt(remote, why === 'focus' ? 'Atualizado com o que você fez em outro aparelho.' : null);
      Cloud.syncedJson = localJson; setStatus('saved'); return;
    }
    if (!anon && remote.rev === meta.rev) return push({});
    if (canon(remote.state) === canon(local)) { // mesmo conteúdo, só ligar
      writeMeta({ uid, rev: remote.rev, hash: hash(localJson) }); Cloud.syncedJson = localJson; setStatus('saved'); return;
    }
    return askConflict(local, localJson, remote);
  }

  function adopt(remote, msg) {
    const json = JSON.stringify(remote.state);
    lsSet(PS.KEY, json);
    writeMeta({ uid: Cloud.user.id, rev: remote.rev, hash: hash(json) });
    Cloud.syncedJson = json;
    if (!PS.isDemo()) PS.load();
    setStatus('saved');
    if (msg) PS.toast(msg);
  }

  let pushing = false, again = false, pushT = null, retryT = null, retryN = 0;
  function schedulePush(ms) { clearTimeout(pushT); pushT = setTimeout(push, ms); }
  function scheduleRetry() {
    clearTimeout(retryT);
    const wait = [5, 15, 30, 60, 120][Math.min(retryN++, 4)] * 1000;
    retryT = setTimeout(() => { if (Cloud.user && lsGet(PS.KEY) !== Cloud.syncedJson) push(); }, wait);
  }

  async function push(opts = {}) {
    if (!Cloud.user || !Cloud.sb || Cloud.status === 'conflict' || Cloud.versaoNova || PS.versaoNova) return;
    if (pushing) { again = true; return; }
    const json = lsGet(PS.KEY), state = parse(json);
    if (!state || state.profile.demo) return;
    const uid = Cloud.user.id, meta = readMeta();
    if (json === Cloud.syncedJson && meta.uid === uid && meta.rev != null) { setStatus('saved'); return; }
    pushing = true; setStatus('saving');
    try {
      const insert = meta.uid !== uid || meta.rev == null;
      const q = insert
        ? Cloud.sb.from('teacher_state').insert({ user_id: uid, state, client_id: clientId() }).select('rev').single()
        : Cloud.sb.from('teacher_state').update({ state, client_id: clientId() }).eq('user_id', uid).eq('rev', meta.rev).select('rev').maybeSingle();
      const { data, error } = await q;
      if (error && error.code !== '23505') throw error;
      if (error || !data) { pushing = false; await reconcile('conflict'); return; } // outro aparelho gravou antes
      writeMeta({ uid, rev: data.rev, hash: hash(json) });
      Cloud.syncedJson = json; retryN = 0;
      setStatus(lsGet(PS.KEY) === json ? 'saved' : 'pending');
      if (opts.toast) PS.toast(opts.toast);
    } catch (e) {
      console.warn('[nuvem] não salvou:', e && (e.message || e));
      setStatus(navigator.onLine === false ? 'offline' : 'error');
      scheduleRetry();
    } finally {
      pushing = false;
      if (again) { again = false; schedulePush(300); }
    }
  }
  Cloud.push = push;

  let lastLocal = null;
  PS.onSaved = (json) => {
    if (!Cloud.configured) return;
    if (lastLocal === null) lastLocal = json;
    else if (json !== lastLocal) { lastLocal = json; lsSet(K.localAt, String(Date.now())); } // quando mudou neste aparelho
    if (!Cloud.user || Cloud.status === 'conflict' || json === Cloud.syncedJson) return;
    setStatus('pending'); schedulePush(1500);
  };

  async function checkRemote() {
    if (!Cloud.user || PS.isDemo() || pushing || Cloud.status === 'conflict') return;
    if (Date.now() - (Cloud.lastCheck || 0) < 20000) return;
    Cloud.lastCheck = Date.now();
    try {
      const { data, error } = await Cloud.sb.from('teacher_state').select('rev').eq('user_id', Cloud.user.id).maybeSingle();
      if (error) return;
      const meta = readMeta();
      if (data && data.rev !== meta.rev) {
        await reconcile('focus');
        if (onShell() && !document.querySelector('.drawer textarea:focus, .drawer input:focus')) PS.render();
      }
      loadPlan();
    } catch (e) { /* tenta na próxima */ }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkRemote();
    else if (Cloud.user && lsGet(PS.KEY) !== Cloud.syncedJson) push();
  });
  window.addEventListener('online', () => { if (Cloud.user) { retryN = 0; push(); } });
  window.addEventListener('offline', () => { if (Cloud.user) setStatus('offline'); });
  window.addEventListener('storage', (e) => { // outra aba do mesmo navegador salvou
    if (PS.isDemo()) return;
    if (e.key === K.meta && Cloud.user) {
      const m = readMeta(), j = lsGet(PS.KEY);
      if (j && m.hash === hash(j)) { Cloud.syncedJson = j; setStatus('saved'); }
    }
    if (e.key === PS.KEY && onShell() && !document.querySelector('.drawer textarea:focus, .drawer input:focus')) { PS.load(); if (PS.state) PS.render(); }
  });

  /* ---------- conflito: duas versões diferentes ---------- */
  function summary(st) {
    const n = Object.values(st.aulas || {}).filter((a) => a && a.status && a.status !== 'none').length;
    const ev = (st.cal && st.cal.eventos ? st.cal.eventos.length : 0);
    return `${st.turmas ? st.turmas.length : 0} turma(s) · ${n} plano(s) de aula · ${ev} evento(s) no calendário · ano letivo ${String((st.profile && st.profile.inicio) || '').slice(0, 4)}`;
  }
  function askConflict(local, localJson, remote) {
    setStatus('conflict');
    return new Promise((done) => {
      const box = document.createElement('div');
      box.className = 'cloud-conflict';
      box.innerHTML = `<div class="overlay"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="cc-t">
        <div class="modal-h"><h2 id="cc-t">Qual versão você quer manter?</h2></div>
        <div class="modal-b" style="display:flex;flex-direction:column;gap:10px">
          <p class="muted" style="margin:0 0 4px">Seus dados neste aparelho estão diferentes dos que estão na sua conta. A versão que você não escolher será substituída.</p>
          <button class="opt" data-pick="remote"><span class="box"></span><span><div class="opt-t">A da sua conta (nuvem)</div><div class="opt-d">Prof. ${esc(remote.state.profile && remote.state.profile.nome)} · ${esc(summary(remote.state))} · salva em ${esc(fmtWhen(remote.updated_at))}</div></span></button>
          <button class="opt" data-pick="local"><span class="box"></span><span><div class="opt-t">A deste aparelho</div><div class="opt-d">Prof. ${esc(local.profile.nome)} · ${esc(summary(local))}${lsGet(K.localAt) ? ` · mudada em ${esc(fmtWhen(Number(lsGet(K.localAt))))}` : ''}</div></span></button>
        </div></div>`;
      document.body.appendChild(box);
      box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-pick]'); if (!b) return;
        box.remove();
        const uid = Cloud.user.id;
        if (b.dataset.pick === 'remote') {
          lsSet(K.backup, localJson); // guarda a cópia descartada só neste aparelho, para o suporte
          adopt(remote, 'Pronto: ficou a versão da sua conta.');
        } else {
          lsSet(K.backup, JSON.stringify(remote.state));
          writeMeta({ uid, rev: remote.rev, hash: null });
          Cloud.syncedJson = null; setStatus('pending');
          await push({ toast: 'Pronto: a versão deste aparelho foi salva na sua conta.' });
        }
        done();
        if (onShell()) { PS.load(); PS.render(); }
      });
    });
  }

  /* ---------- sair e excluir conta ---------- */
  function clearLocal() {
    lsSet(PS.KEY, null); lsSet(K.meta, null); lsSet(K.backup, null); lsSet(K.localAt, null); lsSet(K.plan, null); lsSet(K.legal, null); lsSet(K.legalPend, null); lsSet('profsimple:acesso', null);
    Cloud.syncedJson = null; Cloud.plan = { plan: 'free' }; Cloud.legalPending = false; lastLocal = null;
    PS.state = null; PS._cache = null;
  }
  Cloud.signOut = async () => {
    if (!Cloud.user) return;
    if (lsGet(PS.KEY) && lsGet(PS.KEY) !== Cloud.syncedJson) { setStatus('saving'); await timeout(push(), 8000).catch(() => {}); }
    if (lsGet(PS.KEY) && lsGet(PS.KEY) !== Cloud.syncedJson
      && !confirm('Algumas mudanças ainda não chegaram à nuvem (sem internet?). Se sair agora, elas se perdem neste aparelho. Sair mesmo assim?')) { setStatus('error'); return; }
    Cloud.user = null; // antes do signOut, para o evento SIGNED_OUT não tratar como sessão vencida
    try { await timeout(Cloud.sb.auth.signOut({ scope: 'local' }), 5000); } catch (e) { /* sai localmente mesmo assim */ }
    clearLocal(); setStatus('local');
    location.hash = '#/entrar'; PS.route();
    PS.toast('Você saiu. Seus dados continuam salvos na sua conta.');
  };
  Cloud.deleteAccount = async () => {
    if (!Cloud.user) return;
    if (!confirm('Excluir sua conta e todos os seus dados do ProfSimple, neste aparelho e na nuvem? Isso não pode ser desfeito.')) return;
    const typed = prompt('Para confirmar, digite EXCLUIR');
    if ((typed || '').trim().toUpperCase() !== 'EXCLUIR') { PS.toast('Exclusão cancelada.'); return; }
    const { error } = await Cloud.sb.rpc('delete_my_account');
    if (error) { PS.toast('Não foi possível excluir agora. Tente de novo ou fale com o suporte.'); return; }
    Cloud.user = null;
    try { await Cloud.sb.auth.signOut({ scope: 'local' }); } catch (e) { /* já excluída */ }
    clearLocal(); setStatus('local');
    location.hash = '#/comecar'; PS.route();
    PS.toast('Conta excluída. Seus dados foram apagados.');
  };

  /* ---------- tela "Entrar" ---------- */
  const L = { step: 'email', email: '', busy: false, err: '', cooldownUntil: 0 };
  function goHome() {
    if (!location.hash.startsWith('#/entrar')) { if (onShell()) PS.render(); if (PS.plano) PS.plano.retomar(); return; }
    location.hash = PS.load() ? '#/inicio' : '#/comecar';
    PS.route();
    if (PS.plano) PS.plano.retomar(); // veio do "Assinar": continua para o pagamento
  }
  Cloud.renderLogin = () => {
    const root = document.getElementById('root');
    if (!Cloud.configured || !Cloud.sb) { // sem nuvem: "Entrar" abre o app, como antes
      history.replaceState(null, '', '#/inicio'); PS.route();
      if (Cloud.configured) PS.toast('Não foi possível conectar à sua conta agora. Seus dados seguem neste navegador.');
      return;
    }
    if (Cloud.user) { goHome(); return; }
    if (Cloud.loginMsg) { L.err = Cloud.loginMsg; Cloud.loginMsg = ''; if (L.email) L.step = 'code'; }
    const hasLocal = !!parse(lsGet(PS.KEY));
    const wait = Math.max(0, Math.ceil((L.cooldownUntil - Date.now()) / 1000));
    const body = L.step === 'email'
      ? `<h1>Entrar no ProfSimple</h1>
        <p class="muted">Digite seu e-mail. Mandamos um código de acesso: sem senha para lembrar.${hasLocal ? ' O que você já fez neste navegador vai junto para a sua conta.' : ''}</p>
        ${PS.plano && PS.plano.querPro() ? '<div class="callout info"><span>⭐</span><span>Entre para assinar: a assinatura fica ligada ao seu e-mail. Depois de entrar, você segue para o pagamento.</span></div>' : ''}
        <form data-auth="send" novalidate>
          <div class="field"><label for="auth-email">Seu e-mail</label>
          <input id="auth-email" class="input input-xl" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="voce@exemplo.com" value="${esc(L.email)}" required></div>
          ${L.err ? `<div class="callout" role="alert"><span>⚠️</span><span>${esc(L.err)}</span></div>` : ''}
          <button class="btn btn-primary btn-lg auth-full" ${L.busy ? 'disabled' : ''}>${L.busy ? 'Enviando…' : 'Enviar código'}</button>
          <p class="muted auth-small auth-legal">Ao entrar, você aceita os ${legalLinks()}.</p>
        </form>
        <p class="auth-alt"><a href="#/inicio" data-cloud="skip-login">Continuar sem conta</a> <span class="muted">· os dados ficam só neste navegador</span></p>`
      : `<h1>Confira seu e-mail</h1>
        <p class="muted">Mandamos um código para <b>${esc(L.email)}</b>. Ele vale por 1 hora.</p>
        <form data-auth="verify" novalidate>
          <div class="field"><label for="auth-code">Código</label>
          <input id="auth-code" class="input input-xl auth-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" placeholder="••••••" required></div>
          ${L.err ? `<div class="callout" role="alert"><span>⚠️</span><span>${esc(L.err)}</span></div>` : ''}
          <button class="btn btn-primary btn-lg auth-full" ${L.busy ? 'disabled' : ''}>${L.busy ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <p class="muted auth-small">Também dá para tocar no link do e-mail, se ele abrir neste mesmo navegador. Não chegou? Olhe o spam e a aba Promoções.</p>
        <p class="auth-alt"><button type="button" class="linkbtn" data-auth="resend" ${wait ? 'disabled' : ''}>${wait ? `Reenviar código em ${wait}s` : 'Reenviar código'}</button> · <button type="button" class="linkbtn" data-auth="change">Trocar e-mail</button></p>`;
    root.innerHTML = `<div class="auth"><div class="auth-card card">${brand()}${body}</div></div>`;
    if (window.Owl) Owl.autoMount(root);
    const f = root.querySelector(L.step === 'email' ? '#auth-email' : '#auth-code'); if (f) f.focus();
    clearInterval(L.t);
    if (wait) { // atualiza só o botão de reenviar; redesenhar a tela apagaria o código digitado
      L.t = setInterval(() => {
        const b = document.querySelector('[data-auth="resend"]');
        const s = Math.max(0, Math.ceil((L.cooldownUntil - Date.now()) / 1000));
        if (!b) { clearInterval(L.t); return; }
        b.disabled = s > 0; b.textContent = s > 0 ? `Reenviar código em ${s}s` : 'Reenviar código';
        if (!s) clearInterval(L.t);
      }, 1000);
    }
  };
  const brand = () => `<a class="logo auth-logo" href="index.html"><span class="logo-owl" data-owl aria-hidden="true"></span><span>Prof<b>Simple</b></span></a>`;

  const friendly = (error) => {
    const code = (error && (error.code || error.error_code)) || '', status = error && error.status, msg = String((error && error.message) || '');
    if (code === 'over_email_send_rate_limit' || status === 429) return 'Muitos pedidos seguidos. Espere um minuto e peça outro código.';
    if (code === 'otp_expired' || /expired|invalid/i.test(msg)) return 'Código errado ou vencido. Confira os números ou peça outro.';
    if (code === 'validation_failed' || /email/i.test(msg) && status === 400) return 'Esse e-mail não parece certo. Confira e tente de novo.';
    if (/fetch|network|Failed/i.test(msg) || navigator.onLine === false) return 'Sem conexão com a internet. Tente de novo em instantes.';
    return 'Não deu certo agora. Tente de novo em instantes.';
  };
  async function sendCode(email) {
    L.busy = true; L.err = ''; Cloud.renderLogin();
    const { error } = await Cloud.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
    L.busy = false;
    if (error) { L.err = friendly(error); Cloud.renderLogin(); return false; }
    lsSet(K.legalPend, JSON.stringify({ email, termos: LEGAL.termos, privacidade: LEGAL.privacidade, at: Date.now() })); // a frase do aceite estava na tela
    L.email = email; L.step = 'code'; L.cooldownUntil = Date.now() + 60000; Cloud.renderLogin();
    return true;
  }

  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-auth]'); if (!f) return;
    e.preventDefault();
    if (L.busy) return;
    if (f.dataset.auth === 'send') {
      const email = f.querySelector('#auth-email').value.trim().toLowerCase();
      L.email = email;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { L.err = 'Esse e-mail não parece certo. Confira e tente de novo.'; Cloud.renderLogin(); return; }
      await sendCode(email);
    } else if (f.dataset.auth === 'verify') {
      const token = f.querySelector('#auth-code').value.replace(/\D/g, '');
      if (token.length < 6) { L.err = 'Digite o código completo que chegou no e-mail.'; Cloud.renderLogin(); return; }
      L.busy = true; L.err = ''; Cloud.renderLogin();
      const { data, error } = await Cloud.sb.auth.verifyOtp({ email: L.email, token, type: 'email' });
      L.busy = false;
      if (error || !data || !data.user) { L.err = friendly(error); Cloud.renderLogin(); return; }
      L.step = 'email'; L.err = '';
      window.PS_METRICAS && PS_METRICAS.track('login');
      try { await afterSignIn(data.user, 'login'); } catch (err) { console.warn('[nuvem]', err); setStatus('error'); }
      goHome();
      PS.toast(`Você entrou como ${data.user.email}.`);
    }
  });
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-auth],[data-cloud]'); if (!a || a.tagName === 'FORM') return;
    const act = a.dataset.auth || a.dataset.cloud;
    if (act === 'resend') { e.preventDefault(); if (Date.now() >= L.cooldownUntil) await sendCode(L.email); }
    else if (act === 'change') { e.preventDefault(); L.step = 'email'; L.err = ''; Cloud.renderLogin(); }
    else if (act === 'logout') { e.preventDefault(); Cloud.signOut(); }
    else if (act === 'delete-account') { e.preventDefault(); Cloud.deleteAccount(); }
    else if (act === 'sync-now') { e.preventDefault(); if (Cloud.user && Cloud.status === 'error') { retryN = 0; push(); } else if (!Cloud.user && Cloud.configured && !PS.isDemo()) { location.hash = '#/entrar'; } }
    else if (act === 'accept-legal') {
      e.preventDefault(); a.disabled = true;
      try { await acceptLegal('aviso'); PS.render(); PS.toast('Pronto. Obrigado!'); }
      catch (err) { console.warn('[aceite]', err); a.disabled = false; PS.toast('Não deu para registrar agora. Confira a internet e tente de novo.'); }
    }
    else if (act === 'exit-demo') { e.preventDefault(); PS.setDemo(false); PS.ui.drawer = null; PS.ui.modal = null; location.hash = '#/inicio'; PS.route(); }
  });

  /* ---------- pedaços de tela usados pelo app ---------- */
  Cloud.sideHTML = () => {
    if (PS.isDemo()) return `<div style="margin-top:8px"><span class="demo-pill">Modo demonstração</span></div><button type="button" class="linkbtn acct-link" data-cloud="exit-demo">Sair da demonstração</button>`;
    if (!Cloud.configured) return '';
    if (Cloud.user) return `<div class="acct">${Cloud.statusHTML()}<div class="acct-mail" title="${esc(Cloud.user.email)}">${esc(Cloud.user.email)}</div></div>`;
    return `<div class="acct"><a class="btn btn-primary btn-sm auth-full" href="#/entrar">Entrar e salvar na nuvem</a><div class="muted acct-note">Hoje seus dados estão só neste navegador.</div></div>`;
  };
  Cloud.mobileHTML = () => {
    if (PS.isDemo() || !Cloud.configured) return ''; // na demo, a faixa do topo já explica
    if (Cloud.user) return `<div class="m-acct">${Cloud.statusHTML()}</div>`;
    return `<div class="m-acct"><span class="muted">Só neste navegador</span><a class="btn btn-primary btn-xs" href="#/entrar">Entrar</a></div>`;
  };
  Cloud.bannerHTML = () => {
    if (!PS.isDemo() && Cloud.user && Cloud.legalPending) return `<div class="callout info cloud-nudge" role="status"><span>📄</span><span><b>Atualizamos os Termos de Uso e a Política de Privacidade.</b> Leia os ${legalLinks()}. Confirme que você aceita a nova versão. <button type="button" class="btn btn-primary btn-xs" data-cloud="accept-legal">Li e aceito</button></span></div>`;
    if (PS.isDemo() || !Cloud.configured || Cloud.user) return '';
    return `<div class="callout info cloud-nudge"><span>☁️</span><span><b>Seus dados estão só neste navegador.</b> Crie sua conta para não perder nada e abrir no celular ou em outro computador. <a href="#/entrar"><b>Criar conta</b></a></span></div>`;
  };
  Cloud.dataCardHTML = () => {
    if (!Cloud.configured || PS.isDemo()) return null;
    if (!Cloud.user) return `<p class="muted" style="font-size:14px">Seus dados estão salvos só neste navegador. Crie uma conta para guardar na nuvem e abrir em outros aparelhos. Nenhum dado de aluno é coletado.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary btn-sm" href="#/entrar">Entrar ou criar conta</a><button class="btn btn-ghost btn-sm" data-act="export-json">Baixar uma cópia dos meus dados</button><button class="btn btn-ghost btn-sm" data-restore>Restaurar de um arquivo</button><button class="btn btn-ghost btn-sm" data-act="reset" style="color:var(--coral)">Apagar tudo e recomeçar</button></div>`;
    const pro = Cloud.isPro(), until = Cloud.plan.access_until ? PS.d.fmtY(String(Cloud.plan.access_until).slice(0, 10)) : '';
    const portal = pro && Cloud.plan.provider === 'stripe' && PS.plano && PS.plano.urlPortal ? PS.plano.urlPortal() : null;
    return `<table class="tbl" style="margin-bottom:12px"><tbody>
        <tr><td class="muted">Conta</td><td><b>${esc(Cloud.user.email)}</b></td></tr>
        <tr><td class="muted">Assinatura</td><td>${pro ? `<b>Ativa</b>${until ? ` <span class="muted">· até ${until}${Cloud.plan.status === 'canceled' ? ' (cancelada)' : ''}</span>` : ''}` : PS.plano && PS.plano.soLeitura() ? 'Só leitura (o teste de 7 dias terminou)' : PS.plano && PS.plano.emTeste() ? PS.plano.textos.contador(PS.plano.faltam()) : 'Sem assinatura'}</td></tr>
        <tr><td class="muted">Salvamento</td><td>${Cloud.statusHTML()}</td></tr></tbody></table>
      <p class="muted" style="font-size:13.5px;margin-top:0">Seus dados ficam na sua conta e neste aparelho. Nenhum dado de aluno é coletado.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${portal ? `<a class="btn btn-ghost btn-sm" href="${esc(portal)}" target="_blank" rel="noopener" data-portal>Gerenciar assinatura</a>` : ''}<button class="btn btn-ghost btn-sm" data-act="export-json">Baixar uma cópia dos meus dados</button><button class="btn btn-ghost btn-sm" data-restore>Restaurar de um arquivo</button><button class="btn btn-ghost btn-sm" data-cloud="logout">Sair da conta</button><button class="btn btn-ghost btn-sm" data-cloud="delete-account" style="color:var(--coral)">Excluir minha conta</button></div>`;
  };
})();
