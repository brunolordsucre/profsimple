/* ProfSimple · configuração pública do app
   Preencha com os dados do projeto Supabase (Dashboard > Project Settings > API):
   - supabaseUrl: URL do projeto, ex.: https://abcdefgh.supabase.co
   - supabaseAnonKey: a chave "anon" ou "publishable". Ela é PÚBLICA por design:
     vai para o navegador de todo visitante e o acesso é limitado pelas regras (RLS) do banco.
   NUNCA coloque aqui a chave "service_role" ou "secret".
   Vazio = o app funciona só neste navegador, como antes. */
window.PS_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',

  /* Assinatura do Pro, pelo Stripe (decisão do Bruno em 04/12/2026). Passo a passo: launch/engenharia/06.
     mensal / anual: o link de pagamento de cada plano, copiado do Stripe, com isto no fim:
       ?locked_prefilled_email={email}&client_reference_id={uid}
     O app troca {email} e {uid} pelo e-mail e pelo id da conta de quem está assinando: o e-mail fica fixo na
     página de pagamento e o id liga a compra à conta (o aviso de pagamento também liga pelo e-mail).
     No link de pagamento, depois do pagamento, redirecionar para https://<domínio>/app.html?assinatura=1
     portal: o link do portal do cliente do Stripe, com ?prefilled_email={email} no fim. Aparece em Perfil para
       quem assina pelo Stripe gerenciar o cartão ou cancelar.
     Vazio = o botão "Assinar" explica que a assinatura ainda não está aberta. */
  checkout: {
    mensal: '',
    anual: '',
    portal: '',
    /* abertura: o dia em que as vendas abrem (AAAA-MM-DD). Quem montou o ano antes começa o teste de 7 dias nesse dia.
       Obrigatório junto com os links acima: com link e sem abertura válida, o teste não vale e o app não bloqueia nada
       (só um aviso no console), para ninguém cair no só leitura no 1º dia de vendas (doc 15). */
    abertura: '',
    precoMensal: 'R$ 14,90',
    precoAnual: 'R$ 119',
  },

  /* "Falar com a gente": aparece no app e no site quando preenchido.
     whatsapp: só números, com 55 e DDD (ex.: 5511999999999). */
  contato: {
    email: '',
    whatsapp: '',
  },

  /* Versão em vigor dos Termos de Uso e da Política de Privacidade (a mesma do topo de cada página).
     O app grava na conta qual versão a pessoa aceitou e quando. Ao subir a versão aqui,
     quem já tem conta vê um aviso no Início para aceitar a nova. */
  legal: {
    termos: '1.0',
    privacidade: '1.0',
    /* As páginas de Termos, Privacidade e Reembolso estão no ar? false = os links para elas não aparecem
       (rodapé do site, menu "Mais" e Perfil), para não levar a uma página que não existe. Ligar junto com o
       deploy das páginas revisadas pelo Jurídico. */
    publicado: false,
  },

  /* App instalável que abre sem internet (sw.js), só em https. false = desliga e apaga a cópia guardada
     de quem já tinha, na próxima vez que a pessoa abrir com internet. Emergência: launch/engenharia/07. */
  appOffline: true,

  /* Registro de acesso (Marco Civil, art. 15): conta, IP, data e hora por 6 meses.
     DESLIGADO. Só ligar com decisão do Bruno (vale para quem vende com CNPJ), o texto do Jurídico
     na Política de Privacidade e a chave "access_log" ligada no Supabase (migração 20261205000000). */
  registroAcesso: false,
};

/* Só em desenvolvimento (localhost): app.html?backend=mock usa o Supabase simulado
   (dev/supabase-local/server.mjs, porta 54321); ?backend=off volta ao modo só local.
   A chave abaixo é do simulador, não é segredo e não funciona em nenhum servidor real. */
(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  try {
    const q = new URLSearchParams(location.search).get('backend');
    if (q) localStorage.setItem('profsimple:dev-backend', q);
    const mode = localStorage.getItem('profsimple:dev-backend');
    if (mode === 'mock') {
      const back = encodeURIComponent(location.origin + location.pathname + '#/assinatura');
      const pay = (ciclo) => `http://127.0.0.1:54321/__mock/checkout?ciclo=${ciclo}&email={email}&uid={uid}&back=${back}`;
      window.PS_CONFIG = Object.assign({}, window.PS_CONFIG, {
        supabaseUrl: 'http://127.0.0.1:54321',
        supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1tb2NrIiwicm9sZSI6ImFub24iLCJleHAiOjQxMDI0NDQ4MDB9.fzxYlycvRL7k5Genn-A2U9q25v2VqfgJb_WM_ozqdEY',
        checkout: Object.assign({}, window.PS_CONFIG.checkout, { mensal: pay('mensal'), anual: pay('anual'), abertura: window.PS_CONFIG.checkout.abertura || '2020-01-01', // o simulador: vendas abertas há tempo
          portal: `http://127.0.0.1:54321/__mock/portal?prefilled_email={email}&back=${encodeURIComponent(location.origin + location.pathname + '#/perfil')}` }),
        contato: { email: 'suporte@exemplo.test', whatsapp: '5500000000000' }, // de mentira, só para ver na tela
        legal: Object.assign({}, window.PS_CONFIG.legal, { publicado: true }), // o simulador mostra o fluxo completo
      });
    } else if (mode === 'off') {
      window.PS_CONFIG = { checkout: window.PS_CONFIG.checkout, contato: window.PS_CONFIG.contato, legal: window.PS_CONFIG.legal };
    }
  } catch (e) { /* sem localStorage: segue a configuração acima */ }
})();
