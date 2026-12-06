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
/* M9 · objetos de conhecimento juntados na bncc.json (Pedagógico 08, seção 6): no PDF da BNCC, eles ficam em linhas
   separadas da mesma célula, e a bncc.json junta com um espaço ("Múltiplos e divisores de um número natural Números
   primos e compostos"). Separa só pela lista revisada, nunca por regra automática; a barra fica; tira o marcador "• ".
   Port de launch/pedagogico/ferramentas/objetos-bncc.js, que também tem o teste que procura junções novas. */
const JUNTADOS = {
  'Planejamento de texto oral Exposição oral': ['Planejamento de texto oral', 'Exposição oral'], // EF01LP23, EF02LP24
  'Semântica Coesão': ['Semântica', 'Coesão'], // EF06LP12, EF07LP12
  'Estratégia de leitura Distinção de fato e opinião': ['Estratégia de leitura', 'Distinção de fato e opinião'], // EF67LP04
  'Efeitos de sentido Exploração da multissemiose': ['Efeitos de sentido', 'Exploração da multissemiose'], // EF67LP08, EF89LP07
  'Procedimentos de apoio à compreensão Tomada de nota': ['Procedimentos de apoio à compreensão', 'Tomada de nota'], // EF67LP24, EF89LP28
  'Textualização Progressão temática': ['Textualização', 'Progressão temática'], // EF67LP25, EF89LP29
  'Estratégias de leitura Apreciação e réplica': ['Estratégias de leitura', 'Apreciação e réplica'], // EF67LP28, EF89LP33
  'Construção da textualidade Relação entre textos': ['Construção da textualidade', 'Relação entre textos'], // EF67LP30, EF67LP31
  'Estratégias e procedimentos de leitura Relação do verbal com outras semioses': ['Estratégias e procedimentos de leitura', 'Relação do verbal com outras semioses'], // EF69LP32–34
  'Elementos paralinguísticos e cinésicos Apresentações orais': ['Elementos paralinguísticos e cinésicos', 'Apresentações orais'], // EF69LP40
  'Construção composicional e estilo Gêneros de divulgação científica': ['Construção composicional e estilo', 'Gêneros de divulgação científica'], // EF69LP42
  'Marcas linguísticas Intertextualidade': ['Marcas linguísticas', 'Intertextualidade'], // EF69LP43
  'Produção de textos orais Oralização': ['Produção de textos orais', 'Oralização'], // EF69LP53
  'Apreender o sentido geral dos textos Apreciação e réplica Produção/Proposta': ['Apreender o sentido geral dos textos', 'Apreciação e réplica', 'Produção/Proposta'], // EF89LP22
  'Esportes de campo e taco Esportes de rede/parede Esportes de invasão': ['Esportes de campo e taco', 'Esportes de rede/parede', 'Esportes de invasão'], // EF35EF05, EF35EF06
  'Esportes de marca Esportes de precisão': ['Esportes de marca', 'Esportes de precisão'], // EF67EF03–07
  'Múltiplos e divisores de um número natural Números primos e compostos': ['Múltiplos e divisores de um número natural', 'Números primos e compostos'], // EF06MA04–06
  'O mundo em conflito: a Primeira Guerra Mundial A questão da Palestina': ['O mundo em conflito: a Primeira Guerra Mundial', 'A questão da Palestina'], // EF09HI10–12
};
PS.separarObjetos = (lista) => {
  const out = [];
  (lista || []).flatMap((o) => { const s = String(o ?? '').replace(/\s+/g, ' ').trim().replace(/^•\s*/, ''); return JUNTADOS[s] ? JUNTADOS[s].slice() : [s]; })
    .forEach((x) => { if (x && !out.includes(x)) out.push(x); });
  return out;
};
/* a bncc.json → PS.B (os objetos já separados: tema, "melhor objeto", facetas, Planejamento e PDF recebem assim) */
PS.lerBNCC = (raw) => {
  const items = raw.items.map(([c, t, k, y, u, o]) => ({ c, t, k, y, u: u >= 0 ? raw.ctx[u] : '', o: PS.separarObjetos(o.map((i) => raw.ctx[i])) }));
  const byCode = {}; items.forEach((it) => { byCode[it.c] = it; });
  const comps = raw.comps.map(([id, nome, etapa, anos, pools]) => ({ id, nome, etapa, anos, pools }));
  const compById = {}; comps.forEach((c) => { compById[c.id] = c; });
  PS.B = { meta: raw.meta, comps, compById, items, byCode, cg: raw.competenciasGerais };
  return PS.B;
};
PS.loadBNCC = async () => {
  const r = await fetch('assets/data/bncc.json');
  PS.lerBNCC(await r.json());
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
/* Proteção de versão (HoP 3e2b676a, desenho 18, risco 1): um documento de uma versão mais nova do que este app conhece
   (ex.: v: 2, depois da S1) não é aberto, nem salvo por cima. Um site antigo guardado no aparelho mostra "Atualize a página"
   e não apaga nada: PS.save não grava enquanto PS.versaoNova estiver ligado. A importação de cópia já recusava (validateState). */
PS.VERSAO_DOC = 2; // v2: S1, planejamento por série (st.planos)
PS.docNovo = (s) => !!s && typeof s === 'object' && typeof s.v === 'number' && s.v > PS.VERSAO_DOC;
PS.versaoNova = false;
PS.load = () => {
  try { PS.state = JSON.parse(localStorage.getItem(PS.storeKey())) || null; } catch { PS.state = null; }
  if (PS.docNovo(PS.state)) { PS.versaoNova = true; PS.state = null; PS._cache = null; return null; }
  if (PS.state && !PS.state.profile) PS.state = null;
  if (PS.state) { PS.bindAulas(PS.state); PS.state.profile.entrega = PS.entregas(PS.state.profile); }
  PS._cache = null;
  return PS.state;
};
PS.onSaved = null; // a nuvem (cloud.js) se pendura aqui
PS.save = () => {
  if (PS.versaoNova && !PS.isDemo()) return; // documento de versão mais nova: não grava por cima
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
/* dia em que o ano foi montado (conta o teste de 7 dias): data válida e nunca no futuro; senão, agora */
const criadoValido = (v) => { const t = typeof v === 'string' ? Date.parse(v) : NaN, agora = Date.now(); return Number.isFinite(t) && t <= agora + 864e5 ? new Date(Math.min(t, agora)).toISOString() : new Date(agora).toISOString(); };
PS.validateState = (raw) => {
  const fail = (m) => { throw new Error(m); };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const ISO = /^\d{4}-\d{2}-\d{2}$/, ID = /^[A-Za-z0-9_-]{1,32}$/, CODE = /^[A-Z0-9]{4,16}$/, WORD = /^[A-Za-z0-9:_-]{1,20}$/;
  const SLOT = /^[0-6]\|(manha|tarde|noite)\|\d{1,2}$/, LESSON = /^\d{4}-\d{2}-\d{2}\|[0-6]\|(manha|tarde|noite)\|\d{1,2}$/;
  const codes = (a) => (Array.isArray(a) ? [...new Set(a.filter((c) => typeof c === 'string' && CODE.test(c)))] : []);
  if (!isObj(raw)) fail('O arquivo não tem um ano letivo do ProfSimple.');
  if (raw.v !== undefined && !(Number.isInteger(raw.v) && raw.v >= 1 && raw.v <= PS.VERSAO_DOC)) fail('Este arquivo é de uma versão do ProfSimple que este app ainda não conhece.');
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
    if (/^(EI|EF|EM)\d\|((ei|ef|em):[A-Z]{2,4}|outro:[A-Za-z0-9_-]{1,32})$/.test(k)) p.aulasPorAnoComp[k] = Math.max(0, Math.min(15, Math.round(Number(v) || 0)));
  });
  // B1 · componentes fora da BNCC, para "Refazer as perguntas iniciais": { id, nome, area, anos, eixo?, competencias? }
  if (Array.isArray(p0.outros)) {
    const vistos = new Set();
    p.outros = p0.outros.filter((o) => isObj(o) && ID.test(o.id) && !vistos.has(o.id) && vistos.add(o.id) && str(o.nome, 60).trim()).slice(0, 20).map((o) => {
      const x = { id: o.id, nome: str(o.nome, 60).trim(), area: PS.AREAS_OUTRO[o.area] ? o.area : null, anos: [...new Set((Array.isArray(o.anos) ? o.anos : []).filter((k) => typeof k === 'string' && /^(EF|EM)\d$/.test(k)))] };
      if (x.anos.some((k) => k.startsWith('EM'))) { x.eixo = soEixo(o.eixo); x.competencias = soCompetencias(o.competencias); }
      return x;
    });
  }
  // S1-16 · escolas: rótulo curto (até 40 caracteres), até 10, sem repetir
  if (Array.isArray(p0.escolas)) {
    const ids = new Set(), nomes = new Set();
    p.escolas = p0.escolas.filter((e) => isObj(e) && ID.test(e.id) && !ids.has(e.id)).map((e) => ({ id: e.id, nome: str(e.nome, 40).replace(/\s+/g, ' ').trim() }))
      .filter((e) => e.nome && !nomes.has(e.nome.toLowerCase()) && ids.add(e.id) && nomes.add(e.nome.toLowerCase())).slice(0, 10);
  }
  if (!ISO.test(p.inicio) || !ISO.test(p.fim) || p.fim <= p.inicio) fail('As datas de início e fim do ano letivo estão inválidas.');
  if (!Array.isArray(p.dias) || !p.dias.length || !p.dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) fail('Os dias de aula estão inválidos.');
  if (!Array.isArray(p.turnos) || !p.turnos.length || !p.turnos.every((t) => PS.TURNOS[t])) fail('Os turnos estão inválidos.');
  if (!PS.DIVISOES[p.divisao]) fail('A divisão do ano (bimestre, trimestre ou semestre) está inválida.');
  if (!(p.duracao >= 20 && p.duracao <= 120)) fail('A duração das aulas está inválida.');
  if (p.uf && !PS.UFS.includes(p.uf)) fail('O estado (UF) está inválido.');

  if (!Array.isArray(raw.turmas) || !raw.turmas.length) fail('O arquivo não tem turmas.');
  const turmas = raw.turmas.map((t) => {
    if (!isObj(t) || !ID.test(t.id) || !/^(EI|EF|EM)\d$/.test(t.anoKey) || !PS.TURNOS[t.turno]) fail('Uma das turmas do arquivo está inválida.');
    const o = { id: t.id, nome: str(t.nome, 60) || PS.turmaNome(t.anoKey, 'A'), anoKey: t.anoKey, etapa: t.anoKey.slice(0, 2), ano: Number(t.anoKey.slice(2)), turno: t.turno };
    if ((p.escolas || []).some((e) => e.id === t.escolaId)) o.escolaId = t.escolaId; // S1-16
    return o;
  });
  const tIds = new Set(turmas.map((t) => t.id));
  if (tIds.size !== turmas.length) fail('Há turmas repetidas no arquivo.');
  const atribs = (Array.isArray(raw.atribs) ? raw.atribs : []).map((a) => {
    if (!isObj(a) || !ID.test(a.id) || !tIds.has(a.turmaId) || !/^(ei|ef|em):[A-Z]{2,4}$/.test(a.comp)) fail('Uma das aulas por turma (componente) do arquivo está inválida.');
    const o = { id: a.id, turmaId: a.turmaId, comp: a.comp, aulas: Math.max(0, Math.min(15, Math.round(Number(a.aulas) || 0))), cor: Math.max(0, Math.round(Number(a.cor) || 0)) };
    if (/:OUT$/.test(a.comp)) { // B1 · componente fora da BNCC: nome, área e, no Médio, eixo e competências comuns (só os números)
      const et = turmas.find((t) => t.id === a.turmaId).etapa;
      if (et === 'EI') fail('Uma das aulas por turma (componente) do arquivo está inválida.'); // a Infantil não tem "Outros"
      Object.assign(o, { comp: `${et.toLowerCase()}:OUT`, nome: str(a.nome, 60).replace(/\s+/g, ' ').trim() || 'Componente fora da BNCC', area: PS.AREAS_OUTRO[a.area] ? a.area : null });
      if (ID.test(a.outro)) o.outro = a.outro;
      if (et === 'EM') { o.eixo = soEixo(a.eixo); o.competencias = soCompetencias(a.competencias); }
    }
    if (a.separarDuplas === true) o.separarDuplas = true; // B3: "Sempre separar as aulas duplas nesta turma"
    if (a.planoProprio === true) o.planoProprio = true; // S1-2: "Esta turma usa um planejamento próprio"
    return o;
  });
  const aIds = new Set(atribs.map((a) => a.id));
  if (aIds.size !== atribs.length) fail('Há componentes repetidos no arquivo.');

  const grade = {};
  if (isObj(raw.grade)) Object.entries(raw.grade).forEach(([k, v]) => { if (SLOT.test(k) && aIds.has(v)) grade[k] = v; });
  /* B1 · conteúdos por período: texto (1 a 300), código da rede (nunca da BNCC: um código da BNCC vira relacionada), origem,
     relacionadas (até 5 códigos da BNCC). Até 320 por período: a lista não perde nada quando a divisão do ano muda. */
  const itensValidos = (lista) => {
    const ids = new Set();
    return (Array.isArray(lista) ? lista : []).slice(0, 320).map((x) => {
      if (!isObj(x)) return null;
      const texto = str(x.texto, 300).replace(/\s+/g, ' ').trim(); if (!texto) return null;
      let id = ID.test(x.id) && !ids.has(x.id) ? x.id : PS.uid(); while (ids.has(id)) id = PS.uid(); ids.add(id);
      const it = { id, tipo: ['conteudo', 'rede', 'desdobramento'].includes(x.tipo) ? x.tipo : 'conteudo', texto, origem: x.origem === 'escola' ? 'escola' : 'voce', relacionadas: codes(x.relacionadas).filter((c) => CODIGO_BNCC.test(c)) };
      const cod = typeof x.codigo === 'string' ? x.codigo.trim() : '';
      if (CODIGO_BNCC.test(cod)) { if (!it.relacionadas.includes(cod)) it.relacionadas.push(cod); } else if (CODIGO_REDE.test(cod)) it.codigo = cod;
      it.relacionadas = it.relacionadas.slice(0, MAX_RELACIONADAS);
      if (it.tipo === 'desdobramento' && typeof x.base === 'string' && CODIGO_BNCC.test(x.base)) it.base = x.base;
      return it;
    }).filter(Boolean);
  };
  const plan = {};
  if (isObj(raw.plan)) Object.entries(raw.plan).forEach(([k, v]) => {
    if (!aIds.has(k) || !isObj(v) || !Array.isArray(v.periodos)) return;
    plan[k] = { periodos: v.periodos.slice(0, 4).map(codes), removidas: codes(v.removidas) };
    if (Array.isArray(v.itens)) plan[k].itens = v.itens.slice(0, 4).map(itensValidos); // B1 (e o item 5, depois)
  });
  /* S1 · planejamento por série (v: 2): só as chaves que alguma turma usa hoje (série, com ou sem escola, ou turma:<id>) */
  const planos = {};
  if (raw.v === 2 && isObj(raw.planos)) {
    const tmp = { profile: p, turmas, atribs }, usadas = new Set(atribs.map((a) => PS.chavePlano(a, tmp)));
    const limpaPlano = (v) => {
      if (!isObj(v) || !Array.isArray(v.periodos)) return null;
      const o = { periodos: v.periodos.slice(0, 4).map(codes), removidas: codes(v.removidas) };
      if (Array.isArray(v.itens)) o.itens = v.itens.slice(0, 4).map(itensValidos);
      return o;
    };
    Object.entries(raw.planos).forEach(([k, v]) => { if (usadas.has(k)) { const o = limpaPlano(v); if (o) planos[k] = o; } });
    /* a limpeza mudou a chave de uma turma (escola que não existe, "Outros" sem id válido): o planejamento vai junto */
    const rawSt = { profile: { escolas: Array.isArray(p0.escolas) ? p0.escolas : [] }, turmas: raw.turmas, atribs: raw.atribs };
    atribs.forEach((a) => {
      const k2 = PS.chavePlano(a, tmp); if (planos[k2]) return;
      const ra = raw.atribs.find((x) => isObj(x) && x.id === a.id);
      let k1 = null; try { k1 = PS.chavePlano(ra, rawSt); } catch (e) { k1 = null; }
      if (k1 && k1 !== k2 && Object.prototype.hasOwnProperty.call(raw.planos, k1)) { const o = limpaPlano(raw.planos[k1]); if (o) planos[k2] = o; }
    });
  }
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
  const out = { v: raw.v === 2 ? 2 : 1, profile: p, turmas, atribs, grade, unplaced, cal, aulas, semAula, flags, createdAt: criadoValido(raw.createdAt) };
  if (out.v === 1 || isObj(raw.plan)) out.plan = plan; // o planejamento por turma de antes (v: 1); no v: 2 fica intacto por uma versão
  if (out.v === 2) out.planos = planos; // v: 1 converte na primeira leitura (PS.converterPlanos)
  if (isObj(raw.avisos)) { // S1-13 (aviso da conversão) e avisos dispensados
    const av = {};
    if (Array.isArray(raw.avisos.conversao)) av.conversao = raw.avisos.conversao.filter((x) => isObj(x) && typeof x.chave === 'string' && x.chave.length <= 80 && Array.isArray(x.atribs))
      .map((x) => ({ chave: x.chave, atribs: x.atribs.filter((id) => aIds.has(id)) })).filter((x) => x.atribs.length > 1).slice(0, 40);
    if (Array.isArray(raw.avisos.vistos)) av.vistos = [...new Set(raw.avisos.vistos.filter((x) => typeof x === 'string' && x.length <= 80))].slice(0, 500);
    if (Object.keys(av).length) out.avisos = av;
  }
  if (isObj(raw.limites)) { // do antigo plano Grátis (até 05/12): turma escolhida e planos criados por mês. Não é mais usado; fica para documentos antigos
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
  if (isObj(raw.duplas)) { // B3 · aula dupla: escolha do professor por bloco, na chave da 1ª aula (id de aula de hoje)
    const du = {};
    Object.entries(raw.duplas).slice(0, 3000).forEach(([k, v]) => { if (LESSON.test(k) && ['separar', 'juntar'].includes(v)) du[k] = v; });
    out.duplas = du;
  }
  if (isObj(raw.semAvanco)) { // S2 · não houve aula e aula de avaliação, por aula (sem dado de aluno)
    const sa = {}, alvo = (x) => typeof x === 'string' && (LESSON.test(x) || /^semAula:[\w|:-]{1,80}$/.test(x));
    Object.entries(raw.semAvanco).slice(0, 3000).forEach(([k, m]) => {
      if (!LESSON.test(k) || !isObj(m) || !aIds.has(m.atribId) || !['naoHouve', 'avaliacao'].includes(m.tipo)) return;
      const o = { atribId: m.atribId, tipo: m.tipo, empurra: m.empurra !== false, em: ISO.test(m.em) ? m.em : k.slice(0, 10), mov: [] };
      if (m.tipo === 'naoHouve' && PS.MOTIVOS_SEM_AULA[m.motivo]) o.motivo = m.motivo;
      if (o.motivo === 'outro') { const t = str(m.outro, 200).replace(/\s+/g, ' ').trim().slice(0, 60); if (t) o.outro = t; }
      if (Number.isInteger(m.n) && m.n >= 2 && m.n <= 3) o.n = m.n;
      if (Array.isArray(m.mov)) o.mov = m.mov.filter((x) => Array.isArray(x) && x.length === 2 && LESSON.test(x[0]) && alvo(x[1])).slice(0, 400).map((x) => [x[0], x[1]]);
      sa[k] = o;
    });
    if (Object.keys(sa).length) out.semAvanco = sa;
  }
  if (isObj(raw.extras)) { // S2-7 · "Levar para o 2º bimestre" só nesta turma: códigos da BNCC ou ids de conteúdo ("Outros")
    const ex = {};
    Object.entries(raw.extras).forEach(([id, porP]) => {
      if (!aIds.has(id) || !isObj(porP)) return;
      const e = {};
      Object.entries(porP).forEach(([pp, l]) => { if (/^[0-3]$/.test(pp) && Array.isArray(l)) { const v = [...new Set(l.filter((c) => typeof c === 'string' && (CODIGO_BNCC.test(c) || ID.test(c))))].slice(0, 100); if (v.length) e[pp] = v; } });
      if (Object.keys(e).length) ex[id] = e;
    });
    if (Object.keys(ex).length) out.extras = ex;
  }
  PS.bindAulas(out);
  return out;
};

PS.turma = (id) => PS.state.turmas.find((t) => t.id === id);
PS.atrib = (id) => PS.state.atribs.find((a) => a.id === id);
PS.color = (a) => PS.COLORS[(a?.cor ?? 0) % PS.COLORS.length];

/* ---------- B1 · componentes "Outros", fora da BNCC (Pedagógico 07, seção 4; desenho em launch/engenharia/10) ----------
   Componente com nome livre (atribs[].comp 'ef:OUT' ou 'em:OUT', atribs[].nome), área mais próxima (atribs[].area, só para
   escolher as estratégias do rascunho e a pergunta de saída) e, no Médio, eixo estruturante e competências comuns da
   Res. CNE/CEB nº 4/2025 (atribs[].eixo e atribs[].competencias, só os números). Os conteúdos são do professor
   (plan[atribId].itens, uma lista por período): o app distribui nas aulas com a mesma conta das habilidades (habSlot) e
   nunca inventa conteúdo nem liga habilidade da BNCC sozinho (07, seção 4.4). profile.outros guarda os componentes para
   "Refazer as perguntas iniciais"; atribs[].outro liga cada turma ao componente. A Infantil não tem "Outros". */
PS.AREAS_OUTRO = { LGG: { nome: 'Linguagens', grupo: 'LP' }, MAT: { nome: 'Matemática', grupo: 'MA' }, CNT: { nome: 'Ciências da Natureza', grupo: 'CN' }, CHS: { nome: 'Ciências Humanas', grupo: 'CH' } };
PS.AREA_OUTRA = 'Outra'; // sem área: as estratégias de Humanas, como o PS.compGroup já faz
PS.ehOutro = (a) => !!a && /:OUT$/.test(a.comp || '');
PS.nomeAtrib = (a) => (PS.ehOutro(a) ? a.nome || 'Componente fora da BNCC' : PS.compNome(a.comp));
/* turmas com o mesmo componente (copiar planejamento e plano): o comp, ou o componente "Outros" de origem */
PS.chaveComp = (a) => (PS.ehOutro(a) ? `outro:${a.outro || a.id}` : a.comp);
PS.grupoDaAtrib = (a) => (PS.ehOutro(a) ? (PS.AREAS_OUTRO[a.area] || {}).grupo || 'CH' : PS.compGroup(a.comp));
PS.nomeArea = (area) => (PS.AREAS_OUTRO[area] ? PS.AREAS_OUTRO[area].nome : PS.AREA_OUTRA);
PS.atribLabel = (a) => `${PS.nomeTurma(PS.turma(a.turmaId))} · ${PS.nomeAtrib(a)}`; // S1-16: com a escola, quando há turmas de escolas diferentes
const MAX_ITENS = 80; // por período, ao adicionar ou colar
const MAX_RELACIONADAS = 5;
const CODIGO_BNCC = /^E[IFM]\d{2}[A-Z]{2,3}\d{2,3}$/;
const CODIGO_REDE = /^[\w*./-]{1,20}$/;
const limpa = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const soEixo = (v) => (Number.isInteger(v) && v >= 1 && v <= 4 ? v : null);
const soCompetencias = (v) => (Array.isArray(v) ? [...new Set(v.filter((n) => Number.isInteger(n) && n >= 1 && n <= 10))].sort((x, y) => x - y) : []);
const relacionadasValidas = (v) => (Array.isArray(v) ? [...new Set(v.filter((c) => typeof c === 'string' && CODIGO_BNCC.test(c) && (!PS.B || PS.B.byCode[c])))].slice(0, MAX_RELACIONADAS) : []);
/* atribuição de um componente "Outros" numa turma */
PS.atribOutro = (o, t, n, cor) => {
  const a = { id: PS.uid(), turmaId: t.id, comp: `${t.etapa.toLowerCase()}:OUT`, aulas: n, cor, outro: o.id, nome: o.nome, area: PS.AREAS_OUTRO[o.area] ? o.area : null };
  if (t.etapa === 'EM') { a.eixo = soEixo(o.eixo); a.competencias = soCompetencias(o.competencias); }
  return a;
};
/* textos exatos da Res. CNE/CEB nº 4/2025: os 4 eixos estruturantes (art. 11) e as 10 competências comuns (Anexo).
   Copiados de launch/pedagogico/ferramentas/itinerarios-res4-2025.js sem corrigir: "com o fortalecimento seu
   protagonismo" (eixo 4) e "metas pessoais, profissional e acadêmicas" (competência 9) são do original. Na tela,
   "Eixo 2 · Mediação e Intervenção Sociocultural" e "Competência comum 1", nunca como código da BNCC. */
PS.ITINERARIOS = {
  fonte: {"norma":"Resolução CNE/CEB nº 4, de 12 de maio de 2025","publicacao":"Diário Oficial da União, 13/05/2025, Seção 1, p. 36","url":"https://www.in.gov.br/en/web/dou/-/resolucao-cne/ceb-n-4-de-12-de-maio-de-2025-628899363","urlMec":"https://www.gov.br/mec/pt-br/cne/pdf/normas-classificadas-por-assunto/diretrizes-para-a-educacao-basica/rceb004_25.pdf","eixos":"art. 11, incisos I a IV","competencias":"Anexo, \"Competências comuns para a oferta dos itinerários formativos de aprofundamento nas áreas de conhecimento\", itens 1 a 10"},
  eixos: [
    { n: 1, nome: "Método, Conhecimento e Ciência",
      texto: "Método, Conhecimento e Ciência: tem por objetivo promover a investigação científica e a compreensão dos processos, práticas e métodos próprios das diferentes ciências para a identificação, compreensão e análise de fenômenos naturais, sociais, culturais, históricos e linguísticos;" },
    { n: 2, nome: "Mediação e Intervenção Sociocultural",
      texto: "Mediação e Intervenção Sociocultural: tem como objetivo promover a mediação como ferramenta eficaz na resolução de conflitos, além de fomentar a construção, tanto individual quanto coletiva, de iniciativas de intervenção social que contribuam para a transformação das realidades local, regional, nacional e global;" },
    { n: 3, nome: "Inovação e Intervenção Tecnológica",
      texto: "Inovação e Intervenção Tecnológica: tem por objetivo promover processos de criação individual e coletiva de inovações para a resolução de desafios presentes nos diversos contextos da vida social em escala local, regional, nacional e global; e" },
    { n: 4, nome: "Mundo do Trabalho e Transformação Social",
      texto: "Mundo do Trabalho e Transformação Social: tem por objetivo promover processos de reconhecimento, compreensão e experimentação capazes de aproximar os jovens das dinâmicas próprias da transformação social e do mundo do trabalho, reconhecendo-os e estimulando sua autonomia enquanto Agentes Sociais, Políticos, Culturais e Profissionais, contribuindo para sua formação básica para o mundo do trabalho e para a cidadania, com o fortalecimento seu protagonismo." },
  ],
  competencias: [
    { n: 1,
      texto: "Aplicar o método científico, mobilizando suas diversas formas de estruturação e arquiteturas epistemológicas, para construir e sistematizar conhecimentos, em interação com os saberes e valores ancestrais, exercitando a autonomia investigativa na compreensão de fenômenos naturais, sociais, culturais, históricos e linguísticos por meio de metodologias e conhecimentos entre áreas." },
    { n: 2,
      texto: "Comunicar, com clareza, objetividade e de forma acessível, informações fundamentadas em conhecimentos das ciências e da filosofia, utilizando diferentes linguagens e ferramentas tecnológicas e exercitando práticas comprometidas com a democratização dos conhecimentos acumulados pela humanidade, o diálogo intercultural, a equidade, a justiça social, a sustentabilidade e a transformação das comunidades escolares e dos territórios." },
    { n: 3,
      texto: "Valorizar a contribuição de grupos historicamente marginalizados na construção do conhecimento científico, filosófico e tecnológico, bem como na circulação de repertórios de saberes ancestrais e tradicionais; reconhecendo e atuando para superar as barreiras culturais, econômicas, políticas e sociais que diminuem ou impedem o protagonismo das mulheres, da população negra e quilombola, das populações do campo, das águas e das florestas, dos povos originários, da população LGBTQIAPN+ e das pessoas com deficiência, desconstruindo visões machistas, capacitistas, homofóbicas, racistas e eurocêntricas." },
    { n: 4,
      texto: "Analisar a história, as dinâmicas e as diversas expressões culturais dos movimentos sociais protagonizados por grupos historicamente marginalizados na luta pela afirmação, promoção, proteção e defesa dos direitos humanos, compreendendo suas pautas e reivindicações e seus impactos na construção de uma sociedade mais diversa, justa e equitativa." },
    { n: 5,
      texto: "Propor ações de intervenção social, analisando com base em dados, as desigualdades históricas e estruturais que impactam diferentes grupos sociais, atuando de forma individual e coletiva no desenvolvimento de iniciativas para a promoção e defesa dos direitos humanos e da justiça social, exercitando seu protagonismo e participação em processos democráticos de mobilização, tomada de decisões e acompanhamento e controle social das políticas públicas." },
    { n: 6,
      texto: "Utilizar a mediação como ferramenta de resolução de conflitos de ordem pessoal e coletiva, na sua participação social em esfera local, regional e global, exercitando o diálogo, a empatia e a escuta ativa nas estratégias de negociação, argumentação e tomada de decisão, considerando diferentes perspectivas culturais, sociais e políticas para construir soluções colaborativas, sustentáveis e éticas no enfrentamento às desigualdades, no combate da violência e na defesa e fortalecimento de instituições democráticas." },
    { n: 7,
      texto: "Propor soluções para desafios sociais complexos relacionados aos diferentes campos da vida comum, em áreas como saúde pública, economia e emergência climática, articulando conhecimentos teóricos e práticos em perspectivas interdisciplinares, utilizando análise de dados, padrões e variações em fenômenos naturais e dinâmicas sociais na formulação e validação de modelos para a compreensão e resolução de problemas contemporâneos." },
    { n: 8,
      texto: "Implementar iniciativas e soluções inovadoras, com uso de tecnologias emergentes, que contribuam para a solução de problemas complexos, exercitando o comportamento investigativo, com a mobilização de estratégias de pesquisa e inovação científica, com compromisso na promoção do bem-estar coletivo e da sustentabilidade socioambiental." },
    { n: 9,
      texto: "Desenvolver um projeto de vida integrando autoconhecimento, o compromisso com o bem-estar coletivo e a sustentabilidade socioambiental definindo objetivos e metas pessoais, profissional e acadêmicas de forma a conciliar aspirações individuais com ações coletivas transformadoras que dialoguem com o mundo do trabalho e com desafios locais, regionais, nacionais e globais." },
    { n: 10,
      texto: "Mobilizar conhecimentos, atitudes e valores para planejar e executar projetos compartilhados de curto, médio e longo prazo conectados às demandas sociais, econômicas e profissionais contemporâneas, exercitando cooperação, liderança colaborativa e autorregulação socioemocional." },
  ],
};
PS.eixoDescricao = (n) => { const e = PS.ITINERARIOS.eixos.find((x) => x.n === n); return e ? e.texto.slice(e.nome.length + 2).replace(/(;\s*e|;)$/, '.') : null; };
PS.rotuloEixo = (n) => { const e = PS.ITINERARIOS.eixos.find((x) => x.n === n); return e ? `Eixo ${n} · ${e.nome}` : null; };
PS.rotuloCompetencia = (n) => (PS.ITINERARIOS.competencias.some((x) => x.n === n) ? `Competência comum ${n}` : null);

/* Monta turmas, atribuições, grade e planejamento a partir das respostas do onboarding */
PS.buildFromProfile = (p) => {
  p.entrega = PS.entregas(p);
  const st = { v: 2, profile: p, turmas: [], atribs: [], grade: {}, unplaced: {}, cal: { ignorar: [], eventos: [], periodEnds: null }, planos: {}, aulas: {}, semAula: {}, flags: {}, createdAt: new Date().toISOString() };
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
  // B1 · componentes fora da BNCC: um por ano escolhido, em cada turma desse ano (a Infantil não tem)
  (p.outros || []).forEach((o) => {
    st.turmas.forEach((t) => {
      if (t.etapa === 'EI' || !(o.anos || []).includes(t.anoKey)) return;
      const n = p.aulasPorAnoComp[`${t.anoKey}|outro:${o.id}`] ?? 2;
      if (n > 0) st.atribs.push(PS.atribOutro(o, t, n, cor++));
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
  const byId = {}; lessons.forEach((L) => { byId[L.id] = L; });
  const blocoDe = blocosDaGrade(byAtrib, p);
  /* S2-2 · aulas sem avanço (st.semAvanco): L.semAvanco (o tipo), L.marca (id da marca) e L.q, a posição de conteúdo
     (k menos as aulas sem avanço que empurram, antes dela no período). L.K = kTotal: o mesmo K de sempre. Uma marca na
     1ª aula de um bloco junto vale para as n aulas do bloco (S2-14). */
  const semAv = {};
  Object.entries(st.semAvanco || {}).forEach(([id, m]) => {
    const L = byId[id]; if (!L || !m || L.atribId !== m.atribId) return;
    const b = blocoDe[id], n = Math.max(1, Math.min(3, Number(m.n) || 1));
    (b && b.ids[0] === id ? b.ids.slice(0, n) : [id]).forEach((x) => { if (byId[x] && byId[x].atribId === m.atribId) semAv[x] = { tipo: m.tipo, empurra: m.empurra !== false, marca: id }; });
  });
  Object.values(byAtrib).forEach((arr) => {
    const antes = {};
    arr.forEach((L) => {
      L.K = L.kTotal; L.q = L.k - (antes[L.p] || 0);
      const s = semAv[L.id]; if (!s) return;
      L.semAvanco = s.tipo; L.marca = s.marca;
      if (s.empurra) antes[L.p] = (antes[L.p] || 0) + 1;
    });
  });
  PS._cache = { days, info, periods, lessons, byAtrib, byDate, hol, byId, blocoDe };
  return PS._cache;
};
/* B3 · aula dupla (Pedagógico 07, seção 3.1): aulas da mesma turma e componente, no mesmo dia e turno, em horários
   seguidos (slots i e i+1). Aqui só os candidatos, calculados da grade, sem salvar; se o bloco vira um plano só,
   juntaBloco decide na hora (depende dos planos e das escolhas do professor). Regras:
   - o intervalo do turno (depois do slot intervaloApos, quando o perfil tem intervalo > 0) parte a sequência; duas
     aulas sozinhas, uma de cada lado do intervalo, viram um candidato marcado com intervalo (não junta sozinho);
   - até 3 aulas formam um bloco; 4 viram 2 + 2, 5 viram 3 + 2 e 6 viram 3 + 3;
   - Educação Infantil: nunca (07, 3.3). */
const blocosDaGrade = (byAtrib, p) => {
  const blocoDe = {};
  const marca = (atribId, ls, intervalo) => { const b = { atribId, ids: ls.map((L) => L.id), intervalo }; ls.forEach((L) => { blocoDe[L.id] = b; }); };
  const fecha = (atribId, run) => {
    if (run.length < 2) return;
    const h = PS.turnoHorario(run[0].turno, p), corte = h.intervalo > 0 ? PS.TURNOS[run[0].turno].intervaloApos : -1;
    const partes = [[]];
    run.forEach((L, i) => { if (i && L.idx === corte) partes.push([]); partes[partes.length - 1].push(L); });
    if (partes.length === 2 && partes[0].length === 1 && partes[1].length === 1) { marca(atribId, run, true); return; }
    partes.filter((x) => x.length >= 2).forEach((x) => {
      const k = Math.ceil(x.length / 3), base = Math.floor(x.length / k), resto = x.length % k;
      let pos = 0;
      for (let j = 0; j < k; j++) { const n = base + (j < resto ? 1 : 0); marca(atribId, x.slice(pos, pos + n), false); pos += n; }
    });
  };
  Object.entries(byAtrib).forEach(([atribId, arr]) => {
    const a = PS.atrib(atribId), t = a && PS.turma(a.turmaId);
    if (!t || t.etapa === 'EI') return;
    let run = [];
    arr.forEach((L) => {
      const ant = run[run.length - 1];
      if (ant && ant.date === L.date && ant.turno === L.turno && L.idx === ant.idx + 1) run.push(L);
      else { fecha(atribId, run); run = [L]; }
    });
    fecha(atribId, run);
  });
  return blocoDe;
};

/* ---------- planejamento anual ----------
   S1 (desenho launch/engenharia/18; regras do Pedagógico 10, S1-1 a S1-16): um planejamento por série e componente,
   em st.planos[chave], compartilhado pelas turmas com a mesma escola, o mesmo ano ou série e o mesmo componente.
   - chave da série: 'EF6|ef:MA', 'EF6|outro:<id>' ou, com escola, 'EF6|e:<id da escola>|ef:MA'; turma com planejamento
     próprio (atribs[].planoProprio): 'turma:<atribId>';
   - PS.planFor(atribId) continua sendo a porta única: devolve o planejamento da chave da turma (as telas mudam o objeto);
   - o ritmo continua por turma (L.k, L.kTotal): cada turma anda no planejamento comum com as próprias aulas (S1-5);
   - st.plan (um por turma, até 06/12) fica intacto por uma versão: volta atrás e apps antigos. A conversão (S1-12, S1-13)
     roda uma vez, na primeira leitura de um documento sem v: 2, e nunca muda plano de aula. */
const escolaValida = (st, id) => !!id && (st.profile.escolas || []).some((e) => e.id === id);
PS.chaveSerie = (a, st = PS.state) => {
  const t = a && st.turmas.find((x) => x.id === a.turmaId); if (!t) return null;
  return `${t.anoKey}|${escolaValida(st, t.escolaId) ? `e:${t.escolaId}|` : ''}${PS.chaveComp(a)}`;
};
PS.chavePlano = (a, st = PS.state) => (a && a.planoProprio ? `turma:${a.id}` : PS.chaveSerie(a, st));
PS.atribsDoPlano = (chave, st = PS.state) => st.atribs.filter((a) => PS.chavePlano(a, st) === chave)
  .sort((x, y) => (st.turmas.find((t) => t.id === x.turmaId)?.nome || '').localeCompare(st.turmas.find((t) => t.id === y.turmaId)?.nome || '', 'pt-BR'));
/* a distribuição automática de um grupo de turmas: o peso de cada período é a soma das aulas das turmas (S1-6) */
const distribuicao = (st, ids, velho) => {
  const a = st.atribs.find((x) => x.id === ids[0]), t = a && st.turmas.find((x) => x.id === a.turmaId); if (!t) return null;
  const C = PS.compute(), N = C.periods.length;
  if (PS.ehOutro(a)) { // B1: nada a distribuir (os conteúdos são do professor). Mudou a divisão do ano: os itens ficam, nenhum se perde
    const itens = Array.from({ length: N }, () => []);
    ((velho && velho.itens) || []).forEach((lista, i) => (lista || []).forEach((x) => itens[Math.min(i, N - 1)].push(x)));
    return { periodos: Array.from({ length: N }, () => []), removidas: [], itens };
  }
  const items = PS.itemsFor(a.comp, t.anoKey);
  const w = C.periods.map((pr) => ids.reduce((s, id) => s + (C.byAtrib[id] || []).filter((L) => L.p === pr.i).length, 0));
  let periodos;
  if (t.etapa === 'EI') periodos = PS.distribuirEI(items, N); // os 5 campos em todos os períodos
  else if (t.etapa === 'EM') periodos = PS.distribuirEM(a.comp, t.ano, w); // intercalado pelo eixo do Médio
  else if (PS.INTERCALAR.has(a.comp)) periodos = PS.distribuirComEixo(items, w, PS.eixoDe, a.comp === 'ef:LP' ? 'linha' : 'eixo');
  else { // demais componentes do Fundamental: fatias contínuas na ordem dos códigos
    const codes = items.map((it) => it.c); let pos = 0;
    periodos = PS.metas(codes.length, w).map((n) => { const x = codes.slice(pos, pos + n); pos += n; return x; });
  }
  return { periodos, removidas: [] };
};
PS.distribute = (st, atribId) => {
  if (st === PS.state) PS.converterPlanos(st); // documento antigo: converte antes de mexer
  const a = st.atribs.find((x) => x.id === atribId); if (!a) return;
  if (!st.planos) st.planos = {};
  const chave = PS.chavePlano(a, st), ids = PS.atribsDoPlano(chave, st).map((x) => x.id);
  const pl = distribuicao(st, ids.length ? ids : [atribId], st.planos[chave]);
  if (pl) st.planos[chave] = pl;
};
const planoOk = (pl, N, outro) => !!pl && Array.isArray(pl.periodos) && pl.periodos.length === N && (!outro || (Array.isArray(pl.itens) && pl.itens.length === N));
PS.planFor = (atribId) => {
  const st = PS.state; PS.converterPlanos(st);
  const a = PS.atrib(atribId), N = PS.compute().periods.length, chave = PS.chavePlano(a, st);
  if (!planoOk(st.planos[chave], N, PS.ehOutro(a))) PS.distribute(st, atribId);
  return st.planos[chave];
};
/* S1-12 e S1-13 · conversão do planejamento por turma (st.plan) para o da série (st.planos). Nunca toca em aulas, semAula
   nem duplas. Editado = diferente do que a distribuição automática daria hoje para aquela turma sozinha. */
const normPlano = (pl) => JSON.stringify({ p: (pl.periodos || []).map((x) => [...(x || [])]), r: [...(pl.removidas || [])], i: (pl.itens || []).map((l) => (l || []).map((x) => [x.texto, x.codigo || '', (x.relacionadas || []).join(',')])) });
const clonar = (x) => JSON.parse(JSON.stringify(x));
PS.converterPlanos = (st) => {
  if (!st || st.v === 2) return false;
  if (!st.planos) st.planos = {};
  const C = PS.compute(), N = C.periods.length, velho = st.plan || {}, grupos = {};
  st.atribs.forEach((a) => { const k = PS.chaveSerie(a, st); if (k) (grupos[k] = grupos[k] || []).push(a); });
  const avisos = [];
  Object.entries(grupos).forEach(([k, as0]) => {
    const as = PS.atribsDoPlano(k, Object.assign({}, st, { atribs: as0 })), outro = PS.ehOutro(as[0]);
    const vers = as.map((a) => {
      let pl = velho[a.id];
      if (pl && outro && Array.isArray(pl.itens) && pl.itens.length !== N) pl = distribuicao(st, [a.id], pl); // como o planFor de antes
      if (!planoOk(pl, N, outro)) return { a, pl: null, ed: false }; // o app de antes recalcularia: não há edição a guardar
      const auto = distribuicao(st, [a.id], pl);
      return { a, pl, ed: normPlano(pl) !== normPlano(auto) };
    });
    const editadas = vers.filter((v) => v.ed), distintas = [...new Set(editadas.map((v) => normPlano(v.pl)))];
    if (!distintas.length) { st.planos[k] = distribuicao(st, as.map((a) => a.id)); return; }
    const base = editadas[0], nb = normPlano(base.pl);
    st.planos[k] = clonar(base.pl);
    if (distintas.length < 2) return;
    // 2 ou mais versões editadas e diferentes: cada uma diferente da base fica como planejamento próprio (nada se perde)
    editadas.filter((v) => normPlano(v.pl) !== nb).forEach((v) => { v.a.planoProprio = true; st.planos[`turma:${v.a.id}`] = clonar(v.pl); });
    avisos.push({ chave: k, atribs: as.map((a) => a.id) });
  });
  if (avisos.length) st.avisos = Object.assign({}, st.avisos, { conversao: [...((st.avisos && st.avisos.conversao) || []), ...avisos] });
  st.v = 2;
  return true;
};
/* cópias guardadas no aparelho do que o professor troca ao unificar, desligar o próprio ou mudar de escola (como a versão
   descartada no conflito da nuvem): nunca vão para o documento nem para a nuvem */
PS.guardarPlano = (chave, pl, motivo) => {
  if (!pl) return;
  try {
    const K = 'profsimple:planos-guardados', l = JSON.parse(localStorage.getItem(K) || '[]');
    l.unshift({ em: new Date().toISOString(), chave, motivo, plano: pl });
    localStorage.setItem(K, JSON.stringify(l.slice(0, 20)));
  } catch (e) { /* sem espaço: segue */ }
};
/* S1-2 · planejamento próprio: ligar leva uma cópia do planejamento da série; desligar troca a cópia pelo da série
   (se a turma era a única da série, a cópia vira o planejamento da série: nada se perde) */
PS.ligarProprio = (atribId) => {
  const st = PS.state, a = PS.atrib(atribId); if (!a || a.planoProprio) return false;
  const pl = clonar(PS.planFor(atribId)); a.planoProprio = true; st.planos[`turma:${a.id}`] = pl;
  return true;
};
PS.desligarProprio = (atribId) => {
  const st = PS.state, a = PS.atrib(atribId); if (!a || !a.planoProprio) return false;
  const kp = `turma:${a.id}`, pl = st.planos[kp], ks = PS.chaveSerie(a, st);
  a.planoProprio = false; delete st.planos[kp];
  if (!PS.atribsDoPlano(ks, st).some((x) => x.id !== a.id) && !st.planos[ks]) st.planos[ks] = pl; // era a única: a cópia vira a da série
  else PS.guardarPlano(kp, pl, 'desligar-proprio');
  return true;
};
/* "Unificar usando o do 6º A": o planejamento desta turma passa a valer para a série; as turmas da série (mesma escola, ano
   e componente) que estavam juntas na conversão, ou que o professor indicar, deixam o planejamento próprio */
PS.unificar = (atribIdBase, ids = null) => {
  const st = PS.state, a = PS.atrib(atribIdBase); if (!a) return false;
  const ks = PS.chaveSerie(a, st), pl = clonar(PS.planFor(atribIdBase));
  const alvo = st.atribs.filter((x) => PS.chaveSerie(x, st) === ks && (!ids || ids.includes(x.id) || x.id === a.id));
  alvo.forEach((x) => { if (x.planoProprio) { if (x.id !== a.id) PS.guardarPlano(`turma:${x.id}`, st.planos[`turma:${x.id}`], 'unificar'); delete st.planos[`turma:${x.id}`]; x.planoProprio = false; } });
  if (st.planos[ks] && normPlano(st.planos[ks]) !== normPlano(pl)) PS.guardarPlano(ks, st.planos[ks], 'unificar');
  st.planos[ks] = pl;
  if (st.avisos && st.avisos.conversao) st.avisos.conversao = st.avisos.conversao.filter((x) => x.chave !== ks);
  return true;
};
/* S1-14 · "Copiar planejamento para…": só para uma turma que usa outro planejamento (próprio, de outra escola ou série);
   dentro do mesmo grupo não há o que copiar. O que é trocado fica guardado no aparelho. */
PS.copiarPlanejamento = (deAtribId, paraAtribId) => {
  const st = PS.state, de = PS.atrib(deAtribId), para = PS.atrib(paraAtribId); if (!de || !para) return false;
  const kd = PS.chavePlano(de), kp = PS.chavePlano(para); if (!kd || !kp || kd === kp || PS.chaveComp(de) !== PS.chaveComp(para)) return false;
  const pl = clonar(PS.planFor(deAtribId));
  if (st.planos[kp] && normPlano(st.planos[kp]) !== normPlano(pl)) PS.guardarPlano(kp, st.planos[kp], 'copiar');
  st.planos[kp] = pl; return true;
};
PS.dispensarAvisoConversao =(chave) => { const st = PS.state; if (st.avisos && st.avisos.conversao) st.avisos.conversao = st.avisos.conversao.filter((x) => x.chave !== chave); };
/* S1-16 · escola na turma: rótulo curto e opcional (até 40 caracteres), sem dado de aluno. profile.escolas = [{ id, nome }]
   e turmas[].escolaId. A chave usa o id: renomear não mexe em nada. */
PS.MAX_ESCOLAS = 10;
PS.escolas = () => PS.state.profile.escolas || [];
PS.escola = (id) => PS.escolas().find((e) => e.id === id) || null;
PS.addEscola = (nome) => {
  const p = PS.state.profile, n = limpa(nome, 40); if (!n) return null;
  p.escolas = Array.isArray(p.escolas) ? p.escolas : [];
  const ja = p.escolas.find((e) => e.nome.toLowerCase() === n.toLowerCase()); if (ja) return ja;
  if (p.escolas.length >= PS.MAX_ESCOLAS) return null;
  const e = { id: PS.uid(), nome: n }; p.escolas.push(e); return e;
};
PS.renomearEscola = (id, nome) => { const e = PS.escola(id), n = limpa(nome, 40); if (!e || !n) return false; e.nome = n; return true; };
PS.apagarEscola = (id) => { const st = PS.state; if (st.turmas.some((t) => t.escolaId === id)) return false; st.profile.escolas = PS.escolas().filter((e) => e.id !== id); return true; };
/* mudar a escola de uma turma: ela vai para o grupo da escola nova; sem grupo, leva uma cópia do que usava (S1-16, teste 3) */
PS.mudarEscola = (turmaId, escolaId) => {
  const st = PS.state, t = PS.turma(turmaId); if (!t) return false;
  const novo = escolaId && PS.escola(escolaId) ? escolaId : null;
  if ((t.escolaId || null) === novo) return false;
  const as = st.atribs.filter((a) => a.turmaId === turmaId), antes = as.map((a) => ({ a, k: PS.chaveSerie(a, st), pl: a.planoProprio ? null : clonar(PS.planFor(a.id)) }));
  if (novo) t.escolaId = novo; else delete t.escolaId;
  antes.forEach(({ a, k, pl }) => {
    if (!pl) return; // planejamento próprio: não muda
    const k2 = PS.chaveSerie(a, st);
    if (!st.planos[k2]) st.planos[k2] = pl;
    if (!PS.atribsDoPlano(k, st).length && st.planos[k]) { PS.guardarPlano(k, st.planos[k], 'mudar-escola'); delete st.planos[k]; }
  });
  PS._cache = null;
  return true;
};
/* a escola aparece no nome da turma só quando há turmas de escolas diferentes (S1-16) */
PS.escolasDiferentes = () => new Set(PS.state.turmas.map((t) => (escolaValida(PS.state, t.escolaId) ? t.escolaId : ''))).size > 1;
PS.nomeTurma = (t) => { if (!t) return '?'; const e = PS.escolasDiferentes() && escolaValida(PS.state, t.escolaId) ? PS.escola(t.escolaId) : null; return e ? `${t.nome} · ${e.nome}` : t.nome; };
/* S1-6 · aviso: uma turma do grupo com menos de 75% das aulas do ano da turma com mais aulas */
PS.LIMITE_RITMO = 0.75;
PS.avisoRitmo = (chave) => {
  const C = PS.compute(), as = PS.atribsDoPlano(chave); if (as.length < 2) return null;
  const n = as.map((a) => ({ a, n: (C.byAtrib[a.id] || []).length })), max = n.reduce((m, x) => (x.n > m.n ? x : m), n[0]);
  const menor = n.filter((x) => x.n < PS.LIMITE_RITMO * max.n).sort((x, y) => x.n - y.n)[0];
  return menor ? { mais: max.a, nMais: max.n, menos: menor.a, nMenos: menor.n } : null;
};
/* S1-4 · em que turmas a habilidade (ou o conteúdo dos "Outros") já foi trabalhada: [{ atribId, n }] */
PS.trabalhadaEm = (chave, code) => {
  const C = PS.compute();
  return PS.atribsDoPlano(chave).map((a) => ({ atribId: a.id, n: (C.byAtrib[a.id] || []).filter((L) => { const d = PS.lessonData(L); return d && d.status === 'done' && (d.habs || []).includes(code); }).length })).filter((x) => x.n > 0);
};
/* S1-8 · aula par: a aula da outra turma do mesmo planejamento, no mesmo período e na mesma posição de conteúdo.
   A posição é L.q (S2-2: já desconta as aulas que não aconteceram e as de avaliação); sem a S2, é a posição L.k. */
PS.posConteudo = (L) => (L && typeof L.q === 'number' ? L.q : L ? L.k : null);
PS.aulaPar = (L, outroAtribId) => {
  if (!L || PS.posConteudo(L) == null) return null;
  const q = PS.posConteudo(L);
  return (PS.compute().byAtrib[outroAtribId] || []).find((x) => x.p === L.p && PS.posConteudo(x) === q) || null;
};
/* "Usar o plano do 6º A": só as turmas do mesmo planejamento cuja aula par tem plano salvo */
PS.paresComPlano = (L) => {
  const a = L && PS.atrib(L.atribId); if (!a) return [];
  return PS.atribsDoPlano(PS.chavePlano(a)).filter((x) => x.id !== a.id).map((x) => ({ atribId: x.id, L: PS.aulaPar(L, x.id) }))
    .filter((x) => x.L && PS.lessonData(x.L));
};
/* copia como rascunho, sem as observações e sem a fase de antes (como o "Copiar para outra turma"). A tela pergunta antes
   de trocar um plano salvo. */
PS.usarPlanoDaPar = (L, Lpar) => {
  const src = Lpar && PS.lessonData(Lpar); if (!L || !src) return null;
  const rec = JSON.parse(JSON.stringify(src)); delete rec.antes; delete rec.atribId;
  return PS.setLessonData(L, Object.assign(rec, { status: 'draft', obs: '' }));
};
/* ---------- B1 · conteúdos do componente "Outros" (plan[atribId].itens) ----------
   item = { id, tipo: 'conteudo', texto, codigo? (código da rede, nunca da BNCC), origem: 'voce' | 'escola',
   relacionadas: [códigos da BNCC que o professor ligou] }. A mesma lista guarda, com o item 5, as notas da escola e da rede. */
PS.sequencia = (atribId, p) => { const pl = PS.planFor(atribId); return PS.ehOutro(PS.atrib(atribId)) ? (pl.itens[p] || []) : (pl.periodos[p] || []); };
/* S2-7 · a lista do período para uma turma: o que ela levou do período anterior só para ela (st.extras[atribId][p]),
   no começo, mais a lista do planejamento (sem repetir). É a lista das contas de conteúdo da aula (habSlot). */
PS.listaDoPeriodo = (atribId, p) => {
  const base = PS.sequencia(atribId, p), ex = ((PS.state.extras || {})[atribId] || {})[p] || [];
  if (!ex.length) return base;
  if (!PS.ehOutro(PS.atrib(atribId))) return [...new Set([...ex, ...base])];
  const its = ex.map((id) => { const f = PS.acharItem(atribId, id); return f ? f.item : null; }).filter(Boolean), ids = new Set(its.map((x) => x.id));
  return [...its, ...base.filter((x) => !ids.has(x.id))];
};
PS.novoItem = (x) => {
  const it = { id: PS.uid(), tipo: 'conteudo', texto: limpa(x && x.texto, 300), origem: x && x.origem === 'escola' ? 'escola' : 'voce', relacionadas: relacionadasValidas(x && x.relacionadas) };
  const cod = limpa(x && x.codigo, 20);
  if (cod && CODIGO_REDE.test(cod) && !CODIGO_BNCC.test(cod)) it.codigo = cod;
  return it;
};
PS.acharItem = (atribId, itemId) => {
  const pl = PS.planFor(atribId);
  for (let p = 0; p < (pl.itens || []).length; p++) { const i = pl.itens[p].findIndex((x) => x.id === itemId); if (i >= 0) return { p, i, item: pl.itens[p][i], lista: pl.itens[p] }; }
  return null;
};
PS.addItem = (atribId, p, x) => {
  if (!PS.ehOutro(PS.atrib(atribId))) return null;
  const lista = PS.planFor(atribId).itens[p], it = PS.novoItem(x);
  if (!lista || !it.texto || lista.length >= MAX_ITENS) return null;
  lista.push(it); return it;
};
/* editar: texto (não fica vazio), código da rede ('' tira) e habilidades relacionadas (até 5, só códigos da BNCC) */
PS.editItem = (atribId, itemId, mud) => {
  const f = PS.acharItem(atribId, itemId); if (!f) return false;
  if (mud.texto !== undefined) { const t = limpa(mud.texto, 300); if (!t) return false; f.item.texto = t; }
  if (mud.codigo !== undefined) { const c = limpa(mud.codigo, 20); if (c && CODIGO_REDE.test(c) && !CODIGO_BNCC.test(c)) f.item.codigo = c; else delete f.item.codigo; }
  if (mud.relacionadas !== undefined) f.item.relacionadas = relacionadasValidas(mud.relacionadas);
  return true;
};
/* mover: { dir: -1 | 1 } troca de lugar no período; { periodo: n } passa para outro período (para a frente, entra no começo;
   para trás, no fim, como as habilidades) */
PS.moverItem = (atribId, itemId, mov) => {
  const f = PS.acharItem(atribId, itemId); if (!f) return false;
  const pl = PS.planFor(atribId);
  if (mov.dir) { const j = f.i + mov.dir; if (j < 0 || j >= f.lista.length) return false; [f.lista[f.i], f.lista[j]] = [f.lista[j], f.lista[f.i]]; return true; }
  const q = Number(mov.periodo); if (!Number.isInteger(q) || q === f.p || !pl.itens[q] || pl.itens[q].length >= MAX_ITENS) return false;
  f.lista.splice(f.i, 1);
  if (q > f.p) pl.itens[q].unshift(f.item); else pl.itens[q].push(f.item);
  return true;
};
PS.removerItem = (atribId, itemId) => { const f = PS.acharItem(atribId, itemId); if (!f) return false; f.lista.splice(f.i, 1); return true; };
/* "Colar uma lista" (07, seção 4.2; 10, B1, item 2): um conteúdo por linha.
   - marcador de lista no começo ("1.", "2)", "-", "•") sai;
   - código idêntico a um da BNCC, em qualquer lugar da linha, vira habilidade relacionada daquele conteúdo;
   - outro código no começo da linha (EMIFMAT01, GO-EM-MAT-01, EF09MA24*, EF04GE11-A) fica como "código da rede", sem converter;
   - linha só com código da BNCC: as habilidades vão para o conteúdo de cima; sem conteúdo em cima, a linha fica de fora.
   Devolve { itens: [{ texto, codigo?, relacionadas }], ignoradas } e não guarda nada (o texto colado não fica no app). */
PS.lerLista = (texto) => {
  const itens = []; let ignoradas = 0;
  String(texto || '').split(/\r?\n/).forEach((linha0) => {
    let linha = linha0.replace(/\s+/g, ' ').trim();
    if (!linha) return;
    linha = linha.replace(/^(?:[-–—•*·▪●]+|\(?\d{1,3}[.)º°]|\d{1,3}\s*[-–—])\s*/, '');
    const toks = linha.split(/[\s,;()[\]{}]+/).filter(Boolean), rel = []; let codigo = '';
    toks.forEach((tk, i) => {
      const t2 = tk.replace(/[:.\-–—]+$/, '');
      if (PS.B && PS.B.byCode[t2]) { if (!rel.includes(t2)) rel.push(t2); linha = linha.replace(t2, ' '); }
      else if (i === 0 && /^[A-Z]{2}[\w*./-]{1,18}$/.test(t2) && /\d/.test(t2) && !CODIGO_BNCC.test(t2)) { codigo = t2; linha = linha.replace(t2, ' '); }
    });
    const t = limpa(linha.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/^[\s\-–—:,;.]+/, '').replace(/[\s\-–—:,;]+$/, ''), 300);
    if (t) { const it = { texto: t, relacionadas: rel.slice(0, MAX_RELACIONADAS) }; if (codigo) it.codigo = codigo; itens.push(it); return; }
    const ant = itens[itens.length - 1];
    if (rel.length && ant) { rel.forEach((c) => { if (!ant.relacionadas.includes(c) && ant.relacionadas.length < MAX_RELACIONADAS) ant.relacionadas.push(c); }); return; }
    ignoradas++;
  });
  return { itens, ignoradas };
};
/* cola no período: { adicionados, ignoradas, cortados } (cortados: passaram do limite de MAX_ITENS no período) */
PS.colarLista = (atribId, p, texto, origem = 'voce') => {
  const r = PS.lerLista(texto), lista = PS.ehOutro(PS.atrib(atribId)) && PS.planFor(atribId).itens[p];
  if (!lista) return { adicionados: 0, ignoradas: r.ignoradas, cortados: r.itens.length };
  const cabem = Math.max(0, MAX_ITENS - lista.length);
  r.itens.slice(0, cabem).forEach((x) => lista.push(PS.novoItem(Object.assign({ origem }, x))));
  return { adicionados: Math.min(cabem, r.itens.length), ignoradas: r.ignoradas, cortados: Math.max(0, r.itens.length - cabem) };
};
PS.MAX_ITENS = MAX_ITENS; PS.MAX_RELACIONADAS = MAX_RELACIONADAS;
/* B1 · Perfil: "Adicionar componente fora da BNCC" para quem já montou o ano. Cria o componente (profile.outros), uma
   atribuição em cada turma dos anos com aulas, encaixa as aulas nos horários vagos sem mexer no resto da grade e devolve
   { outro, atribs, faltam } (faltam: aulas que não couberam, como no aviso da Grade). x = { nome, area, aulas: { EF6: 2 }, eixo, competencias } */
PS.addOutro = (x) => {
  const st = PS.state, p = st.profile, nome = limpa(x && x.nome, 60); if (!nome) return null;
  const aulas = (x && x.aulas) || {};
  const anos = Object.keys(aulas).filter((k) => /^(EF|EM)\d$/.test(k) && Number(aulas[k]) > 0 && st.turmas.some((t) => t.anoKey === k));
  if (!anos.length) return null;
  const o = { id: PS.uid(), nome, area: PS.AREAS_OUTRO[x.area] ? x.area : null, anos };
  if (anos.some((k) => k.startsWith('EM'))) { o.eixo = soEixo(x.eixo); o.competencias = soCompetencias(x.competencias); }
  (p.outros = Array.isArray(p.outros) ? p.outros : []).push(o);
  if (!p.aulasPorAnoComp) p.aulasPorAnoComp = {};
  let cor = st.atribs.reduce((m, a) => Math.max(m, (a.cor || 0) + 1), 0);
  const novos = [];
  st.turmas.forEach((t) => {
    if (!anos.includes(t.anoKey)) return;
    const n = Math.max(0, Math.min(15, Math.round(Number(aulas[t.anoKey]) || 0)));
    p.aulasPorAnoComp[`${t.anoKey}|outro:${o.id}`] = n;
    const a = PS.atribOutro(o, t, n, cor++); st.atribs.push(a); novos.push(a);
  });
  PS._cache = null;
  novos.forEach((a) => PS.encaixar(st, a.id));
  PS._cache = null;
  novos.forEach((a) => PS.distribute(st, a.id));
  return { outro: o, atribs: novos, faltam: novos.reduce((s, a) => s + ((st.unplaced || {})[a.id] || 0), 0) };
};
/* editar o componente (nome, área, eixo e competências): vale para todas as turmas dele e para profile.outros */
PS.editOutro = (atribId, mud) => {
  const st = PS.state, a0 = PS.atrib(atribId); if (!PS.ehOutro(a0)) return false;
  const chave = PS.chaveComp(a0), grupo = st.atribs.filter((a) => PS.chaveComp(a) === chave);
  const o = (st.profile.outros || []).find((x) => x.id === a0.outro);
  const nome = mud.nome !== undefined ? limpa(mud.nome, 60) : null; if (mud.nome !== undefined && !nome) return false;
  [...grupo, ...(o ? [o] : [])].forEach((x) => {
    if (nome) x.nome = nome;
    if (mud.area !== undefined) x.area = PS.AREAS_OUTRO[mud.area] ? mud.area : null;
    const em = x.comp ? x.comp === 'em:OUT' : (x.anos || []).some((k) => k.startsWith('EM'));
    if (em && mud.eixo !== undefined) x.eixo = soEixo(mud.eixo);
    if (em && mud.competencias !== undefined) x.competencias = soCompetencias(mud.competencias);
  });
  return true;
};
/* encaixa as aulas de uma atribuição nos horários vagos do turno da turma, sem mexer nas outras (como a autoGrade:
   espalha pelos dias e encosta a 2ª aula do dia na 1ª). O que não couber fica em st.unplaced, como na Grade. */
PS.encaixar = (st, atribId) => {
  const a = st.atribs.find((x) => x.id === atribId), t = a && st.turmas.find((x) => x.id === a.turmaId); if (!t) return 0;
  const n = PS.TURNOS[t.turno].n, days = [...st.profile.dias].sort(), perDay = {};
  Object.keys(st.grade).forEach((k) => { if (st.grade[k] === atribId) { const d = Number(k.split('|')[0]); perDay[d] = (perDay[d] || 0) + 1; } });
  let placed = PS.gradeCount(st, atribId);
  for (let round = 0; round < n && placed < a.aulas; round++) {
    for (let di = 0; di < days.length && placed < a.aulas; di++) {
      const d = days[di]; if ((perDay[d] || 0) !== round) continue;
      const prev = Object.keys(st.grade).find((k) => st.grade[k] === atribId && k.startsWith(`${d}|${t.turno}|`));
      const start = prev ? (Number(prev.split('|')[2]) + 1) % n : (d + round) % n;
      for (let s = 0; s < n; s++) {
        const key = PS.slotKey(d, t.turno, (start + s) % n);
        if (!st.grade[key]) { st.grade[key] = atribId; perDay[d] = (perDay[d] || 0) + 1; placed++; break; }
      }
    }
  }
  if (!st.unplaced) st.unplaced = {};
  if (placed < a.aulas) st.unplaced[atribId] = a.aulas - placed; else delete st.unplaced[atribId];
  return placed;
};
/* habilidade sugerida para uma aula: distribui as habilidades do período ao longo das aulas.
   habSlot é a conta única: a sugestão, "aula X de Y desta habilidade" e as aulas de cada habilidade
   no Planejamento saem dela. Infantil: rodízio (os campos se alternam); demais: fatias seguidas. */
const habSlot = (k, kTotal, n, ei) => (ei ? k % n : Math.min(n - 1, Math.floor((k * n) / kTotal)));
const eiDe = (atribId) => { const a = PS.atrib(atribId), t = a && PS.turma(a.turmaId); return !!t && t.etapa === 'EI'; };
/* B1: o conteúdo no slot da aula (a mesma conta das habilidades, em fatias seguidas) e o da aula para a tela, o diário e o
   rascunho (aula dupla junta: o da 1ª aula, como a habilidade principal) */
const itemNoSlot = (L) => { if (L.semAvanco) return null; const lista = PS.listaDoPeriodo(L.atribId, L.p); return lista.length ? lista[habSlot(PS.posConteudo(L), L.kTotal, lista.length, false)] : null; };
PS.itemDaAula = (L) => (L && PS.ehOutro(PS.atrib(L.atribId)) ? itemNoSlot(PS.aulaPrincipal(L)) : null);
const sugereUma = (L) => {
  if (PS.ehOutro(PS.atrib(L.atribId))) { const it = itemNoSlot(L); return it ? (it.relacionadas || []).slice(0, MAX_RELACIONADAS) : []; } // só as que o professor ligou
  if (L.semAvanco) return []; // S2-2: aula sem avanço não recebe conteúdo novo
  const list = PS.listaDoPeriodo(L.atribId, L.p);
  if (!list.length) return [];
  return [list[habSlot(PS.posConteudo(L), L.kTotal, list.length, eiDe(L.atribId))]];
};
/* aula dupla junta: a união das sugeridas para as aulas do bloco, sem repetir, até 3 (07, 3.2) */
PS.suggest = (L) => {
  const C = PS.compute(), b = C.blocoDe[L.id];
  if (!b || !juntaBloco(b)) return sugereUma(L);
  return [...new Set(b.ids.flatMap((id) => (C.byId[id] ? sugereUma(C.byId[id]) : [])))].slice(0, 3);
};

/* ---------- B3 · aula dupla com um plano só (Pedagógico 07, seção 3; desenho em launch/engenharia/10) ----------
   Um bloco junto tem um plano só, guardado na 1ª aula (aulas[id da 1ª]); para as outras aulas, PS.lessonData devolve
   esse plano. Por isso "dada", diário e contagens valem para o bloco sem regra nova.
   Decisão, nesta ordem (juntaBloco):
   1. outra aula do bloco já tem plano próprio: não junta (nunca esconde um plano; "Juntar num plano só" soma os textos);
   2. "Sempre separar as aulas duplas nesta turma" (atribs[].separarDuplas): não junta;
   3. escolha do professor naquele dia (duplas[id da 1ª] = 'separar' ou 'juntar');
   4. sem escolha: junta, menos com o intervalo entre as aulas ou com um plano feito antes na 1ª aula como aula simples.
   Quando o plano do bloco é criado, a escolha fica salva como 'juntar', para o bloco não se separar sozinho. */
const temPlano = (st, id, atribId) => { const a = st.aulas && st.aulas[id]; return !!a && (!a.atribId || a.atribId === atribId); };
const juntaBloco = (b) => {
  const st = PS.state, a = PS.atrib(b.atribId);
  if (b.ids.slice(1).some((id) => temPlano(st, id, b.atribId))) return false;
  if (!a || a.separarDuplas) return false;
  const d = st.duplas && st.duplas[b.ids[0]];
  if (d === 'separar') return false;
  if (d === 'juntar') return true;
  return !b.intervalo && !temPlano(st, b.ids[0], b.atribId);
};
/* o bloco da aula: { ids, principal (id da 1ª), n, pos (desta aula), minutos (n × duração), intervalo, junto } ou null */
PS.blocoDaAula = (L) => {
  const b = L && PS.compute().blocoDe[L.id]; if (!b) return null;
  const n = b.ids.length;
  return { ids: b.ids, principal: b.ids[0], n, pos: b.ids.indexOf(L.id), minutos: n * PS.state.profile.duracao, intervalo: b.intervalo, junto: juntaBloco(b) };
};
/* blocos (juntos ou não) de uma turma e componente: o Planejamento só mostra "Sempre separar" quando há algum */
PS.blocos = (atribId) => {
  const C = PS.compute(), vistos = new Set();
  return (C.byAtrib[atribId] || []).map((L) => C.blocoDe[L.id]).filter((b) => b && !vistos.has(b) && vistos.add(b)).map((b) => PS.blocoDaAula(C.byId[b.ids[0]]));
};
/* onde fica o plano da aula: a 1ª aula, quando o bloco está junto */
PS.idDoPlano = (L) => { const b = L && PS.compute().blocoDe[L.id]; return b && juntaBloco(b) ? b.ids[0] : L.id; };
/* 2ª (ou 3ª) aula de um bloco junto: não abre outro plano; as listas mostram só a 1ª */
PS.ehContinuacao = (L) => { const b = PS.blocoDaAula(L); return !!b && b.junto && b.pos > 0; };
PS.aulaPrincipal = (L) => { const b = PS.blocoDaAula(L); return b && b.junto && b.pos > 0 ? PS.compute().byId[b.principal] || L : L; };
PS.minutosDaAula = (L) => { const b = PS.blocoDaAula(L); return b && b.junto ? b.minutos : PS.state.profile.duracao; };
/* horário na tela: do começo da 1ª ao fim da última aula do bloco ("07:50–09:30") */
PS.horaDaAula = (L) => {
  const b = PS.blocoDaAula(L); if (!b || !b.junto) return L.time;
  const C = PS.compute(), ini = C.byId[b.principal], fim = C.byId[b.ids[b.n - 1]];
  return ini && fim ? `${ini.time.split('–')[0]}–${fim.time.split('–')[1]}` : L.time;
};
/* aulas do bloco com plano próprio (bloco separado ou ainda não junto): [{ id, a }] */
PS.planosDoBloco = (L) => { const b = PS.blocoDaAula(L); return b ? b.ids.filter((id) => temPlano(PS.state, id, L.atribId)).map((id) => ({ id, a: PS.state.aulas[id] })) : []; };
/* "Separar as aulas": o plano fica inteiro na 1ª aula; a 2ª fica vazia, pronta para o próprio rascunho (07, 3.4).
   Aula dada não muda (para mudar, Desfazer). */
PS.separarBloco = (L) => {
  const b = PS.blocoDaAula(L); if (!b || !b.junto) return false;
  const a = PS.lessonData(L); if (a && a.status === 'done') return false;
  (PS.state.duplas = PS.state.duplas || {})[b.principal] = 'separar';
  return true;
};
/* "Juntar as duas aulas" ou "Juntar num plano só": os textos se somam, nada se apaga. O texto da 2ª aula entra no fim,
   depois de uma linha "Segunda aula" (3ª: "Terceira aula"); o tema, numa linha só, com " / ". Habilidades: a união.
   Fase: a menos adiantada (rascunho antes de pronta). Com alguma aula do bloco já dada, não junta (Desfazer antes). */
PS.ORDEM_AULA = ['Primeira aula', 'Segunda aula', 'Terceira aula'];
PS.juntarBloco = (L) => {
  const st = PS.state, b = PS.blocoDaAula(L); if (!b || b.junto) return false;
  const a = PS.atrib(L.atribId); if (!a || a.separarDuplas) return false;
  const recs = b.ids.map((id) => (temPlano(st, id, L.atribId) ? st.aulas[id] : null));
  if (recs.some((r) => r && r.status === 'done')) return false;
  const com = recs.map((r, i) => (r ? { r, i } : null)).filter(Boolean);
  let rec = null;
  if (com.length) {
    rec = Object.assign({}, com[0].r, { habs: [...new Set(com.flatMap((x) => x.r.habs || []))], status: com.some((x) => x.r.status !== 'ready') ? 'draft' : 'ready' });
    delete rec.antes;
    ['objetivos', 'metodologia', 'recursos', 'avaliacao', 'tarefa', 'obs'].forEach((f) => {
      const partes = com.filter((x) => String(x.r[f] || '').trim());
      rec[f] = partes.map((x, j) => (j === 0 ? x.r[f] : `${PS.ORDEM_AULA[x.i] || `Aula ${x.i + 1}`}\n${x.r[f]}`)).join('\n\n');
    });
    rec.tema = [...new Set(com.map((x) => String(x.r.tema || '').trim()).filter(Boolean))].join(' / ');
  }
  b.ids.slice(1).forEach((id) => { if (recs[b.ids.indexOf(id)]) delete st.aulas[id]; });
  (st.duplas = st.duplas || {})[b.principal] = 'juntar';
  const P = PS.compute().byId[b.principal];
  if (rec && P) { if (recs[0]) delete st.aulas[b.principal]; PS.setLessonData(P, rec); }
  return true;
};
/* tempos do plano: a soma dos "(N min)" da sequência didática. Aviso quando não bate com a aula (B3, resposta 3 do HoP):
   - a aula era dupla e o bloco sumiu (a grade mudou): "Esta aula era dupla; o plano tem 100 min.";
   - bloco separado com o plano de 100 min na 1ª aula, ou bloco junto com um plano feito para uma aula só.
   Só no contexto da aula dupla e fora da aula dada. "Ajustar para N min" (PS.ajustarTempos) refaz só os números. */
const MINUTOS = /\((\d{1,3}) min\)/g;
const minutosDe = (txt) => { const out = []; String(txt || '').replace(MINUTOS, (m, n) => { out.push(Number(n)); return m; }); return out; };
PS.minutosDoPlano = (rec) => minutosDe(rec && rec.metodologia).reduce((s, n) => s + n, 0);
PS.avisoTempo = (L) => {
  const a = PS.lessonData(L); if (!a || a.status === 'done') return null;
  const plano = PS.minutosDoPlano(a); if (!plano) return null;
  const b = PS.blocoDaAula(L), eraDupla = !b && !!PS.state.duplas && PS.state.duplas[L.id] === 'juntar';
  if (!b && !eraDupla) return null;
  const aula = PS.minutosDaAula(L);
  return plano === aula ? null : { plano, aula, eraDupla, junto: !!(b && b.junto) };
};
PS.ajustarTempos = (L) => {
  const a = PS.lessonData(L); if (!a || a.status === 'done') return false;
  const nums = minutosDe(a.metodologia), tot = nums.reduce((s, n) => s + n, 0), alvo = PS.minutosDaAula(L);
  if (!tot || tot === alvo) return false;
  const nov = nums.map((n) => Math.max(3, Math.round((n * alvo) / tot)));
  const iMax = nov.indexOf(Math.max(...nov));
  nov[iMax] = Math.max(3, nov[iMax] + alvo - nov.reduce((s, n) => s + n, 0));
  let i = 0; a.metodologia = a.metodologia.replace(MINUTOS, () => `(${nov[i++]} min)`);
  return true;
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
  L = PS.aulaPrincipal(L); // aula dupla junta: a conta parte da 1ª aula do bloco
  const C = PS.compute(), pr = C.periods[L.p], a = PS.atrib(L.atribId), t = a && PS.turma(a.turmaId);
  const etapa = t ? t.etapa : 'EF', list = PS.ehOutro(a) ? [] : PS.listaDoPeriodo(L.atribId, L.p);
  if (PS.ehOutro(a)) return origemOutro(L, C, pr, etapa);
  const d = PS.lessonData(L), code = PS.habPrincipal(L);
  const o = { atribId: L.atribId, p: L.p, periodo: pr ? pr.nome : '', divisao: PS.DIVISOES[PS.state.profile.divisao]?.nome || '', etapa,
    code, vazio: !list.length, dentro: !!code && list.includes(code), extra: d && d.habs ? Math.max(0, d.habs.length - 1) : 0, pos: 0, total: 0, campo: '', serie: null };
  if (etapa === 'EI') o.campo = PS.campoEI(code);
  else if (o.dentro) {
    let achou = false;
    (C.byAtrib[L.atribId] || []).forEach((x) => { if (x.p !== L.p || x.semAvanco || PS.habPrincipal(x) !== code) return; o.total++; if (!achou) o.pos++; if (x.id === L.id) achou = true; });
  }
  if (etapa === 'EM' && code && a) { const x = PS.emPool(a.comp).find((y) => y.c === code); if (x) o.serie = x.serie || 0; }
  // aula dupla junta (B3): as aulas do bloco contam todas ("aulas 3 e 4 de 11") e o total de minutos vai no destaque
  const b = PS.blocoDaAula(L);
  o.bloco = b && b.junto ? b.n : 1; o.minutos = b && b.junto ? b.minutos : PS.state.profile.duracao;
  o.posFim = o.pos ? Math.min(o.total, o.pos + o.bloco - 1) : 0;
  return o;
};
/* B1: o destaque de um componente "Outros". item = o conteúdo da aula; pos e total contam as aulas do período com o mesmo
   conteúdo ("aula 2 de 3 deste conteúdo"), com a aula dupla junta contada pela 1ª aula, como no Fundamental e no Médio */
const blocoNaOrigem = (o, L) => {
  const b = PS.blocoDaAula(L);
  o.bloco = b && b.junto ? b.n : 1; o.minutos = b && b.junto ? b.minutos : PS.state.profile.duracao;
  o.posFim = o.pos ? Math.min(o.total, o.pos + o.bloco - 1) : 0;
  return o;
};
const origemOutro = (L, C, pr, etapa) => {
  const lista = PS.listaDoPeriodo(L.atribId, L.p), item = itemNoSlot(L);
  const o = { atribId: L.atribId, p: L.p, periodo: pr ? pr.nome : '', divisao: PS.DIVISOES[PS.state.profile.divisao]?.nome || '', etapa,
    outro: true, item, code: null, vazio: !lista.length, dentro: !!item, extra: 0, pos: 0, total: 0, campo: '', serie: null };
  if (item) {
    let achou = false;
    (C.byAtrib[L.atribId] || []).forEach((x) => { if (x.p !== L.p) return; const ix = itemNoSlot(PS.aulaPrincipal(x)); if (!ix || ix.id !== item.id) return; o.total++; if (!achou) o.pos++; if (x.id === L.id) achou = true; });
  }
  return blocoNaOrigem(o, L);
};
/* B1: quantas aulas cada conteúdo do período tem ({ id do item: n }) e os conteúdos já trabalhados (com aula marcada como dada) */
PS.aulasPorItem = (atribId, p) => {
  const out = {};
  (PS.compute().byAtrib[atribId] || []).forEach((L) => { if (L.p !== p) return; const it = itemNoSlot(PS.aulaPrincipal(L)); if (it) out[it.id] = (out[it.id] || 0) + 1; });
  return out;
};
PS.itensTrabalhados = (atribId) => {
  const s = new Set();
  (PS.compute().byAtrib[atribId] || []).forEach((L) => { if (PS.lessonStatus(L) === 'done') { const it = PS.itemDaAula(L); if (it) s.add(it.id); } });
  return s;
};
/* quantas aulas cada habilidade do período tem (mostrado no Planejamento): { código: n }, pela mesma habilidade principal */
PS.aulasPorHab = (atribId, p) => {
  const out = {};
  (PS.compute().byAtrib[atribId] || []).forEach((L) => { if (L.p !== p || L.semAvanco) return; const c = PS.habPrincipal(L); if (c) out[c] = (out[c] || 0) + 1; }); // S2: a aula sem avanço não conta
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
PS.lessonData = (L) => { const a = PS.state.aulas[PS.idDoPlano(L)]; return a && (!a.atribId || a.atribId === L.atribId) ? a : null; };
/* ---------- aulas criadas pelo ProfSimple (decisão do Bruno, 05/12) ----------
   Toda aula sem plano salvo mostra o rascunho do PS.draft (progressão do M9, aula dupla do B3, "Outros" do B1),
   calculado na hora, só das aulas que aparecem, e nunca salvo. Enquanto o professor não mexe, o rascunho acompanha as
   mudanças do planejamento. O plano só é gravado (PS.materializar) quando ele edita um campo, muda as habilidades ou a fase.
   Sem base (nenhuma habilidade ou objetivo no período; nos "Outros", nenhum conteúdo), não há rascunho: o ProfSimple não
   inventa conteúdo. Nenhum campo novo no documento. */
PS.temRascunhoAuto = (L) => {
  if (!L || PS.lessonData(L)) return false;
  if (PS.plano && PS.plano.soLeitura && PS.plano.soLeitura()) return false; // só leitura: só o que o professor salvou, na tela e no PDF (HoP 9ec8a49f)
  const P = PS.aulaPrincipal(L);
  return PS.ehOutro(PS.atrib(P.atribId)) ? !!PS.itemDaAula(P) : PS.suggest(P).length > 0;
};
PS.rascunhoAuto = (L) => {
  if (!PS.temRascunhoAuto(L)) return null;
  const P = PS.aulaPrincipal(L), C = PS.compute(), m = C.auto || (C.auto = new Map()); // some junto com o cache (PS.save)
  if (!m.has(P.id)) {
    const habs = PS.suggest(P);
    m.set(P.id, Object.freeze(Object.assign(PLANO_VAZIO(), PS.draft(P, habs), { habs: Object.freeze([...habs]), status: 'draft', auto: true })));
  }
  return m.get(P.id);
};
/* o plano que a tela mostra: o salvo ou, sem plano salvo, o rascunho calculado (auto: true) */
PS.planoDaAula = (L) => PS.lessonData(L) || PS.rascunhoAuto(L);
/* grava o rascunho como plano do professor (status 'draft'), na hora em que ele mexe; sem base, um plano vazio */
PS.materializar = (L) => {
  const P = PS.aulaPrincipal(L); if (PS.lessonData(P)) return PS.lessonData(P);
  const r = PS.rascunhoAuto(P), rec = Object.assign(PLANO_VAZIO(), r ? Object.assign({}, r, { habs: [...r.habs] }) : { habs: PS.suggest(P) });
  delete rec.auto; rec.status = 'draft';
  PS.setLessonData(P, rec);
  if (PS._cache && PS._cache.auto) PS._cache.auto.delete(P.id);
  return PS.lessonData(P);
};
/* grava o plano de uma aula; se a chave tiver plano de outra turma, ele vai para "Planos sem aula".
   Aula dupla junta (B3): grava na 1ª aula do bloco e salva a escolha 'juntar' (o bloco não se separa sozinho). */
PS.setLessonData = (L, rec) => {
  const st = PS.state, b = PS.blocoDaAula(L);
  if (b && b.junto) { (st.duplas = st.duplas || {})[b.principal] = 'juntar'; L = { id: b.principal, atribId: L.atribId }; }
  const old = st.aulas[L.id];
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
  const coloca = (x, L) => { const { origem: _o, ...rec } = x.a; out[L.id] = Object.assign(rec, { atribId: x.a.atribId }); x.feito = true; x.destino = L.id; movidos++; };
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
  // aula dupla (B3): a escolha do professor ('juntar' ou 'separar') vai junto com o plano da 1ª aula
  if (st.duplas && typeof st.duplas === 'object') {
    const d0 = st.duplas, d = Object.assign({}, d0), mov = pend.filter((x) => x.destino && d0[x.origem] && x.destino !== x.origem);
    mov.forEach((x) => { delete d[x.origem]; });
    mov.forEach((x) => { d[x.destino] = d0[x.origem]; });
    st.duplas = d;
  }
  /* S2 · as marcas (não houve aula, avaliação) andam como os planos: mesmo dia; senão a aula mais próxima do período; senão
     ficam com a chave de antes, sem aula (PS.marcasSemAula). O mov de antes não vale mais: o Desfazer só tira a marca. */
  if (st.semAvanco && typeof st.semAvanco === 'object') {
    const sa = {}, resto = [];
    Object.entries(st.semAvanco).forEach(([id, m]) => {
      if (!m) return;
      const m2 = Object.assign({}, m, { mov: [] }), L = lessonById[id];
      if (!PS.atrib(m.atribId) || (L && L.atribId === m.atribId)) sa[id] = m2; else resto.push([id, m2]);
    });
    resto.sort((x, y) => x[1].atribId.localeCompare(y[1].atribId) || ordemDe(x[0]).localeCompare(ordemDe(y[0])));
    resto.forEach(([id, m]) => {
      const dia = id.slice(0, 10), ls = C.byAtrib[m.atribId] || [], p = periodoDe(dia);
      let dest = ls.find((l) => l.date === dia && !sa[l.id]);
      if (!dest) { let best = null; ls.forEach((l) => { if (l.p !== p || sa[l.id]) return; const dd = Math.abs(diasEntre(dia, l.date)) - (l.date > dia ? 0.5 : 0); if (!best || dd < best.dd) best = { l, dd }; }); dest = best && best.l; }
      if (dest) sa[dest.id] = m; else if (!sa[id]) sa[id] = m;
    });
    st.semAvanco = sa;
  }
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
PS.lessonStatus = (L) => { const a = PS.lessonData(L); return a ? a.status : PS.temRascunhoAuto(L) ? 'draft' : 'none'; }; // rascunho do ProfSimple conta como rascunho
PS.STATUS = { none: ['Sem plano', 'b-none'], draft: ['Rascunho', 'b-draft'], ready: ['Pronta', 'b-ready'], done: ['Dada', 'b-done'] };
PS.workedCodes = (atribId) => {
  const C = PS.compute(); const set = new Set();
  (C.byAtrib[atribId] || []).forEach((L) => { const a = PS.lessonData(L); if (a && a.status === 'done') (a.habs || []).forEach((c) => set.add(c)); });
  return set;
};

/* ---------- fases do plano de aula: sem plano → rascunho → pronta → dada ----------
   Pedagógico 06, seção 2, aprovada pelo HoP em 04/12. Uma ação principal por fase:
   Desde 05/12 não há "Gerar rascunho": a aula sem plano já mostra o rascunho do ProfSimple (fase 'draft', auto: true).
   - antes do dia da aula: rascunho → Marcar como pronta (2ª: Completar com o rascunho, só no rascunho salvo);
     pronta → sem principal, só o aviso de quando dá para marcar (2ª: Completar com o rascunho);
     sem plano e sem base para o rascunho → sem ação: o professor escreve nos campos;
   - no dia da aula ou depois: Marcar como dada é a principal em qualquer fase, até sem plano
     (2ª: Marcar como pronta, no rascunho);
   - dada: "Aula dada em dd/mm" (a data da aula, não a do clique) e Desfazer, que volta para a fase de antes.
   Nenhuma ação apaga o que o professor escreveu: as mudanças de fase só trocam o status, e o rascunho só preenche
   campos vazios. O app do celular usa as mesmas funções. */
PS.faseDaAula = (L, hoje = PS.d.today()) => {
  const m = PS.marcaDaAula(L);
  if (m && m.tipo === 'naoHouve') return { status: 'naoHouve', auto: false, podeDar: L.date <= hoje, date: L.date, principal: null, secundario: 'desfazer', editavel: false, marca: m }; // S2
  const a = PS.lessonData(L), auto = !a && PS.temRascunhoAuto(L);
  const status = a && PS.STATUS[a.status] ? a.status : auto ? 'draft' : 'none';
  const podeDar = L.date <= hoje;
  const F = (podeDar ? {
    none: ['dada', null], draft: ['dada', 'pronta'], ready: ['dada', null], done: [null, 'desfazer'],
  } : {
    none: [null, null], draft: ['pronta', auto ? null : 'completar'], ready: [null, 'completar'], done: [null, 'desfazer'],
  })[status];
  return { status, auto, podeDar, date: L.date, principal: F[0], secundario: F[1], editavel: status !== 'done', avaliacao: !!(m && m.tipo === 'avaliacao'), marca: m };
};
const PLANO_VAZIO = () => ({ status: 'draft', habs: [], tema: '', objetivos: '', metodologia: '', recursos: '', avaliacao: '', tarefa: '', obs: '' });
/* preenche só os campos vazios com o rascunho; devolve quantos campos preencheu. Aula dada não muda. */
PS.completarRascunho = (L) => {
  L = PS.aulaPrincipal(L); // aula dupla junta: o rascunho é do bloco, com a pergunta de saída da 1ª aula
  const a = PS.materializar(L);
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
   No modo só leitura (teste acabou), o app não chega a chamar (ensureLesson). */
PS.mudarFase = (L, acao, hoje = PS.d.today()) => {
  const f = PS.faseDaAula(L, hoje);
  if (!['pronta', 'dada', 'desfazer'].includes(acao) || (acao !== f.principal && acao !== f.secundario)) return false;
  if (f.status === 'naoHouve') return PS.desfazerSemAvanco(L); // S2-6
  const a = PS.materializar(L); // o rascunho do ProfSimple vira o plano, com todos os campos
  if (acao === 'pronta') a.status = 'ready';
  else if (acao === 'dada') { a.antes = f.status === 'none' ? 'draft' : f.status; a.status = 'done'; }
  else { a.status = ['draft', 'ready'].includes(a.antes) ? a.antes : 'ready'; delete a.antes; }
  return true;
};
/* ---------- S2 · aula que não aconteceu e aula de avaliação ----------
   Regras do Pedagógico (10, S2-1 a S2-14); desenho em launch/engenharia/18. Por turma, no documento:
   st.semAvanco[id da aula (a 1ª do bloco junto)] = { atribId, tipo: 'naoHouve' | 'avaliacao', motivo?, outro? (até 60),
     empurra (S2-5), em (dia da marcação), n (aulas do bloco, S2-14), mov: [[origem, destino | 'semAula:<chave>'], ...] }.
   A conta de conteúdo (L.q, no compute) pula as marcas com empurra. Os planos salvos e não dados depois da aula andam
   uma aula comum para a frente (n, num bloco), e o mov guarda cada passo para o Desfazer. Nada se apaga: o que não cabe
   no período vai para "Planos sem aula". Nenhum dado de aluno. */
PS.MOTIVOS_SEM_AULA = { feriado: 'feriado ou ponto facultativo', falta: 'falta do professor', evento: 'evento ou atividade da escola', paralisacao: 'greve ou paralisação', outro: 'outro' };
PS.MOTIVOS_FUTURO = ['evento', 'outro']; // S2-12: os únicos que valem para data futura
PS.MAX_MARCAS = 3000;
PS.marcaDaAula = (L) => {
  if (!L) return null;
  const C = PS.compute(), x = C.byId[L.id] || L, id = x.marca; if (!id) return null;
  const m = (PS.state.semAvanco || {})[id];
  return m ? Object.assign({ id }, m) : null;
};
/* texto do motivo para o diário e a tela: "feriado ou ponto facultativo"; "Outro" com o texto do professor */
PS.textoMotivo = (m) => (!m || !m.motivo ? '' : m.motivo === 'outro' ? limpa(m.outro, 60) : PS.MOTIVOS_SEM_AULA[m.motivo] || '');
const etapaDaAtrib = (atribId) => { const a = PS.atrib(atribId), t = a && PS.turma(a.turmaId); return t ? t.etapa : 'EF'; };
/* o que a aula oferece: { naoHouve, avaliacao, motivos } (S2-11, S2-12); só leitura: nada */
PS.opcoesSemAvanco = (L, hoje = PS.d.today()) => {
  const P = L && PS.aulaPrincipal(L), nada = { naoHouve: false, avaliacao: false, motivos: [] };
  if (!P || PS.marcaDaAula(P) || (PS.plano && PS.plano.soLeitura && PS.plano.soLeitura())) return nada;
  const d = PS.lessonData(P), futuro = P.date > hoje, ei = etapaDaAtrib(P.atribId) === 'EI';
  const motivos = futuro ? PS.MOTIVOS_FUTURO.slice() : Object.keys(PS.MOTIVOS_SEM_AULA);
  return { naoHouve: !(d && d.status === 'done'), avaliacao: !ei, motivos, futuro };
};
/* as aulas de um bloco que a marca cobre: o bloco junto inteiro; separado, só a aula */
const aulasDaMarca = (P) => { const b = PS.blocoDaAula(P); return b && b.junto ? b.ids : [P.id]; };
const planoDaTurma = (st, id, atribId) => (temPlano(st, id, atribId) ? st.aulas[id] : null);
const chaveSemAula = (st, origem, atribId) => { let k = `${origem}|${atribId}`, n = 1; while (st.semAula[k]) k = `${origem}|${atribId}|${n++}`; return k; };
/* põe o plano rec na aula id; se lá houver plano de outra turma, ele vai para "Planos sem aula" (como o setLessonData) */
const poeNaAula = (st, id, rec) => {
  const old = st.aulas[id];
  if (old && old.atribId && old.atribId !== rec.atribId) st.semAula[chaveSemAula(st, id, old.atribId)] = Object.assign({}, old, { origem: id });
  st.aulas[id] = rec;
};
const moveDuplas = (st, de, para) => { if (st.duplas && st.duplas[de] && de !== para) { st.duplas[para] = st.duplas[de]; delete st.duplas[de]; } };
/* PS.marcarSemAvanco(L, 'naoHouve' | 'avaliacao', { motivo, outro }, hoje): devolve { ok, empurra, andaram, semAula, motivo? }.
   Recusa (ok: false, motivo): 'leitura', 'marcada', 'tipo', 'data' (S2-12), 'dada' (não houve numa aula dada). */
PS.marcarSemAvanco = (L, tipo, opt = {}, hoje = PS.d.today()) => {
  const st = PS.state, P = L && PS.aulaPrincipal(L); if (!P) return { ok: false, motivo: 'aula' };
  if (PS.plano && PS.plano.soLeitura && PS.plano.soLeitura()) return { ok: false, motivo: 'leitura' };
  if (PS.marcaDaAula(P)) return { ok: false, motivo: 'marcada' };
  const ei = etapaDaAtrib(P.atribId) === 'EI';
  if (!['naoHouve', 'avaliacao'].includes(tipo) || (tipo === 'avaliacao' && ei)) return { ok: false, motivo: 'tipo' };
  const motivo = tipo === 'naoHouve' && PS.MOTIVOS_SEM_AULA[opt.motivo] ? opt.motivo : null;
  if (tipo === 'naoHouve' && P.date > hoje && !PS.MOTIVOS_FUTURO.includes(motivo)) return { ok: false, motivo: 'data' };
  const d = PS.lessonData(P);
  if (tipo === 'naoHouve' && d && d.status === 'done') return { ok: false, motivo: 'dada' };
  if (Object.keys(st.semAvanco || {}).length >= PS.MAX_MARCAS) return { ok: false, motivo: 'limite' };
  const C = PS.compute(), ids = aulasDaMarca(P), ultima = C.byId[ids[ids.length - 1]] || P, n = ids.length;
  const depois = (C.byAtrib[P.atribId] || []).filter((x) => x.p === P.p && x.k > ultima.k);
  const empurra = !depois.some((x) => { const a = PS.lessonData(x); return a && a.status === 'done'; }); // S2-5
  const m = { atribId: P.atribId, tipo, empurra, em: hoje, mov: [] };
  if (motivo) m.motivo = motivo;
  if (motivo === 'outro') { const o = limpa(opt.outro, 60); if (o) m.outro = o; }
  if (n > 1) m.n = n;
  let andaram = 0, semAula = 0;
  if (empurra) {
    if (!st.semAula) st.semAula = {};
    // as aulas comuns depois da marcada (as marcadas antes ficam onde estão: não recebem plano nem conteúdo)
    const F = depois.filter((x) => !x.semAvanco).map((x) => x.id);
    const fontes = []; // [índice de destino em F, id de origem]
    F.forEach((id, j) => { if (planoDaTurma(st, id, P.atribId)) fontes.push([j + n, id]); });
    if (tipo === 'naoHouve' && planoDaTurma(st, P.id, P.atribId)) fontes.unshift([0, P.id]); // o plano da própria aula anda (S2-4)
    for (let i = fontes.length - 1; i >= 0; i--) { // de trás para a frente: nenhum plano cai em cima de outro que ainda vai andar
      const [j, de] = fontes[i], rec = st.aulas[de]; delete st.aulas[de];
      if (j < F.length) { poeNaAula(st, F[j], rec); if (de !== P.id) moveDuplas(st, de, F[j]); m.mov.push([de, F[j]]); andaram++; }
      else { const k = chaveSemAula(st, de, P.atribId); st.semAula[k] = Object.assign(rec, { origem: de }); m.mov.push([de, `semAula:${k}`]); semAula++; andaram++; }
    }
  }
  (st.semAvanco = st.semAvanco || {})[P.id] = m;
  PS._cache = null;
  return { ok: true, empurra, andaram, semAula };
};
/* S2-6 · Desfazer: tira a marca e devolve, de trás para a frente, os planos que ainda estão onde foram parar e não foram
   dados (e só se a aula de origem estiver livre). O que não pode voltar fica onde está. */
PS.desfazerSemAvanco = (L) => {
  const st = PS.state, m = PS.marcaDaAula(L); if (!m) return false;
  if (PS.plano && PS.plano.soLeitura && PS.plano.soLeitura()) return false;
  let voltaram = 0;
  for (let i = (m.mov || []).length - 1; i >= 0; i--) {
    const [de, para] = m.mov[i];
    if (planoDaTurma(st, de, m.atribId)) continue; // a origem já tem outro plano: não troca
    if (String(para).startsWith('semAula:')) {
      const k = para.slice(8), rec = st.semAula && st.semAula[k];
      if (!rec || rec.atribId !== m.atribId || rec.status === 'done') continue;
      delete st.semAula[k]; const { origem: _o, ...r } = rec; poeNaAula(st, de, r); voltaram++;
    } else {
      const rec = planoDaTurma(st, para, m.atribId); if (!rec || rec.status === 'done') continue;
      delete st.aulas[para]; poeNaAula(st, de, rec); moveDuplas(st, para, de); voltaram++;
    }
  }
  delete st.semAvanco[m.id];
  if (!Object.keys(st.semAvanco).length) delete st.semAvanco;
  PS._cache = null;
  return { ok: true, voltaram };
};
/* S2-13 · as outras aulas do mesmo dia (outras turmas e componentes), ainda sem marca e sem plano dado: a tela pergunta
   "Marcar também as outras aulas deste dia?" com feriado, evento ou paralisação. Num bloco junto, a 1ª aula. */
PS.MOTIVOS_DO_DIA = ['feriado', 'evento', 'paralisacao'];
PS.OUTRAS_MARCADAS = ['feriado', 'paralisacao']; // M5: com evento, as outras aulas do dia vêm desmarcadas (um evento costuma tirar só algumas turmas)
PS.outrasDoDia = (L) => {
  const C = PS.compute(), P = L && PS.aulaPrincipal(L); if (!P) return [];
  return (C.byDate[P.date] || []).filter((x) => x.atribId !== P.atribId && !PS.ehContinuacao(x) && !PS.marcaDaAula(x) && !((PS.lessonData(x) || {}).status === 'done'));
};
/* marca a aula e as outras escolhidas com o mesmo motivo, cada uma com a sua turma; devolve os resultados */
PS.marcarDia = (L, opt = {}, outrasIds = [], hoje = PS.d.today()) => {
  const r = [PS.marcarSemAvanco(L, 'naoHouve', opt, hoje)];
  if (!r[0].ok || !PS.MOTIVOS_DO_DIA.includes(opt.motivo)) return r;
  outrasIds.forEach((id) => { const x = PS.compute().byId[id]; if (x && x.date === L.date) r.push(PS.marcarSemAvanco(x, 'naoHouve', opt, hoje)); });
  return r;
};
/* o calendário só é sugerido para um dia futuro, com feriado ou evento (S2-13) */
PS.sugereCalendario = (L, motivo, hoje = PS.d.today()) => !!L && L.date > hoje && ['feriado', 'evento'].includes(motivo);
/* S2-7 · fim do período, por turma: o que ficou sem aula (perdeu todas as aulas) e o que perdeu aulas, contando as
   posições de conteúdo com e sem as marcas. Códigos (ou ids de conteúdo, nos "Outros"). O que o professor levou para o
   período seguinte só nesta turma, ou deixou assim, não aparece. */
const chaveDoItem = (x) => (typeof x === 'string' ? x : x && x.id);
PS.fimDoPeriodo = (atribId, p) => {
  const C = PS.compute(), ls = (C.byAtrib[atribId] || []).filter((L) => L.p === p), lista = PS.listaDoPeriodo(atribId, p).map(chaveDoItem), n = lista.length;
  const out = { semAula: [], perdeu: [], eram: {} }; if (!n || !ls.length) return out;
  const ei = eiDe(atribId), eram = out.eram, agora = {};
  ls.forEach((L) => {
    const c0 = lista[habSlot(L.k, L.kTotal, n, ei)]; eram[c0] = (eram[c0] || 0) + 1;
    if (!L.semAvanco) { const c = lista[habSlot(L.q, L.kTotal, n, ei)]; agora[c] = (agora[c] || 0) + 1; }
  });
  const levados = new Set((((PS.state.extras || {})[atribId] || {})[p + 1]) || []), vistos = new Set(((PS.state.avisos || {}).vistos) || []);
  lista.forEach((c) => {
    if (!eram[c] || levados.has(c) || vistos.has(`fim|${atribId}|${p}|${c}`)) return;
    if (!agora[c]) out.semAula.push(c); else if (agora[c] < eram[c]) out.perdeu.push({ c, eram: eram[c], agora: agora[c] });
  });
  return out;
};
/* "Levar para o 2º bimestre": sem aula em todas as turmas do grupo (ou turma com planejamento próprio), passa para o
   começo do período seguinte no planejamento; senão, só para as turmas em que ficou sem aula (st.extras). */
PS.levarParaProximo = (atribId, p, c) => {
  const st = PS.state, a = PS.atrib(atribId), N = PS.compute().periods.length; if (!a || p + 1 >= N) return false;
  const chave = PS.chavePlano(a), grupo = PS.atribsDoPlano(chave), sem = grupo.filter((x) => PS.fimDoPeriodo(x.id, p).semAula.includes(c));
  if (!sem.some((x) => x.id === atribId)) return false;
  if (sem.length === grupo.length) { // um "mover" comum, no planejamento (S1-3). Se veio de extras, segue por extras
    if (PS.ehOutro(a)) { const f = PS.acharItem(atribId, c); if (f && f.p === p) { PS._cache = null; return PS.moverItem(atribId, c, { periodo: p + 1 }); } }
    else { const pl = PS.planFor(atribId), i = (pl.periodos[p] || []).indexOf(c); if (i >= 0 && pl.periodos[p + 1]) { pl.periodos[p].splice(i, 1); pl.periodos[p + 1].unshift(c); PS._cache = null; return true; } }
  }
  sem.forEach((x) => { const e = ((st.extras = st.extras || {})[x.id] = st.extras[x.id] || {}); e[p + 1] = [c, ...(e[p + 1] || []).filter((y) => y !== c)]; });
  PS._cache = null;
  return true;
};
/* "Deixar assim": o aviso some e a habilidade vai para "Não trabalhadas" (avisos.vistos) */
PS.deixarAssim = (atribId, p, c) => {
  const st = PS.state, k = `fim|${atribId}|${p}|${c}`; st.avisos = st.avisos || {};
  st.avisos.vistos = [...new Set([...(st.avisos.vistos || []), k])]; return true;
};
/* "Não trabalhadas": as que o professor deixou assim e as que ficaram sem aula no último período. [{ c, p }] */
PS.naoTrabalhadas = (atribId) => {
  const N = PS.compute().periods.length, out = [];
  ((PS.state.avisos || {}).vistos || []).forEach((k) => { const [f, id, p, ...c] = k.split('|'); if (f === 'fim' && id === atribId) out.push({ c: c.join('|'), p: Number(p) }); });
  PS.fimDoPeriodo(atribId, N - 1).semAula.forEach((c) => out.push({ c, p: N - 1 }));
  return out;
};
/* marcas cuja aula sumiu (grade ou calendário mudou): a tela mostra em "Planos sem aula", com o motivo */
PS.marcasSemAula = () => {
  const C = PS.compute();
  return Object.entries(PS.state.semAvanco || {}).filter(([id, m]) => !C.byId[id] || C.byId[id].atribId !== m.atribId).map(([id, m]) => Object.assign({ id }, m));
};
/* C1 · conteúdos relacionados às habilidades do Médio (07, seção 1). Dado fixo do app, como a BNCC, em
   assets/js/conteudos-em.js (PS.CONTEUDOS_EM); nada vai para o documento do professor. NÃO é texto oficial:
   na tela, sempre com PS.CONTEUDOS_TAG, separado do texto da habilidade, e nunca na coluna de habilidades do diário.
   Só os níveis A e B aparecem; o C espera a revisão por um professor da área (decisão do HoP, 04/12). */
PS.CONTEUDOS_NIVEIS = ['A', 'B'];
PS.conteudosDe = (code, comp) => {
  const e = PS.CONTEUDOS_EM && PS.CONTEUDOS_EM[code];
  if (!e || !PS.CONTEUDOS_NIVEIS.includes(e.conf)) return null;
  const sig = String(comp || '').split(':').pop();
  return (e.por && e.por[sig]) || e.c;
};
/* os de várias habilidades (ex.: as do plano de aula), sem repetir, na ordem */
PS.conteudosDosCodigos = (codes, comp) => [...new Set((codes || []).flatMap((c) => PS.conteudosDe(c, comp) || []))];
/* busca: código, texto oficial e todos os conteúdos da habilidade (de qualquer componente), sem acento */
const semAcento = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
PS.casaBusca = (it, q) => {
  const k = semAcento(q).trim();
  if (!k) return true;
  if (semAcento(it.c).includes(k) || semAcento(it.t).includes(k)) return true;
  const e = PS.CONTEUDOS_EM && PS.CONTEUDOS_EM[it.c];
  if (!e || !PS.CONTEUDOS_NIVEIS.includes(e.conf)) return false;
  return [...e.c, ...Object.values(e.por || {}).flat()].some((x) => semAcento(x).includes(k));
};

/* "Marcar como dada" com o tema vazio pergunta o que foi trabalhado (vai para o diário), já preenchido com o resumo
   da habilidade principal. O que o professor escreveu no tema nunca é trocado. */
PS.precisaTema = (L) => !String((PS.planoDaAula(L) || {}).tema || '').trim(); // o tema do rascunho do ProfSimple vale
PS.sugestaoTema = (L) => {
  const a = PS.atrib(L.atribId);
  if (PS.ehOutro(a)) { const item = PS.itemDaAula(L); return item ? item.texto : ''; } // B1: o conteúdo do professor
  const c = PS.habPrincipal(L), it = c && PS.B && PS.B.byCode[c]; return it ? PS.temaDe(it, a && a.comp) : '';
};
PS.marcarDada = (L, tema, hoje = PS.d.today()) => {
  const f = PS.faseDaAula(L, hoje); if (!f.podeDar || f.status === 'naoHouve') return false;
  const eraAuto = !PS.lessonData(L), a = PS.materializar(L), t = String(tema || '').trim().slice(0, 20000);
  if (t && (eraAuto || !String(a.tema || '').trim())) a.tema = t; // o tema do rascunho do ProfSimple cede ao que o professor disse
  return PS.mudarFase(L, 'dada', hoje);
};
/* aulas sem plano (o que os rascunhos em lote preenchem) e as aulas de um período, de todas as turmas */
PS.aulasSemPlano = (lessons) => lessons.filter((L) => !PS.ehContinuacao(L) && !PS.lessonData(L)); // aula dupla junta: um rascunho por bloco
PS.aulasDoPeriodo = (p) => PS.compute().lessons.filter((L) => L.p === p);
/* rascunhos em lote (semana ou período): só as aulas sem plano salvo, sempre como rascunho. Devolve quantas.
   Desde 05/12 o app não tem mais o botão (as aulas já mostram o rascunho); fica para o app do celular e para os testes.
   cada(L) roda depois de cada rascunho. */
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
/* folha de um período: colunas (datas), páginas de até FOLHA.porPagina colunas e linhas (as do professor + 3).
   S2-10: a coluna da aula que não houve vem com naoHouve (hachurada); "previstas: 38 (2 não houve aula)" = previstas − naoHouve */
PS.folhaChamada = (atribId, p, opt = {}) => {
  const C = PS.compute(), pr = C.periods[p], a = PS.atrib(atribId), pf = PS.prefsFolha(atribId);
  const coluna = opt.coluna || pf.coluna, linhas = opt.linhas || pf.linhas, porPagina = opt.porPagina || PS.FOLHA.porPagina;
  let colunas;
  const atribs = coluna === 'dia' && a ? PS.state.atribs.filter((x) => x.turmaId === a.turmaId).map((x) => x.id) : [atribId];
  if (coluna === 'dia') {
    const dias = new Set();
    const houve = {}; // S2-10: o dia fica hachurado só se nenhuma aula da turma aconteceu
    atribs.forEach((id) => (C.byAtrib[id] || []).forEach((L) => { if (L.p !== p) return; dias.add(L.date); if (!(L.semAvanco === 'naoHouve')) houve[L.date] = true; }));
    colunas = [...dias].sort().map((date) => Object.assign({ date, n: 1, noDia: 1 }, houve[date] ? {} : { naoHouve: true }));
  } else {
    const ls = (C.byAtrib[atribId] || []).filter((L) => L.p === p), noDia = {}, vez = {};
    ls.forEach((L) => { noDia[L.date] = (noDia[L.date] || 0) + 1; });
    colunas = ls.map((L) => Object.assign({ date: L.date, n: (vez[L.date] = (vez[L.date] || 0) + 1), noDia: noDia[L.date] }, L.semAvanco === 'naoHouve' ? { naoHouve: true } : {}));
  }
  // páginas equilibradas (52 aulas → 18 + 17 + 17, não 24 + 24 + 4); as colunas que sobram ficam em branco, para reposição
  const nPag = Math.max(1, Math.ceil(colunas.length / porPagina)), tam = Math.ceil(colunas.length / nPag) || porPagina, paginas = [];
  for (let i = 0; i < colunas.length; i += tam) paginas.push(colunas.slice(i, i + tam));
  if (!paginas.length) paginas.push([]);
  return { atribId, atribs, p, periodo: pr ? pr.nome : '', inicio: pr ? pr.inicio : null, fim: pr ? pr.fim : null, coluna, colunas,
    previstas: colunas.length, naoHouve: colunas.filter((c) => c.naoHouve).length, paginas, porPagina, linhas, extras: PS.FOLHA.extras, totalLinhas: linhas + PS.FOLHA.extras };
};
/* diário: as aulas marcadas como dadas, na data da aula. Por aula (diarioDado) ou por dia (diarioPorDia: aula dupla
   vira uma linha com aulas = 2). resumoDiario: previstas, dadas e as aulas que já passaram sem registro. */
PS.diarioDado = (atribId) => (PS.compute().byAtrib[atribId] || [])
  .filter((L) => ['done', 'naoHouve'].includes(PS.faseDaAula(L).status))
  .map((L) => {
    const m = PS.marcaDaAula(L);
    if (m && m.tipo === 'naoHouve') return { id: L.id, date: L.date, time: L.time, p: L.p, naoHouve: true, motivo: PS.textoMotivo(m), tema: '', habs: [], obs: '' }; // S2-9: sem tema e sem habilidades
    const a = PS.lessonData(L); return { id: L.id, date: L.date, time: L.time, p: L.p, tema: a.tema || '', habs: (a.habs || []).slice(), obs: a.obs || '', avaliacao: !!(m && m.tipo === 'avaliacao') };
  });
PS.diarioPorDia = (atribId) => {
  const out = [], rel = PS.ehOutro(PS.atrib(atribId)); // B1: as habilidades de um componente "Outros" são só relacionadas
  PS.diarioDado(atribId).forEach((x) => {
    let d = out[out.length - 1];
    if (x.naoHouve) { // S2-9: uma linha "Não houve aula (motivo)" por dia
      if (!d || d.date !== x.date || !d.naoHouve) out.push(d = { date: x.date, p: x.p, aulas: 0, ids: [], temas: [], habs: [], obs: [], relacionadas: rel, naoHouve: true, motivo: x.motivo });
      d.aulas++; d.ids.push(x.id); return;
    }
    if (!d || d.date !== x.date || d.naoHouve) out.push(d = { date: x.date, p: x.p, aulas: 0, ids: [], temas: [], habs: [], obs: [], relacionadas: rel });
    d.aulas++; d.ids.push(x.id);
    if (x.tema.trim() && !d.temas.includes(x.tema.trim())) d.temas.push(x.tema.trim());
    x.habs.forEach((c) => { if (!d.habs.includes(c)) d.habs.push(c); });
    if (x.obs.trim() && !d.obs.includes(x.obs.trim())) d.obs.push(x.obs.trim()); // aula dupla junta: a mesma observação, uma vez
  });
  // seguidas: as aulas do dia vêm em horários seguidos, no mesmo turno, sem outra aula no meio (07, 3.5)
  const C = PS.compute();
  out.forEach((d) => {
    const ls = d.ids.map((id) => C.byId[id]).filter(Boolean);
    d.seguidas = d.aulas > 1 && ls.length === d.aulas && ls.every((L, i) => !i || (L.turno === ls[i - 1].turno && L.idx === ls[i - 1].idx + 1));
  });
  return out;
};
PS.resumoDiario = (atribId, hoje = PS.d.today(), p = null) => {
  const ls = (PS.compute().byAtrib[atribId] || []).filter((L) => p === null || L.p === p);
  const st = (L) => PS.faseDaAula(L, hoje).status, sem = ls.filter((L) => L.date < hoje && !['done', 'naoHouve'].includes(st(L))); // S2-9: "não houve" conta como registrada
  return { previstas: ls.length, dadas: ls.filter((L) => st(L) === 'done').length, naoHouve: ls.filter((L) => st(L) === 'naoHouve').length, aRegistrar: sem.length, semRegistro: [...new Set(sem.map((L) => L.date))] };
};
/* "Copiar o dia": data · conteúdo · códigos, para colar no diário digital da rede */
PS.textoDoDia = (d) => (d.naoHouve ? `${PS.d.fmt(d.date)} · Não houve aula${d.motivo ? ` (${d.motivo})` : ''}` // S2-9
  : [PS.d.fmt(d.date), d.temas.join('; '), d.habs.length ? d.habs.join(', ') + (d.relacionadas ? ' (relacionadas)' : '') : ''].filter(Boolean).join(' · '));

/* frase do Início (Pedagógico 06, 1.3): aparece até o professor ter o 1º plano de aula (rascunho ou escrito por ele) */
PS.temAlgumPlano = () => Object.values(PS.state.aulas || {}).some((a) => a && PS.STATUS[a.status] && a.status !== 'none');
// 05/12: as aulas já vêm com o rascunho do ProfSimple (antes: "O plano de cada aula você cria quando abrir a aula.")
PS.fraseInicio = (temEI, soEI) => `Seu planejamento do ano já está montado, para você ajustar. ${soEI ? 'As propostas de experiência já vêm com um rascunho do ProfSimple: abra para revisar.'
  : temEI ? 'As aulas (e as propostas, na Infantil) já vêm com um rascunho do ProfSimple: abra para revisar.' : 'As aulas já vêm com um rascunho do ProfSimple: abra para revisar.'}`;

/* textos da tela de aula, da folha e do diário, por etapa (Pedagógico 06, seções 1 a 3). Saem de PS.termos;
   ficam fora do TERMOS porque ele é conferido contra a referência do Pedagógico. */
PS.textosAula = (etapa) => {
  const T = PS.termos(etapa), ei = etapa === 'EI', em = etapa === 'EM', f = PS.d.fmt, fd = PS.d.fmtDay;
  const mais = (n) => (n ? ` · e mais ${n} ${n === 1 ? T.hab : T.habs}` : '');
  const dada = ei ? 'realizada' : 'dada', dadas = ei ? 'realizadas' : 'dadas';
  return {
    origem: (o) => {
      if (o.outro) { // B1: conta pelo conteúdo do professor
        if (o.vazio || !o.item) return `Nenhum conteúdo planejado para o ${o.periodo}.`;
        if (o.total <= 1) return `${o.periodo} · única aula deste conteúdo no ${o.divisao}`;
        if (o.posFim > o.pos) return `${o.periodo} · aulas ${o.pos} ${o.posFim - o.pos === 1 ? 'e' : 'a'} ${o.posFim} de ${o.total} deste conteúdo`;
        return `${o.periodo} · aula ${o.pos} de ${o.total} deste conteúdo`;
      }
      if (o.vazio) return `${ei ? 'Nenhum objetivo planejado' : 'Nenhuma habilidade planejada'} para o ${o.periodo}.`;
      if (!o.dentro) return `${o.periodo} · ${ei ? 'objetivo escolhido por você' : 'habilidade escolhida por você'}${mais(o.extra)}`;
      if (ei) return `${o.periodo} · objetivo em foco${o.campo ? ` · ${o.campo}` : ''}${mais(o.extra)}`;
      if (o.total <= 1) return `${o.periodo} · única aula desta habilidade no ${o.divisao}${mais(o.extra)}`;
      if (o.posFim > o.pos) return `${o.periodo} · aulas ${o.pos} ${o.posFim - o.pos === 1 ? 'e' : 'a'} ${o.posFim} de ${o.total} desta habilidade${mais(o.extra)}`;
      return `${o.periodo} · aula ${o.pos} de ${o.total} desta habilidade${mais(o.extra)}`;
    },
    // aula dupla (B3, 07, seção 3): destaque, ações e avisos. Na Infantil não existe (nunca junta).
    bloco: (o) => (o.bloco > 1 && !ei ? `${o.bloco === 2 ? 'Aula dupla' : `${o.bloco} aulas seguidas`} · ${o.minutos} min` : ''),
    dupla: ei ? null : {
      separar: 'Separar as aulas',
      juntar: (n) => (n === 2 ? 'Juntar as duas aulas' : `Juntar as ${n} aulas`),
      juntarPlanos: 'Juntar num plano só',
      intervalo: 'O intervalo fica entre estas aulas: cada uma tem o seu plano.',
      separadas: 'Estas aulas seguidas estão separadas: cada uma tem o seu plano.',
      comPlano: 'Uma destas aulas seguidas já tem plano, por isso elas não se juntaram sozinhas.',
      somar: 'Os textos se somam: o da segunda aula entra no fim, depois de uma linha “Segunda aula”. Nada se apaga.',
      sempre: 'Esta turma está com “Sempre separar as aulas duplas”, no Planejamento.',
      sempreSeparar: 'Sempre separar as aulas duplas nesta turma',
      sempreAjuda: 'Com esta opção, cada aula tem o seu plano, mesmo quando duas aulas desta turma vêm seguidas.',
      ajuda: (iniciais) => `As aulas seguidas desta turma viram um plano só, com o tempo das duas.${iniciais ? '' : ' É um bom momento para experimento, produção de texto, seminário ou avaliação. A escolha é sua.'} Para ter um plano em cada aula, toque em “Separar as aulas”.`,
      tempo: (x) => (x.eraDupla ? `Esta aula era dupla; o plano tem ${x.plano} min.` : `O plano tem ${x.plano} min, e ${x.junto ? 'a aula dupla' : 'esta aula'} tem ${x.aula} min.`),
      ajustar: (x) => `Ajustar para ${x.aula} min`,
      ajustarAjuda: 'Refaz só os tempos. Nenhum texto é apagado.',
      toast: {
        separou: 'Aulas separadas. O plano ficou inteiro na primeira aula.',
        juntou: 'Aulas juntas num plano só. Nada foi apagado.',
        ajustou: 'Tempos ajustados. O texto não mudou.',
      },
    },
    // B1 · componente fora da BNCC (07, seção 4): etiqueta no lugar da habilidade; as da BNCC, só como relacionadas
    outro: ei ? null : {
      etiqueta: (item) => (item && item.origem === 'escola' ? 'Conteúdo definido pela escola (sem habilidade da BNCC)' : 'Conteúdo definido por você (sem habilidade da BNCC)'),
      ajuda: 'Este componente não tem habilidades na BNCC: os conteúdos são os que você colocou no Planejamento, na ordem da sua lista. As aulas sem plano seguem essa lista; os planos que você já escreveu não mudam.',
      codesLabel: 'Habilidades da BNCC relacionadas (opcional)',
      semRelacionadas: 'Nenhuma habilidade da BNCC relacionada. Se quiser, relacione no Planejamento.',
      relacionada: 'relacionada', relacionadas: 'relacionadas',
      vazio: 'Ainda não há conteúdos neste período. Digite ou cole a lista do seu planejamento: o ProfSimple não inventa conteúdos.',
      abrirPlanejamento: 'Abrir o Planejamento',
    },
    selo: (o) => (em && o.serie !== null && o.serie !== undefined ? (o.serie ? `Sugerida para a ${o.serie}ª série` : 'Todas as séries') : ''),
    ajuda: ei ? 'Esta proposta vem do seu Planejamento do ano. Na Educação Infantil, os objetivos não se esgotam num número de propostas: eles voltam ao longo do ano, nas brincadeiras e na rotina.'
      : `Esta aula vem do seu Planejamento do ano. As aulas sem plano seguem o Planejamento; os planos que você já escreveu não mudam.${em ? ' No Ensino Médio, a BNCC não diz em que série cada habilidade entra (é o “13” do código EM13). A série é uma sugestão do ProfSimple: ajuste ao currículo da sua rede.' : ''}`,
    verPlanejamento: 'Ver no Planejamento',
    abrirPlanejamento: 'Abrir o Planejamento',
    acao: { pronta: 'Marcar como pronta', completar: 'Completar com o rascunho', dada: `Marcar como ${dada}`, desfazer: 'Desfazer' },
    // aulas criadas pelo ProfSimple (05/12)
    autoSelo: `Rascunho do ProfSimple · revise antes da ${T.aula}`,
    autoAjuda: `O ProfSimple montou este rascunho a partir do seu Planejamento. Enquanto você não mexer, ele acompanha as mudanças do Planejamento. Quando você editar um campo ou marcar ${ei ? 'a proposta' : 'a aula'}, ele fica salvo como seu.`,
    semBase: (outro) => `Sem ${outro ? 'conteúdo' : ei ? 'objetivo' : 'habilidade'} no Planejamento deste período, então não há rascunho. Escreva nos campos ou complete o Planejamento.`,
    revisar: (n, total) => `${n} de ${total} ${T.aulas} marcadas como prontas`,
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
      completou: (n) => (n ? `${n} campo(s) vazio(s) preenchido(s) com o rascunho. O que você escreveu não mudou.` : 'Os campos já estavam preenchidos. Nada foi trocado.'),
    },
    // folha de chamada (3.3)
    folha: {
      titulo: (fo, ano) => `Folha de chamada · ${fo.periodo} de ${ano} (${f(fo.inicio)} a ${f(fo.fim)})`,
      sub: `Uma folha por período, com as datas das ${T.aulas} desta turma pela grade e pelo calendário. As colunas Nº e Nome ficam em branco, para preencher à mão.`,
      colunas: 'Colunas', porAula: `Uma por ${T.aula}`, porDia: 'Uma por dia',
      linhas: 'Linhas para os nomes',
      linhasAjuda: `Mais ${PS.FOLHA.extras} linhas em branco no fim, para quem chegar durante o período. Só o número: nenhum nome fica no app.`,
      previstas: (fo) => { // S2-10 (Pedagógico 12, A3): "previstas" é o total da grade e do calendário; as que não houve vêm à parte
        if (fo.coluna === 'dia') return `Dias previstos no período: ${fo.previstas}${fo.naoHouve ? ` · Dias sem ${T.aula}: ${fo.naoHouve}` : ''} · Dias com ${T.aula}: ________`;
        return `${T.Aulas} previstas no período: ${fo.previstas}${fo.naoHouve ? ` · ${ei ? 'Não houve a proposta' : 'Não houve aula'}: ${fo.naoHouve}` : ''} · ${T.Aulas} ${dadas}: ________`; },
      naoHouve: ei ? 'não houve a proposta' : 'não houve aula', // cabeçalho da coluna hachurada: "12/03 · não houve aula"
      aviso: 'Folha de apoio do professor. O registro oficial é o diário da sua escola.',
      resumo: (fo) => `${fo.previstas} ${fo.coluna === 'dia' ? (fo.previstas === 1 ? 'dia' : 'dias') : (fo.previstas === 1 ? T.aula : T.aulas)}${fo.paginas.length > 1 ? ` · ${fo.paginas.length} folhas` : ''}`,
    },
    // diário do conteúdo dado (3.4)
    diario: {
      titulo: ei ? 'Registro das propostas realizadas' : 'Diário do conteúdo dado',
      sub: ei ? 'As propostas marcadas como realizadas, na data da proposta, com o tema e os objetivos.' : 'As aulas marcadas como dadas, na data da aula, com o conteúdo (o tema) e as habilidades.',
      vazio: ei ? 'Nenhuma proposta marcada como realizada ainda. Quando você marcar, ela aparece aqui.' : 'Nenhuma aula marcada como dada ainda. Quando você marcar uma aula como dada, ela aparece aqui.',
      cols: ei ? ['Data', 'Proposta', 'Campos de experiência', 'Objetivos da BNCC', 'Observações do grupo'] : ['Data', 'Aulas', 'Conteúdo desenvolvido', 'Habilidades da BNCC', 'Observações'],
      aulas: (n, seguidas = true) => (n === 2 && seguidas && !ei ? '2 (aula dupla)' : String(n)),
      resumo: (r) => `${r.previstas} ${T.aulas} previstas · ${r.dadas} ${dadas}${r.naoHouve ? ` · ${r.naoHouve} ${ei ? 'não houve a proposta' : 'não houve aula'}` : ''}${r.aRegistrar ? ` · ${r.aRegistrar} a registrar` : ''}`, // S2-9 (Pedagógico 12, A1)
      semRegistro: `${T.Aulas} sem registro`,
      semRegistroAjuda: `Já passaram e não foram marcadas como ${dadas}: esquecimento, ou ${ei ? 'a proposta' : 'a aula'} não aconteceu e pode precisar de reposição.`,
      copiar: 'Copiar o dia',
      copiado: 'Copiado. Cole no diário da sua escola.',
      naoHouve: (motivo) => `${ei ? 'Não houve a proposta' : 'Não houve aula'}${motivo ? ` (${motivo})` : ''}`, // S2-9
      dicaReposicao: ei ? 'Dias sem atendimento podem precisar de reposição. Combine com a coordenação. A Educação Infantil tem no mínimo 200 dias e 800 horas por ano (LDB, art. 31, II).' : 'Aulas que não aconteceram podem precisar de reposição. A carga horária mínima é da escola (LDB, art. 24, I).',
    },
    // S1 · planejamento por série (Pedagógico 10, S1-2 a S1-6, S1-13, S1-16)
    s1: { // A5 (Pedagógico 12): artigo pelo nome livre da turma e da escola (PS.artTurma, PS.daEscola)
      vale: (nomes) => (nomes.length === 1 ? `só para ${PS.artTurma(nomes[0])}` : `vale para ${PS.listaNomes(nomes.map((n) => PS.artTurma(n)))}`),
      proprio: 'Esta turma usa um planejamento próprio',
      proprioDe: (turma) => `planejamento próprio ${PS.artTurma(turma, 'de')}`,
      voltar: 'Voltar a usar o planejamento da série',
      voltarConfirma: (turma) => `O planejamento próprio ${PS.artTurma(turma, 'de')} será trocado pelo da série. Os planos de aula e as aulas dadas não mudam.`,
      unificarUsando: (turma) => `Unificar usando o ${PS.artTurma(turma, 'de')}`,
      usarTambem: (outras) => `Usar este planejamento também ${PS.listaNomes(outras.map((n) => PS.artTurma(n, 'em')))}`, // M1
      unificarConfirma: (turma, nomes, substituidos = []) => `O planejamento ${PS.artTurma(turma, 'de')} passa a valer para ${PS.listaNomes(nomes.map((n) => PS.artTurma(n)))}.${substituidos.length ? ` O planejamento usado até agora ${PS.listaNomes(substituidos.map((n) => PS.artTurma(n, 'em')))} será substituído.` : ''} Os planos de aula e as aulas dadas não mudam.`, // M2
      manter: 'Manter separados',
      conversao: (nomes) => `${PS.listaNomes(nomes.map((n) => PS.artTurma(n)), true)} tinham planejamentos diferentes e continuam separados.`,
      ritmo: (x) => `${PS.inicial(PS.artTurma(x.mais))} tem ${x.nMais} ${T.aulas} no ano e ${PS.artTurma(x.menos)} tem ${x.nMenos}. Se o ritmo for muito diferente, use um planejamento próprio ${PS.artTurma(x.menos, 'em')}.`,
      trabalhada: (lista) => `Já trabalhada ${PS.listaNomes(lista.map((x) => `${PS.artTurma(x.turma, 'em')} (${x.n} ${x.n === 1 ? `${T.aula} ${dada}` : `${T.aulas} ${dadas}`})`))}`,
      porTurma: (turma, n, feito, eram) => `${turma}: ${n ? `${n} ${n === 1 ? T.aula : T.aulas}` : `sem ${T.aula}`}${eram ? ` (eram ${eram})` : ''}${feito ? ' ✓' : ''}`,
      trabalhadasTurma: (turma, n, total) => `${turma}: ${n} de ${total}`, // A2
      usarPlano: (turma) => `Usar o plano ${PS.artTurma(turma, 'de')}`,
      usarConfirma: (turma) => `Esta ${T.aula} já tem um plano salvo. Trocar pelo plano ${PS.artTurma(turma, 'de')}? O plano atual será substituído.`, // B4
      usou: (turma) => `Plano ${PS.artTurma(turma, 'de')} copiado como rascunho, sem as observações.`,
      escolaConfirma: (turma, anoKey, escola) => `${PS.inicial(PS.artTurma(turma))} vai usar o planejamento ${PS.doAno(anoKey)} ${PS.daEscola(escola)}. Os planos de aula e as aulas dadas não mudam.`,
      escolaConfirmaSem: (turma, anoKey) => `${PS.inicial(PS.artTurma(turma))} vai usar o planejamento ${PS.doAno(anoKey)} das turmas sem escola. Os planos de aula e as aulas dadas não mudam.`,
    },
    // S2 · aula que não aconteceu e aula de avaliação (Pedagógico 10, S2-1 a S2-13)
    s2: {
      naoHouve: ei ? 'Não houve a proposta' : 'Não houve aula',
      selo: ei ? 'Não houve' : 'Não houve aula',
      avaliacao: ei ? '' : 'Aula de avaliação', seloAvaliacao: 'Avaliação', // a Infantil não tem aula de avaliação (LDB, art. 31, I)
      motivo: 'Motivo (opcional)', outroPh: 'Até 60 caracteres',
      outras: `Marcar também as outras ${T.aulas} deste dia?`, // M5: a lista fica só nas caixas
      passa: (turma) => (ei ? 'O que estava planejado para esta proposta passa para a próxima proposta desta turma.' : `O conteúdo desta aula passa para a próxima aula ${PS.artTurma(turma, 'de')}.`),
      foiPara: (d) => `O plano foi para a ${T.aula} de ${f(d)}`,
      foiParaSemAula: ei ? 'A proposta ficou guardada no fim da tela de Propostas.' : 'O plano foi para "Planos sem aula".',
      marcada: (turma, tipo, n, outras = 0) => (ei // M3 e M4
        ? `Proposta marcada: ${tipo}.${n ? ` ${n === 1 ? 'A proposta seguinte passou' : `As ${n} propostas seguintes passaram`} uma para a frente.` : ''}`
        : `Aula ${PS.artTurma(turma, 'de')} marcada: ${tipo}.${n ? ` ${n === 1 ? 'O plano seguinte passou' : `Os ${n} planos seguintes passaram`} uma aula para a frente.` : ''}`)
        + (outras ? ` ${PS.textosAula(etapa).s2.tambem(outras)}` : ''),
      tambem: (outras) => `Também ${outras === 1 ? `marcada: 1 ${T.aula}` : `marcadas: ${outras} ${T.aulas}`} deste dia.`,
      semEmpurrar: ei ? 'As propostas depois desta já foram realizadas, então o conteúdo não foi empurrado.' : 'As aulas depois desta já foram dadas, então o conteúdo não foi empurrado.',
      calendario: 'Marcar no calendário',
      ficouSemAula: (turma, varias) => (ei ? `${varias ? `${turma}: e` : 'E'}ste objetivo não teve proposta neste período.` : `${turma}: ficou sem ${T.aula}`), // M4
      levar: (periodo) => `Levar para o ${periodo}`,
      deixar: 'Deixar assim',
      naoTrabalhadas: 'Não trabalhadas no ano',
      reposicao: (outro) => (ei ? 'Os objetivos voltam ao longo do ano, nas brincadeiras e na rotina. Se quiser, leve-os para o planejamento do próximo ano.' : `Combine com a coordenação como retomar ${outro ? 'estes conteúdos' : 'estas habilidades'}, por exemplo no começo do próximo ano.`), // A4
    },
  };
};
/* A5 (Pedagógico 12) · artigo com o nome livre da turma: "o 6º A", "do 601", "da Turma Girassol", "na turma Pré II".
   "o" só quando o nome começa com número; se já começa com "Turma", sem repetir a palavra. prep: '', 'de', 'em', 'a'. */
PS.artTurma = (nome, prep = '') => {
  const n = String(nome || '').trim(), num = /^\d/.test(n), corpo = num || /^turma\b/i.test(n) ? n : `turma ${n}`, o = num;
  const pre = { '': o ? 'o' : 'a', de: o ? 'do' : 'da', em: o ? 'no' : 'na', a: o ? 'ao' : 'à' }[prep];
  return `${pre} ${corpo}`;
};
PS.daEscola = (nome) => `da escola “${String(nome || '').trim()}”`;
/* "do 6º ano", "da 1ª série", "de Crianças pequenas" */
PS.doAno = (key) => `${key.startsWith('EF') ? 'do' : key.startsWith('EM') ? 'da' : 'de'} ${PS.anoLabel(key)}`;
PS.inicial = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/* "6º A", "6º A e 6º B", "6º A, 6º B e 6º C" (inicial: maiúscula no começo, para abrir a frase) */
PS.listaNomes = (l, inicial = false) => {
  const x = (l || []).filter(Boolean), s = x.length <= 1 ? (x[0] || '') : `${x.slice(0, -1).join(', ')} e ${x[x.length - 1]}`;
  return inicial && s ? s[0].toUpperCase() + s.slice(1) : s;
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
/* aula dupla (Pedagógico 07, seção 3.3, copiado da tabela sem reescrever): Problematização, Desenvolvimento 1,
   Desenvolvimento 2 e Sistematização, por grupo. Anos iniciais: o Desenvolvimento 2 é outra forma de trabalhar o mesmo
   objetivo (sugestão do ProfSimple, não regra de rede). */
PS.DUPLA = {
  MA: ['problema disparador resolvido em duplas', 'socialização das estratégias e formalização do conceito', 'aplicação em grupos: investigação, jogo, material manipulável ou planilha', 'lista curta de exercícios graduados'],
  LP: ['leitura compartilhada de um texto curto do gênero', 'análise guiada em pequenos grupos, com roteiro', 'produção ou reescrita com critérios combinados (oficina de escrita)', 'revisão em duplas e leitura de algumas produções'],
  CN: ['pergunta investigativa e hipóteses', 'experimento ou observação, com registro', 'organização dos dados em tabela ou gráfico e discussão', 'conclusão coletiva ligada ao conceito'],
  CH: ['análise de uma fonte (imagem, mapa, documento, notícia)', 'discussão em grupos com roteiro', 'debate, júri simulado ou produção (mapa, linha do tempo)', 'síntese coletiva em mapa conceitual'],
  AR: ['apreciação de obras e referências', 'experimentação com materiais', 'produção autoral', 'exposição e roda de conversa sobre o processo'],
  EF: ['aquecimento e combinados de segurança', 'vivência do conteúdo em grupos', 'jogo ou prática completa aplicando o que vivenciaram', 'volta à calma e roda de conversa'],
  LI: ['warm-up com vocabulário em contexto', 'compreensão de texto ou áudio curto', 'produção oral ou escrita em pares (role-play, diálogo)', 'socialização de algumas produções'],
  ER: ['roda de conversa a partir de uma situação', 'leitura e análise de texto ou imagem', 'produção em grupos (cartaz, texto curto)', 'registro reflexivo individual'],
};
PS.DUPLA_INICIAIS = 'outra forma de trabalhar o mesmo objetivo (jogo, material concreto, movimento)';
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
  if (t.etapa === 'EI') { // proposta de experiência: sem minutos, sem pergunta de saída e sem retomada; a fase vem da vez do objetivo (08, seção 7)
    const lista = PS.listaDoPeriodo(a.id, L.p), n = lista.length, q = PS.posConteudo(L); // S2-3: a posição de conteúdo
    return n ? PS.propostaEIProgressiva(its, t.ano, Math.floor(q / n), PS.vezesNoPeriodo(q, L.kTotal, n)) : PS.propostaEI(its, t.ano, 0);
  }
  /* M9 (08, seções 2 e 5): a posição "aula X de Y desta habilidade" escolhe o momento. Sem posição (habilidade fora do
     planejamento do período, ou o plano com outra habilidade principal): aula única, como antes. Aula dupla junta: cada
     aula do bloco com a própria posição (as aulas do bloco contam pela habilidade principal, como no destaque) e os
     mesmos códigos; a pergunta de saída é a da aula passada aqui (no app, sempre a 1ª do bloco). */
  if (PS.ehOutro(a)) return rascunhoOutro(L, a, t);
  const o = PS.origemDaAula(L), b = PS.blocoDaAula(L);
  const prog = !!o.dentro && o.pos > 0 && o.total > 0 && codes[0] === o.code;
  const base = { its, comp: a.comp, grupo: g, etapa: t.etapa, ano: t.ano, duracao: st.profile.duracao };
  const r = rascunhoNaPosicao(L, b, base, prog, o);
  return { tema: r.tema, objetivos: r.objetivos, metodologia: r.metodologia, recursos: PS.RECURSOS[g], avaliacao: r.avaliacao, tarefa: '' };
};
const rascunhoNaPosicao = (L, b, base, prog, o) => {
  if (b && b.junto) {
    const C = PS.compute();
    return PS.rascunhoBloco(b.ids.map((id, i) => Object.assign({}, base, { k: PS.posConteudo(i === 0 ? L : (C.byId[id] || L)), pos: prog ? o.pos + i : 1, total: prog ? o.total : 1 })));
  }
  return PS.rascunhoProgressivo(Object.assign({}, base, { k: PS.posConteudo(L), pos: prog ? o.pos : 1, total: prog ? o.total : 1 }));
};
/* B1 · rascunho de um componente "Outros" (07, seção 4.2, item 3; 08, seção 13): tema = o conteúdo do professor; objetivos =
   "Defina o que os estudantes devem aprender nesta aula."; sequência com as estratégias do grupo da área (sem área: Humanas).
   A progressão do M9 vale pelo conteúdo: "aula X de Y deste conteúdo", com a faceta = o texto do item. Nenhum conteúdo é
   inventado, e as habilidades relacionadas não viram objetivo. Os textos do M9 que falam da "habilidade" passam a falar do
   "conteúdo" (só a palavra muda: este componente não tem habilidade da BNCC). */
const paraConteudo = (s) => String(s).replace(/\b([dn])esta habilidade\b/g, '$1este conteúdo').replace(/\ba habilidade\b/g, 'o conteúdo');
const rascunhoOutro = (L, a, t) => {
  const o = PS.origemDaAula(L), b = PS.blocoDaAula(L), item = o.item, g = PS.grupoDaAtrib(a);
  const base = { its: [], comp: a.comp, grupo: g, etapa: t.etapa, ano: t.ano, duracao: PS.state.profile.duracao };
  if (item) Object.assign(base, { F: [item.texto], chave: item.id });
  const r = rascunhoNaPosicao(L, b, base, !!item && o.pos > 0 && o.total > 0, o);
  return { tema: r.tema, objetivos: paraConteudo(r.objetivos), metodologia: paraConteudo(r.metodologia), recursos: PS.RECURSOS[g], avaliacao: paraConteudo(r.avaliacao), tarefa: '' };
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
  /* C1 · Fundamental (07, seção 2): com mais de um objeto de conhecimento, o que tem mais palavras em comum com a
     habilidade. Empate ou nenhuma palavra em comum: null (fica a regra de antes). Port de melhorObjeto, em
     launch/pedagogico/ferramentas/conteudos-em.js, que é a referência. */
  const STOP_EF = new Set('de da do das dos e ou a o as os em no na nos nas com por pelo pela para que à às ao aos um uma seu sua seus suas entre sobre como sem se é são cujo cuja até quanto outros outras diferentes'.split(' '));
  const raiz = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 6);
  const palavras = (x) => String(x || '').split(/[^\p{L}\d]+/u).filter((w) => w.length > 3 && !STOP_EF.has(w.toLowerCase())).map(raiz);
  PS.melhorObjeto = (it) => {
    if (!it || !it.o || it.o.length < 2) return null;
    const h = new Set(palavras(it.t));
    const sc = it.o.map((o) => { const ws = palavras(o), hit = ws.filter((w) => h.has(w)).length; return { o, s: ws.length ? hit / ws.length : 0, hit }; })
      .sort((a, b) => b.s - a.s || b.hit - a.hit);
    if (!sc[0].hit) return null;
    if (sc[1] && sc[1].s === sc[0].s && sc[1].hit === sc[0].hit) return null;
    return sc[0].o;
  };
  /* tema do rascunho. comp (opcional): no Médio, o 1º conteúdo relacionado do componente (07, seção 1.3) */
  PS.temaDe = (it, comp) => {
    if (!it) return 'Tema da aula';
    const ct = comp ? PS.conteudosDe(it.c, comp) : null;
    if (ct) return ct[0];
    if (it.o && it.o.length === 1 && norm(it.o[0])) return limparObjeto(it.o[0]);
    const mo = PS.melhorObjeto(it);
    if (mo && norm(mo)) return limparObjeto(mo);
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

  /* ---------- M9 · progressão dentro da habilidade (Pedagógico 08) ----------
     Port fiel de launch/pedagogico/ferramentas/progressao.js (a referência, com o autoteste), inclusive os desempates.
     Textos copiados de lá sem reescrever, como o PS.STRATS e o PS.DUPLA. Cada aula recebe um momento pela posição dela
     ("aula X de Y desta habilidade", PS.origemDaAula): sondagem, prática guiada, prática autônoma, aplicação, retomada.
     A aula única (Y = 1) e a aula sem posição saem como antes; o bloco sem progressão sai como a aula dupla do B3.
     Nenhum campo novo no documento: o momento é calculado quando o rascunho é gerado. */
  const MOMENTOS = {
    U: { nome: 'Aula única', sufixo: '', foco: '', abertura: 'retomada da aula anterior e apresentação do objetivo do dia',
      avaliacao: 'Observação durante as atividades e pergunta de saída. Anote quem precisa de retomada na próxima aula.', tempos: [0.10, 0.15, 0.20, 0.10] },
    S: { nome: 'Sondagem e introdução', sufixo: 'introdução', foco: 'descobrir o que a turma já sabe e apresentar a ideia principal',
      abertura: 'perguntas rápidas ou uma questão no quadro para saber o que a turma já sabe sobre o tema, e apresentação do objetivo',
      avaliacao: 'Sondagem: anote o que a turma já sabe e as dúvidas mais comuns. Isso orienta as próximas aulas desta habilidade.', tempos: [0.15, 0.15, 0.15, 0.10] },
    G: { nome: 'Prática guiada', sufixo: 'atividades guiadas', foco: 'praticar com o apoio do professor', foco2: 'continuar praticando com o apoio do professor, de outro jeito',
      abertura: 'retomada da aula anterior a partir das respostas da pergunta de saída, e apresentação do objetivo do dia',
      avaliacao: 'Observação durante as atividades e pergunta de saída. Anote quem precisa de retomada na próxima aula.', tempos: [0.10, 0.10, 0.20, 0.10] },
    A: { nome: 'Prática autônoma', sufixo: 'prática', foco: 'praticar com mais autonomia', foco2: 'continuar praticando com autonomia, de outro jeito',
      abertura: 'correção rápida de uma questão da aula anterior e combinados para o trabalho do dia',
      avaliacao: 'Observe quem já faz sem ajuda e quem ainda precisa de apoio. Pergunta de saída.', tempos: [0.10, 0.10, 0.15, 0.10] },
    P: { nome: 'Aplicação', sufixo: 'aplicação', foco: 'usar o que aprenderam numa situação nova',
      abertura: 'retomada do que já foi estudado nesta habilidade e apresentação do desafio do dia',
      avaliacao: 'Observe como os estudantes usam o que aprenderam na situação nova. Pergunta de saída.', tempos: [0.10, 0.15, 0.15, 0.10] },
    R: { nome: 'Retomada e avaliação', sufixo: 'retomada e avaliação', foco: 'retomar as dúvidas e verificar o que foi aprendido, com uma avaliação curta',
      abertura: 'lista no quadro, com a turma, do que foi estudado nesta habilidade e das dúvidas que ainda aparecem',
      avaliacao: 'Avaliação curta e individual sobre a habilidade. Anote quem precisa de retomada antes de seguir.', tempos: [0.10, 0.10, 0.25, 0.10] },
  };
  PS.MOMENTOS = MOMENTOS;
  /* plano de momentos para Y aulas da mesma habilidade no período; v = variante (0 ou 1), que alterna dentro de uma
     sequência de momentos iguais: duas aulas seguidas nunca têm o mesmo momento com a mesma variante */
  PS.planoDeMomentos = (Y) => {
    if (!(Y >= 1)) return [];
    if (Y === 1) return [{ m: 'U', v: 0 }];
    if (Y === 2) return [{ m: 'S', v: 0 }, { m: 'R', v: 0 }];
    if (Y === 3) return [{ m: 'S', v: 0 }, { m: 'G', v: 0 }, { m: 'R', v: 0 }];
    const meio = Y - 3, nG = Math.ceil(meio / 2);
    const out = [{ m: 'S', v: 0 }];
    for (let i = 0; i < meio; i++) out.push(i < nG ? { m: 'G', v: i % 2 } : { m: 'A', v: (i - nG) % 2 });
    out.push({ m: 'P', v: 0 }, { m: 'R', v: 0 });
    return out;
  };
  /* momento da aula "pos de total" (1 = primeira); sem posição válida, aula única */
  PS.momentoDaAula = (pos, total) => {
    if (!(total >= 1) || !(pos >= 1) || pos > total) return { m: 'U', v: 0 };
    return PS.planoDeMomentos(total)[pos - 1];
  };
  /* textos por grupo (PS.compGroup) e momento: p = problematização, d = desenvolvimento, s = sistematização.
     G e A têm duas variantes, que mudam d e s. A aula única (U) usa o PS.STRATS. */
  const T = (p, d, s) => ({ p, d, s });
  const TEXTOS = {
    MA: {
      S: T('uma pergunta ou situação do dia a dia para a turma resolver do próprio jeito, antes de qualquer explicação', 'socialização das estratégias no quadro e apresentação da ideia principal, com exemplos', 'dois ou três exercícios simples, feitos em duplas e corrigidos juntos'),
      G: [T('um exemplo resolvido no quadro, passo a passo, com a turma explicando cada passo', 'exercícios parecidos com o exemplo, em duplas, com o professor circulando e ajudando', 'correção coletiva, destacando os erros mais comuns'),
        T('um exemplo resolvido no quadro, passo a passo, com a turma explicando cada passo', 'exercícios em pequenos grupos, com material manipulável, desenho ou esquema (o que couber no tema)', 'cada grupo apresenta uma resolução e a turma compara os caminhos')],
      A: [T('um exercício para começar sozinho, que será retomado em seguida', 'lista graduada (do simples ao desafio), feita individualmente; quem terminar ajuda um colega', 'correção das questões que mais geraram dúvida'),
        T('um exercício para começar sozinho, que será retomado em seguida', 'cartões ou estações com exercícios de níveis diferentes, com autocorreção pelo gabarito', 'registro no caderno de um exemplo resolvido e de uma dúvida que ainda ficou')],
      P: T('um problema em contexto (compras, medidas, dados, jogos), maior do que os exercícios das aulas anteriores', 'resolução em grupos, com registro do raciocínio e da resposta', 'apresentação de duas ou três resoluções e conversa sobre qual caminho foi mais eficiente'),
      R: T('levantamento, com a turma, das dúvidas que apareceram nas perguntas de saída', 'exercícios de revisão em duplas, com correção coletiva', 'avaliação curta e individual (3 a 5 questões) sobre a habilidade'),
    },
    LP: {
      S: T('conversa sobre o que a turma já conhece do gênero ou do assunto, a partir de um exemplo', 'leitura compartilhada de um texto curto e identificação das primeiras características', 'registro coletivo, no quadro, do que a turma descobriu'),
      G: [T('releitura de um trecho, com o professor mostrando como encontrar o que se estuda', 'análise guiada em pequenos grupos, com roteiro de perguntas', 'correção coletiva do roteiro, com exemplos tirados do texto'),
        T('releitura de um trecho, com o professor mostrando como encontrar o que se estuda', 'leitura, em grupos, de um segundo texto do mesmo gênero e comparação com o primeiro', 'quadro comparativo feito com a turma')],
      A: [T('proposta de produção ou de análise, com critérios combinados', 'produção ou reescrita individual, seguindo os critérios', 'leitura de algumas produções e comentários da turma'),
        T('proposta de produção ou de análise, com critérios combinados', 'revisão da produção em duplas, com uma lista de verificação', 'reescrita dos trechos apontados na revisão')],
      P: T('uma situação de uso real: um destinatário, um propósito e um lugar onde o texto vai circular', 'produção, em grupos ou individual, pensada para essa situação', 'socialização e combinado de como o texto vai circular (mural, blog, leitura em voz alta)'),
      R: T('retomada das características estudadas, com exemplos dos textos lidos e produzidos', 'leitura e análise de um texto novo, em duplas, como revisão', 'avaliação curta e individual (leitura com perguntas ou um pequeno trecho escrito)'),
    },
    CN: {
      S: T('uma pergunta investigativa e levantamento de hipóteses, sem dar a resposta', 'observação, demonstração ou vídeo curto, com registro do que a turma viu', 'comparação das hipóteses com o que foi observado e apresentação da ideia principal'),
      G: [T('retomada das hipóteses e de um esquema do fenômeno no quadro', 'experimento simples ou atividade com roteiro, em grupos, com o professor orientando cada passo', 'organização dos dados em tabela e conclusão coletiva'),
        T('retomada das hipóteses e de um esquema do fenômeno no quadro', 'leitura de um texto curto ou infográfico em grupos, com perguntas que ligam ao que foi observado', 'esquema ou mapa conceitual feito com a turma')],
      A: [T('uma situação nova para a turma explicar com o que aprendeu', 'cada estudante explica a situação com desenho, esquema ou texto curto', 'apresentação de algumas explicações e correção das ideias equivocadas'),
        T('uma situação nova para a turma explicar com o que aprendeu', 'exercícios individuais de leitura de dados, gráficos ou tabelas', 'correção comentada das questões com mais dúvida')],
      P: T('um problema do cotidiano, da saúde ou do ambiente ligado ao tema', 'investigação em grupos: o que já sabem, o que precisam descobrir e uma proposta de solução', 'apresentação das propostas e discussão com base nas evidências'),
      R: T('levantamento das ideias principais estudadas e das dúvidas das perguntas de saída', 'revisão em duplas, com questões de explicação e de leitura de dados', 'avaliação curta e individual sobre a habilidade'),
    },
    CH: {
      S: T('pergunta sobre o que a turma já sabe ou imagina sobre o tema, ligada ao lugar onde vivem', 'análise coletiva de uma fonte (imagem, mapa, documento ou notícia)', 'registro das primeiras ideias num mapa conceitual'),
      G: [T('apresentação de uma nova fonte e de um roteiro de leitura', 'discussão em grupos com o roteiro, com o professor orientando', 'síntese coletiva das respostas dos grupos'),
        T('apresentação de uma nova fonte e de um roteiro de leitura', 'comparação, em grupos, de duas fontes sobre o tema (de tempos, lugares ou pontos de vista diferentes)', 'quadro comparativo feito com a turma')],
      A: [T('uma questão para responder com base nas fontes estudadas', 'produção individual: texto curto, linha do tempo ou mapa', 'leitura de algumas produções e comentários'),
        T('uma questão para responder com base nas fontes estudadas', 'pesquisa orientada em duplas, no livro didático ou em fontes indicadas', 'registro no caderno do que encontraram, com a fonte')],
      P: T('uma situação atual ou do lugar onde vivem ligada ao tema', 'debate ou júri simulado, com papéis definidos', 'síntese das posições e do que a turma concluiu'),
      R: T('retomada do mapa conceitual e das dúvidas das perguntas de saída', 'revisão em duplas, com questões sobre as fontes estudadas', 'avaliação curta e individual sobre a habilidade'),
    },
    AR: {
      S: T('conversa sobre o que a turma já conhece da linguagem ou das obras', 'apreciação de obras e referências, com perguntas sobre o que veem ou ouvem', 'roda de conversa sobre as primeiras impressões'),
      G: [T('demonstração de um procedimento ou técnica', 'experimentação prática com materiais, seguindo a demonstração', 'conversa sobre as descobertas da experimentação'),
        T('demonstração de um procedimento ou técnica', 'exercícios curtos de criação em grupos, com uma regra combinada (cor, ritmo, gesto ou forma)', 'mostra rápida dos exercícios')],
      A: [T('proposta de criação, com tema livre ou combinado', 'produção individual', 'registro do processo (foto, desenho ou texto curto)'),
        T('proposta de criação, com tema livre ou combinado', 'continuação da produção, com ajustes a partir do que conversaram', 'conversa em duplas sobre as escolhas feitas')],
      P: T('proposta de uma produção para mostrar à turma ou à escola', 'produção ou ensaio em grupos', 'apresentação e comentários da turma'),
      R: T('retomada das obras, técnicas e produções desta habilidade', 'finalização ou apresentação das produções', 'autoavaliação: o que cada um aprendeu e o que mudaria'),
    },
    EF: {
      S: T('aquecimento e conversa sobre o que a turma já conhece da prática', 'vivência livre da prática, observando como a turma se organiza', 'roda de conversa sobre o que foi fácil e o que foi difícil'),
      G: [T('aquecimento e combinados de segurança', 'vivência do conteúdo em grupos, com orientações e demonstrações do professor', 'roda de conversa final sobre o que aprenderam'),
        T('aquecimento e combinados de segurança', 'estações em grupos, cada uma com um elemento da prática', 'conversa sobre a estação mais desafiadora')],
      A: [T('aquecimento conduzido por estudantes', 'prática em grupos, com a turma combinando regras e funções', 'volta à calma e conversa sobre os combinados'),
        T('aquecimento conduzido por estudantes', 'criação, pelos grupos, de uma variação da prática (regra, espaço ou material)', 'apresentação das variações e escolha de uma para a próxima aula')],
      P: T('aquecimento e apresentação de um jogo ou situação completa', 'jogo ou prática completa, aplicando o que vivenciaram', 'volta à calma e conversa sobre o que funcionou no jogo'),
      R: T('retomada dos elementos da prática vivenciados nesta habilidade', 'circuito ou jogo de revisão', 'autoavaliação e roda de conversa sobre o que aprenderam'),
    },
    LI: {
      S: T('warm-up: perguntas rápidas para descobrir o que a turma já sabe dizer sobre o tema', 'apresentação do vocabulário ou da estrutura em contexto (imagem, áudio ou texto curto)', 'repetição oral em coro e em duplas'),
      G: [T('warm-up com o vocabulário da aula anterior', 'atividade de compreensão (texto ou áudio curto) com perguntas guiadas', 'correção coletiva'),
        T('warm-up com o vocabulário da aula anterior', 'jogo de vocabulário ou de frases-modelo, em grupos', 'registro no caderno das frases novas')],
      A: [T('warm-up com flashcards ou imagens', 'prática oral em pares com frases-modelo', 'algumas duplas apresentam para a turma'),
        T('warm-up com flashcards ou imagens', 'produção escrita curta (bilhete, legenda ou lista) usando o vocabulário', 'troca de produções e leitura em duplas')],
      P: T('uma situação de comunicação (apresentar-se, pedir algo, dar uma opinião)', 'role-play ou produção em grupos para essa situação', 'apresentação de alguns grupos'),
      R: T('retomada do vocabulário e das estruturas estudadas', 'atividade de revisão em duplas (compreensão e produção)', 'avaliação curta e individual'),
    },
    ER: {
      S: T('roda de conversa a partir de uma situação do cotidiano', 'escuta das experiências da turma, com respeito às diferentes crenças e formas de pensar', 'registro coletivo das ideias principais'),
      G: [T('apresentação de um texto, imagem ou relato sobre o tema', 'leitura e análise em grupos, com roteiro de perguntas', 'síntese coletiva'),
        T('apresentação de um texto, imagem ou relato sobre o tema', 'comparação, em grupos, de duas tradições ou formas de ver o tema, com respeito às diferenças', 'quadro comparativo feito com a turma')],
      A: [T('uma pergunta para cada um pensar sozinho', 'registro reflexivo individual (texto ou desenho)', 'partilha voluntária de alguns registros'),
        T('uma pergunta para cada um pensar sozinho', 'produção em grupos (cartaz ou texto curto)', 'apresentação dos cartazes')],
      P: T('uma situação de convivência na escola ou na comunidade', 'discussão em grupos sobre atitudes de respeito nessa situação', 'combinado da turma'),
      R: T('retomada das ideias principais desta habilidade', 'atividade de revisão em grupos', 'registro individual do que aprendeu (pode ser avaliativo)'),
    },
  };
  PS.TEXTOS_MOMENTO = TEXTOS;
  const passos = (grupo, mv) => {
    const g = TEXTOS[grupo] ? grupo : 'CH';
    if (mv.m === 'U') { const u = PS.STRATS[g]; return T(u[0], u[1], u[2]); }
    const x = TEXTOS[g][mv.m];
    return Array.isArray(x) ? x[mv.v % x.length] : x;
  };
  /* tempos: % da aula para abertura, problematização, sistematização e fechamento (mínimo 3); o desenvolvimento, o resto (mínimo 5) */
  const tempos = (m, dur) => {
    const r = (f) => Math.max(3, Math.round(dur * f));
    const [a, p, s, f] = MOMENTOS[m].tempos.map(r);
    return { a, p, s, f, d: Math.max(5, dur - a - p - s - f) };
  };
  /* aula dupla (07, 3.2): abertura 5% (mín. 5), problematização 10%, D1 o restante, D2 25%, sistematização 20%, fechamento 10% */
  const temposDupla = (total) => {
    const r = (f) => Math.max(3, Math.round(total * f));
    const a = Math.max(5, Math.round(total * 0.05)), p = r(0.10), d2 = r(0.25), s = r(0.20), f = r(0.10);
    return { a, p, d1: Math.max(5, total - a - p - d2 - s - f), d2, s, f };
  };
  /* bloco de 3 (08, 5.2): abertura 5% (mín. 5), problematização 10%, D1 o restante, D2 20%, D3 20%, sistematização 15%,
     fechamento 5% (mín. 5). Com 3 × 50 min: 8 · 15 · 36 · 30 · 30 · 23 · 8 */
  const temposTripla = (total) => {
    const r = (f) => Math.max(3, Math.round(total * f));
    const a = Math.max(5, Math.round(total * 0.05)), p = r(0.10), d2 = r(0.20), d3 = r(0.20), s = r(0.15), f = Math.max(5, Math.round(total * 0.05));
    return { a, p, d1: Math.max(5, total - a - p - d2 - d3 - s - f), d2, d3, s, f };
  };
  PS.temposMomento = { aula: tempos, dupla: temposDupla, tripla: temposTripla };

  /* tema que varia (08, seção 4). Facetas (até 3): a 1ª é sempre o tema de antes (PS.temaDe); no Médio, depois, os outros
     conteúdos da 07 (só os níveis A e B, por PS.conteudosDe); no Fundamental, os outros objetos que têm palavras em comum
     com a habilidade, do mais ao menos ligado (a mesma conta do "melhor objeto") */
  const objetosRelevantes = (it) => {
    const h = new Set(palavras(it.t));
    return it.o.map((o, i) => { const ws = palavras(o); const hit = ws.filter((w) => h.has(w)).length; return { o, i, hit, s: ws.length ? hit / ws.length : 0 }; })
      .filter((x) => x.hit > 0).sort((a, b) => b.s - a.s || b.hit - a.hit || a.i - b.i).map((x) => x.o);
  };
  PS.facetas = (it, etapa, comp) => {
    if (!it) return ['Tema da aula'];
    const out = [PS.temaDe(it, comp)];
    const c = etapa === 'EM' ? PS.conteudosDe(it.c, comp) : null;
    const resto = c && c.length ? c.slice(1) : it.o && it.o.length > 1 ? objetosRelevantes(it).map(limparObjeto) : [];
    resto.forEach((f) => { if (f && !out.includes(f) && out.length < 3) out.push(f); });
    return out;
  };
  const sufixo = (mv) => MOMENTOS[mv.m].sufixo + (mv.v ? ', continuação' : '');
  /* as aulas antes da última (R) recebem as facetas em ordem, em blocos seguidos; a R volta à 1ª */
  const facetaDaAula = (F, pos, total, mv) => {
    if (mv.m === 'U' || mv.m === 'R' || total < 2) return F[0];
    return F[Math.min(F.length - 1, Math.floor(((pos - 1) * F.length) / (total - 1)))];
  };
  PS.temaProgressivo = (F, pos, total, mv) => { const f = facetaDaAula(F, pos, total, mv); return mv.m === 'U' ? f : `${f} (${sufixo(mv)})`; };
  const focoDe = (mv) => (mv.v && MOMENTOS[mv.m].foco2) || MOMENTOS[mv.m].foco;
  const linhasObjetivos = (its) => (its.length ? its.map((it) => `• ${norm(it.t).replace(/\.$/, '')} (${it.c}).`).join('\n') : '• Defina o que os estudantes devem aprender nesta aula.');

  /* rascunho de uma aula (Fundamental e Médio). a = { its, comp, grupo, etapa, ano, duracao, k, pos, total } */
  PS.rascunhoProgressivo = (a) => {
    const mv = PS.momentoDaAula(a.pos, a.total), M = MOMENTOS[mv.m], x = passos(a.grupo, mv), t = tempos(mv.m, a.duracao);
    const F = a.F || PS.facetas(a.its[0], a.etapa, a.comp); // B1: a.F = [o conteúdo do professor]
    return {
      momento: mv,
      tema: a.its.length || a.F ? PS.temaProgressivo(F, a.pos, a.total, mv) : 'Tema da aula',
      objetivos: linhasObjetivos(a.its) + (mv.m === 'U' ? '' : `\nFoco desta aula: ${focoDe(mv)}.`),
      metodologia: [
        `1. Abertura (${t.a} min): ${M.abertura}.`,
        `2. Problematização (${t.p} min): ${x.p}.`,
        `3. Desenvolvimento (${t.d} min): ${x.d}.`,
        `4. Sistematização (${t.s} min): ${x.s}.`,
        `5. Fechamento (${t.f} min): pergunta de saída: “${PS.perguntaSaida(a.grupo, a.ano, a.k, a.etapa)}”`,
      ].join('\n'),
      avaliacao: M.avaliacao,
    };
  };
  /* aula dupla e bloco de 3 (07, seção 3; 08, seção 5). aulas = as do bloco, em ordem, cada uma com a própria posição.
     Cada Desenvolvimento segue o momento da sua aula; aula sem progressão (U) usa a tabela da aula dupla (PS.DUPLA). */
  const CONTINUACAO = (j) => `continuação do Desenvolvimento ${j}, com novas propostas do mesmo tipo, um pouco mais desafiadoras e com menos ajuda`;
  const FOCO_U = 'introduzir e praticar a habilidade';
  PS.rascunhoBloco = (aulas) => {
    const n = aulas.length, A = aulas[0], Z = aulas[n - 1];
    const mv = aulas.map((x) => PS.momentoDaAula(x.pos, x.total));
    // aulas seguidas do bloco no mesmo momento: as variantes alternam no bloco, e a ordem alterna de um bloco para o outro
    const troca = Math.floor((A.pos - 1) / n) % 2;
    for (let i = 0; i < n;) {
      let j = i; while (j + 1 < n && mv[j + 1].m === mv[i].m) j++;
      if (j > i && mv[i].m !== 'U') for (let q = i; q <= j; q++) mv[q] = { m: mv[q].m, v: (troca + q - i) % 2 };
      i = j + 1;
    }
    const g = (a) => (TEXTOS[a.grupo] ? a.grupo : 'CH');
    const x = aulas.map((a, i) => passos(a.grupo, mv[i]));
    const prob = mv[0].m === 'U' ? PS.DUPLA[g(A)][0] : x[0].p;
    const dev = aulas.map((a, i) => {
      if (mv[i].m !== 'U') return x[i].d;
      if (i === 0) return PS.DUPLA[g(a)][1];
      return a.etapa === 'EF' && a.ano >= 1 && a.ano <= 5 ? PS.DUPLA_INICIAIS : PS.DUPLA[g(a)][2];
    });
    for (let i = 1; i < n; i++) { const j = dev.indexOf(dev[i]); if (j < i) dev[i] = CONTINUACAO(j + 1); } // nunca dois Desenvolvimentos iguais
    const sist = mv[n - 1].m === 'U' ? PS.DUPLA[g(Z)][3] : x[n - 1].s;
    const t = n === 3 ? temposTripla(3 * A.duracao) : temposDupla(2 * A.duracao);
    const td = n === 3 ? [t.d1, t.d2, t.d3] : [t.d1, t.d2];
    const its = []; aulas.forEach((a) => a.its.forEach((it) => { if (!its.some((y) => y.c === it.c)) its.push(it); }));
    const Fa = A.F || PS.facetas(A.its[0], A.etapa, A.comp), fa = facetaDaAula(Fa, A.pos, A.total, mv[0]);
    // sufixo do tema: os momentos das aulas da mesma habilidade da 1ª (B1: do mesmo conteúdo, a.chave), em ordem, sem repetir
    const chave = (x) => x.chave || (x.its[0] && x.its[0].c);
    const mesmas = mv.filter((m, i) => i === 0 || (chave(A) && chave(aulas[i]) === chave(A)));
    const nomes = mesmas.map((m) => MOMENTOS[m.m].sufixo).filter((s, i, arr) => s && arr.indexOf(s) === i);
    const suf = mv[0].m === 'U' ? '' : nomes.length === 1 && mesmas.length > 1 ? sufixo({ m: mesmas[0].m, v: troca }) : mesmas.length === 1 ? sufixo(mv[0]) : nomes.join(', ');
    const focos = mv.map((m) => (m.m === 'U' ? FOCO_U : focoDe(m))).filter((f, i, arr) => i === 0 || f !== arr[i - 1]);
    const liga = (i) => (i === 0 ? '' : i === 2 ? '; por fim, ' : '; depois, ');
    const foco = mv.every((m) => m.m === 'U') ? '' : `\nFoco ${n === 3 ? 'destas 3 aulas' : 'desta aula dupla'}: ${focos.map((f, i) => liga(i) + f).join('')}.`;
    return {
      tema: its.length || A.F ? (suf ? `${fa} (${suf})` : fa) : 'Tema da aula',
      objetivos: linhasObjetivos(its.slice(0, 3)) + foco,
      metodologia: [
        `1. Abertura (${t.a} min): ${MOMENTOS[mv[0].m].abertura}.`,
        `2. Problematização (${t.p} min): ${prob}.`,
        ...dev.map((d, i) => `${i + 3}. Desenvolvimento ${i + 1} (${td[i]} min): ${d}.`),
        `${n + 3}. Sistematização (${t.s} min): ${sist}.`,
        `${n + 4}. Fechamento (${t.f} min): pergunta de saída: “${PS.perguntaSaida(A.grupo, A.ano, A.k, A.etapa)}”`,
      ].join('\n'),
      avaliacao: MOMENTOS[mv[n - 1].m].avaliacao,
    };
  };

  /* Infantil (08, seção 7): sem "aula X de Y" (rodízio). occ = vezes que o objetivo já apareceu no período,
     vezes = quantas vezes ele aparece. Exploração, aprofundamento e registro; uma vez só = como antes. */
  const EI_MOMENTO = {
    explorar: { sufixo: 'exploração', linha: {
      1: 'É a primeira vez neste período: deixe os bebês explorarem no tempo deles, sem pressa, e observe o que chama a atenção de cada um.',
      2: 'É a primeira vez neste período: deixe as crianças explorarem livremente antes de propor desafios, e observe o que chama a atenção delas.',
      3: 'É a primeira vez neste período: deixe as crianças explorarem livremente antes de propor desafios, e observe que perguntas e hipóteses aparecem.' } },
    aprofundar: { sufixo: 'aprofundamento', linha: {
      1: 'Os bebês já viveram uma proposta com este objetivo: repita o que deu certo e acrescente um material novo.',
      2: 'As crianças já viveram uma proposta com este objetivo: relembre com elas o que fizeram (fotos, produções) e acrescente um material ou um desafio novo.',
      3: 'As crianças já viveram uma proposta com este objetivo: relembre com elas o que fizeram (fotos, produções) e proponha um desafio novo, combinado com o grupo.' } },
    registrar: { sufixo: 'registro', linha: {
      1: 'Última proposta deste objetivo no período: mostre aos bebês fotos das experiências anteriores, nomeando o que viveram, e separe o registro para as famílias.',
      2: 'Última proposta deste objetivo no período: relembre com as crianças o que viveram e montem juntos um registro (painel de fotos, mural ou livro da turma).',
      3: 'Última proposta deste objetivo no período: relembre com as crianças o que viveram e montem juntos um registro com as falas delas (painel, mural ou livro da turma).' } },
  };
  const momentoEI = (occ, vezes) => {
    if (!(vezes >= 2)) return null;
    if (occ <= 0) return 'explorar';
    if (occ >= vezes - 1) return 'registrar';
    return 'aprofundar';
  };
  PS.EI_MOMENTO = EI_MOMENTO;
  PS.vezesNoPeriodo = (k, kTotal, n) => { const slot = k % n; return slot < kTotal ? Math.floor((kTotal - 1 - slot) / n) + 1 : 0; };
  PS.propostaEIProgressiva = (its, grupo, occ, vezes) => {
    const base = PS.propostaEI(its, grupo, occ % 2); // a experiência alterna entre as duas do campo, como antes
    const m = momentoEI(occ, vezes);
    if (!m) return base;
    const g = [1, 2, 3].includes(grupo) ? grupo : 3;
    return Object.assign({}, base, {
      tema: `${base.tema} (${EI_MOMENTO[m].sufixo}${m === 'aprofundar' && (occ - 1) % 2 === 1 ? ', continuação' : ''})`,
      metodologia: base.metodologia.split('\n').map((l) => (l.startsWith('2. A experiência:') ? `${l} ${EI_MOMENTO[m].linha[g]}` : l)).join('\n'),
    });
  };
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
