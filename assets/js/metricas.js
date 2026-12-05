/* ProfSimple · métricas de uso sem cookies (site e app)
   Conta eventos por dia no próprio banco (função public.track, migração 20261204010000_metricas.sql).
   Não grava cookie, não guarda nada no navegador, não manda e-mail, id de conta nem IP para a tabela.
   Desliga sozinho: sem Supabase configurado, em localhost (exceto no simulador) e quando o navegador
   pede para não ser rastreado (Global Privacy Control ou Do Not Track). */
'use strict';
(function () {
  const CFG = window.PS_CONFIG || {};
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const mock = /127\.0\.0\.1:54321/.test(CFG.supabaseUrl || '');
  const optOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  const on = !!(CFG.supabaseUrl && CFG.supabaseAnonKey) && (!local || mock) && !optOut;
  const sent = new Set(); // não conta o mesmo evento duas vezes na mesma página aberta

  window.PS_METRICAS = {
    on,
    track(event, source) {
      if (!on || sent.has(event)) return;
      sent.add(event);
      try {
        fetch(`${CFG.supabaseUrl}/rest/v1/rpc/track`, {
          method: 'POST',
          keepalive: true, // chega mesmo se a página trocar logo depois (ex.: clique em link)
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseAnonKey, Authorization: `Bearer ${CFG.supabaseAnonKey}` },
          body: JSON.stringify({ p_event: event, p_source: source || '' }),
        }).catch(() => {});
      } catch (e) { /* métrica nunca atrapalha o uso */ }
    },
  };
})();
