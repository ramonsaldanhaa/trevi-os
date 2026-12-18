// Portal de aplicações da Trevi Recruiter.
// Lê e grava pela função "painel" do Supabase (código em ~/trevi-vagas/supabase/functions/painel).

const META_APLICACOES = 100; // promessa do produto, em 21 dias
const ESTAGIOS = {
  nova: 'Nova', revisao: 'Sua decisão', pendente: 'Falta informação', reserva: 'Reserva', dinamica: 'Selecionada', convidada: 'Convidada',
  confirmada: 'Confirmada', dinamica_feita: 'Dinâmica feita', entrevista: 'Entrevista', finalista: 'Finalista', contratada: 'Contratada',
  reprovada: 'Reprovada', desistiu: 'Desistiu', duplicada: 'Duplicada',
};
const GRUPOS = [
  { id: 'novas', nome: 'Novas', est: ['nova'] },
  { id: 'decisao', nome: 'Sua decisão', est: ['revisao'] },
  { id: 'pendentes', nome: 'Falta informação', est: ['pendente'] },
  { id: 'reserva', nome: 'Reserva', est: ['reserva'] },
  { id: 'dinamica', nome: 'Dinâmica', est: ['dinamica', 'convidada', 'confirmada', 'dinamica_feita'] },
  { id: 'entrevista', nome: 'Entrevista', est: ['entrevista'] },
  { id: 'finalistas', nome: 'Finalistas', est: ['finalista'] },
  { id: 'contratadas', nome: 'Contratadas', est: ['contratada'] },
  { id: 'fora', nome: 'Encerradas', est: ['reprovada', 'desistiu', 'duplicada'] },
];
// o próximo passo natural de cada estágio; o primeiro é o botão principal
const PASSOS = {
  nova: [['dinamica', 'Selecionar para a dinâmica'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  revisao: [['dinamica', 'Selecionar para a dinâmica'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  pendente: [['dinamica', 'Selecionar para a dinâmica'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  reserva: [['dinamica', 'Selecionar para a dinâmica'], ['reprovada', 'Reprovar']],
  dinamica: [['convidada', 'Marcar como convidada'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  convidada: [['confirmada', 'Confirmou presença'], ['desistiu', 'Desistiu'], ['reprovada', 'Reprovar']],
  confirmada: [['dinamica_feita', 'Participou da dinâmica'], ['desistiu', 'Desistiu'], ['reprovada', 'Reprovar']],
  dinamica_feita: [['entrevista', 'Chamar para a entrevista'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  entrevista: [['finalista', 'Tornar finalista'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  finalista: [['contratada', 'Marcar como contratada'], ['reserva', 'Reserva'], ['reprovada', 'Reprovar']],
  contratada: [], reprovada: [['reserva', 'Trazer de volta para a reserva']], desistiu: [['reserva', 'Trazer de volta para a reserva']], duplicada: [],
};
const ROTULOS = { area: 'Área', tempo_atuacao: 'Tempo de atuação', historico_meta: 'Resultado contra a meta', publico_premium: 'Público premium', ticket_medio: 'Ticket médio',
  volume_prospeccao: 'Contatos por dia', experiencia_saude: 'Experiência em saúde', implantacao: 'Implantações', pretensao: 'Pretensão mensal', disponibilidade: 'Início', origem: 'Como soube da vaga' };
const REQ = { M: ['Atende', ''], P: ['A confirmar', 'alerta'], N: ['Não atende', 'ruim'] };
const ICONES = {
  zap: '<path d="M4 20l1.3-4A8 8 0 1 1 8.2 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6.5 8.5 7 8.5-7"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', video: '<rect x="3" y="6" width="12" height="12" rx="1.5"/><path d="m15 11 6-3v8l-6-3"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', seta: '<path d="M5 12h14m-6-6 6 6-6 6"/>', alerta: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5m0 2.5v.01"/>', certo: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', sobe: '<path d="m6 15 6-6 6 6"/>', desce: '<path d="m6 9 6 6 6-6"/>', baixa: '<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14"/>',
};
/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const cru = (s) => new Html(s);
const junta = (v) => Array.isArray(v) ? v.map(junta).join('') : v instanceof Html ? v.s : v === false || v == null ? '' : esc(v);
// todo valor interpolado é escapado: o texto vem de candidatos
const h = (p, ...v) => cru(p.reduce((a, s, i) => a + s + (i < v.length ? junta(v[i]) : ''), ''));
const ico = (n) => cru(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`);
const num = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const digitos = (s) => String(s ?? '').replace(/\D/g, '');
const dia = (iso) => new Date(iso.length === 10 ? iso + 'T12:00' : iso);
const dataCurta = (iso) => dia(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
const dataHora = (iso) => dataCurta(iso) + ', ' + dia(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function quando(iso) {
  const m = Math.round((Date.now() - dia(iso)) / 6e4);
  return m < 1 ? 'agora' : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : m < 10080 ? plural(Math.floor(m / 1440), 'dia', 'dias') : dataCurta(iso);
}
function url(v) { // só http(s); candidatos costumam colar sem o protocolo
  const s = String(v ?? '').trim();
  if (!s) return null;
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
}
function zap(c, v) {
  let n = digitos(c.whatsapp);
  if (!n) return null;
  if (n.length <= 11) n = '55' + n;
  const oi = `Olá, ${c.nome.split(' ')[0]}! Aqui é ${S.eu.nome.split(' ')[0]}, da Trevi. É sobre a sua aplicação para a vaga de ${v.cargo} na ${v.cliente}.`;
  return `https://wa.me/${n}?text=${encodeURIComponent(oi)}`;
}
const total = (v, est) => Object.entries(v.contagem).reduce((a, [k, n]) => a + (!est || est.includes(k) ? n : 0), 0);
const grupoDe = (est) => GRUPOS.find((g) => g.est.includes(est)) || GRUPOS[0];

/* ---------- dados ---------- */
const S = { eu: null, vagas: [], decidir: [], recentes: [], vagaId: null, cands: [], abertoId: null, sel: new Set(),
  f: null, modo: lerModo(), hist: null, historicoDe: null, fila: null, aba: 'avaliacao', animar: true };
const FILTRO = () => ({ grupo: '', busca: '', classe: '', origem: '', ordem: '' });
S.f = FILTRO();
function lerModo() { try { return localStorage.getItem('trevi-modo') === 'etapas' ? 'etapas' : 'lista'; } catch { return 'lista'; } }

async function api(acao, dados = {}) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { sair(); throw new Error('login'); }
  const r = await fetch(`${SUPABASE_URL}/functions/v1/painel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ acao, ...dados }),
  });
  const j = await r.json().catch(() => ({ ok: false }));
  if (r.status === 401) { await sb.auth.signOut(); sair(); throw new Error('login'); }
  if (r.status === 403) { location.replace('implementacao.html'); throw new Error('permissao'); }
  if (!j.ok) throw new Error(j.erro || 'falha');
  return j;
}
function sair() { location.replace('index.html' + (location.hash.startsWith('#/') ? location.hash : '')); }

async function carregaResumo() {
  const r = await api('resumo');
  Object.assign(S, { eu: r.eu, vagas: r.vagas, decidir: r.decidir, recentes: r.recentes });
}
async function carregaVaga(id) {
  const r = await api('vaga', { vaga_id: id });
  if (S.vagaId !== id) return; // já mudou de tela
  S.cands = r.candidatos.map((c) => ({ ...c, respostas: c.respostas || {}, utm: c.utm || {}, nc: c.notas_criterios || {} }));
  const visto = {};
  for (const c of S.cands) for (const k of ['e' + semAcento(c.email), 'w' + digitos(c.whatsapp).slice(-9)]) (visto[k] ||= new Set()).add(c.id);
  for (const c of S.cands) c.repetida = ['e' + semAcento(c.email), 'w' + digitos(c.whatsapp).slice(-9)].some((k) => k.length > 1 && visto[k].size > 1);
}

/* ---------- rotas: #/ , #/vaga/<cliente>/<cargo> , #/vaga/<cliente>/<cargo>/<id> ---------- */
const rotaVaga = (v, id) => `#/vaga/${v}${id ? '/' + id : ''}`;
async function rota() {
  const p = decodeURIComponent(location.hash).split('/').slice(1);
  const vagaId = p[0] === 'vaga' && p[2] ? `${p[1]}/${p[2]}` : null, id = p[3] || null;
  if (!vagaId) {
    Object.assign(S, { vagaId: null, abertoId: null, cands: [] });
    fechaFicha(); telaTopo(); window.scrollTo(0, 0); telaGeral(); return;
  }
  if (!S.vagas.some((v) => v.id === vagaId)) { location.replace('#/'); return; }
  if (vagaId !== S.vagaId) {
    Object.assign(S, { vagaId, cands: [], sel: new Set(), f: { ...FILTRO(), grupo: S.fila || '' }, fila: null });
    fechaFicha(); telaTopo(); window.scrollTo(0, 0);
    $('#miolo').innerHTML = h`<p class="carrega" role="status">Carregando as aplicações…</p>`;
    try { await carregaVaga(vagaId); } catch (e) { return erroTela(e, () => { S.vagaId = null; rota(); }); }
    if (S.vagaId !== vagaId) return;
    telaVaga();
  }
  if (id && S.cands.some((c) => c.id === id)) abreFicha(id); else fechaFicha();
}
function erroTela(e, denovo) {
  if (['login', 'permissao'].includes(e.message)) return;
  console.error(e);
  $('#miolo').innerHTML = h`<div class="caber vaga falha"><h1>Não deu para carregar as aplicações</h1><p class="sub">Verifique a sua conexão e tente de novo. Nenhum dado foi perdido.</p><button class="bt" id="denovo">Tentar de novo</button></div>`;
  $('#denovo').onclick = denovo;
}

/* ---------- telas ---------- */
const iniciais = (n) => { const p = String(n || '?').trim().split(/\s+/); return (p[0][0] + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase(); };
function telaTopo() {
  const v = S.vagas.find((x) => x.id === S.vagaId);
  $('#topo').innerHTML = h`<div class="caber">
    <a href="#/" aria-label="Trevi Recruiter, visão geral"><img src="marca/logo-verde.png" alt="" width="67" height="38"></a>
    <a class="ir geral-l ${!v && 'aqui'}" href="#/" ${!v && cru('aria-current="page"')}>Visão geral</a>
    <details class="menu"><summary class="ir ${v && 'aqui'}"><span>${v ? `${v.cargo}, ${v.cliente}` : 'Vagas'}</span>${ico('desce')}</summary><div>
      ${S.vagas.map((x) => { const n = total(x, ['nova', 'revisao']); return h`<a href="${rotaVaga(x.id)}"><span><b>${x.cargo}</b><span class="sub">${x.cliente}</span></span>${n > 0 && h`<span class="qtd">${n} para ver</span>`}</a>`; })}</div></details>
    <details class="menu fim"><summary aria-label="Menu de ${S.eu.nome}"><span class="rosto">${iniciais(S.eu.nome)}</span></summary><div>
      <a href="implementacao.html">Implementação</a><a href="docs.html">Documentos</a><button id="sair">Sair</button></div></details></div>`;
  $('#sair').onclick = async () => { await sb.auth.signOut(); location.replace('index.html'); };
}
document.addEventListener('click', (e) => { document.querySelectorAll('.menu[open]').forEach((m) => { if (!m.contains(e.target) || e.target.closest('.menu > div a')) m.open = false; }); });

const nota = (c, tam = '') => { const k = c.classe || c.nc?.classe; return c.nota == null ? h`<span class="nota sem ${tam}">Sem nota</span>` : h`<span class="nota ${String(k || 'C')[0]} ${tam}">${num(c.nota)}<i aria-label="Classe ${k}">${k}</i></span>`; };
const selo = (est) => h`<span class="selo ${['reprovada', 'desistiu', 'duplicada'].includes(est) ? 'fora' : est}">${ESTAGIOS[est] || est}</span>`;
const pontos = (n, max = 100, anda = 0) => h`<span class="pontos" aria-hidden="true">${Array.from({ length: Math.min(n, max) }, (_, i) => anda ? h`<i style="animation-delay:${anda + i * 8}ms"></i>` : cru('<i></i>'))}</span>`;
function prazo(v) {
  const d = Math.round((dia(new Date().toLocaleDateString('sv-SE')) - dia(v.aberta_em)) / 864e5) + 1;
  return { texto: d > 21 ? `Prazo vencido há ${plural(d - 21, 'dia', 'dias')}` : `Dia ${Math.max(1, d)} de 21`, venceu: d > 21 };
}

const DINAMICA = GRUPOS.find((g) => g.id === 'dinamica').est;
// quem chegou a cada fase e continua no processo
const FASES = [['Recebidas', null], ['Triadas', Object.keys(ESTAGIOS).filter((e) => e !== 'nova')], ['Dinâmica', [...DINAMICA, 'entrevista', 'finalista', 'contratada']], ['Entrevista', ['entrevista', 'finalista', 'contratada']], ['Finalistas', ['finalista', 'contratada']]];

function telaGeral() {
  document.title = 'Trevi Recruiter';
  const soma = (est) => S.vagas.reduce((a, v) => a + total(v, est), 0), novas = soma(['nova']), dec = soma(['revisao']), tudo = soma();
  const maisNovas = [...S.vagas].sort((a, b) => total(b, ['nova']) - total(a, ['nova']))[0];
  const titulo = dec ? `${plural(dec, 'pessoa espera', 'pessoas esperam')} a sua decisão` : novas ? `${plural(novas, 'aplicação nova', 'aplicações novas')} para triar` : tudo ? 'Tudo em dia por aqui' : 'Nenhuma aplicação ainda';
  const apoio = dec ? `A triagem já avaliou cada uma e parou onde a escolha é sua.${novas ? ` Outras ${novas} ainda vão ser triadas.` : ''}` : tudo ? `${plural(tudo, 'aplicação recebida', 'aplicações recebidas')} em ${plural(S.vagas.length, 'vaga', 'vagas')}.` : 'Elas aparecem aqui assim que alguém enviar um formulário.';
  const maior = Math.max(1, tudo), escala = Math.min(1, 100 / maior), vg = (c) => S.vagas.find((x) => x.id === c.vaga_id);
  $('#miolo').innerHTML = h`
    <div class="geral"><div class="caber">
      <section class="capa escuro ${S.animar && 'anima'}"><div><h1>${titulo}</h1><p class="sub">${apoio}</p>
        ${dec ? h`<a class="bt ambar gd" data-fila="decisao" href="${rotaVaga(S.decidir[0].vaga_id, S.decidir[0].id)}">Decidir agora<i>${ico('seta')}</i></a>` : novas > 0 && h`<a class="bt ambar gd" data-fila="novas" href="${rotaVaga(maisNovas.id)}">Ver as novas<i>${ico('seta')}</i></a>`}</div>
        <ul class="funil-v" aria-label="Funil de todas as vagas">${FASES.map(([nome, est], i) => { const n = soma(est), d = n ? Math.max(1, Math.round(n * escala)) : 0; return h`<li class="${i === 4 && 'prova'}"><span>${nome}</span><span style="max-width:${[100, 82, 60, 40, 24][i]}%;margin:0 auto">${pontos(d, 100, S.animar ? 80 + i * 160 : 0)}</span><b>${n}</b></li>`; })}</ul></section>
      ${dec > 0 && h`<h2>Esperando a sua decisão</h2><div class="tres">${S.decidir.slice(0, 6).map((c) => h`
        <a class="cartao-p" data-fila="decisao" href="${rotaVaga(c.vaga_id, c.id)}">${nota(c)}<span><b>${c.nome}</b><span class="sub">${vg(c) && `${vg(c).cargo}, ${vg(c).cliente}`}</span></span>
          <span class="porque">${ico('alerta')}<span>${((t) => t.charAt(0).toUpperCase() + t.slice(1))((c.proxima_acao || c.motivo || '').replace(/^Ramon decide:?\s*/, '') || 'Decidir a próxima etapa')}</span></span></a>`)}</div>`}
    </div></div>
    <section class="faixa salvia"><div class="caber"><h2>Vagas</h2><div class="duas">${S.vagas.map((v) => {
      const n = total(v), p = prazo(v), q = [total(v, ['finalista', 'contratada']), total(v, ['entrevista']), total(v, DINAMICA)], f = n > 100 ? 100 / n : 1;
      const cor = []; q.forEach((x, i) => { for (let k = 0; k < Math.ceil(x * f); k++) cor.push('p' + (4 - i)); }); while (cor.length < Math.min(100, n)) cor.push('p1');
      return h`<a class="cartao-v" href="${rotaVaga(v.id)}"><header><div><h3>${v.cargo}</h3><p class="sub">${v.cliente}${v.status !== 'aberta' && `, ${v.status}`}</p></div><p class="tot sub"><b>${n}</b>de ${META_APLICACOES} aplicações</p></header>
        <div class="cem" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => cru(`<i class="${cor[i] || ''}"></i>`))}</div>
        <ul class="chave"><li class="p1">Em triagem ou fora <b>${n - q[0] - q[1] - q[2]}</b></li><li class="p2">Dinâmica <b>${q[2]}</b></li><li class="p3">Entrevista <b>${q[1]}</b></li><li class="p4">Finalistas <b>${q[0]}</b></li></ul>
        <footer><b class="${p.venceu && 'venceu'}">${p.texto}</b><span>Até ${dataCurta(v.prazo)}</span></footer></a>`; })}</div></div></section>
    ${S.recentes.length > 0 && h`<section class="faixa"><div class="caber"><h2>Últimas aplicações</h2><div class="bloco">${S.recentes.map((c) => h`
      <a class="pessoa" href="${rotaVaga(c.vaga_id, c.id)}">${nota(c)}<span><b>${c.nome}</b><br><span class="sub">${[vg(c) && `${vg(c).cargo}, ${vg(c).cliente}`, c.cidade].filter(Boolean).join(' · ')}</span></span>${selo(c.estagio)}<span class="sub">${quando(c.recebido_em)}</span></a>`)}</div></div></section>`}`;
  S.animar = false;
}

const vagaAtual = () => S.vagas.find((v) => v.id === S.vagaId);
const origemDe = (c) => c.utm.utm_source ? `Anúncio ou link: ${[c.utm.utm_source, c.utm.utm_campaign, c.utm.utm_content].filter(Boolean).join(' / ')}` : c.respostas.origem || 'Não informada';
const alertasDe = (c) => [...(c.nc.alertas || []).map((a) => a.texto), c.repetida && c.estagio !== 'duplicada' && 'Mesmo e-mail ou WhatsApp em outra aplicação desta vaga'].filter(Boolean);

function filtrados() {
  const f = S.f, g = GRUPOS.find((x) => x.id === f.grupo), b = semAcento(f.busca).trim(), bd = digitos(f.busca);
  const ordem = f.ordem || (S.cands.some((c) => c.nota != null) ? 'nota' : 'recentes');
  return S.cands.filter((c) => (!g || S.modo === 'etapas' || g.est.includes(c.estagio))
    && (!f.classe || (f.classe === '?' ? c.nota == null : String(c.nc.classe || '').includes(f.classe)))
    && (!f.origem || origemDe(c) === f.origem)
    && (!b || semAcento([c.nome, c.email, c.cidade, c.respostas.area, c.respostas.caso, c.justificativa].join(' ')).includes(b) || (bd.length > 3 && digitos(c.whatsapp).includes(bd))))
    .sort((x, y) => ordem === 'nota' ? (y.nota ?? -1) - (x.nota ?? -1) || x.nome.localeCompare(y.nome, 'pt-BR')
      : ordem === 'nome' ? x.nome.localeCompare(y.nome, 'pt-BR')
      : ordem === 'antigas' ? dia(x.recebido_em) - dia(y.recebido_em) : dia(y.recebido_em) - dia(x.recebido_em));
}

function telaVaga() {
  const v = vagaAtual(), p = prazo(v), origens = [...new Set(S.cands.map(origemDe))].sort();
  document.title = `${v.cargo}, ${v.cliente} · Trevi`;
  const opc = (atual, l) => l.map(([k, t]) => h`<option value="${k}" ${k === atual && cru('selected')}>${t}</option>`);
  $('#miolo').innerHTML = h`<div class="caber vaga">
    <header class="vaga-t"><div><h1>${v.cargo}</h1><p class="sub">${v.cliente} · ${p.texto}, até ${dataCurta(v.prazo)}</p></div>
      <div class="acoes">${url(v.link) && h`<button class="bt" id="copiar">${ico('link')}Copiar link</button>`}
        <button class="bt" id="csv" ${!S.cands.length && cru('disabled')}>${ico('baixa')}Baixar planilha</button></div></header>
    <div class="funil escuro" role="group" aria-label="Filtrar por etapa" id="funil"></div>
    <div class="filtros">
      <label class="busca">${ico('busca')}<input type="search" id="busca" placeholder="Buscar por nome, cidade, telefone ou resposta" aria-label="Buscar aplicação" value="${S.f.busca}"></label>
      <select id="classe" aria-label="Classe">${opc(S.f.classe, [['', 'Todas as classes'], ['A', 'Classe A'], ['B', 'Classe B'], ['C', 'Classe C'], ['D', 'Classe D'], ['?', 'Sem nota']])}</select>
      <select id="origem" aria-label="Origem" style="width:186px">${opc(S.f.origem, [['', 'Todas as origens'], ...origens.map((o) => [o, o])])}</select>
      <select id="ordem" aria-label="Ordenar">${opc(S.f.ordem || (S.cands.some((c) => c.nota != null) ? 'nota' : 'recentes'), [['nota', 'Maior nota'], ['recentes', 'Mais recentes'], ['antigas', 'Mais antigas'], ['nome', 'Nome']])}</select>
      <div class="troca" role="group" aria-label="Visualização"><button data-modo="lista">Lista</button><button data-modo="etapas">Etapas</button></div>
    </div>
    <div id="lista"></div><div id="lote"></div></div>`;
  $('#busca').oninput = (e) => { S.f.busca = e.target.value; telaLista(); };
  for (const k of ['classe', 'origem', 'ordem']) $('#' + k).onchange = (e) => { S.f[k] = e.target.value; telaLista(); };
  if ($('#copiar')) $('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(v.link); avisa('Link copiado'); } catch { avisa(v.link); } };
  $('#csv').onclick = baixaCsv;
  $('.troca').onclick = (e) => { const m = e.target.dataset.modo; if (!m) return; S.modo = m; S.sel.clear(); try { localStorage.setItem('trevi-modo', m); } catch {} telaLista(); };
  telaLista();
}

function telaLista() {
  const l = filtrados();
  for (const id of S.sel) if (!l.some((c) => c.id === id)) S.sel.delete(id); // nunca mover quem está fora da vista
  document.querySelectorAll('.troca button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === S.modo));
  $('#funil').hidden = S.modo === 'etapas';
  $('#funil').innerHTML = h`${[{ id: '', nome: 'Todas', n: S.cands.length }, ...GRUPOS.map((g) => ({ ...g, n: S.cands.filter((c) => g.est.includes(c.estagio)).length }))]
    .map((g) => h`<button data-g="${g.id}" class="${!g.n && 'zero'} ${['finalistas', 'contratadas'].includes(g.id) && 'prova'}" aria-pressed="${S.f.grupo === g.id}"><b>${g.n}</b>${g.nome}${pontos(g.n, 84)}</button>`)}`;
  if (!S.cands.length) $('#lista').innerHTML = h`<div class="bloco"><p class="vazio">Nenhuma aplicação nesta vaga ainda.<br>Divulgue o link da vaga para começar a receber.</p></div>`;
  else if (S.modo === 'etapas') $('#lista').innerHTML = h`<div class="etapas" id="etapas">${GRUPOS.map((g) => { const cs = l.filter((c) => g.est.includes(c.estagio)); return h`
    <section class="coluna" data-est="${g.est[0]}" data-g="${g.id}"><h3>${g.nome}<span>${cs.length}</span></h3><div class="pilha">
      ${cs.map((c) => h`<button class="cartao" draggable="true" data-id="${c.id}"><span><strong>${c.nome}</strong>
        <span class="sub">${[c.cidade, c.respostas.pretensao].filter(Boolean).join(' · ')}</span>${g.est.length > 1 && selo(c.estagio)}</span>${c.nota != null && nota(c, 'mini')}</button>`)}</div></section>`; })}</div>`;
  else if (!l.length) $('#lista').innerHTML = h`<div class="bloco"><div class="vazio"><p>${S.f.grupo && !S.f.busca && !S.f.classe && !S.f.origem ? 'Ninguém nesta etapa agora.' : 'Nenhuma aplicação com esses filtros.'}</p><button class="bt" id="limpar">Ver todas</button></div></div>`;
  else $('#lista').innerHTML = h`<div class="bloco">
    <div class="linha cab"><input type="checkbox" id="todos" aria-label="Selecionar todas" ${S.sel.size === l.length && cru('checked')}><span>Nota</span><span>Nome</span><span class="some">Experiência</span><span class="pret">Pretensão</span><span>Etapa</span><span class="quando">Chegou</span></div>
    ${l.map((c) => { const al = alertasDe(c); return h`<div class="linha ${S.sel.has(c.id) && 'marcada'}" data-id="${c.id}">
      <input type="checkbox" aria-label="Selecionar ${c.nome}" ${S.sel.has(c.id) && cru('checked')}>${nota(c)}
      <div><a class="nome" href="${rotaVaga(S.vagaId, c.id)}">${c.nome}</a><div class="sub">${c.cidade || 'Cidade não informada'}</div></div>
      <div class="some sub">${c.respostas.area}<br>${c.respostas.tempo_atuacao}</div><div class="pret">${c.respostas.pretensao}</div>
      <div class="est">${selo(c.estagio)}${al.length > 0 && grupoDe(c.estagio).id !== 'fora' && h`<span class="alerta" title="${al.join('\n')}">${ico('alerta')}${plural(al.length, 'alerta', 'alertas')}</span>`}</div>
      <div class="sub quando" title="${dataHora(c.recebido_em)}">${quando(c.recebido_em)}</div></div>`; })}</div>`;
  if ($('#todos')) $('#todos').indeterminate = S.sel.size > 0 && S.sel.size < l.length;
  $('#lote').innerHTML = S.sel.size ? h`<div class="lote escuro"><span>${plural(S.sel.size, 'selecionada', 'selecionadas')}</span>
    <select id="lote-para" aria-label="Mover selecionadas para"><option value="">Mover para…</option>${opcoesEstagio()}</select><button class="bt vidro" id="lote-x">Limpar seleção</button></div>` : '';
  if (S.sel.size) {
    $('#lote-para').onchange = (e) => { const p = e.target.value; e.target.value = ''; if (p) mover([...S.sel], p); };
    $('#lote-x').onclick = () => { S.sel.clear(); telaLista(); };
  }
}
const opcoesEstagio = (menos) => Object.entries(ESTAGIOS).filter(([k]) => k !== menos).map(([k, t]) => h`<option value="${k}">${k === 'nova' ? 'Nova (devolver à triagem)' : k === 'revisao' ? 'Sua decisão' : t}</option>`);

$('#miolo').addEventListener('click', (e) => {
  const fila = e.target.closest('[data-fila]');
  if (fila) { S.fila = fila.dataset.fila; return; }
  const g = e.target.closest('#funil button');
  if (g) { S.f.grupo = g.dataset.g; S.sel.clear(); telaLista(); $(`#funil [data-g="${g.dataset.g}"]`).focus(); return; }
  if (e.target.id === 'limpar') { S.f = FILTRO(); telaVaga(); return; }
  if (e.target.id === 'todos') { filtrados().forEach((c) => e.target.checked ? S.sel.add(c.id) : S.sel.delete(c.id)); telaLista(); $('#todos').focus(); return; }
  const card = e.target.closest('.cartao');
  if (card) { location.hash = rotaVaga(S.vagaId, card.dataset.id); return; }
  const l = e.target.closest('.linha[data-id]');
  if (!l || e.target.closest('a')) return;
  if (e.target.type === 'checkbox') { const id = l.dataset.id; e.target.checked ? S.sel.add(id) : S.sel.delete(id); telaLista(); $(`.linha[data-id="${id}"] input`).focus(); return; }
  location.hash = rotaVaga(S.vagaId, l.dataset.id);
});

/* arrastar entre etapas */
let arrasta = null;
$('#miolo').addEventListener('dragstart', (e) => { const c = e.target.closest?.('.cartao'); if (!c) return; arrasta = c.dataset.id; c.classList.add('indo'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
$('#miolo').addEventListener('dragend', () => { arrasta = null; document.querySelectorAll('.indo, .alvo').forEach((x) => x.classList.remove('indo', 'alvo')); });
$('#miolo').addEventListener('dragover', (e) => { const c = e.target.closest?.('.coluna'); if (!c || !arrasta) return; e.preventDefault(); document.querySelectorAll('.alvo').forEach((x) => x !== c && x.classList.remove('alvo')); c.classList.add('alvo'); });
$('#miolo').addEventListener('drop', (e) => {
  const col = e.target.closest?.('.coluna'); if (!col || !arrasta) return; e.preventDefault();
  const c = S.cands.find((x) => x.id === arrasta);
  if (c && grupoDe(c.estagio).id !== col.dataset.g) mover([c.id], col.dataset.est);
});

/* ---------- ações ---------- */
function pergunta(titulo, texto, botao) {
  return new Promise((ok) => {
    const d = $('#caixa');
    d.innerHTML = h`<form method="dialog"><h2>${titulo}</h2><p>${texto}</p><label for="motivo">Motivo (opcional)</label><textarea id="motivo" rows="3" maxlength="500"></textarea>
      <div class="acoes"><button class="bt leve" value="nao" type="button">Cancelar</button><button class="bt critico" value="sim">${botao}</button></div></form>`;
    d.returnValue = '';
    $('[value=nao]', d).onclick = () => d.close('nao');
    d.onclose = () => ok(d.returnValue === 'sim' ? { motivo: $('#motivo').value } : null);
    d.showModal(); $('#motivo').focus();
  });
}
async function mover(ids, para) {
  let motivo = '';
  const alvo = S.cands.filter((c) => ids.includes(c.id) && c.estagio !== para);
  if (!alvo.length) return;
  const quem = alvo.length === 1 ? alvo[0].nome : plural(alvo.length, 'aplicação', 'aplicações');
  if (para === 'reprovada') {
    const r = await pergunta(`Reprovar ${quem}?`, 'O motivo fica no histórico e ajuda a calibrar a triagem. Nenhuma mensagem é enviada ao candidato.', 'Reprovar');
    if (!r) return; motivo = r.motivo;
  }
  // na fila de uma etapa, quem foi decidido sai e a próxima pessoa abre
  const prox = S.f.grupo && alvo.length === 1 && alvo[0].id === S.abertoId ? (vizinho(1) || vizinho(-1))?.id || '' : null;
  try {
    const r = await api('mover', { ids: alvo.map((c) => c.id), estagio: para, motivo });
    S.sel.clear(); await atualiza();
    if (prox !== null && S.abertoId === alvo[0].id && !filtrados().some((c) => c.id === S.abertoId)) location.replace(rotaVaga(S.vagaId, prox));
    avisa(`${quem}: ${ESTAGIOS[para]}`, r.anteriores.length && (async () => { await api('desfazer', { anteriores: r.anteriores }); await atualiza(); avisa('Desfeito'); }));
  } catch (e) { falhou(e, 'A mudança não foi salva. Tente de novo.'); }
}
let relogio;
function avisa(texto, desfaz) {
  const a = $('#aviso'); clearTimeout(relogio);
  a.innerHTML = h`<span>${texto}</span>${desfaz && h`<button>Desfazer</button>`}`; a.hidden = false;
  if (desfaz) $('button', a).onclick = async () => { a.hidden = true; try { await desfaz(); } catch (e) { falhou(e, 'Não deu para desfazer. Tente de novo.'); } };
  relogio = setTimeout(() => { a.hidden = true; }, desfaz ? 9000 : 4000);
}
function falhou(e, texto) { if (['login', 'permissao'].includes(e.message)) return; console.error(e); avisa(texto); }

async function atualiza() {
  const id = S.vagaId;
  await Promise.all([carregaResumo(), id && carregaVaga(id)]);
  if (S.vagaId !== id) return;
  telaTopo();
  if (!id) return telaGeral();
  if ($('#lista')) telaLista(); else telaVaga();
  if (S.abertoId) { S.historicoDe = null; telaFicha(); }
}

function baixaCsv() {
  const v = vagaAtual(), cel = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // evita fórmula escondida em resposta
  const col = [['Nome', (c) => c.nome], ['Etapa', (c) => ESTAGIOS[c.estagio] || c.estagio], ['Nota', (c) => c.nota == null ? '' : num(c.nota)], ['Classe', (c) => c.nc.classe], ['E-mail', (c) => c.email], ['WhatsApp', (c) => c.whatsapp], ['Cidade', (c) => c.cidade],
    ['Área', (c) => c.respostas.area], ['Tempo de atuação', (c) => c.respostas.tempo_atuacao], ['Pretensão', (c) => c.respostas.pretensao], ['Início', (c) => c.respostas.disponibilidade], ['Origem', origemDe], ['Ponto forte', (c) => c.nc.ponto_forte], ['Ponto de atenção', (c) => c.nc.ponto_atencao],
    ['Justificativa', (c) => c.justificativa], ['Recebida em', (c) => dia(c.recebido_em).toLocaleString('pt-BR')]];
  const csv = '\ufeff' + [col.map((c) => cel(c[0])).join(';'), ...filtrados().map((c) => col.map((k) => cel(k[1](c))).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `aplicacoes-${v.id.replace('/', '-')}-${new Date().toLocaleDateString('sv-SE')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- ficha ---------- */
let voltaFoco = null;
function abreFicha(id) {
  const ja = S.abertoId; S.abertoId = id; if (ja === id && !$('#ficha').hidden) return;
  if (!ja) voltaFoco = id;
  S.historicoDe = null; S.hist = null;
  $('#ficha').hidden = $('#veu').hidden = false; document.body.style.overflow = 'hidden';
  telaFicha(); $('#f-corpo').scrollTop = $('#ficha').scrollTop = 0; $('#ficha').focus({ preventScroll: true });
  
}
function fechaFicha() {
  if ($('#ficha').hidden) return;
  $('#ficha').hidden = $('#veu').hidden = true; document.body.style.overflow = ''; S.abertoId = null;
  const f = voltaFoco && $(`.linha[data-id="${voltaFoco}"] a, .cartao[data-id="${voltaFoco}"]`); if (f) f.focus({ preventScroll: true }); voltaFoco = null;
}
const fechar = () => { location.hash = rotaVaga(S.vagaId); };
function vizinho(d) { const l = filtrados(), i = l.findIndex((c) => c.id === S.abertoId); return i < 0 ? null : l[i + d]; }

const niveis = (n, max) => h`<span class="niv" role="img" aria-label="${n == null ? 'Não avaliado' : `Nível ${n} de ${max}`}">${Array.from({ length: max }, (_, i) => h`<i class="${n != null && i < n && 'on'}"></i>`)}</span>`;
const itens = (o) => Object.entries(o || {}).map(([k, t]) => h`<li><span>${k}</span>${niveis(/^muita/i.test(t) ? 2 : /^alguma/i.test(t) ? 1 : 0, 2)}<span class="sub">${t}</span></li>`);

function telaFicha() {
  const c = S.cands.find((x) => x.id === S.abertoId); if (!c) return fechar();
  const v = vagaAtual(), nc = c.nc, r = c.respostas, al = alertasDe(c), rasc = $('#anotacao')?.dataset.id === c.id ? $('#anotacao').value : '';
  const passos = PASSOS[c.estagio] || [], l = filtrados(), pos = l.findIndex((x) => x.id === c.id), cal = nc.calibracao;
  const extra = Object.keys(r).filter((k) => !['caso', 'ferramentas', 'habilidades'].includes(k) && typeof r[k] !== 'object' && r[k] !== '');
  const anexo = (u, i, t) => url(u) && h`<a class="bt leve" href="${url(u)}" target="_blank" rel="noopener noreferrer">${ico(i)}${t}</a>`;
  const ab = { avaliacao: nc.dimensoes || al.length > 0, respostas: true, historico: true }, aba = ab[S.aba] ? S.aba : 'respostas';
  const rol = [$('#f-corpo')?.scrollTop || 0, $('#ficha').scrollTop];
  const corpo = {
    avaliacao: () => h`
      ${al.length > 0 && h`<ul class="avisos">${al.map((a) => h`<li>${ico('alerta')}<span>${a}</span></li>`)}</ul>`}
      ${(c.justificativa || nc.destino_motivo) && h`<section class="quadro"><h3>Leitura da triagem</h3><p class="leitura">${c.justificativa || nc.destino_motivo}</p></section>`}
      ${(nc.ponto_forte || nc.ponto_atencao) && h`<div class="par"><div class="quadro"><h4>${ico('certo')}Ponto forte</h4><p>${nc.ponto_forte}</p></div><div class="quadro"><h4>${ico('alerta')}Ponto de atenção</h4><p>${nc.ponto_atencao}</p></div></div>`}
      ${nc.dimensoes && h`<section class="quadro"><h3>Nota por critério</h3>${nc.dimensoes.map((d) => h`<details class="dim"><summary><span>${d.nome}</span>${niveis(d.nivel, 4)}<span class="pts">${d.nivel == null ? 'Sem dado' : h`<b>${num(d.pontos)}</b> de ${num(d.peso)}`}</span>${ico('desce')}</summary><p>${d.evidencia}</p></details>`)}
        ${[...(nc.penalidades || []), ...(nc.bonus || [])].map((x) => h`<details class="dim"><summary><span>${x.pontos < 0 ? 'Penalidade' : 'Bônus'}</span><span></span><span class="pts"><b>${x.pontos > 0 && '+'}${num(x.pontos)}</b></span>${ico('desce')}</summary><p>${x.evidencia}</p></details>`)}
        ${nc.intervalo && h`<p class="sub" style="margin-top:14px">Falta informação: a nota final pode ficar entre ${num(nc.intervalo[0])} e ${num(nc.intervalo[1])}.</p>`}</section>`}
      ${nc.perguntas?.length > 0 && h`<section class="quadro verde"><h3>O que perguntar</h3><ol class="perg">${nc.perguntas.map((x) => h`<li>${x}</li>`)}</ol></section>`}
      ${nc.requisitos?.length > 0 && h`<section class="quadro"><h3>Requisitos</h3><ul class="req">${nc.requisitos.map((q) => h`<li><span><span class="selo ${REQ[q.status]?.[1]}">${REQ[q.status]?.[0] || q.status}</span></span><div><b>${q.texto}</b><p>${q.evidencia}</p></div></li>`)}</ul></section>`}
      ${nc.dimensoes && (cal || c.estagio !== 'revisao') && h`<section class="quadro concorda"><div><h3>${cal ? (cal.concorda ? 'Você concordou com a triagem' : 'Você discordou da triagem') : 'A triagem acertou?'}</h3><p class="sub">${cal && !cal.concorda ? `Mudou para ${(ESTAGIOS[cal.estagio_ramon] || '').toLowerCase()}.` : nc.destino_motivo}</p></div>${!cal && h`<button class="bt" id="concordo">Sim, concordo</button>`}</section>`}`,
    respostas: () => h`
      ${r.caso && h`<h3>O caso que contou</h3><div class="balao leitura">${r.caso}</div>`}
      <section class="quadro"><h3>Respostas</h3><dl class="dados">${extra.map((k) => h`<dt>${ROTULOS[k] || k.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase())}</dt><dd>${r[k]}</dd>`)}${c.utm.utm_source && h`<dt>Campanha</dt><dd>${origemDe(c).replace('Anúncio ou link: ', '')}</dd>`}<dt>WhatsApp</dt><dd>${c.whatsapp}</dd><dt>E-mail</dt><dd>${c.email}</dd></dl></section>
      ${r.habilidades && h`<section class="quadro"><h3>Habilidades</h3><ul class="exp">${itens(r.habilidades)}</ul></section>`}
      ${r.ferramentas && h`<section class="quadro"><h3>Ferramentas</h3><ul class="exp">${itens(r.ferramentas)}</ul></section>`}`,
    historico: () => h`
      <form class="nova-nota" id="form-nota"><textarea id="anotacao" data-id="${c.id}" rows="3" maxlength="4000" placeholder="Escreva uma anotação sobre esta pessoa" aria-label="Nova anotação">${rasc}</textarea><button class="bt">Salvar anotação</button></form>
      <div id="hist"></div>`,
  };
  $('#ficha').innerHTML = h`
    <header class="f-topo escuro">
      <div class="f-nav"><span>${pos >= 0 && `${pos + 1} de ${l.length}${S.f.grupo ? ` em ${GRUPOS.find((g) => g.id === S.f.grupo).nome.toLowerCase()}` : ''}`}</span>
        <button data-viz="-1" aria-label="Aplicação anterior" title="Anterior (K)" ${!vizinho(-1) && cru('disabled')}>${ico('sobe')}</button>
        <button data-viz="1" aria-label="Próxima aplicação" title="Próxima (J)" ${!vizinho(1) && cru('disabled')}>${ico('desce')}</button>
        <button id="fechar" aria-label="Fechar" title="Fechar (Esc)">${ico('x')}</button></div>
      <div class="f-id"><div><h2>${c.nome}</h2><p class="sub">${[c.cidade, `chegou em ${dataHora(c.recebido_em)}`].filter(Boolean).join(' · ')}</p>${selo(c.estagio)}</div>${nota(c)}</div>
      <div class="f-acoes">${passos.map(([k, t], i) => i === 0 ? h`<button class="bt ambar" data-para="${k}">${t}<i>${ico('seta')}</i></button>` : h`<button class="bt vidro" data-para="${k}">${t}</button>`)}
        <select id="f-para" aria-label="Mover para outra etapa"><option value="">Outra etapa</option>${opcoesEstagio(c.estagio)}</select></div>
    </header>
    <div class="abas" role="tablist">${[['avaliacao', 'Avaliação'], ['respostas', 'Respostas'], ['historico', 'Anotações']].filter(([k]) => ab[k]).map(([k, t]) => h`<button role="tab" data-aba="${k}" aria-selected="${k === aba}">${t}</button>`)}</div>
    <div class="f-corpo" id="f-corpo" role="tabpanel" tabindex="0">
      <div class="contato">
        ${zap(c, v) && h`<a class="bt leve" href="${zap(c, v)}" target="_blank" rel="noopener noreferrer">${ico('zap')}WhatsApp</a>`}
        ${c.tem_curriculo && h`<button class="bt leve" id="cv">${ico('doc')}Currículo</button>`}${anexo(c.curriculo_link, 'doc', 'Currículo')}${anexo(c.video, 'video', 'Vídeo')}${anexo(c.linkedin, 'link', 'LinkedIn')}
        <a class="bt leve" href="mailto:${c.email}">${ico('mail')}E-mail</a></div>
      ${corpo[aba]()}
    </div>`;
  [$('#f-corpo').scrollTop, $('#ficha').scrollTop] = rol;
  document.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { S.aba = b.dataset.aba; telaFicha(); $('#f-corpo').scrollTop = 0; $(`[data-aba="${S.aba}"]`).focus(); }; });
  $('#fechar').onclick = fechar;
  document.querySelectorAll('[data-viz]').forEach((b) => { b.onclick = () => ir(+b.dataset.viz); });
  document.querySelectorAll('[data-para]').forEach((b) => { b.onclick = () => mover([c.id], b.dataset.para); });
  $('#f-para').onchange = (e) => { const p = e.target.value; e.target.value = ''; if (p) mover([c.id], p); };
  if ($('#cv')) $('#cv').onclick = async () => {
    const j = window.open('', '_blank'); // abre já no clique, senão o navegador bloqueia
    try { const { url: u } = await api('curriculo', { id: c.id }); if (j) { j.opener = null; j.location = u; } else location.href = u; } catch (e) { j?.close(); falhou(e, 'Não deu para abrir o currículo. Tente de novo.'); }
  };
  if ($('#concordo')) $('#concordo').onclick = async () => { try { const k = await api('concordar', { id: c.id }); c.nc.calibracao = k.calibracao; telaFicha(); avisa('Concordância registrada'); } catch (e) { falhou(e, 'Não foi salvo. Tente de novo.'); } };
  if ($('#form-nota')) $('#form-nota').onsubmit = async (e) => {
    e.preventDefault(); const t = $('#anotacao').value.trim(), b = $('#form-nota button'); if (!t) return $('#anotacao').focus();
    b.disabled = true;
    try { await api('anotar', { id: c.id, texto: t }); if (S.abertoId === c.id) { if ($('#anotacao')) $('#anotacao').value = ''; await carregaHist(c.id); } avisa('Anotação salva'); } catch (x) { falhou(x, 'A anotação não foi salva. Tente de novo.'); }
    b.disabled = false;
  };
  if (aba === 'historico') { if (S.historicoDe === c.id) telaHist(); else carregaHist(c.id); }
}
async function carregaHist(id) {
  try { const r = await api('historico', { id }); if (S.abertoId !== id) return; S.hist = r.eventos; S.historicoDe = id; telaHist(); }
  catch (e) { if (S.abertoId === id && $('#hist')) $('#hist').innerHTML = h`<p class="sub">Não deu para carregar o histórico.</p>`; }
}
function telaHist() {
  const c = S.cands.find((x) => x.id === S.abertoId); if (!c || !$('#hist')) return;
  $('#hist').innerHTML = h`<ul class="hist">${S.hist.map((e) => h`<li><b>${e.tipo === 'estagio' ? `De ${ESTAGIOS[e.de] || e.de} para ${ESTAGIOS[e.para] || e.para}` : 'Anotação'}</b><span class="sub">${e.autor}, ${dataHora(e.criado_em)}</span>${e.texto && h`<p class="leitura">${e.texto}</p>`}</li>`)}
    <li><b>Aplicação recebida</b><span class="sub">${dataHora(c.recebido_em)}</span></li></ul>`;
}
function ir(d) { const p = vizinho(d); if (p) location.replace(rotaVaga(S.vagaId, p.id)); }
$('#veu').onclick = fechar;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.menu[open]').forEach((m) => { m.open = false; $('summary', m).focus(); });
  if (!S.abertoId || $('#caixa').open || e.metaKey || e.ctrlKey || e.altKey) return;
  const campo = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (e.key === 'Escape') { if (campo) e.target.blur(); else fechar(); }
  else if (e.key === 'Tab') { // mantém o foco dentro da ficha
    const f = [...$('#ficha').querySelectorAll('a[href], button:not(:disabled), select, textarea, summary')], a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === $('#ficha'))) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  } else if (!campo && (e.key === 'j' || e.key === 'k')) ir(e.key === 'j' ? 1 : -1);
});

/* ---------- início ---------- */
let ultima = Date.now();
document.addEventListener('visibilitychange', () => { // ao voltar para a aba, busca o que chegou
  if (document.hidden || !S.eu || Date.now() - ultima < 6e4 || $('#caixa').open) return;
  ultima = Date.now(); atualiza().catch((e) => console.warn(e));
});
async function inicia() {
  $('#miolo').innerHTML = h`<p class="carrega" role="status">Carregando…</p>`;
  try { await carregaResumo(); } catch (e) { return erroTela(e, inicia); }
  await rota();
}
window.addEventListener('hashchange', () => { if (S.eu) rota(); });
inicia();
