/* ProfSimple · núcleo: dados BNCC, calendário, modelo e regras de negócio */
'use strict';
const PS = window.PS = {};
PS.KEY = 'profsimple:v1';

/* ---------- utilidades ---------- */
PS.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
PS.uid = () => Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, '0');
PS.pad = pad;
PS.DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
PS.DOW_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
PS.MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
PS.MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

PS.d = {
  parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); },
  iso(dt) { return dt.toISOString().slice(0, 10); },
  add(iso, n) { const dt = PS.d.parse(iso); dt.setUTCDate(dt.getUTCDate() + n); return PS.d.iso(dt); },
  dow(iso) { return PS.d.parse(iso).getUTCDay(); },
  fmt(iso) { const [, m, d] = iso.split('-'); return `${d}/${m}`; },
  fmtY(iso) { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; },
  fmtDay(iso) { return `${PS.DOW[PS.d.dow(iso)]}, ${PS.d.fmt(iso)}`; },
  today() { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; },
  weekStart(iso) { const w = PS.d.dow(iso); return PS.d.add(iso, w === 0 ? -6 : 1 - w); },
  diff(a, b) { return Math.round((PS.d.parse(b) - PS.d.parse(a)) / 86400000); },
};

/* Páscoa (algoritmo de Meeus/Jones/Butcher) */
PS.easter = (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(month)}-${pad(day)}`;
};
/* Feriados nacionais + pontos facultativos usuais em calendários escolares */
const feriadosNacionais = (y) => {
  const e = PS.easter(y), A = (n) => PS.d.add(e, n);
  return [
    { date: `${y}-01-01`, nome: 'Confraternização Universal', tipo: 'nacional' },
    { date: A(-48), nome: 'Carnaval', tipo: 'ponto facultativo' },
    { date: A(-47), nome: 'Carnaval', tipo: 'ponto facultativo' },
    { date: A(-2), nome: 'Sexta-feira Santa', tipo: 'nacional' },
    { date: `${y}-04-21`, nome: 'Tiradentes', tipo: 'nacional' },
    { date: `${y}-05-01`, nome: 'Dia do Trabalho', tipo: 'nacional' },
    { date: A(60), nome: 'Corpus Christi', tipo: 'ponto facultativo' },
    { date: `${y}-09-07`, nome: 'Independência do Brasil', tipo: 'nacional' },
    { date: `${y}-10-12`, nome: 'Nossa Senhora Aparecida', tipo: 'nacional' },
    { date: `${y}-11-02`, nome: 'Finados', tipo: 'nacional' },
    { date: `${y}-11-15`, nome: 'Proclamação da República', tipo: 'nacional' },
    { date: `${y}-11-20`, nome: 'Zumbi e Consciência Negra', tipo: 'nacional' },
    { date: `${y}-12-25`, nome: 'Natal', tipo: 'nacional' },
  ];
};
/* Feriados estaduais das 27 UFs (Pedagógico, 03/12/2026).
   Fontes, nível de conferência e limites: launch/pedagogico/05-feriados-estaduais.md.
   Cópia dos dados de launch/pedagogico/ferramentas/feriados-uf.js, só com os campos que o app usa.
   O teste dev/app-tests/test-feriados-uf.mjs confere que o resultado é igual ao do arquivo do Pedagógico.
   - escopo 'rede estadual': só entra se o perfil marcou a rede estadual.
   - mover: o decreto anual pode mudar a data; o app usa a data da lei e avisa. ajustes: mudanças já publicadas.
   - substitui: o estado transforma o ponto facultativo nacional em feriado (DF e PI, Corpus Christi).
   Pontos facultativos estaduais e feriados municipais ficam de fora: o professor adiciona como evento. */
PS.FERIADOS_UF = {
  AC: [
    {md: '01-20', nome: 'Dia do Católico', escopo: 'todos', mover: true, ajustes: {2026: '01-22'}},
    {md: '01-23', nome: 'Dia do Evangélico', escopo: 'todos', mover: true},
    {md: '03-08', nome: 'Dia Internacional da Mulher', escopo: 'todos', mover: true},
    {md: '06-15', nome: 'Aniversário do Estado do Acre', escopo: 'todos', mover: true},
    {md: '09-05', nome: 'Dia da Amazônia', escopo: 'todos', mover: true},
    {md: '10-28', nome: 'Dia do Servidor Público (estadual)', escopo: 'rede estadual', mover: true, ajustes: {2026: '10-30'}},
    {md: '11-17', nome: 'Tratado de Petrópolis', escopo: 'todos', mover: true, ajustes: {2026: '11-19'}},
  ],
  AL: [
    {md: '06-24', nome: 'São João', escopo: 'todos'},
    {md: '06-29', nome: 'São Pedro', escopo: 'todos'},
    {md: '09-16', nome: 'Emancipação Política de Alagoas', escopo: 'todos'},
  ],
  AM: [
    {md: '09-05', nome: 'Elevação do Amazonas à categoria de Província', escopo: 'todos'},
  ],
  AP: [
    {md: '03-19', nome: 'Dia de São José (padroeiro do Amapá)', escopo: 'todos'},
    {md: '05-15', nome: 'Dia de Cabralzinho', escopo: 'todos'},
    {md: '09-13', nome: 'Criação do Território Federal do Amapá', escopo: 'todos'},
  ],
  BA: [
    {md: '07-02', nome: 'Independência da Bahia (Dois de Julho)', escopo: 'todos'},
  ],
  CE: [
    {md: '03-25', nome: 'Data Magna do Ceará', escopo: 'todos'},
  ],
  DF: [
    {pascoa: 60, nome: 'Corpus Christi', escopo: 'todos', substitui: 'Corpus Christi'},
    {md: '11-30', nome: 'Dia do Evangélico', escopo: 'todos'},
  ],
  ES: [
    {pascoa: 8, nome: 'Nossa Senhora da Penha', escopo: 'todos'},
  ],
  GO: [
    {md: '07-26', nome: 'Fundação da Cidade de Goiás', escopo: 'rede estadual', mover: true, ajustes: {2026: '07-20'}},
    {md: '10-28', nome: 'Dia do Servidor Público (estadual)', escopo: 'rede estadual', mover: true, ajustes: {2026: '10-30'}},
  ],
  MA: [
    {md: '07-28', nome: 'Adesão do Maranhão à Independência', escopo: 'todos'},
  ],
  MG: [],
  MS: [
    {md: '10-11', nome: 'Criação do Estado de Mato Grosso do Sul', escopo: 'todos'},
  ],
  MT: [],
  PA: [
    {md: '08-15', nome: 'Adesão do Pará à Independência', escopo: 'todos'},
  ],
  PB: [
    {md: '08-05', nome: 'Fundação do Estado da Paraíba', escopo: 'todos'},
  ],
  PE: [
    {md: '03-06', nome: 'Data Magna de Pernambuco (Revolução de 1817)', escopo: 'todos'},
  ],
  PI: [
    {pascoa: 60, nome: 'Corpus Christi', escopo: 'todos', substitui: 'Corpus Christi'},
    {md: '10-19', nome: 'Dia do Piauí', escopo: 'todos'},
  ],
  PR: [],
  RJ: [
    {md: '04-23', nome: 'Dia de São Jorge', escopo: 'todos'},
  ],
  RN: [
    {md: '10-03', nome: 'Mártires de Cunhaú e Uruaçu', escopo: 'todos'},
  ],
  RO: [
    {md: '01-04', nome: 'Instalação do Estado de Rondônia', escopo: 'todos'},
  ],
  RR: [
    {md: '10-05', nome: 'Dia do Estado de Roraima', escopo: 'todos'},
  ],
  RS: [
    {md: '09-20', nome: 'Revolução Farroupilha (Data Magna)', escopo: 'todos'},
  ],
  SC: [],
  SE: [
    {md: '07-08', nome: 'Independência de Sergipe', escopo: 'todos'},
  ],
  SP: [
    {md: '07-09', nome: 'Revolução Constitucionalista', escopo: 'todos'},
  ],
  TO: [
    {md: '08-15', nome: 'Dia do Senhor do Bonfim', escopo: 'todos'},
    {md: '09-08', nome: 'Nossa Senhora da Natividade (padroeira do Tocantins)', escopo: 'todos'},
    {md: '10-05', nome: 'Criação do Estado do Tocantins', escopo: 'todos', mover: true, ajustes: {2026: '10-09'}},
  ],
};
PS.AVISO_DECRETO = 'A data pode mudar por decreto estadual. Confira o calendário da sua rede.';
PS.holidaysUF = (y, uf, redes) => {
  const lista = PS.FERIADOS_UF[uf] || [], rede = Array.isArray(redes) && redes.includes('estadual');
  const out = [];
  lista.forEach((f) => {
    if (f.escopo === 'rede estadual' && !rede) return;
    const aj = f.ajustes && f.ajustes[y];
    const date = f.pascoa != null ? PS.d.add(PS.easter(y), f.pascoa) : `${y}-${aj || f.md}`;
    const h = { date, nome: f.nome, tipo: f.escopo === 'rede estadual' ? 'rede estadual' : 'estadual' };
    if (f.mover && !aj) h.aviso = PS.AVISO_DECRETO;
    if (f.substitui) h.substitui = f.substitui;
    out.push(h);
  });
  return out;
};
/* junta nacionais e estaduais: no mesmo dia, o Corpus Christi de DF/PI vira uma linha 'estadual';
   nos outros casos fica a nacional, com o nome estadual entre parênteses */
PS.mergeHolidays = (nacionais, estaduais) => {
  const byDate = new Map(nacionais.map((h) => [h.date, Object.assign({}, h)]));
  estaduais.forEach((h) => {
    const cur = byDate.get(h.date);
    if (!cur) { byDate.set(h.date, Object.assign({ date: h.date, nome: h.nome, tipo: h.tipo }, h.aviso ? { aviso: h.aviso } : {})); return; }
    if (h.substitui && cur.nome === h.substitui) { cur.tipo = h.tipo; return; }
    if (!cur.nome.includes(h.nome)) cur.nome = `${cur.nome} (e ${h.nome})`;
  });
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
};
/* sem UF, só os nacionais (igual a antes) */
PS.holidays = (y, uf, redes) => (uf && PS.FERIADOS_UF[uf] ? PS.mergeHolidays(feriadosNacionais(y), PS.holidaysUF(y, uf, redes)) : feriadosNacionais(y));
/* o perfil tem alguma data estadual dentro do ano letivo? (muda os textos "feriados nacionais e estaduais") */
PS.temFeriadoUF = (p) => {
  if (!p || !p.uf || !p.inicio || !p.fim) return false;
  for (let y = Number(p.inicio.slice(0, 4)); y <= Number(p.fim.slice(0, 4)); y++) {
    if (PS.holidaysUF(y, p.uf, p.redes).some((h) => h.date >= p.inicio && h.date <= p.fim)) return true;
  }
  return false;
};

/* ---------- constantes de domínio ---------- */
PS.UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
PS.TURNOS = {
  manha: { nome: 'Manhã', inicio: '07:00', n: 6, intervaloApos: 3 },
  tarde: { nome: 'Tarde', inicio: '13:00', n: 6, intervaloApos: 3 },
  noite: { nome: 'Noite', inicio: '19:00', n: 4, intervaloApos: 2 },
};
PS.INTERVALO = 20;
PS.INTERVALOS = [0, 10, 15, 20, 25, 30, 40];
PS.HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
/* horário de cada turno: o que a professora escolheu (perfil.horarios) ou o padrão */
PS.turnoHorario = (turno, p) => {
  const cfg = PS.TURNOS[turno], h = p && p.horarios && p.horarios[turno];
  return {
    inicio: h && PS.HORA.test(h.inicio) ? h.inicio : cfg.inicio,
    intervalo: h && Number.isInteger(h.intervalo) && h.intervalo >= 0 && h.intervalo <= 60 ? h.intervalo : PS.INTERVALO,
  };
};
const minDe = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmm = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
/* início e fim do turno em minutos (o fim pode passar de 24:00) */
PS.turnoFaixa = (turno, p) => {
  const cfg = PS.TURNOS[turno], h = PS.turnoHorario(turno, p), a = minDe(h.inicio);
  return { a, b: a + cfg.n * p.duracao + (cfg.intervaloApos < cfg.n ? h.intervalo : 0) };
};
PS.hhmm = hhmm;
/* avisos para a tela: turno que passa da meia-noite ou que invade o próximo */
PS.avisosHorario = (p, turnos) => {
  const ord = Object.keys(PS.TURNOS).filter((t) => turnos.includes(t));
  const out = [];
  ord.forEach((t, i) => {
    const f = PS.turnoFaixa(t, p), nome = PS.TURNOS[t].nome;
    if (f.b > 24 * 60) out.push(`${nome}: a última aula passa da meia-noite.`);
    const prox = ord[i + 1];
    if (prox) { const g = PS.turnoFaixa(prox, p); if (f.b > g.a) out.push(`${nome} termina às ${hhmm(f.b)}, depois do início da ${PS.TURNOS[prox].nome.toLowerCase()} (${hhmm(g.a)}).`); }
  });
  return out;
};
PS.DIVISOES = { bimestre: { n: 4, nome: 'bimestre' }, trimestre: { n: 3, nome: 'trimestre' }, semestre: { n: 2, nome: 'semestre' } };
PS.COLORS = [
  { bg: '#dff0ea', fg: '#14513f', bar: '#2b7a68' },
  { bg: '#e2ebfb', fg: '#1e4580', bar: '#3d7fd9' },
  { bg: '#fdf0cc', fg: '#6b5208', bar: '#e0ad1f' },
  { bg: '#fbe1da', fg: '#8a3018', bar: '#e8664a' },
  { bg: '#eee3fa', fg: '#4f2a85', bar: '#8a5cd6' },
  { bg: '#dcf2f7', fg: '#13586a', bar: '#2aa1bf' },
  { bg: '#f8e0f0', fg: '#7e1f5f', bar: '#c9479f' },
  { bg: '#e9efd9', fg: '#46561a', bar: '#7f9a2c' },
  { bg: '#ffe6cc', fg: '#7a3f00', bar: '#f08a1c' },
  { bg: '#e6e8ec', fg: '#2f3a48', bar: '#6b7889' },
];
PS.DEFAULT_AULAS = { 'ef:LP': 5, 'ef:MA': 5, 'ef:CI': 3, 'ef:HI': 2, 'ef:GE': 2, 'ef:AR': 2, 'ef:EF': 2, 'ef:LI': 2, 'ef:ER': 1, 'em:LP': 3, 'em:MAT': 3, 'ei:ALL': 5 };
PS.EI_NOMES = { 1: 'Berçário', 2: 'Maternal', 3: 'Pré' };
PS.EI_GRUPOS = { 1: 'Bebês', 2: 'Crianças bem pequenas', 3: 'Crianças pequenas' };

/* chave de ano/série: EF6, EM1, EI3 */
PS.anoLabel = (key) => {
  const et = key.slice(0, 2), n = Number(key.slice(2));
  if (et === 'EF') return `${n}º ano`;
  if (et === 'EM') return `${n}ª série`;
  return PS.EI_GRUPOS[n];
};
PS.turmaNome = (key, letra) => {
  const et = key.slice(0, 2), n = Number(key.slice(2));
  if (et === 'EF') return `${n}º ${letra}`;
  if (et === 'EM') return `${n}ª ${letra}`;
  return `${PS.EI_NOMES[n]} ${letra}`;
};

/* ---------- BNCC ---------- */
PS.B = null; // { comps, compById, items, byCode, ctx }
PS.loadBNCC = async () => {
  const r = await fetch('assets/data/bncc.json');
  const raw = await r.json();
  const items = raw.items.map(([c, t, k, y, u, o]) => ({ c, t, k, y, u: u >= 0 ? raw.ctx[u] : '', o: o.map((i) => raw.ctx[i]) }));
  const byCode = {}; items.forEach((it) => { byCode[it.c] = it; });
  const comps = raw.comps.map(([id, nome, etapa, anos, pools]) => ({ id, nome, etapa, anos, pools }));
  const compById = {}; comps.forEach((c) => { compById[c.id] = c; });
  PS.B = { meta: raw.meta, comps, compById, items, byCode, cg: raw.competenciasGerais };
};
PS.comp = (id) => PS.B.compById[id];
PS.compNome = (id) => PS.comp(id)?.nome || id;
PS.itemsFor = (compId, anoKey) => {
  const comp = PS.comp(compId); if (!comp) return [];
  const n = Number(anoKey.slice(2));
  if (comp.etapa === 'EM' && anoKey.startsWith('EM')) return PS.emSerie(compId, n).map((x) => x.it); // sugestão por série (spec 04)
  return PS.B.items.filter((it) => comp.pools.includes(it.k) && it.y.includes(n));
};
PS.compsForAno = (anoKey) => {
  const et = anoKey.slice(0, 2), n = Number(anoKey.slice(2));
  return PS.B.comps.filter((c) => c.etapa === et && c.anos.includes(n));
};

/* ---------- estado ---------- */
/* A demonstração fica numa chave separada e marcada só nesta aba: abrir a demo
   nunca apaga nem sobe para a nuvem os dados de verdade do professor. */
PS.DEMO_KEY = 'profsimple:demo:v1';
const tabFlag = {
  get() { try { return sessionStorage.getItem('profsimple:demo') === '1'; } catch { return false; } },
  set(on) { try { if (on) sessionStorage.setItem('profsimple:demo', '1'); else sessionStorage.removeItem('profsimple:demo'); } catch { /* sem sessionStorage */ } },
};
PS.isDemo = () => tabFlag.get();
PS.setDemo = (on) => tabFlag.set(on);
PS.storeKey = () => (PS.isDemo() ? PS.DEMO_KEY : PS.KEY);
PS.state = null;
PS.load = () => {
  try { PS.state = JSON.parse(localStorage.getItem(PS.storeKey())) || null; } catch { PS.state = null; }
  if (PS.state && !PS.state.profile) PS.state = null;
  if (PS.state) { PS.bindAulas(PS.state); PS.state.profile.entrega = PS.entregas(PS.state.profile); }
  PS._cache = null;
  return PS.state;
};
PS.onSaved = null; // a nuvem (cloud.js) se pendura aqui
PS.save = () => {
  const json = JSON.stringify(PS.state);
  localStorage.setItem(PS.storeKey(), json); PS._cache = null;
  if (!PS.isDemo() && PS.onSaved) PS.onSaved(json);
};
PS.reset = () => { localStorage.removeItem(PS.storeKey()); PS.state = null; PS._cache = null; };
/* o professor tem um ano letivo próprio salvo neste navegador? (a demonstração não conta) */
PS.realState = () => { try { const s = JSON.parse(localStorage.getItem(PS.KEY)); return s && s.profile && !s.profile.demo ? s : null; } catch { return null; } };
PS.hasRealData = () => !!PS.realState();

/* Entrega do planejamento à coordenação: lista com uma ou mais frequências; 'nao' (não entrega) vale sozinho.
   O perfil antigo guardava um texto só ('quinzenal'): vira ['quinzenal'], sem perder a resposta. */
PS.ENTREGAS = ['semanal', 'quinzenal', 'mensal', 'periodo', 'anual', 'nao'];
PS.entregas = (p) => {
  const v = p && p.entrega, lista = (Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : []).filter((x) => PS.ENTREGAS.includes(x));
  const sem = [...new Set(lista)].filter((x) => x !== 'nao');
  return sem.length ? PS.ENTREGAS.filter((x) => sem.includes(x)) : lista.includes('nao') ? ['nao'] : [];
};
/* Confere um ano letivo vindo de arquivo (restaurar backup) antes de usar.
   Recusa o que quebraria o app e descarta campos estranhos: um arquivo recebido
   de outra pessoa não pode injetar HTML nem códigos inválidos na tela. */
PS.validateState = (raw) => {
  const fail = (m) => { throw new Error(m); };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const ISO = /^\d{4}-\d{2}-\d{2}$/, ID = /^[A-Za-z0-9_-]{1,32}$/, CODE = /^[A-Z0-9]{4,16}$/, WORD = /^[A-Za-z0-9:_-]{1,20}$/;
  const SLOT = /^[0-6]\|(manha|tarde|noite)\|\d{1,2}$/, LESSON = /^\d{4}-\d{2}-\d{2}\|[0-6]\|(manha|tarde|noite)\|\d{1,2}$/;
  const codes = (a) => (Array.isArray(a) ? [...new Set(a.filter((c) => typeof c === 'string' && CODE.test(c)))] : []);
  if (!isObj(raw)) fail('O arquivo não tem um ano letivo do ProfSimple.');
  if (raw.v !== undefined && raw.v !== 1) fail('Este arquivo é de uma versão do ProfSimple que este app ainda não conhece.');
  const p0 = raw.profile;
  if (!isObj(p0)) fail('Faltam as respostas das perguntas iniciais no arquivo.');
  const p = {
    nome: str(p0.nome, 60).trim(),
    experiencia: /^[a-z0-9]{1,12}$/.test(p0.experiencia) ? p0.experiencia : '',
    redes: (Array.isArray(p0.redes) ? p0.redes : []).filter((r) => ['municipal', 'estadual', 'federal', 'particular', 'naosei'].includes(r)),
    uf: p0.uf || '',
    etapas: [], anos: [], comps: [], desafios: [],
    dias: p0.dias, turnos: p0.turnos,
    turmasPorAno: {}, aulasPorAnoComp: {},
    duracao: Number(p0.duracao), divisao: p0.divisao,
    inicio: p0.inicio, fim: p0.fim,
    recessoIni: ISO.test(p0.recessoIni) ? p0.recessoIni : '', recessoFim: ISO.test(p0.recessoFim) ? p0.recessoFim : '',
    entrega: PS.entregas(p0), // lista (perfil antigo com texto vira lista de 1)
  };
  // horário de início e intervalo por turno: só valores válidos; o resto volta ao padrão
  if (isObj(p0.horarios)) Object.entries(p0.horarios).forEach(([k, v]) => {
    if (!PS.TURNOS[k] || !isObj(v)) return;
    const h = {};
    if (PS.HORA.test(v.inicio)) h.inicio = v.inicio;
    if (Number.isInteger(v.intervalo) && v.intervalo >= 0 && v.intervalo <= 60) h.intervalo = v.intervalo;
    if (Object.keys(h).length) (p.horarios = p.horarios || {})[k] = h;
  });
  ['etapas', 'anos', 'comps', 'desafios'].forEach((k) => { p[k] = Array.isArray(p0[k]) ? p0[k].filter((x) => typeof x === 'string' && WORD.test(x)) : []; });
  // usados para preencher "Refazer onboarding": só números e chaves conhecidas
  if (isObj(p0.turmasPorAno)) Object.entries(p0.turmasPorAno).forEach(([k, v]) => {
    if (/^(EI|EF|EM)\d$/.test(k) && isObj(v)) p.turmasPorAno[k] = { qtd: Math.max(1, Math.min(10, Math.round(Number(v.qtd) || 1))), turno: PS.TURNOS[v.turno] ? v.turno : 'manha' };
  });
  if (isObj(p0.aulasPorAnoComp)) Object.entries(p0.aulasPorAnoComp).forEach(([k, v]) => {
    if (/^(EI|EF|EM)\d\|(ei|ef|em):[A-Z]{2,4}$/.test(k)) p.aulasPorAnoComp[k] = Math.max(0, Math.min(15, Math.round(Number(v) || 0)));
  });
  if (!ISO.test(p.inicio) || !ISO.test(p.fim) || p.fim <= p.inicio) fail('As datas de início e fim do ano letivo estão inválidas.');
  if (!Array.isArray(p.dias) || !p.dias.length || !p.dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) fail('Os dias de aula estão inválidos.');
  if (!Array.isArray(p.turnos) || !p.turnos.length || !p.turnos.every((t) => PS.TURNOS[t])) fail('Os turnos estão inválidos.');
  if (!PS.DIVISOES[p.divisao]) fail('A divisão do ano (bimestre, trimestre ou semestre) está inválida.');
  if (!(p.duracao >= 20 && p.duracao <= 120)) fail('A duração das aulas está inválida.');
  if (p.uf && !PS.UFS.includes(p.uf)) fail('O estado (UF) está inválido.');

  if (!Array.isArray(raw.turmas) || !raw.turmas.length) fail('O arquivo não tem turmas.');
  const turmas = raw.turmas.map((t) => {
    if (!isObj(t) || !ID.test(t.id) || !/^(EI|EF|EM)\d$/.test(t.anoKey) || !PS.TURNOS[t.turno]) fail('Uma das turmas do arquivo está inválida.');
    return { id: t.id, nome: str(t.nome, 60) || PS.turmaNome(t.anoKey, 'A'), anoKey: t.anoKey, etapa: t.anoKey.slice(0, 2), ano: Number(t.anoKey.slice(2)), turno: t.turno };
  });
  const tIds = new Set(turmas.map((t) => t.id));
  if (tIds.size !== turmas.length) fail('Há turmas repetidas no arquivo.');
  const atribs = (Array.isArray(raw.atribs) ? raw.atribs : []).map((a) => {
    if (!isObj(a) || !ID.test(a.id) || !tIds.has(a.turmaId) || !/^(ei|ef|em):[A-Z]{2,4}$/.test(a.comp)) fail('Uma das aulas por turma (componente) do arquivo está inválida.');
    return { id: a.id, turmaId: a.turmaId, comp: a.comp, aulas: Math.max(0, Math.min(15, Math.round(Number(a.aulas) || 0))), cor: Math.max(0, Math.round(Number(a.cor) || 0)) };
  });
  const aIds = new Set(atribs.map((a) => a.id));
  if (aIds.size !== atribs.length) fail('Há componentes repetidos no arquivo.');

  const grade = {};
  if (isObj(raw.grade)) Object.entries(raw.grade).forEach(([k, v]) => { if (SLOT.test(k) && aIds.has(v)) grade[k] = v; });
  const plan = {};
  if (isObj(raw.plan)) Object.entries(raw.plan).forEach(([k, v]) => {
    if (aIds.has(k) && isObj(v) && Array.isArray(v.periodos)) plan[k] = { periodos: v.periodos.slice(0, 4).map(codes), removidas: codes(v.removidas) };
  });
  const TXT = ['tema', 'objetivos', 'metodologia', 'recursos', 'avaliacao', 'tarefa', 'obs'];
  const cleanAula = (v) => {
    const a = { status: PS.STATUS[v.status] ? v.status : 'draft', habs: codes(v.habs) };
    TXT.forEach((f) => { a[f] = str(v[f], 20000); });
    if (aIds.has(v.atribId)) a.atribId = v.atribId; // turma dona do plano
    if (a.status === 'done' && ['draft', 'ready'].includes(v.antes)) a.antes = v.antes; // fase de antes de "dada", para o Desfazer
    return a;
  };
  const aulas = {};
  if (isObj(raw.aulas)) Object.entries(raw.aulas).forEach(([k, v]) => { if (LESSON.test(k) && isObj(v)) aulas[k] = cleanAula(v); });
  const semAula = {}; // planos guardados que ficaram sem aula depois de mudar a grade
  if (isObj(raw.semAula)) Object.entries(raw.semAula).forEach(([k, v]) => {
    if (!isObj(v) || !aIds.has(v.atribId) || !LESSON.test(String(v.origem || '')) || !/^[\w|:-]{1,60}$/.test(k)) return;
    semAula[k] = Object.assign(cleanAula(v), { origem: v.origem });
  });
  const c0 = isObj(raw.cal) ? raw.cal : {};
  const cal = {
    ignorar: (Array.isArray(c0.ignorar) ? c0.ignorar : []).filter((d) => ISO.test(d)),
    eventos: (Array.isArray(c0.eventos) ? c0.eventos : []).filter((e) => isObj(e) && ISO.test(e.date) && typeof e.nome === 'string')
      .map((e) => ({ id: ID.test(e.id) ? e.id : PS.uid(), date: e.date, nome: e.nome.slice(0, 120), semAula: !!e.semAula })),
    periodEnds: Array.isArray(c0.periodEnds) && c0.periodEnds.every((d) => ISO.test(d)) ? c0.periodEnds : null,
  };
  const flags = {};
  if (isObj(raw.flags)) Object.entries(raw.flags).forEach(([k, v]) => { if (WORD.test(k) && typeof v === 'boolean') flags[k] = v; });
  const unplaced = {};
  if (isObj(raw.unplaced)) Object.entries(raw.unplaced).forEach(([k, v]) => { if (aIds.has(k) && Number.isInteger(v) && v > 0) unplaced[k] = v; });
  const out = { v: 1, profile: p, turmas, atribs, grade, unplaced, cal, plan, aulas, semAula, flags, createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : new Date().toISOString() };
  if (isObj(raw.limites)) { // plano Grátis: turma escolhida e planos de aula criados por mês
    const l = { criados: {} };
    if (tIds.has(raw.limites.turma)) l.turma = raw.limites.turma;
    if (isObj(raw.limites.criados)) Object.keys(raw.limites.criados).filter((m) => /^\d{4}-\d{2}$/.test(m)).sort().slice(-24).forEach((m) => {
      const ids = raw.limites.criados[m];
      if (Array.isArray(ids)) l.criados[m] = [...new Set(ids.filter((x) => typeof x === 'string' && LESSON.test(x)))].slice(0, 5000);
    });
    out.limites = l;
  }
  if (isObj(raw.folha)) { // folha de chamada: coluna por aula ou por dia (por componente) e nº de linhas (por turma), sem nomes
    const fo = { coluna: {}, linhas: {} };
    if (isObj(raw.folha.coluna)) Object.entries(raw.folha.coluna).forEach(([k, v]) => { if (aIds.has(k) && ['aula', 'dia'].includes(v)) fo.coluna[k] = v; });
    if (isObj(raw.folha.linhas)) Object.entries(raw.folha.linhas).forEach(([k, v]) => { if (tIds.has(k) && Number.isInteger(v) && v >= 1 && v <= 60) fo.linhas[k] = v; });
    out.folha = fo;
  }
  PS.bindAulas(out);
  return out;
};

PS.turma = (id) => PS.state.turmas.find((t) => t.id === id);
PS.atrib = (id) => PS.state.atribs.find((a) => a.id === id);
PS.atribLabel = (a) => `${PS.turma(a.turmaId)?.nome || '?'} · ${PS.compNome(a.comp)}`;
PS.color = (a) => PS.COLORS[(a?.cor ?? 0) % PS.COLORS.length];

/* Monta turmas, atribuições, grade e planejamento a partir das respostas do onboarding */
PS.buildFromProfile = (p) => {
  p.entrega = PS.entregas(p);
  const st = { v: 1, profile: p, turmas: [], atribs: [], grade: {}, unplaced: {}, cal: { ignorar: [], eventos: [], periodEnds: null }, plan: {}, aulas: {}, semAula: {}, flags: {}, createdAt: new Date().toISOString() };
  const letras = 'ABCDEFGHIJ';
  p.anos.forEach((key) => {
    const cfg = p.turmasPorAno[key] || { qtd: 1, turno: p.turnos[0] };
    for (let i = 0; i < cfg.qtd; i++) {
      st.turmas.push({ id: PS.uid(), nome: PS.turmaNome(key, letras[i]), anoKey: key, etapa: key.slice(0, 2), ano: Number(key.slice(2)), turno: cfg.turno || p.turnos[0] });
    }
  });
  let cor = 0;
  st.turmas.forEach((t) => {
    PS.compsForAno(t.anoKey).forEach((c) => {
      if (!p.comps.includes(c.id)) return;
      const n = p.aulasPorAnoComp[`${t.anoKey}|${c.id}`] ?? PS.DEFAULT_AULAS[c.id] ?? 2;
      if (n > 0) st.atribs.push({ id: PS.uid(), turmaId: t.id, comp: c.id, aulas: n, cor: cor++ });
    });
  });
  PS.state = st;
  PS.autoGrade(st);
  PS._cache = null;
  st.atribs.forEach((a) => PS.distribute(st, a.id));
  return st;
};

/* ---------- grade horária ---------- */
PS.slotTimes = (turno, duracao, p) => {
  const cfg = PS.TURNOS[turno];
  const h = PS.turnoHorario(turno, p || (PS.state && PS.state.profile));
  let t = minDe(h.inicio);
  const out = [];
  for (let i = 0; i < cfg.n; i++) {
    const a = t, b = t + duracao;
    out.push(`${hhmm(a)}–${hhmm(b)}`);
    t = b;
    if (i + 1 === cfg.intervaloApos) t += h.intervalo;
  }
  return out;
};
PS.slotKey = (dow, turno, i) => `${dow}|${turno}|${i}`;
PS.autoGrade = (st) => {
  st.grade = {}; st.unplaced = {};
  const days = [...st.profile.dias].sort();
  const list = [...st.atribs].filter((a) => a.aulas > 0).sort((a, b) => b.aulas - a.aulas);
  list.forEach((a, ai) => {
    const t = st.turmas.find((x) => x.id === a.turmaId); if (!t) return;
    const n = PS.TURNOS[t.turno].n;
    const perDay = {}; let placed = 0;
    for (let round = 0; round < n && placed < a.aulas; round++) {
      for (let di = 0; di < days.length && placed < a.aulas; di++) {
        const d = days[(di + ai) % days.length];
        if ((perDay[d] || 0) !== round) continue;
        // se já tem aula neste dia, tenta encostar (aula dupla); senão, varia o horário
        let start = (ai * 2 + d + round) % n;
        if (round > 0) {
          const prev = Object.keys(st.grade).find((k) => st.grade[k] === a.id && k.startsWith(`${d}|${t.turno}|`));
          if (prev) start = (Number(prev.split('|')[2]) + 1) % n;
        }
        for (let s = 0; s < n; s++) {
          const i = (start + s) % n, key = PS.slotKey(d, t.turno, i);
          if (!st.grade[key]) { st.grade[key] = a.id; perDay[d] = (perDay[d] || 0) + 1; placed++; break; }
        }
      }
    }
    if (placed < a.aulas) st.unplaced[a.id] = a.aulas - placed;
  });
};
PS.gradeCount = (st, atribId) => Object.values(st.grade).filter((v) => v === atribId).length;

/* ---------- calendário letivo ---------- */
PS.year = (st) => Number(st.profile.inicio.slice(0, 4));
PS.allHolidays = (st) => {
  const y0 = Number(st.profile.inicio.slice(0, 4)), y1 = Number(st.profile.fim.slice(0, 4));
  let out = [];
  for (let y = y0; y <= y1; y++) out = out.concat(PS.holidays(y, st.profile.uf, st.profile.redes));
  return out.filter((h) => h.date >= st.profile.inicio && h.date <= st.profile.fim);
};
PS.compute = () => {
  if (PS._cache) return PS._cache;
  const st = PS.state, p = st.profile;
  const hol = {}; PS.allHolidays(st).forEach((h) => { if (!st.cal.ignorar.includes(h.date)) hol[h.date] = h; });
  const ev = {}; st.cal.eventos.forEach((e) => { (ev[e.date] = ev[e.date] || []).push(e); });
  const sabado = p.dias.includes(6);
  const days = []; const info = {};
  for (let d = p.inicio; d <= p.fim; d = PS.d.add(d, 1)) {
    const w = PS.d.dow(d);
    let kind = 'letivo', label = '';
    if (w === 0 || (w === 6 && !sabado)) kind = 'fds';
    else if (hol[d]) { kind = 'feriado'; label = hol[d].nome; }
    else if (p.recessoIni && p.recessoFim && d >= p.recessoIni && d <= p.recessoFim) { kind = 'recesso'; label = 'Recesso escolar'; }
    else if (ev[d] && ev[d].some((e) => e.semAula)) { kind = 'evento'; label = ev[d].filter((e) => e.semAula).map((e) => e.nome).join(', '); }
    info[d] = { kind, label, eventos: ev[d] || [] };
    if (kind === 'letivo') days.push(d);
  }
  // períodos
  const N = PS.DIVISOES[p.divisao].n;
  const periods = [];
  let ends = st.cal.periodEnds;
  if (!ends || ends.length !== N - 1) {
    ends = [];
    for (let i = 1; i < N; i++) ends.push(days[Math.max(0, Math.round((days.length * i) / N) - 1)]);
  }
  let start = p.inicio;
  for (let i = 0; i < N; i++) {
    const end = i < N - 1 ? ends[i] : p.fim;
    const pd = days.filter((d) => d >= start && d <= end);
    periods.push({ i, nome: `${i + 1}º ${PS.DIVISOES[p.divisao].nome}`, inicio: pd[0] || start, fim: pd[pd.length - 1] || end, dias: pd, from: start, to: end });
    start = PS.d.add(end, 1);
  }
  const periodOf = (d) => { for (const pr of periods) if (d >= pr.from && d <= pr.to) return pr.i; return periods.length - 1; };
  days.forEach((d) => { info[d].p = periodOf(d); });
  // aulas
  const times = {}; Object.keys(PS.TURNOS).forEach((t) => { times[t] = PS.slotTimes(t, p.duracao, p); });
  const lessons = []; const byAtrib = {}; const byDate = {};
  const gradeKeys = Object.keys(st.grade);
  days.forEach((d) => {
    const w = PS.d.dow(d);
    gradeKeys.forEach((k) => {
      const [kd, turno, idx] = k.split('|');
      if (Number(kd) !== w) return;
      const atribId = st.grade[k]; if (!PS.atrib(atribId)) return;
      const L = { id: `${d}|${k}`, date: d, dow: w, turno, idx: Number(idx), atribId, p: info[d].p, time: times[turno][Number(idx)] };
      lessons.push(L);
    });
  });
  lessons.sort((a, b) => (a.date + a.turno.replace('manha', '1').replace('tarde', '2').replace('noite', '3') + pad(a.idx)).localeCompare(b.date + b.turno.replace('manha', '1').replace('tarde', '2').replace('noite', '3') + pad(b.idx)));
  lessons.forEach((L) => { (byAtrib[L.atribId] = byAtrib[L.atribId] || []).push(L); (byDate[L.date] = byDate[L.date] || []).push(L); });
  // índice dentro do período (para sugerir habilidades)
  Object.values(byAtrib).forEach((arr) => {
    const cnt = {};
    arr.forEach((L) => { L.k = cnt[L.p] = (cnt[L.p] ?? -1) + 1; });
    arr.forEach((L) => { L.kTotal = cnt[L.p] + 1; });
  });
  PS._cache = { days, info, periods, lessons, byAtrib, byDate, hol };
  return PS._cache;
};

/* ---------- planejamento anual ---------- */
PS.distribute = (st, atribId) => {
  const a = st.atribs.find((x) => x.id === atribId); if (!a) return;
  const t = st.turmas.find((x) => x.id === a.turmaId);
  const items = PS.itemsFor(a.comp, t.anoKey);
  const C = PS.compute();
  const w = C.periods.map((pr) => (C.byAtrib[atribId] || []).filter((L) => L.p === pr.i).length);
  let periodos;
  if (t.etapa === 'EI') periodos = PS.distribuirEI(items, C.periods.length); // os 5 campos em todos os períodos
  else if (t.etapa === 'EM') periodos = PS.distribuirEM(a.comp, t.ano, w); // intercalado pelo eixo do Médio
  else if (PS.INTERCALAR.has(a.comp)) periodos = PS.distribuirComEixo(items, w, PS.eixoDe, a.comp === 'ef:LP' ? 'linha' : 'eixo');
  else { // demais componentes do Fundamental: fatias contínuas na ordem dos códigos
    const codes = items.map((it) => it.c); let pos = 0;
    periodos = PS.metas(codes.length, w).map((n) => { const s = codes.slice(pos, pos + n); pos += n; return s; });
  }
  st.plan[atribId] = { periodos, removidas: [] };
};
PS.planFor = (atribId) => {
  const st = PS.state;
  const N = PS.compute().periods.length;
  let pl = st.plan[atribId];
  if (!pl || pl.periodos.length !== N) { PS.distribute(st, atribId); pl = st.plan[atribId]; }
  return pl;
};
/* habilidade sugerida para uma aula: distribui as habilidades do período ao longo das aulas.
   habSlot é a conta única: a sugestão, "aula X de Y desta habilidade" e as aulas de cada habilidade
   no Planejamento saem dela. Infantil: rodízio (os campos se alternam); demais: fatias seguidas. */
const habSlot = (k, kTotal, n, ei) => (ei ? k % n : Math.min(n - 1, Math.floor((k * n) / kTotal)));
const eiDe = (atribId) => { const a = PS.atrib(atribId), t = a && PS.turma(a.turmaId); return !!t && t.etapa === 'EI'; };
PS.suggest = (L) => {
  const pl = PS.planFor(L.atribId);
  const list = pl.periodos[L.p] || [];
  if (!list.length) return [];
  return [list[habSlot(L.k, L.kTotal, list.length, eiDe(L.atribId))]];
};
/* habilidade principal da aula (Pedagógico 06, 1.1): o 1º código do plano; sem plano (ou plano sem código), a sugestão */
PS.habPrincipal = (L) => { const a = PS.lessonData(L); return a && a.habs && a.habs.length ? a.habs[0] : (PS.suggest(L)[0] || null); };
/* nome do campo de experiência pelas letras do código da Infantil (BNCC, p. 40 a 42) */
const CAMPOS_EI = { EO: 'O eu, o outro e o nós', CG: 'Corpo, gestos e movimentos', TS: 'Traços, sons, cores e formas', EF: 'Escuta, fala, pensamento e imaginação', ET: 'Espaços, tempos, quantidades, relações e transformações' };
PS.campoEI = (code) => (/^EI0[1-3][A-Z]{2}\d{2}$/.test(code || '') ? CAMPOS_EI[code.slice(4, 6)] || '' : '');
/* de onde vem a aula (destaque no topo do plano). Fundamental e Médio: posição da aula entre as aulas da mesma turma e
   componente, no mesmo período, com a mesma habilidade principal, por data e horário ("aula 2 de 4").
   Infantil: sem conta (rodízio), só o campo de experiência. Os textos saem de PS.textosAula(etapa).origem(o).
   - vazio: nada planejado no período · dentro: a habilidade principal está no planejamento do período
   - extra: quantos códigos a mais o plano marcou · serie (Médio): série sugerida pelo banco (0 = todas), null se não houver */
PS.origemDaAula = (L) => {
  const C = PS.compute(), pr = C.periods[L.p], a = PS.atrib(L.atribId), t = a && PS.turma(a.turmaId);
  const etapa = t ? t.etapa : 'EF', list = PS.planFor(L.atribId).periodos[L.p] || [];
  const d = PS.lessonData(L), code = PS.habPrincipal(L);
  const o = { atribId: L.atribId, p: L.p, periodo: pr ? pr.nome : '', divisao: PS.DIVISOES[PS.state.profile.divisao]?.nome || '', etapa,
    code, vazio: !list.length, dentro: !!code && list.includes(code), extra: d && d.habs ? Math.max(0, d.habs.length - 1) : 0, pos: 0, total: 0, campo: '', serie: null };
  if (etapa === 'EI') o.campo = PS.campoEI(code);
  else if (o.dentro) {
    let achou = false;
    (C.byAtrib[L.atribId] || []).forEach((x) => { if (x.p !== L.p || PS.habPrincipal(x) !== code) return; o.total++; if (!achou) o.pos++; if (x.id === L.id) achou = true; });
  }
  if (etapa === 'EM' && code && a) { const x = PS.emPool(a.comp).find((y) => y.c === code); if (x) o.serie = x.serie || 0; }
  return o;
};
/* quantas aulas cada habilidade do período tem (mostrado no Planejamento): { código: n }, pela mesma habilidade principal */
PS.aulasPorHab = (atribId, p) => {
  const out = {};
  (PS.compute().byAtrib[atribId] || []).forEach((L) => { if (L.p !== p) return; const c = PS.habPrincipal(L); if (c) out[c] = (out[c] || 0) + 1; });
  return out;
};
/* ---------- planos de aula presos à turma (não ao horário) ----------
   Cada plano guarda a turma dona (atribId). A chave continua sendo o dia e o horário da aula,
   mas, quando a grade muda, cada turma leva os seus planos para as suas novas aulas:
   1º) no mesmo dia, na mesma ordem; 2º) na aula livre mais próxima do mesmo período;
   3º) se não houver, o plano fica guardado em st.semAula ("Planos sem aula"), sem apagar. */
const slotOf = (id) => id.split('|').slice(1).join('|');
const ordemDe = (id) => { const [d, , tu, i] = id.split('|'); return `${d}|${({ manha: 1, tarde: 2, noite: 3 })[tu] || 9}|${pad(Number(i))}`; };
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/* planos antigos (sem turma): ficam com a turma que a grade de hoje mostra naquele horário */
PS.bindAulas = (st) => {
  if (!st.aulas) st.aulas = {};
  if (!st.semAula || typeof st.semAula !== 'object') st.semAula = {};
  Object.entries(st.aulas).forEach(([id, a]) => { if (a && !a.atribId && st.grade && st.grade[slotOf(id)]) a.atribId = st.grade[slotOf(id)]; });
  return st;
};
PS.lessonData = (L) => { const a = PS.state.aulas[L.id]; return a && (!a.atribId || a.atribId === L.atribId) ? a : null; };
/* grava o plano de uma aula; se a chave tiver plano de outra turma, ele vai para "Planos sem aula" */
PS.setLessonData = (L, rec) => {
  const st = PS.state, old = st.aulas[L.id];
  if (!st.semAula) st.semAula = {};
  if (old && old.atribId && old.atribId !== L.atribId) st.semAula[`${L.id}|${old.atribId}`] = Object.assign({}, old, { origem: L.id });
  st.aulas[L.id] = Object.assign(rec, { atribId: L.atribId });
  return st.aulas[L.id];
};
/* depois de mudar a grade: cada turma leva os seus planos (devolve quantos mudaram de aula e quantos ficaram sem aula) */
PS.remapAulas = (st) => {
  PS.bindAulas(st);
  PS._cache = null;
  const C = PS.compute();
  const lessonById = {}; C.lessons.forEach((L) => { lessonById[L.id] = L; });
  const periodoDe = (d) => { const pr = C.periods.find((x) => d >= x.from && d <= x.to); return pr ? pr.i : (d < C.periods[0].from ? 0 : C.periods.length - 1); };
  const out = {}, pend = [];
  Object.entries(st.aulas).forEach(([id, a]) => {
    if (!a) return;
    const L = lessonById[id];
    if (!a.atribId) { out[id] = a; return; } // sem turma conhecida (legado): fica onde está
    if (L ? L.atribId === a.atribId : st.grade[slotOf(id)] === a.atribId) { out[id] = a; return; } // continua certo (ou dia sem aula da mesma turma)
    pend.push({ origem: id, a });
  });
  const semTurma = {}; // guardados de turma que não existe mais: continuam guardados
  Object.entries(st.semAula || {}).forEach(([k, a]) => { if (!a) return; if (a.atribId && PS.atrib(a.atribId)) pend.push({ origem: a.origem, a }); else semTurma[k] = a; });
  pend.sort((x, y) => x.a.atribId.localeCompare(y.a.atribId) || ordemDe(x.origem).localeCompare(ordemDe(y.origem)));
  const semAula = Object.assign({}, semTurma); let movidos = 0;
  const coloca = (x, L) => { const { origem: _o, ...rec } = x.a; out[L.id] = Object.assign(rec, { atribId: x.a.atribId }); x.feito = true; movidos++; };
  // 1ª passada: mesmo dia, na mesma ordem (aula dupla continua dupla)
  pend.forEach((x) => { const L = (C.byAtrib[x.a.atribId] || []).find((l) => l.date === x.origem.slice(0, 10) && !out[l.id]); if (L) coloca(x, L); });
  // 2ª passada: aula livre mais próxima do mesmo período (empate: a de depois)
  pend.filter((x) => !x.feito).forEach((x) => {
    const dia = x.origem.slice(0, 10), p = periodoDe(dia);
    let best = null;
    (C.byAtrib[x.a.atribId] || []).forEach((L) => {
      if (L.p !== p || out[L.id]) return;
      const dd = Math.abs(diasEntre(dia, L.date)) - (L.date > dia ? 0.5 : 0);
      if (!best || dd < best.dd) best = { L, dd };
    });
    if (best) coloca(x, best.L);
  });
  // sem lugar: guardado, nunca apagado
  pend.filter((x) => !x.feito).forEach((x) => {
    const { origem: _o, ...rec } = x.a;
    let k = `${x.origem}|${x.a.atribId}`, n = 1; while (semAula[k]) k = `${x.origem}|${x.a.atribId}|${n++}`;
    semAula[k] = Object.assign(rec, { atribId: x.a.atribId, origem: x.origem });
  });
  st.aulas = out; st.semAula = semAula; PS._cache = null;
  return { movidos, semAula: Object.keys(semAula).length };
};
/* planos guardados que não aparecem em nenhuma aula: os de "Planos sem aula" e os de dias que viraram sem aula */
PS.planosSemAula = () => {
  const st = PS.state, C = PS.compute(), ids = new Set(C.lessons.map((L) => L.id));
  const lista = Object.entries(st.semAula || {}).map(([k, a]) => ({ k, guardado: true, a, origem: a.origem }));
  Object.entries(st.aulas).forEach(([k, a]) => { if (a && a.atribId && !ids.has(k) && PS.atrib(a.atribId)) lista.push({ k, guardado: false, a, origem: k }); });
  return lista.filter((x) => x.a.status !== 'none').sort((x, y) => ordemDe(x.origem).localeCompare(ordemDe(y.origem)));
};
PS.lessonStatus = (L) => { const a = PS.lessonData(L); return a ? a.status : 'none'; };
PS.STATUS = { none: ['Sem plano', 'b-none'], draft: ['Rascunho', 'b-draft'], ready: ['Pronta', 'b-ready'], done: ['Dada', 'b-done'] };
PS.workedCodes = (atribId) => {
  const C = PS.compute(); const set = new Set();
  (C.byAtrib[atribId] || []).forEach((L) => { const a = PS.lessonData(L); if (a && a.status === 'done') (a.habs || []).forEach((c) => set.add(c)); });
  return set;
};

/* ---------- fases do plano de aula: sem plano → rascunho → pronta → dada ----------
   Pedagógico 06, seção 2, aprovada pelo HoP em 04/12. Uma ação principal por fase:
   - antes do dia da aula: sem plano → Gerar rascunho; rascunho → Marcar como pronta (2ª: Completar com o rascunho);
     pronta → sem principal, só o aviso de quando dá para marcar (2ª: Completar com o rascunho);
   - no dia da aula ou depois: Marcar como dada é a principal em qualquer fase, até sem plano
     (2ª: Gerar rascunho, sem plano; Marcar como pronta, no rascunho);
   - dada: "Aula dada em dd/mm" (a data da aula, não a do clique) e Desfazer, que volta para a fase de antes.
   Nenhuma ação apaga o que o professor escreveu: as mudanças de fase só trocam o status, e o rascunho só preenche
   campos vazios. O app do celular usa as mesmas funções. */
PS.faseDaAula = (L, hoje = PS.d.today()) => {
  const a = PS.lessonData(L);
  const status = a && PS.STATUS[a.status] ? a.status : 'none';
  const podeDar = L.date <= hoje;
  const F = (podeDar ? {
    none: ['dada', 'gerar'], draft: ['dada', 'pronta'], ready: ['dada', null], done: [null, 'desfazer'],
  } : {
    none: ['gerar', null], draft: ['pronta', 'completar'], ready: [null, 'completar'], done: [null, 'desfazer'],
  })[status];
  return { status, podeDar, date: L.date, principal: F[0], secundario: F[1], editavel: status !== 'done' };
};
const PLANO_VAZIO = () => ({ status: 'draft', habs: [], tema: '', objetivos: '', metodologia: '', recursos: '', avaliacao: '', tarefa: '', obs: '' });
/* preenche só os campos vazios com o rascunho; devolve quantos campos preencheu. Aula dada não muda. */
PS.completarRascunho = (L) => {
  if (!PS.lessonData(L)) PS.setLessonData(L, Object.assign(PLANO_VAZIO(), { habs: PS.suggest(L) }));
  const a = PS.lessonData(L);
  if (a.status === 'done') return 0;
  if (!a.habs || !a.habs.length) a.habs = PS.suggest(L);
  const dr = PS.draft(L, a.habs);
  let n = 0;
  Object.keys(dr).forEach((k) => { if (!a[k] && dr[k]) { a[k] = dr[k]; n++; } });
  if (!PS.STATUS[a.status] || a.status === 'none') a.status = 'draft';
  return n;
};
/* muda a fase: 'pronta' (rascunho → pronta), 'dada' (qualquer fase → dada, só no dia da aula ou depois; sem plano, cria
   um vazio), 'desfazer' (dada → a fase de antes, guardada em antes). Só vale a ação que a fase oferece; senão, false.
   O app confere o limite do Grátis antes de criar o plano (ensureLesson). */
PS.mudarFase = (L, acao, hoje = PS.d.today()) => {
  const f = PS.faseDaAula(L, hoje);
  if (!['pronta', 'dada', 'desfazer'].includes(acao) || (acao !== f.principal && acao !== f.secundario)) return false;
  let a = PS.lessonData(L);
  if (!a) a = PS.setLessonData(L, Object.assign(PLANO_VAZIO(), { habs: PS.suggest(L) }));
  if (acao === 'pronta') a.status = 'ready';
  else if (acao === 'dada') { a.antes = f.status === 'none' ? 'draft' : f.status; a.status = 'done'; }
  else { a.status = ['draft', 'ready'].includes(a.antes) ? a.antes : 'ready'; delete a.antes; }
  return true;
};
/* "Marcar como dada" com o tema vazio pergunta o que foi trabalhado (vai para o diário), já preenchido com o resumo
   da habilidade principal. O que o professor escreveu no tema nunca é trocado. */
PS.precisaTema = (L) => !String((PS.lessonData(L) || {}).tema || '').trim();
PS.sugestaoTema = (L) => { const c = PS.habPrincipal(L), it = c && PS.B && PS.B.byCode[c]; return it ? PS.temaDe(it) : ''; };
PS.marcarDada = (L, tema, hoje = PS.d.today()) => {
  if (!PS.faseDaAula(L, hoje).podeDar) return false;
  if (!PS.lessonData(L)) PS.setLessonData(L, Object.assign(PLANO_VAZIO(), { habs: PS.suggest(L) }));
  const a = PS.lessonData(L), t = String(tema || '').trim().slice(0, 20000);
  if (t && !String(a.tema || '').trim()) a.tema = t;
  return PS.mudarFase(L, 'dada', hoje);
};
/* aulas sem plano (o que os rascunhos em lote preenchem) e as aulas de um período, de todas as turmas */
PS.aulasSemPlano = (lessons) => lessons.filter((L) => PS.faseDaAula(L).status === 'none');
PS.aulasDoPeriodo = (p) => PS.compute().lessons.filter((L) => L.p === p);
/* rascunhos em lote (semana ou período): só as aulas sem plano, sempre como rascunho. Devolve quantas.
   cada(L) roda depois de cada rascunho (o app usa para a contagem do Grátis). */
PS.gerarRascunhos = (lessons, cada) => {
  const alvo = PS.aulasSemPlano(lessons);
  alvo.forEach((L) => { PS.completarRascunho(L); if (cada) cada(L); });
  return alvo.length;
};

/* ---------- folha de chamada e diário do conteúdo dado: nenhum dado de aluno ----------
   Pedagógico 06, seções 3.3 e 3.4, aprovadas pelo HoP. Folha de apoio do professor, não o diário oficial.
   Preferências no documento (st.folha, conferido em PS.validateState):
   - coluna[atribId]: 'aula' (uma coluna por aula) ou 'dia' (uma por dia em que o professor tem a turma).
     Padrão: por dia na Infantil e nos anos iniciais; por aula nos anos finais e no Médio.
   - linhas[turmaId]: quantas linhas para nomes (só o número). A folha soma 3 linhas em branco no fim. */
PS.FOLHA = { porPagina: 24, linhas: 30, extras: 3, minLinhas: 1, maxLinhas: 60 };
PS.colunaPadrao = (atribId) => { const a = PS.atrib(atribId), t = a && PS.turma(a.turmaId); return t && (t.etapa === 'EI' || (t.etapa === 'EF' && t.ano <= 5)) ? 'dia' : 'aula'; };
PS.prefsFolha = (atribId) => {
  const f = PS.state.folha || {}, a = PS.atrib(atribId);
  const coluna = f.coluna && ['aula', 'dia'].includes(f.coluna[atribId]) ? f.coluna[atribId] : PS.colunaPadrao(atribId);
  const n = a && f.linhas ? Number(f.linhas[a.turmaId]) : NaN;
  return { coluna, linhas: Number.isInteger(n) && n >= PS.FOLHA.minLinhas && n <= PS.FOLHA.maxLinhas ? n : PS.FOLHA.linhas };
};
PS.setPrefsFolha = (atribId, mud) => {
  const st = PS.state, a = PS.atrib(atribId); if (!a) return;
  if (!st.folha || typeof st.folha !== 'object') st.folha = {};
  if (!st.folha.coluna) st.folha.coluna = {};
  if (!st.folha.linhas) st.folha.linhas = {};
  if (['aula', 'dia'].includes(mud.coluna)) st.folha.coluna[atribId] = mud.coluna;
  if (mud.linhas !== undefined) st.folha.linhas[a.turmaId] = Math.max(PS.FOLHA.minLinhas, Math.min(PS.FOLHA.maxLinhas, Math.round(Number(mud.linhas)) || PS.FOLHA.linhas));
};
/* folha de um período: colunas (datas), páginas de até FOLHA.porPagina colunas e linhas (as do professor + 3) */
PS.folhaChamada = (atribId, p, opt = {}) => {
  const C = PS.compute(), pr = C.periods[p], a = PS.atrib(atribId), pf = PS.prefsFolha(atribId);
  const coluna = opt.coluna || pf.coluna, linhas = opt.linhas || pf.linhas, porPagina = opt.porPagina || PS.FOLHA.porPagina;
  let colunas;
  const atribs = coluna === 'dia' && a ? PS.state.atribs.filter((x) => x.turmaId === a.turmaId).map((x) => x.id) : [atribId];
  if (coluna === 'dia') {
    const dias = new Set();
    atribs.forEach((id) => (C.byAtrib[id] || []).forEach((L) => { if (L.p === p) dias.add(L.date); }));
    colunas = [...dias].sort().map((date) => ({ date, n: 1, noDia: 1 }));
  } else {
    const ls = (C.byAtrib[atribId] || []).filter((L) => L.p === p), noDia = {}, vez = {};
    ls.forEach((L) => { noDia[L.date] = (noDia[L.date] || 0) + 1; });
    colunas = ls.map((L) => ({ date: L.date, n: (vez[L.date] = (vez[L.date] || 0) + 1), noDia: noDia[L.date] }));
  }
  // páginas equilibradas (52 aulas → 18 + 17 + 17, não 24 + 24 + 4); as colunas que sobram ficam em branco, para reposição
  const nPag = Math.max(1, Math.ceil(colunas.length / porPagina)), tam = Math.ceil(colunas.length / nPag) || porPagina, paginas = [];
  for (let i = 0; i < colunas.length; i += tam) paginas.push(colunas.slice(i, i + tam));
  if (!paginas.length) paginas.push([]);
  return { atribId, atribs, p, periodo: pr ? pr.nome : '', inicio: pr ? pr.inicio : null, fim: pr ? pr.fim : null, coluna, colunas,
    previstas: colunas.length, paginas, porPagina, linhas, extras: PS.FOLHA.extras, totalLinhas: linhas + PS.FOLHA.extras };
};
/* diário: as aulas marcadas como dadas, na data da aula. Por aula (diarioDado) ou por dia (diarioPorDia: aula dupla
   vira uma linha com aulas = 2). resumoDiario: previstas, dadas e as aulas que já passaram sem registro. */
PS.diarioDado = (atribId) => (PS.compute().byAtrib[atribId] || [])
  .filter((L) => PS.faseDaAula(L).status === 'done')
  .map((L) => { const a = PS.lessonData(L); return { id: L.id, date: L.date, time: L.time, p: L.p, tema: a.tema || '', habs: (a.habs || []).slice(), obs: a.obs || '' }; });
PS.diarioPorDia = (atribId) => {
  const out = [];
  PS.diarioDado(atribId).forEach((x) => {
    let d = out[out.length - 1];
    if (!d || d.date !== x.date) out.push(d = { date: x.date, p: x.p, aulas: 0, ids: [], temas: [], habs: [], obs: [] });
    d.aulas++; d.ids.push(x.id);
    if (x.tema.trim() && !d.temas.includes(x.tema.trim())) d.temas.push(x.tema.trim());
    x.habs.forEach((c) => { if (!d.habs.includes(c)) d.habs.push(c); });
    if (x.obs.trim()) d.obs.push(x.obs.trim());
  });
  return out;
};
PS.resumoDiario = (atribId, hoje = PS.d.today(), p = null) => {
  const ls = (PS.compute().byAtrib[atribId] || []).filter((L) => p === null || L.p === p);
  const st = (L) => PS.faseDaAula(L, hoje).status;
  const semRegistro = [...new Set(ls.filter((L) => L.date < hoje && st(L) !== 'done').map((L) => L.date))];
  return { previstas: ls.length, dadas: ls.filter((L) => st(L) === 'done').length, semRegistro };
};
/* "Copiar o dia": data · conteúdo · códigos, para colar no diário digital da rede */
PS.textoDoDia = (d) => [PS.d.fmt(d.date), d.temas.join('; '), d.habs.join(', ')].filter(Boolean).join(' · ');

/* frase do Início (Pedagógico 06, 1.3): aparece até o professor ter o 1º plano de aula (rascunho ou escrito por ele) */
PS.temAlgumPlano = () => Object.values(PS.state.aulas || {}).some((a) => a && PS.STATUS[a.status] && a.status !== 'none');
PS.fraseInicio = (temEI, soEI) => `Seu planejamento do ano já está montado, para você ajustar. ${soEI ? 'Cada proposta de experiência você monta quando abrir a proposta.'
  : temEI ? 'O plano de cada aula (ou proposta, na Infantil) você cria quando abrir cada uma.' : 'O plano de cada aula você cria quando abrir a aula.'}`;

/* textos da tela de aula, da folha e do diário, por etapa (Pedagógico 06, seções 1 a 3). Saem de PS.termos;
   ficam fora do TERMOS porque ele é conferido contra a referência do Pedagógico. */
PS.textosAula = (etapa) => {
  const T = PS.termos(etapa), ei = etapa === 'EI', em = etapa === 'EM', f = PS.d.fmt, fd = PS.d.fmtDay;
  const mais = (n) => (n ? ` · e mais ${n} ${n === 1 ? T.hab : T.habs}` : '');
  const dada = ei ? 'realizada' : 'dada', dadas = ei ? 'realizadas' : 'dadas';
  return {
    origem: (o) => {
      if (o.vazio) return `${ei ? 'Nenhum objetivo planejado' : 'Nenhuma habilidade planejada'} para o ${o.periodo}.`;
      if (!o.dentro) return `${o.periodo} · ${ei ? 'objetivo escolhido por você' : 'habilidade escolhida por você'}${mais(o.extra)}`;
      if (ei) return `${o.periodo} · objetivo em foco${o.campo ? ` · ${o.campo}` : ''}${mais(o.extra)}`;
      if (o.total <= 1) return `${o.periodo} · única aula desta habilidade no ${o.divisao}${mais(o.extra)}`;
      return `${o.periodo} · aula ${o.pos} de ${o.total} desta habilidade${mais(o.extra)}`;
    },
    selo: (o) => (em && o.serie !== null && o.serie !== undefined ? (o.serie ? `Sugerida para a ${o.serie}ª série` : 'Todas as séries') : ''),
    ajuda: ei ? 'Esta proposta vem do seu Planejamento do ano. Na Educação Infantil, os objetivos não se esgotam num número de propostas: eles voltam ao longo do ano, nas brincadeiras e na rotina.'
      : `Esta aula vem do seu Planejamento do ano. As aulas sem plano seguem o Planejamento; os planos que você já escreveu não mudam.${em ? ' No Ensino Médio, a BNCC não diz em que série cada habilidade entra (é o “13” do código EM13). A série é uma sugestão do ProfSimple: ajuste ao currículo da sua rede.' : ''}`,
    verPlanejamento: 'Ver no Planejamento',
    abrirPlanejamento: 'Abrir o Planejamento',
    acao: { gerar: '✨ Gerar rascunho', pronta: 'Marcar como pronta', completar: 'Completar com o rascunho', dada: `Marcar como ${dada}`, desfazer: 'Desfazer' },
    ouEscreva: 'Ou escreva direto nos campos.',
    ajudaCompletar: 'Preenche só os campos vazios. O que você escreveu não muda.',
    prontaAntes: (d) => `<b>Pronta.</b> Você marca como ${dada} a partir de ${fd(d)}.`,
    dadaEm: (d) => `${ei ? 'Proposta realizada' : 'Aula dada'} em ${f(d)}`,
    leituraDada: `Para mudar ${ei ? 'a proposta' : 'o plano'}, toque em Desfazer.`,
    pergunta: ei ? 'Qual foi a proposta?' : 'O que você trabalhou nesta aula?',
    perguntaSub: '(vai para o diário)',
    semNomes: ei ? 'Não escreva nomes de crianças.' : 'Não escreva nomes de alunos.',
    salvarDada: `Salvar e marcar como ${dada}`,
    cancelar: 'Cancelar',
    toast: {
      pronta: ei ? 'Proposta marcada como pronta.' : 'Plano marcado como pronto.',
      dada: T.registrada,
      desfazer: 'Marcação desfeita.',
      gerado: 'Rascunho criado. Revise e adapte à sua turma.',
      completou: (n) => (n ? `${n} campo(s) vazio(s) preenchido(s) com o rascunho. O que você escreveu não mudou.` : 'Os campos já estavam preenchidos. Nada foi trocado.'),
    },
    // rascunhos do período inteiro (Pedagógico 06, 2.4)
    rascunhosPeriodo: (periodo) => `Gerar rascunhos do ${periodo}`,
    confirmaPeriodo: (n, periodo, alvo) => `${n === 1 ? `Vamos criar o rascunho da única ${T.aula} sem plano` : `Vamos criar rascunhos para as ${n} ${T.aulas} sem plano`} do ${periodo}${alvo ? ` de ${alvo}` : ', em todas as suas turmas'}. O que você já escreveu não muda. Os rascunhos são um ponto de partida: revise cada um antes da ${T.aula}.`,
    botaoPeriodo: (n) => `Gerar ${n} ${n === 1 ? 'rascunho' : 'rascunhos'}`,
    geradosPeriodo: (n) => `${n} rascunho(s) criado(s). Abra cada ${T.aula} para revisar.`,
    nadaPeriodo: (periodo) => `Todas as ${T.aulas} do ${periodo} já têm plano.`,
    // folha de chamada (3.3)
    folha: {
      titulo: (fo, ano) => `Folha de chamada · ${fo.periodo} de ${ano} (${f(fo.inicio)} a ${f(fo.fim)})`,
      sub: `Uma folha por período, com as datas das ${T.aulas} desta turma pela grade e pelo calendário. As colunas Nº e Nome ficam em branco, para preencher à mão.`,
      colunas: 'Colunas', porAula: `Uma por ${T.aula}`, porDia: 'Uma por dia',
      linhas: 'Linhas para os nomes',
      linhasAjuda: `Mais ${PS.FOLHA.extras} linhas em branco no fim, para quem chegar durante o período. Só o número: nenhum nome fica no app.`,
      previstas: (fo) => (fo.coluna === 'dia' ? `Dias previstos no período: ${fo.previstas} · Dias com ${T.aula}: ________` : `${T.Aulas} previstas no período: ${fo.previstas} · ${T.Aulas} ${dadas}: ________`),
      aviso: 'Folha de apoio do professor. O registro oficial é o diário da sua escola.',
      resumo: (fo) => `${fo.previstas} ${fo.coluna === 'dia' ? (fo.previstas === 1 ? 'dia' : 'dias') : (fo.previstas === 1 ? T.aula : T.aulas)}${fo.paginas.length > 1 ? ` · ${fo.paginas.length} folhas` : ''}`,
    },
    // diário do conteúdo dado (3.4)
    diario: {
      titulo: ei ? 'Registro das propostas realizadas' : 'Diário do conteúdo dado',
      sub: ei ? 'As propostas marcadas como realizadas, na data da proposta, com o tema e os objetivos.' : 'As aulas marcadas como dadas, na data da aula, com o conteúdo (o tema) e as habilidades.',
      vazio: ei ? 'Nenhuma proposta marcada como realizada ainda. Quando você marcar, ela aparece aqui.' : 'Nenhuma aula marcada como dada ainda. Quando você marcar uma aula como dada, ela aparece aqui.',
      cols: ei ? ['Data', 'Proposta', 'Campos de experiência', 'Objetivos da BNCC', 'Observações do grupo'] : ['Data', 'Aulas', 'Conteúdo desenvolvido', 'Habilidades da BNCC', 'Observações'],
      aulas: (n) => (n === 2 && !ei ? '2 (aula dupla)' : String(n)),
      resumo: (r) => `${T.Aulas} previstas: ${r.previstas} · ${T.Aulas} ${dadas}: ${r.dadas}`,
      semRegistro: `${T.Aulas} sem registro`,
      semRegistroAjuda: `Já passaram e não foram marcadas como ${dadas}: esquecimento, ou ${ei ? 'a proposta' : 'a aula'} não aconteceu e pode precisar de reposição.`,
      copiar: 'Copiar o dia',
      copiado: 'Copiado. Cole no diário da sua escola.',
    },
  };
};

/* ---------- rascunho de plano de aula (regras, sem IA) ---------- */
PS.STRATS = {
  MA: ['um problema disparador resolvido em duplas', 'socialização das estratégias no quadro e formalização do conceito', 'lista curta de exercícios graduados (do simples ao desafio)'],
  LP: ['leitura compartilhada de um texto curto do gênero trabalhado', 'análise guiada em pequenos grupos com roteiro de perguntas', 'produção ou reescrita individual com critérios combinados'],
  CN: ['uma pergunta investigativa e levantamento de hipóteses', 'observação, experimento simples ou vídeo curto com registro', 'organização dos dados em tabela e conclusão coletiva'],
  CH: ['análise de uma fonte (imagem, mapa, documento ou notícia)', 'discussão em grupos com roteiro e registro', 'síntese coletiva em mapa conceitual'],
  AR: ['apreciação de obras e referências', 'experimentação prática com materiais', 'roda de conversa sobre o processo criativo'],
  EF: ['aquecimento e combinados de segurança', 'vivência prática do conteúdo em grupos', 'roda de conversa final sobre o que aprenderam'],
  LI: ['warm-up com vocabulário em contexto', 'atividade de compreensão (texto ou áudio curto)', 'prática oral em pares com frases-modelo'],
  ER: ['roda de conversa a partir de uma situação do cotidiano', 'leitura e análise de um texto ou imagem', 'registro reflexivo individual'],
  EI: ['acolhida e roda de conversa', 'vivência ou brincadeira planejada no campo de experiência', 'registro da experiência (desenho, foto ou fala das crianças)'],
};
PS.RECURSOS = {
  MA: 'Quadro, caderno, material manipulável (se houver), lista impressa ou no quadro.',
  LP: 'Texto impresso ou projetado, quadro, caderno, livro didático.',
  CN: 'Materiais simples para observação/experimento, quadro, caderno, livro didático.',
  CH: 'Fonte impressa ou projetada (mapa, imagem, documento), quadro, caderno.',
  AR: 'Materiais artísticos, imagens de referência, espaço para produção.',
  EF: 'Quadra ou pátio, materiais esportivos disponíveis.',
  LI: 'Quadro, flashcards ou imagens, áudio curto (se houver), caderno.',
  ER: 'Texto ou imagem de apoio, quadro, caderno.',
  EI: 'Materiais não estruturados, livros, espaço organizado para a vivência.',
};
PS.compGroup = (compId) => {
  const s = compId.split(':')[1];
  if (['MA', 'MAT'].includes(s)) return 'MA';
  if (s === 'LP') return 'LP';
  if (['CI', 'BIO', 'FIS', 'QUI'].includes(s)) return 'CN';
  if (['HI', 'GE', 'HIS', 'GEO', 'SOC', 'FIL'].includes(s)) return 'CH';
  if (['AR', 'ART'].includes(s)) return 'AR';
  if (['EF', 'EDF'].includes(s)) return 'EF';
  if (['LI', 'ING'].includes(s)) return 'LI';
  if (s === 'ER') return 'ER';
  if (s === 'ALL') return 'EI';
  return 'CH';
};
PS.draft = (L, codes) => {
  const st = PS.state, a = PS.atrib(L.atribId), t = PS.turma(a.turmaId), g = PS.compGroup(a.comp);
  const its = codes.map((c) => PS.B.byCode[c]).filter(Boolean);
  if (t.etapa === 'EI') { // proposta de experiência: sem minutos, sem pergunta de saída e sem retomada
    const lista = PS.planFor(a.id).periodos[L.p] || [];
    return PS.propostaEI(its, t.ano, lista.length ? Math.floor(L.k / lista.length) % 2 : 0);
  }
  const first = its[0];
  const dur = st.profile.duracao;
  const m = (f) => Math.max(3, Math.round(dur * f));
  const s = PS.STRATS[g];
  const tA = m(0.1), tP = m(0.15), tS = m(0.2), tF = m(0.1), tD = Math.max(5, dur - tA - tP - tS - tF);
  return {
    tema: PS.temaDe(first),
    objetivos: its.length ? its.map((it) => `• ${it.t.replace(/\.$/, '')} (${it.c}).`).join('\n') : '• Defina o que os estudantes devem aprender nesta aula.',
    metodologia: [
      `1. Abertura (${tA} min): retomada da aula anterior e apresentação do objetivo do dia.`,
      `2. Problematização (${tP} min): ${s[0]}.`,
      `3. Desenvolvimento (${tD} min): ${s[1]}.`,
      `4. Sistematização (${tS} min): ${s[2]}.`,
      `5. Fechamento (${tF} min): pergunta de saída: “${PS.perguntaSaida(g, t.ano, L.k, t.etapa)}”`,
    ].join('\n'),
    recursos: PS.RECURSOS[g],
    avaliacao: 'Observação durante as atividades e pergunta de saída. Anote quem precisa de retomada na próxima aula.',
    tarefa: '',
  };
};

/* ---------- pedagogia: especificações 02 (P0-1 a P0-3) e 04 (P0-4 Médio, P0-5 Infantil) do Pedagógico ----------
   Port fiel de launch/pedagogico/ferramentas/referencia-p0.js e referencia-etapas.js, inclusive os desempates.
   Os textos (perguntas de saída, propostas da Infantil, nomes na tela) foram copiados de lá sem reescrever.
   Testes: node launch/pedagogico/ferramentas/auditoria-harness.js test */
(function () {
  const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

  /* P0-1 · tema da aula */
  const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'ou', 'a', 'o', 'as', 'os', 'em', 'no', 'na', 'nos', 'nas', 'com', 'por', 'pelo', 'pela', 'para', 'que', 'à', 'às', 'ao', 'aos', 'um', 'uma', 'seu', 'sua', 'seus', 'suas', 'entre', 'sobre', 'como', 'sem', 'se', 'é', 'são', 'cujo', 'cuja', 'até', 'quanto']);
  function cortar(s, maxPal, maxChars) {
    let w = s.split(' ');
    if (w.length > maxPal) w = w.slice(0, maxPal);
    while (w.length > 1 && w.join(' ').length > maxChars) w.pop();
    while (w.length > 2 && STOP.has(w[w.length - 1].toLowerCase())) w.pop();
    return w.join(' ').replace(/[,;:(–—-]+$/, '').trim();
  }
  function resumoHabilidade(t) {
    const orig = norm(t).replace(/[.;:]+$/, '');
    if (!orig) return '';
    let s = orig
      .replace(/^Resolver e elaborar problemas (que envolvam|envolvendo) /i, 'Problemas com ')
      .replace(/^Resolver e elaborar problemas /i, 'Problemas ');
    const m = s.match(/^(.*?)(?:\s*[,;:(]|\s[–—-]\s)/);
    if (m && m[1].split(' ').length >= 4) s = m[1];
    const out = cortar(s, 12, 80);
    return out.length < s.length ? out + '…' : out;
  }
  function limparObjeto(o) {
    let s = norm(o);
    if (s.indexOf(':') >= 8) s = s.slice(0, s.indexOf(':'));
    if (s.length <= 80) return s;
    return cortar(s, 99, 80) + '…';
  }
  PS.temaDe = (it) => {
    if (!it) return 'Tema da aula';
    if (it.o && it.o.length === 1 && norm(it.o[0])) return limparObjeto(it.o[0]);
    return resumoHabilidade(it.t) || norm(it.u) || 'Tema da aula';
  };

  /* P0-2 · pergunta de saída (com o ajuste da parte 0 da 04: a regra dos 1º e 2º anos só vale no Fundamental) */
  const SAIDA = {
    LP12: [
      'Escreva do seu jeito uma palavra ou frase da aula de hoje e leia para um colega.',
      'Diga uma palavra que comece com o mesmo som de uma palavra que trabalhamos hoje.',
      'Desenhe a parte do texto de hoje de que você mais gostou e conte para a turma.',
    ],
    MA12: [
      'Mostre com material, desenho ou palavras como você resolveu um problema de hoje.',
      'Resolva de cabeça um problema parecido com os de hoje, que a professora vai propor.',
      'Desenhe ou escreva do seu jeito uma coisa nova que você aprendeu hoje.',
    ],
    INI12: [
      'Roda rápida: cada criança diz uma coisa que aprendeu hoje.',
      'Desenhe ou escreva do seu jeito algo que você aprendeu hoje.',
      'Conte para um colega o que vocês fizeram hoje e para que serve.',
    ],
    MA: [
      'Resolva um exercício curto parecido com os de hoje e escreva, em uma frase, como você pensou.',
      'Qual foi o passo mais difícil da aula de hoje? Mostre com um exemplo.',
      'Invente um problema parecido com os de hoje e dê a resposta.',
    ],
    LP: [
      'Em uma ou duas frases: o que você aprendeu hoje? Dê um exemplo tirado do texto ou da produção da aula.',
      'Escreva uma pergunta que você ainda tem sobre o que estudamos hoje.',
      'Releia um trecho do texto de hoje e aponte onde aparece o que estudamos.',
    ],
    CN: [
      'Volte à pergunta do começo da aula: como você responde agora, usando o que vimos?',
      'Cite uma evidência (observação, dado ou resultado) que apoie o que concluímos hoje.',
      'Dê um exemplo do dia a dia em que aparece o que estudamos hoje.',
    ],
    CH: [
      'Cite uma informação que você tirou da fonte de hoje (mapa, imagem ou texto) e diga por que ela é importante.',
      'Complete: “Antes da aula eu pensava…; agora eu penso…”.',
      'Relacione o que estudamos hoje com o lugar onde você vive ou com os dias de hoje.',
    ],
    AR: [
      'Que escolha você fez na sua produção hoje e por quê?',
      'O que chamou sua atenção na obra ou na referência que vimos hoje?',
      'Diga uma palavra que resume a experiência de hoje e explique.',
    ],
    EF: [
      'Que regra ou combinado foi mais importante para a atividade de hoje funcionar?',
      'O que você conseguiu fazer melhor no fim da aula do que no começo?',
      'Onde você poderia praticar essa atividade fora da escola, com segurança?',
    ],
    LI: [
      'Escreva uma frase em inglês com uma palavra ou expressão da aula de hoje.',
      'Diga em inglês, para um colega, uma frase do modelo que praticamos hoje.',
      'Qual palavra nova de hoje você vai lembrar? Escreva em inglês e em português.',
    ],
    ER: [
      'O que você aprendeu hoje que ajuda a respeitar quem pensa ou crê diferente de você?',
      'Cite uma ideia da conversa de hoje que você quer guardar e diga por quê.',
      'Que pergunta você faria para conhecer melhor o tema de hoje?',
    ],
  };
  PS.SAIDA = SAIDA;
  PS.perguntaSaida = (grupo, ano, k, etapa = 'EF') => {
    const a = etapa === 'EF' ? ano : 99;
    const set = a <= 2 ? (grupo === 'LP' ? SAIDA.LP12 : grupo === 'MA' ? SAIDA.MA12 : SAIDA.INI12) : (SAIDA[grupo] || SAIDA.CH);
    return set[((k % set.length) + set.length) % set.length];
  };

  /* P0-3 · distribuição intercalada por eixo (LP, Arte e Educação Física do Fundamental; base do Médio) */
  PS.INTERCALAR = new Set(['ef:LP', 'ef:AR', 'ef:EF']);
  PS.eixoDe = (it) => {
    const u = norm(it.u);
    if (it.k !== 'ef:LP') return u;
    if (/^Leitura/i.test(u)) return 'Leitura';
    if (/^(Escrita|Produção de textos)/i.test(u)) return 'Produção de textos';
    if (/^Oralidade/i.test(u)) return 'Oralidade';
    if (/^Análise linguística/i.test(u)) return 'Análise linguística/semiótica';
    return u;
  };
  /* metas por período: proporcionais às aulas (piso; a sobra vai do 1º período em diante) */
  PS.metas = (H, w) => {
    const N = w.length, none = w.every((c) => c === 0), ww = none ? w.map(() => 1) : w;
    const total = ww.reduce((s, x) => s + x, 0);
    const t = ww.map((c) => Math.floor((H * c) / total));
    let rest = H - t.reduce((s, x) => s + x, 0);
    for (let i = 0; rest > 0; i = (i + 1) % N) { t[i]++; rest--; }
    return t;
  };
  /* ordem: 'linha' = intercala os eixos; 'eixo' = agrupa por eixo dentro do período */
  PS.distribuirComEixo = (items, w, eixoFn, ordem) => {
    const sorted = items.map((it, i) => ({ it, i, larg: it.y.length })).sort((a, b) => a.larg - b.larg || a.i - b.i);
    const groups = new Map();
    sorted.forEach((x) => { const g = eixoFn(x.it); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x.it); });
    const gOrder = [...groups.keys()];
    const merged = [];
    gOrder.forEach((g, gi) => { const L = groups.get(g); L.forEach((it, j) => merged.push({ it, pos: (j + 0.5) / L.length, gi })); });
    merged.sort((a, b) => a.pos - b.pos || a.gi - b.gi);
    merged.forEach((x, r) => { x.r = r; });
    const t = PS.metas(merged.length, w);
    const per = []; let p = 0;
    t.forEach((n) => { per.push(merged.slice(p, p + n)); p += n; });
    const active = w.map((x, i) => [x, i]).filter(([x]) => x > 0).map(([, i]) => i);
    const nAtivos = active.length || w.length;
    const ativos = active.length ? active : w.map((_, i) => i);
    gOrder.forEach((g, gi) => {
      if (groups.get(g).length < nAtivos) return;
      ativos.forEach((pi) => {
        if (per[pi].some((x) => x.gi === gi)) return;
        let src = -1, best = -1;
        per.forEach((arr, j) => {
          const n = arr.filter((x) => x.gi === gi).length;
          if (n < 2) return;
          if (n > best || (n === best && Math.abs(j - pi) < Math.abs(src - pi))) { best = n; src = j; }
        });
        if (src < 0) return;
        const cnt = {}; per[pi].forEach((x) => { cnt[x.gi] = (cnt[x.gi] || 0) + 1; });
        const h = Object.keys(cnt).map(Number)
          .filter((k) => cnt[k] >= 2 || groups.get(gOrder[k]).length < nAtivos)
          .sort((a, b) => cnt[b] - cnt[a] || a - b)[0];
        if (h === undefined) return;
        const gItems = per[src].filter((x) => x.gi === gi);
        const mv = src < pi ? gItems[gItems.length - 1] : gItems[0];
        const hItems = per[pi].filter((x) => x.gi === h).sort((a, b) => a.r - b.r);
        const back = src < pi ? hItems[0] : hItems[hItems.length - 1];
        per[src] = per[src].filter((x) => x !== mv); per[pi].push(mv);
        per[pi] = per[pi].filter((x) => x !== back); per[src].push(back);
      });
    });
    gOrder.forEach((g, gi) => {
      const slots = []; per.forEach((arr, j) => arr.forEach((x) => { if (x.gi === gi) slots.push(j); }));
      const its = per.flat().filter((x) => x.gi === gi).sort((a, b) => a.r - b.r);
      per.forEach((arr, j) => { per[j] = arr.filter((x) => x.gi !== gi); });
      slots.sort((a, b) => a - b).forEach((j, n) => per[j].push(its[n]));
    });
    return per.map((arr) => [...arr].sort((a, b) => (ordem === 'linha' ? a.r - b.r : a.gi - b.gi || a.r - b.r)).map((x) => x.it.c));
  };

  /* P0-4 · Ensino Médio: banco de cada componente e divisão sugerida entre as 3 séries (sugestão do ProfSimple) */
  const EM_MAT_UNIDADES = [
    ['Números e Álgebra', ['EM13MAT104', 'EM13MAT203', 'EM13MAT101', 'EM13MAT302', 'EM13MAT401', 'EM13MAT510', 'EM13MAT402', 'EM13MAT501', 'EM13MAT502', 'EM13MAT503', 'EM13MAT507', 'EM13MAT508', 'EM13MAT303', 'EM13MAT304', 'EM13MAT305', 'EM13MAT403', 'EM13MAT306', 'EM13MAT301', 'EM13MAT404', 'EM13MAT405', 'EM13MAT315']],
    ['Geometria e Medidas', ['EM13MAT103', 'EM13MAT201', 'EM13MAT307', 'EM13MAT105', 'EM13MAT308', 'EM13MAT309', 'EM13MAT313', 'EM13MAT314', 'EM13MAT504', 'EM13MAT505', 'EM13MAT506', 'EM13MAT509']],
    ['Probabilidade e Estatística', ['EM13MAT102', 'EM13MAT202', 'EM13MAT310', 'EM13MAT311', 'EM13MAT106', 'EM13MAT312', 'EM13MAT316', 'EM13MAT406', 'EM13MAT407', 'EM13MAT511']],
  ];
  const lggServe = (code, comp) => {
    const comp1 = Number(code.slice(7, 8)), n = code.slice(7);
    if ([1, 2, 3, 7].includes(comp1)) return true;
    if (comp1 === 4) return comp === 'em:ING' ? true : comp === 'em:LP' ? n !== '403' : false;
    if (comp1 === 5) return comp === 'em:EDF';
    if (comp1 === 6) return comp === 'em:ART';
    return false;
  };
  const EM_AFINIDADE = {
    EM13CNT101: ['FIS', 'QUI'], EM13CNT102: ['FIS'], EM13CNT103: ['FIS', 'QUI'], EM13CNT104: ['QUI'], EM13CNT105: ['BIO', 'QUI'],
    EM13CNT106: ['FIS'], EM13CNT107: ['FIS', 'QUI'],
    EM13CNT201: ['BIO', 'FIS'], EM13CNT202: ['BIO'], EM13CNT203: ['BIO'], EM13CNT204: ['FIS'], EM13CNT205: ['FIS', 'QUI', 'BIO'],
    EM13CNT206: ['BIO'], EM13CNT207: ['BIO'], EM13CNT208: ['BIO'], EM13CNT209: ['FIS', 'QUI'],
    EM13CNT301: ['FIS', 'QUI', 'BIO'], EM13CNT302: ['FIS', 'QUI', 'BIO'], EM13CNT303: ['FIS', 'QUI', 'BIO'], EM13CNT304: ['BIO', 'QUI'],
    EM13CNT305: ['BIO'], EM13CNT306: ['FIS', 'QUI'], EM13CNT307: ['QUI', 'FIS'], EM13CNT308: ['FIS'], EM13CNT309: ['QUI', 'FIS'],
    EM13CNT310: ['FIS', 'QUI', 'BIO'],
    EM13CHS101: ['HIS', 'FIL'], EM13CHS102: ['HIS', 'SOC'], EM13CHS103: ['HIS', 'GEO', 'SOC', 'FIL'], EM13CHS104: ['HIS', 'SOC'],
    EM13CHS105: ['FIL', 'SOC'], EM13CHS106: ['HIS', 'GEO', 'SOC', 'FIL'],
    EM13CHS201: ['GEO', 'HIS'], EM13CHS202: ['GEO', 'SOC'], EM13CHS203: ['GEO', 'FIL'], EM13CHS204: ['GEO', 'HIS'], EM13CHS205: ['GEO', 'SOC'],
    EM13CHS206: ['GEO'],
    EM13CHS301: ['GEO', 'SOC'], EM13CHS302: ['GEO'], EM13CHS303: ['SOC', 'FIL'], EM13CHS304: ['GEO', 'SOC'], EM13CHS305: ['GEO'],
    EM13CHS306: ['GEO', 'HIS'],
    EM13CHS401: ['SOC', 'HIS'], EM13CHS402: ['SOC', 'GEO'], EM13CHS403: ['SOC'], EM13CHS404: ['HIS', 'SOC'],
    EM13CHS501: ['FIL'], EM13CHS502: ['SOC', 'FIL'], EM13CHS503: ['SOC'], EM13CHS504: ['FIL'],
    EM13CHS601: ['HIS', 'SOC'], EM13CHS602: ['HIS'], EM13CHS603: ['HIS', 'SOC'], EM13CHS604: ['GEO', 'HIS'], EM13CHS605: ['FIL', 'HIS'],
    EM13CHS606: ['GEO', 'SOC'],
  };
  const EM_LGG_COMPS = ['em:LP', 'em:ART', 'em:EDF', 'em:ING'];
  const EM_NUCLEO = { 'em:ART': ['EM13LGG603'], 'em:EDF': ['EM13LGG503'], 'em:ING': ['EM13LGG403'] };
  const banco = {}; // cache por componente (a BNCC não muda depois de carregada)
  const bancoEM = (comp) => {
    if (banco[comp]) return banco[comp];
    const all = PS.B.items, byCode = PS.B.byCode;
    let pool;
    if (comp === 'em:MAT') pool = EM_MAT_UNIDADES.flatMap(([u, codes]) => codes.map((c) => ({ it: byCode[c], eixo: u })));
    else if (comp === 'em:LP') {
      const lp = all.filter((it) => it.k === 'em:LP').map((it) => ({ it, eixo: norm(it.u) }));
      const lgg = all.filter((it) => it.k === 'em:LGG' && lggServe(it.c, comp)).map((it) => ({ it, eixo: `Linguagens · ${norm(it.u)}` }));
      pool = lp.concat(lgg);
    } else if (EM_LGG_COMPS.includes(comp)) pool = all.filter((it) => it.k === 'em:LGG' && lggServe(it.c, comp)).map((it) => ({ it, eixo: norm(it.u) }));
    else {
      const sig = comp.split(':')[1];
      pool = all.filter((it) => (it.k === 'em:CNT' || it.k === 'em:CHS') && (EM_AFINIDADE[it.c] || []).includes(sig)).map((it) => ({ it, eixo: norm(it.u) }));
    }
    pool = pool.filter((x) => x.it);
    const nucleo = new Set(EM_NUCLEO[comp] || []);
    const groups = new Map();
    pool.filter((x) => !nucleo.has(x.it.c)).forEach((x) => { if (!groups.has(x.eixo)) groups.set(x.eixo, []); groups.get(x.eixo).push(x); });
    const serieDe = new Map();
    [...groups.values()].forEach((L, gi) => {
      const n = L.length, base = Math.floor(n / 3), sobra = n % 3;
      const tam = [0, 1, 2].map((s) => base + ((((s - gi) % 3) + 3) % 3 < sobra ? 1 : 0));
      let p = 0;
      tam.forEach((m, s) => { L.slice(p, p + m).forEach((x) => serieDe.set(x.it.c, s + 1)); p += m; });
    });
    nucleo.forEach((c) => serieDe.set(c, 0)); // 0 = todas as séries
    banco[comp] = pool.map((x) => ({ it: x.it, eixo: x.eixo, serie: serieDe.get(x.it.c) }));
    return banco[comp];
  };
  /* banco inteiro do componente, para "+ Adicionar habilidade": [{ c, eixo, serie }] (serie 0 = todas) */
  PS.emPool = (comp) => bancoEM(comp).map((x) => ({ c: x.it.c, eixo: x.eixo, serie: x.serie }));
  /* itens de uma série, na ordem do banco (o núcleo entra em todas) */
  PS.emSerie = (comp, serie) => bancoEM(comp).filter((x) => x.serie === serie || x.serie === 0);
  PS.distribuirEM = (comp, serie, w) => {
    const lista = PS.emSerie(comp, serie);
    const eixo = new Map(lista.map((x) => [x.it.c, x.eixo]));
    return PS.distribuirComEixo(lista.map((x) => x.it), w, (it) => eixo.get(it.c), 'linha');
  };

  /* P0-5 · Educação Infantil: os 5 campos em todos os períodos, rodízio e proposta de experiência */
  const EI_CAMPOS = ['EO', 'CG', 'TS', 'EF', 'ET'];
  const campoDe = (it) => it.c.slice(4, 6);
  PS.distribuirEI = (items, N) => {
    const porCampo = EI_CAMPOS.map((cp) => items.filter((it) => campoDe(it) === cp));
    const fatias = porCampo.map((L, ci) => {
      const n = L.length, out = [];
      if (!n) return Array.from({ length: N }, () => []);
      if (n < N) { for (let p = 0; p < N; p++) out.push([L[p % n]]); return out; }
      const base = Math.floor(n / N), sobra = n % N; let pos = 0;
      for (let p = 0; p < N; p++) { const m = base + ((((p - ci) % N) + N) % N < sobra ? 1 : 0); out.push(L.slice(pos, pos + m)); pos += m; }
      return out;
    });
    const per = [];
    for (let p = 0; p < N; p++) {
      const cols = fatias.map((f) => f[p]), out = [];
      const max = Math.max(...cols.map((c) => c.length));
      for (let j = 0; j < max; j++) cols.forEach((c) => { if (c[j]) out.push(c[j].c); });
      per.push(out);
    }
    return per;
  };
  const EI = {
    rotina: {
      1: 'Ajuste ao ritmo dos bebês. A proposta acontece entre os momentos de cuidado (alimentação, troca, sono), que também são momentos de aprendizagem.',
      2: 'Escolha um momento perto dos cuidados (lanche, higiene, descanso) e respeite o tempo de interesse das crianças.',
      3: 'Escolha um momento do dia e deixe que a proposta continue em outros momentos, se as crianças quiserem.',
    },
    acolhida: {
      1: 'Acolhida: receba os bebês um a um, com calma, chamando cada um pelo nome. Uma música conhecida ou um objeto da rotina ajuda na transição.',
      2: 'Acolhida: receba as crianças pelo nome e faça uma roda curta com uma música ou um objeto-surpresa que anuncie a proposta.',
      3: 'Roda de conversa: combine com as crianças o que vão fazer e escute o que elas já sabem ou imaginam sobre o assunto.',
    },
    mediacao: {
      1: 'Durante a proposta: fique perto, na altura dos bebês, e responda aos gestos, olhares e balbucios de cada um.',
      2: 'Durante a proposta: acompanhe de perto, descreva em voz alta o que as crianças fazem e ofereça novos desafios.',
      3: 'Durante a proposta: faça perguntas abertas, incentive as crianças a explicar o que estão fazendo e a ajudar os colegas.',
    },
    encerramento: {
      1: 'Encerramento: um momento calmo (colo, música suave), nomeando para os bebês o que eles viveram.',
      2: 'Encerramento: mostre às crianças fotos ou produções do que fizeram e nomeie com elas o que descobriram.',
      3: 'Roda final: as crianças contam o que fizeram, o que descobriram e o que querem fazer de novo.',
    },
    seguranca: {
      1: 'Materiais seguros para bebês (sem peças pequenas, atóxicos), espaço no chão com tapete ou colchonete.',
      2: 'Materiais em quantidade para todos, ao alcance das crianças.',
      3: 'Materiais organizados para as crianças escolherem, usarem e guardarem.',
    },
    materiais: {
      EO: 'Espelho, paninhos, fantasias e objetos de casa para o faz de conta, fotos das crianças e das famílias.',
      CG: 'Almofadas, colchonetes, túnel de pano, bambolês, cordas, música.',
      TS: 'Tintas atóxicas, papéis grandes, giz de cera grosso, massinha, instrumentos e objetos sonoros.',
      EF: 'Livros adequados à idade, fantoches, objetos para contar histórias, papel grande para registro coletivo.',
      ET: 'Potes, blocos, elementos da natureza, água, areia, objetos para classificar e contar.',
    },
    observar: {
      EO: {
        1: 'como o bebê reage aos colegas e aos adultos, busca contato e expressa o que sente',
        2: 'como a criança brinca com os colegas, divide materiais e expressa o que sente',
        3: 'como a criança interage com colegas e adultos, expressa o que sente e lida com os combinados',
      },
      CG: {
        1: 'como o bebê se movimenta, que desafios procura e como explora o espaço',
        2: 'como a criança se movimenta, que desafios procura e como cuida de si',
        3: 'como a criança coordena os movimentos, cria gestos e cuida de si e dos colegas',
      },
      TS: {
        1: 'como o bebê explora materiais, sons e cores',
        2: 'como a criança explora materiais, sons e cores, e o que escolhe usar',
        3: 'que escolhas a criança faz ao criar e como fala sobre o que produziu',
      },
      EF: {
        1: 'como o bebê se comunica (olhares, gestos, balbucios) e reage às histórias e músicas',
        2: 'como a criança se comunica (gestos, palavras, frases), escuta e participa das histórias',
        3: 'como a criança conta, reconta e inventa histórias, e que hipóteses levanta sobre a escrita',
      },
      ET: {
        1: 'como o bebê explora os objetos (pegar, soltar, encher, esvaziar) e o que parece descobrir',
        2: 'que comparações e descobertas a criança faz ao explorar objetos e quantidades',
        3: 'que perguntas, comparações e explicações a criança faz sobre quantidades, espaços e transformações',
      },
    },
    experiencia: {
      EO: {
        1: ['brincadeiras de esconder e achar (paninho, cesto) e de imitar gestos e expressões, com o adulto próximo e atento às reações de cada bebê', 'espelho na altura dos bebês e objetos para explorarem juntos, observando como reagem a si mesmos e aos colegas'],
        2: ['faz de conta em pequenos grupos (casinha, cuidar de bonecas, mercado), com materiais para dividir', 'jogo de roda com o nome de cada criança e gestos de cumprimento, para se reconhecerem e reconhecerem os colegas'],
        3: ['faz de conta com papéis combinados pelo grupo (feira, consultório, oficina), em que as crianças negociam regras e funções', 'conversa e registro coletivo sobre as famílias, os gostos e as diferenças do grupo (fotos, desenhos), valorizando cada criança'],
      },
      CG: {
        1: ['circuito baixo e seguro (almofadas, túnel de pano, rampas) para engatinhar, rolar, se apoiar e explorar o espaço', 'brincadeiras com música e movimentos de balançar, bater palmas e imitar gestos, no colo ou no tapete'],
        2: ['circuito com obstáculos simples (pular, subir, passar por baixo, equilibrar), respeitando o ritmo de cada criança', 'brincadeiras cantadas com gestos e danças, explorando movimentos rápidos e lentos, altos e baixos'],
        3: ['brincadeiras tradicionais de correr, pular e se equilibrar (amarelinha, pular corda, pega-pega com combinados)', 'criação de uma sequência de movimentos ou de uma dança em pequenos grupos, para apresentar aos colegas'],
      },
      TS: {
        1: ['exploração de materiais sonoros (chocalhos, potes, tampas) e de músicas cantadas pelo adulto', 'exploração de tinta atóxica e de materiais com texturas e cores diferentes sobre papel grande no chão'],
        2: ['pintura com diferentes instrumentos (pincel grosso, esponja, mãos) em suportes grandes, no chão ou na parede', 'produção de sons com o corpo e com objetos do cotidiano, acompanhando músicas e brincadeiras cantadas'],
        3: ['desenho, pintura ou modelagem a partir de uma obra de arte, de um elemento da natureza ou de uma história', 'criação de uma pequena orquestra com instrumentos feitos pelo grupo, explorando sons fortes e fracos, longos e curtos'],
      },
      EF: {
        1: ['leitura de livros de pano ou cartonados, com o bebê no colo ou bem perto, nomeando as imagens e respondendo aos balbucios', 'cantigas, parlendas e brincadeiras com rimas, com gestos, olhando para os bebês'],
        2: ['contação de história com objetos ou fantoches, convidando as crianças a completar falas e repetir trechos', 'roda de conversa sobre um objeto, uma foto ou uma novidade trazida de casa, com tempo para cada criança falar'],
        3: ['leitura de uma história seguida de reconto pelas crianças, com você como escriba de um texto coletivo', 'brincadeiras com rimas, nomes e letras (por exemplo, com os nomes das crianças), em que elas levantam hipóteses sobre a escrita'],
      },
      ET: {
        1: ['cesto de tesouros com objetos de diferentes tamanhos, pesos, texturas e temperaturas, seguros para levar à boca', 'brincadeiras de encher e esvaziar, empilhar e derrubar, com potes e blocos grandes'],
        2: ['exploração com água, areia ou elementos da natureza, com potes para encher, esvaziar, comparar e transportar', 'brincadeiras de separar e contar objetos do cotidiano (por cor, tamanho, forma), com perguntas que instiguem comparações'],
        3: ['pequena investigação (plantar uma semente, observar o tempo, misturar cores), com registro das mudanças em desenhos ou fotos', 'jogos de contagem, comparação de quantidades e localização (em cima, embaixo, perto, longe) em situações de brincadeira'],
      },
    },
  };
  PS.propostaEI = (its, grupo, variacao) => {
    const first = its[0];
    const cp = first ? campoDe(first) : 'EO';
    const g = EI.rotina[grupo] ? grupo : 3;
    const v = EI.experiencia[cp][g][variacao % 2];
    return {
      tema: first ? PS.temaDe(first) : 'Tema da proposta',
      objetivos: its.length ? its.map((it) => `• ${norm(it.t).replace(/\.$/, '')} (${it.c}). Campo: ${norm(it.u)}.`).join('\n') : '• Escolha um objetivo de aprendizagem e desenvolvimento para esta proposta.',
      metodologia: [
        `Na rotina: ${EI.rotina[g].charAt(0).toLowerCase()}${EI.rotina[g].slice(1)}`,
        `1. ${EI.acolhida[g]}`,
        `2. A experiência: ${v}.`,
        `3. ${EI.mediacao[g]}`,
        `4. ${EI.encerramento[g]}`,
      ].join('\n'),
      recursos: `${EI.materiais[cp]} ${EI.seguranca[g]}`,
      avaliacao: `Observe ${EI.observar[cp][g]}. Registre com fotos, vídeos curtos, falas das crianças e produções, para o portfólio ou o relatório. O registro acompanha o desenvolvimento de cada criança, sem classificar nem comparar.`,
      tarefa: '',
    };
  };

  /* nomes na tela por etapa: 'EI' → Infantil; outra etapa → os de hoje */
  const TERMOS = {
    padrao: {
      aula: 'aula', aulas: 'aulas', Aula: 'Aula', Aulas: 'Aulas', plano: 'plano de aula', Plano: 'Plano de aula',
      tema: 'Tema da aula', hab: 'habilidade', habs: 'habilidades', Habs: 'Habilidades', codesLabel: 'Habilidades da BNCC desta aula',
      objetivos: 'Objetivos de aprendizagem', objetivosPh: 'O que os estudantes devem aprender?', metodologia: 'Metodologia',
      recursos: 'Recursos', avaliacao: 'Avaliação', tarefa: 'Tarefa de casa (opcional)', depois: 'Depois da aula: o que funcionou? (opcional)',
      depoisPh: 'Anote para ajustar a próxima aula', marcar: 'Aula dada ✓', registrada: 'Aula registrada como dada.',
      porSemana: 'Aulas/semana', comp: 'Componente', status: { none: 'Sem plano', draft: 'Rascunho', ready: 'Pronta', done: 'Dada' },
      pick: 'Buscar habilidade', pickOutros: 'Incluir outros anos', semPlanejado: 'Sem habilidade planejada',
    },
    EI: {
      aula: 'proposta', aulas: 'propostas', Aula: 'Proposta', Aulas: 'Propostas', plano: 'proposta de experiência', Plano: 'Proposta de experiência',
      tema: 'Tema da proposta', hab: 'objetivo', habs: 'objetivos', Habs: 'Objetivos', codesLabel: 'Objetivos da BNCC desta proposta',
      objetivos: 'Objetivos de aprendizagem e desenvolvimento', objetivosPh: 'O que as crianças podem viver e aprender nesta proposta?', metodologia: 'Como vai acontecer',
      recursos: 'Espaço e materiais', avaliacao: 'Observação e registro', tarefa: null, depois: 'Depois da proposta: o que as crianças fizeram e disseram? (opcional)',
      depoisPh: 'Uma fala, uma descoberta, um gesto que chamou sua atenção', marcar: 'Proposta realizada ✓', registrada: 'Proposta registrada como realizada.',
      porSemana: 'Propostas/semana', comp: 'Campos de experiência', status: { none: 'Sem proposta', draft: 'Rascunho', ready: 'Pronta', done: 'Realizada' },
      pick: 'Buscar objetivo', pickOutros: 'Incluir outros grupos etários', semPlanejado: 'Sem objetivo planejado',
    },
  };
  PS.termos = (etapa) => (etapa === 'EI' ? TERMOS.EI : TERMOS.padrao);
})();


/* ---------- exemplo para apresentação ---------- */
PS.demoProfile = () => ({
  nome: 'Ana', experiencia: 'comecando', redes: ['estadual'], uf: 'MG', // MG: nenhum feriado estadual em dia útil em 2027, então a demo continua com 206 dias
  etapas: ['EF2'], anos: ['EF6', 'EF7'], comps: ['ef:MA', 'ef:CI'],
  dias: [1, 2, 3, 4, 5], turnos: ['manha', 'tarde'],
  turmasPorAno: { EF6: { qtd: 2, turno: 'manha' }, EF7: { qtd: 1, turno: 'tarde' } },
  aulasPorAnoComp: { 'EF6|ef:MA': 5, 'EF6|ef:CI': 0, 'EF7|ef:MA': 5, 'EF7|ef:CI': 3 },
  duracao: 50, divisao: 'bimestre', inicio: '2027-02-01', fim: '2027-12-10', recessoIni: '2027-07-12', recessoFim: '2027-07-23',
  entrega: ['anual', 'quinzenal'], desafios: ['anual', 'aula', 'bncc'], demo: true,
});
