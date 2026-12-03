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
PS.holidays = (y) => {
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

/* ---------- constantes de domínio ---------- */
PS.UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
PS.TURNOS = {
  manha: { nome: 'Manhã', inicio: '07:00', n: 6, intervaloApos: 3 },
  tarde: { nome: 'Tarde', inicio: '13:00', n: 6, intervaloApos: 3 },
  noite: { nome: 'Noite', inicio: '19:00', n: 4, intervaloApos: 2 },
};
PS.INTERVALO = 20;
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
  return PS.B.items.filter((it) => comp.pools.includes(it.k) && it.y.includes(n));
};
PS.compsForAno = (anoKey) => {
  const et = anoKey.slice(0, 2), n = Number(anoKey.slice(2));
  return PS.B.comps.filter((c) => c.etapa === et && c.anos.includes(n));
};

/* ---------- estado ---------- */
PS.state = null;
PS.load = () => { try { PS.state = JSON.parse(localStorage.getItem(PS.KEY)) || null; } catch { PS.state = null; } return PS.state; };
PS.save = () => { localStorage.setItem(PS.KEY, JSON.stringify(PS.state)); PS._cache = null; };
PS.reset = () => { localStorage.removeItem(PS.KEY); PS.state = null; PS._cache = null; };

PS.turma = (id) => PS.state.turmas.find((t) => t.id === id);
PS.atrib = (id) => PS.state.atribs.find((a) => a.id === id);
PS.atribLabel = (a) => `${PS.turma(a.turmaId)?.nome || '?'} · ${PS.compNome(a.comp)}`;
PS.color = (a) => PS.COLORS[(a?.cor ?? 0) % PS.COLORS.length];

/* Monta turmas, atribuições, grade e planejamento a partir das respostas do onboarding */
PS.buildFromProfile = (p) => {
  const st = { v: 1, profile: p, turmas: [], atribs: [], grade: {}, unplaced: {}, cal: { ignorar: [], eventos: [], periodEnds: null }, plan: {}, aulas: {}, flags: {}, createdAt: new Date().toISOString() };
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
PS.slotTimes = (turno, duracao) => {
  const cfg = PS.TURNOS[turno];
  let [h, m] = cfg.inicio.split(':').map(Number);
  let t = h * 60 + m;
  const out = [];
  for (let i = 0; i < cfg.n; i++) {
    const a = t, b = t + duracao;
    out.push(`${pad(Math.floor(a / 60))}:${pad(a % 60)}–${pad(Math.floor(b / 60))}:${pad(b % 60)}`);
    t = b;
    if (i + 1 === cfg.intervaloApos) t += PS.INTERVALO;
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
  for (let y = y0; y <= y1; y++) out = out.concat(PS.holidays(y));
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
  const times = {}; Object.keys(PS.TURNOS).forEach((t) => { times[t] = PS.slotTimes(t, p.duracao); });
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
  const codes = PS.itemsFor(a.comp, t.anoKey).map((it) => it.c);
  const C = PS.compute();
  const N = C.periods.length;
  const counts = C.periods.map((pr) => (C.byAtrib[atribId] || []).filter((L) => L.p === pr.i).length);
  const none = counts.every((c) => c === 0);
  const w = none ? counts.map(() => 1) : counts;
  const total = w.reduce((s, x) => s + x, 0);
  const H = codes.length;
  let targets = w.map((c) => Math.floor((H * c) / total));
  let rest = H - targets.reduce((s, x) => s + x, 0);
  for (let i = 0; rest > 0; i = (i + 1) % N) { targets[i]++; rest--; }
  const periodos = []; let pos = 0;
  targets.forEach((n) => { periodos.push(codes.slice(pos, pos + n)); pos += n; });
  st.plan[atribId] = { periodos, removidas: [] };
};
PS.planFor = (atribId) => {
  const st = PS.state;
  const N = PS.compute().periods.length;
  let pl = st.plan[atribId];
  if (!pl || pl.periodos.length !== N) { PS.distribute(st, atribId); pl = st.plan[atribId]; }
  return pl;
};
/* habilidade sugerida para uma aula: distribui as habilidades do período ao longo das aulas */
PS.suggest = (L) => {
  const pl = PS.planFor(L.atribId);
  const list = pl.periodos[L.p] || [];
  if (!list.length) return [];
  const idx = Math.min(list.length - 1, Math.floor((L.k * list.length) / L.kTotal));
  return [list[idx]];
};
PS.lessonData = (L) => PS.state.aulas[L.id] || null;
PS.lessonStatus = (L) => { const a = PS.lessonData(L); return a ? a.status : 'none'; };
PS.STATUS = { none: ['Sem plano', 'b-none'], draft: ['Rascunho', 'b-draft'], ready: ['Pronta', 'b-ready'], done: ['Dada', 'b-done'] };
PS.workedCodes = (atribId) => {
  const C = PS.compute(); const set = new Set();
  (C.byAtrib[atribId] || []).forEach((L) => { const a = PS.lessonData(L); if (a && a.status === 'done') (a.habs || []).forEach((c) => set.add(c)); });
  return set;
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
  const st = PS.state, a = PS.atrib(L.atribId), g = PS.compGroup(a.comp);
  const its = codes.map((c) => PS.B.byCode[c]).filter(Boolean);
  const first = its[0];
  const dur = st.profile.duracao;
  const m = (f) => Math.max(3, Math.round(dur * f));
  const s = PS.STRATS[g];
  const tA = m(0.1), tP = m(0.15), tS = m(0.2), tF = m(0.1), tD = Math.max(5, dur - tA - tP - tS - tF);
  let tema = first ? (first.o[0] || first.u || 'Tema da aula') : 'Tema da aula';
  if (tema.includes(':') && tema.indexOf(':') >= 8) tema = tema.slice(0, tema.indexOf(':'));
  if (tema.length > 80) tema = tema.slice(0, 78).replace(/\s+\S*$/, '') + '…';
  const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  return {
    tema: tema.length > 90 ? tema.slice(0, 88) + '…' : tema,
    objetivos: its.length ? its.map((it) => `• ${it.t.replace(/\.$/, '')} (${it.c}).`).join('\n') : '• Defina o que os estudantes devem aprender nesta aula.',
    metodologia: [
      `1. Abertura (${tA} min): retomada da aula anterior e apresentação do objetivo do dia.`,
      `2. Problematização (${tP} min): ${s[0]}.`,
      `3. Desenvolvimento (${tD} min): ${s[1]}.`,
      `4. Sistematização (${tS} min): ${s[2]}.`,
      `5. Fechamento (${tF} min): pergunta de saída ligada ao objetivo${first ? ` (ex.: “Explique com suas palavras: ${lower(first.t).slice(0, 70).replace(/[,;.]?\s*\S*$/, '')}…”)` : ''}.`,
    ].join('\n'),
    recursos: PS.RECURSOS[g],
    avaliacao: 'Observação durante as atividades e pergunta de saída. Anote quem precisa de retomada na próxima aula.',
    tarefa: '',
  };
};

/* ---------- exemplo para apresentação ---------- */
PS.demoProfile = () => ({
  nome: 'Ana', experiencia: 'comecando', redes: ['estadual'], uf: 'SP',
  etapas: ['EF2'], anos: ['EF6', 'EF7'], comps: ['ef:MA', 'ef:CI'],
  dias: [1, 2, 3, 4, 5], turnos: ['manha', 'tarde'],
  turmasPorAno: { EF6: { qtd: 2, turno: 'manha' }, EF7: { qtd: 1, turno: 'tarde' } },
  aulasPorAnoComp: { 'EF6|ef:MA': 5, 'EF6|ef:CI': 0, 'EF7|ef:MA': 5, 'EF7|ef:CI': 3 },
  duracao: 50, divisao: 'bimestre', inicio: '2027-02-01', fim: '2027-12-10', recessoIni: '2027-07-12', recessoFim: '2027-07-23',
  entrega: 'quinzenal', desafios: ['anual', 'aula', 'bncc'], demo: true,
});
