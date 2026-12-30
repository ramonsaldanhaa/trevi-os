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
// no quadro, cada etapa da dinâmica tem a sua coluna: avançar sempre muda o cartão de lugar
const NOMES_COL = { dinamica: 'Selecionadas', convidada: 'Convidadas', confirmada: 'Confirmadas', dinamica_feita: 'Dinâmica feita' };
const COLUNAS = GRUPOS.flatMap((g) => g.id === 'dinamica' ? g.est.map((e) => ({ id: e, cor: g.id, nome: NOMES_COL[e], est: [e] })) : [g]);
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
  abrir: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5.5H4.5V6H10"/>', copiar: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', seta: '<path d="M5 12h14m-6-6 6 6-6 6"/>', alerta: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5m0 2.5v.01"/>', certo: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', pessoas: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.5c1.6.7 2.7 2.3 3 4.5"/>', filtro: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>', casa: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>', maleta: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>',
  grupo: '<circle cx="12" cy="7" r="2.6"/><circle cx="5.5" cy="13" r="2.2"/><circle cx="18.5" cy="13" r="2.2"/><path d="M8 20c.5-2.3 2-3.6 4-3.6s3.5 1.3 4 3.6"/>', conversa: '<path d="M4 5h16v10H9l-5 4z"/>',
  estrela: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>', trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
  sobe: '<path d="m6 15 6-6 6 6"/>', desce: '<path d="m6 9 6 6 6-6"/>', baixa: '<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14"/>',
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
const plural = (n, um, varios) => `${n} ${Number(n) === 1 ? um : varios}`;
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
const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (a, b) => b ? num(a / b * 100) + '%' : null;
const SEM = 'Sem dados';
// "x% das entrevistas", ou "Sem entrevistas ainda" quando a base é zero
const taxaDe = (a, b, de, nada) => b ? `${pct(a, b)} ${de}` : nada;
const SEM_C = '';
const classeDe = (n) => n >= 80 ? 'A' : n >= 65 ? 'B' : n >= 50 ? 'C' : 'D';
const classeC = (c) => c.nota == null ? '?' : classeDe(c.nota); // a cor segue o número que aparece
const opc = (atual, l) => l.map(([k, t]) => h`<option value="${k}" ${k === atual && cru('selected')}>${t}</option>`);
const total = (v, est) => Object.entries(v.contagem).reduce((a, [k, n]) => a + (!est || est.includes(k) ? n : 0), 0);
const grupoDe = (est) => GRUPOS.find((g) => g.est.includes(est)) || GRUPOS[0];

/* ---------- dados ---------- */
const S = { eu: null, vagas: [], decidir: [], recentes: [], vagaId: null, cands: [], abertoId: null, sel: new Set(),
  f: null, modo: lerModo(), hist: null, historicoDe: null, fila: null, aba: 'avaliacao', animar: true,
  todos: [], inv: [], eventos: [], escopo: null, g: lerG(), serie: 'dia' };
const FILTRO = () => ({ grupo: '', busca: '', classe: '', origem: '', ordem: '' });
S.f = FILTRO();
function lerG() { try { return { periodo: 'tudo', cliente: '', vaga: '', ...JSON.parse(localStorage.getItem('trevi-filtro') || '{}') }; } catch { return { periodo: 'tudo', cliente: '', vaga: '' }; } }
function lerModo() { try { return localStorage.getItem('trevi-modo') === 'etapas' ? 'etapas' : 'lista'; } catch { return 'lista'; } }

async function api(acao, dados = {}) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { sair(); throw new Error('login'); }
  const chama = (token) => fetch(`${SUPABASE_URL}/functions/v1/painel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ acao, ...dados }),
  });
  let r = await chama(session.access_token);
  if (r.status === 401) { // o acesso de 1 hora venceu: renova com a sessão guardada e tenta de novo, sem pedir login
    const { data: novo } = await sb.auth.refreshSession();
    if (novo?.session) r = await chama(novo.session.access_token);
  }
  const j = await r.json().catch(() => ({ ok: false }));
  if (r.status === 401) { await sb.auth.signOut({ scope: 'local' }); sair(); throw new Error('login'); }
  if (r.status === 403) { semAcesso(); throw new Error('sem_acesso'); }
  if (!j.ok) throw new Error(j.erro || 'falha');
  return j;
}
/* ---------- usuários (só admin) ---------- */
const TIPOS_U = { admin: ['Administrador', 'Vê tudo e cuida dos usuários'], equipe: ['Equipe Trevi', 'Vê e decide em todas as vagas'], cliente: ['Cliente', 'Vê as vagas das empresas dele e decide a partir da dinâmica'], sem_acesso: ['Sem acesso', 'Ainda não pode entrar no portal'] };
const ERROS_U = { email_existe: 'Já existe um usuário com esse e-mail.', senha_curta: 'A senha precisa ter de 8 a 72 caracteres.', senha_fraca: 'Essa senha foi recusada. Escolha uma senha mais forte.', email: 'Confira o e-mail.', nome: 'Preencha o nome.', acesso: 'Marque pelo menos uma empresa.', empresa: 'Escolha a empresa.', vaga: 'Escolha vagas da empresa escolhida.', proprio: 'Você não pode tirar o seu próprio acesso de administrador.', nao_encontrado: 'Esse usuário não existe mais.' };
const empresas = () => { const m = new Map(); for (const v of S.vagas) { const k = slugDe(v); if (!m.has(k)) m.set(k, { slug: k, nome: v.cliente, vagas: [] }); m.get(k).vagas.push(v); } return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); };
async function telaUsuarios() {
  document.title = 'Usuários · Trevi Recruiter';
  $('#miolo').innerHTML = h`<div class="caber painel usuarios"><header class="pagina"><div class="pagina-l"><h1>Usuários</h1><button class="bt ambar" id="u-novo">Novo usuário<i>${ico('seta')}</i></button></div>
    <p class="sub">Quem entra no portal e o que vê. Quem é de uma empresa cliente vê só as vagas liberadas e decide a partir da dinâmica.</p></header>
    <div class="bloco" id="u-lista"><p class="carrega" role="status">Carregando…</p></div></div>`;
  $('#u-novo').onclick = () => formUsuario();
  try { S.usuarios = (await api('usuarios')).usuarios; } catch (e) { return falhou(e, 'Não deu para carregar os usuários.'); }
  listaUsuarios();
}
function acessoTexto(u) {
  if (u.tipo !== 'cliente') return h`<span class="sub">${u.tipo === 'sem_acesso' ? 'Nenhuma vaga' : 'Todas as vagas'}</span>`;
  const porEmpresa = new Map(); for (const a of u.acessos) (porEmpresa.get(a.empresa) || porEmpresa.set(a.empresa, []).get(a.empresa)).push(a.vaga_id);
  return [...porEmpresa].map(([emp, vs]) => { const v0 = S.vagas.find((v) => slugDe(v) === emp) || { id: emp + '/', cliente: emp };
    return h`<span class="u-ac">${logo(v0)}<span class="sub">${vs.includes(null) ? 'Todas as vagas da empresa' : vs.map((id) => S.vagas.find((v) => v.id === id)?.cargo || id).join(', ')}</span></span>`; });
}
function listaUsuarios() {
  const l = S.usuarios || [];
  $('#u-lista').innerHTML = h`<div class="u-linha cab"><span>Nome</span><span>Tipo</span><span>Acesso</span><span>Último acesso</span><span></span></div>
    ${l.map((u) => h`<div class="u-linha"><span><b>${u.nome || u.email}</b><span class="sub">${u.email}</span></span>
      <span><span class="selo u-${u.tipo}">${TIPOS_U[u.tipo][0]}</span></span><span class="u-acs">${acessoTexto(u)}</span>
      <span class="sub">${u.last_sign_in_at ? h`<span class="so-cel">Último acesso: </span>${quando(u.last_sign_in_at)}` : 'Nunca entrou'}</span>
      <span><button class="bt leve" data-u="${u.id}">Editar</button></span></div>`)}`;
  document.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => formUsuario(l.find((u) => u.id === b.dataset.u)); });
}
function formUsuario(u) {
  const d = $('#caixa'), novo = !u, emps = empresas(), eu = u && u.nome === S.eu.nome && u.tipo === 'admin';
  const tipo0 = u?.tipo && u.tipo !== 'sem_acesso' ? u.tipo : 'cliente', ac0 = u?.acessos || [];
  // por empresa: marcada? todas as vagas? quais vagas?
  const tem0 = (e) => ac0.some((a) => a.empresa === e.slug), todas0 = (e) => !tem0(e) || ac0.some((a) => a.empresa === e.slug && a.vaga_id === null);
  const vaga0 = (v) => ac0.some((a) => a.vaga_id === v.id);
  d.classList.add('larga');
  d.innerHTML = h`<form method="dialog" class="f-usu" novalidate><h2>${novo ? 'Novo usuário' : 'Editar usuário'}</h2>
    <p class="erro" id="u-erro" role="alert" hidden></p>
    <div class="par2"><div><label for="u-nome">Nome</label><input id="u-nome" maxlength="120" autocomplete="off" value="${u?.nome || ''}"></div>
      <div><label for="u-email">E-mail</label><input id="u-email" type="email" maxlength="200" autocomplete="off" value="${u?.email || ''}"></div></div>
    <label for="u-senha">${novo ? 'Senha' : 'Nova senha'}</label><input id="u-senha" type="password" autocomplete="new-password" minlength="8" maxlength="72" placeholder="${novo ? 'Mínimo de 8 caracteres' : 'Deixe vazio para manter a atual'}">
    <p class="dica-f">Passe a senha para a pessoa por um canal seguro. Ela pode trocar depois, no menu do portal.</p>
    <fieldset class="tipos"><legend>Tipo de acesso</legend>${Object.entries(TIPOS_U).filter(([k]) => k !== 'sem_acesso').map(([k, [t, sub]]) => h`
      <label class="op"><input type="radio" name="u-tipo" value="${k}" ${k === tipo0 && cru('checked')}><span><b>${t}</b><span class="sub">${sub}</span></span></label>`)}</fieldset>
    <fieldset id="u-cli"><legend>Empresas que representa</legend><p class="dica-f">Marque uma ou mais. Em cada uma, escolha todas as vagas ou só algumas.</p>
      ${emps.map((e) => h`<div class="u-emp" data-emp="${e.slug}">
        <label class="op"><input type="checkbox" name="u-emp" value="${e.slug}" ${tem0(e) && cru('checked')}><span class="u-emp-n">${logo(e.vagas[0], 'm')}</span></label>
        <div class="u-vagas"><label class="op"><input type="checkbox" class="u-todas" ${todas0(e) && cru('checked')}><span><b>Todas as vagas da empresa</b><span class="sub">Inclui as que abrirem depois</span></span></label>
          ${e.vagas.map((v) => h`<label class="op"><input type="checkbox" name="u-vaga" value="${v.id}" ${!todas0(e) && vaga0(v) && cru('checked')}><span>${v.cargo}</span></label>`)}</div></div>`)}
    </fieldset>
    <div class="acoes">${!novo && !eu && h`<button class="bt critico leve-c" type="button" id="u-rem">Remover</button>`}<span class="sep"></span>
      <button class="bt leve" type="button" value="nao">Cancelar</button><button class="bt ambar" id="u-ok" value="sim">${novo ? 'Criar usuário' : 'Salvar'}</button></div></form>`;
  const marcaEmp = (bloco) => {
    const ligada = $('[name=u-emp]', bloco).checked, todas = $('.u-todas', bloco).checked;
    $('.u-vagas', bloco).hidden = !ligada;
    bloco.querySelectorAll('[name=u-vaga]').forEach((c) => { c.disabled = todas; if (todas) c.checked = false; });
  };
  d.querySelectorAll('.u-emp').forEach((b) => { b.querySelectorAll('input').forEach((i) => { i.onchange = () => marcaEmp(b); }); marcaEmp(b); });
  const mostra = () => { $('#u-cli').hidden = d.querySelector('[name=u-tipo]:checked')?.value !== 'cliente'; };
  d.querySelectorAll('[name=u-tipo]').forEach((r) => { r.onchange = mostra; }); mostra();
  $('[value=nao]', d).onclick = () => d.close();
  const erro = (t) => { const p = $('#u-erro'); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };
  if ($('#u-rem')) $('#u-rem').onclick = async () => {
    if (!confirm(`Remover ${u.nome || u.email}? A pessoa perde o acesso na hora e a conta é apagada. Não dá para desfazer.`)) return;
    try { await api('usuario_remover', { id: u.id }); d.close(); avisa('Usuário removido'); telaUsuarios(); } catch (e) { erro(ERROS_U[e.message] || 'Não deu para remover. Tente de novo.'); }
  };
  d.querySelector('form').onsubmit = async (ev) => {
    ev.preventDefault();
    const tipo = d.querySelector('[name=u-tipo]:checked')?.value, acessos = [];
    let semVaga = null;
    if (tipo === 'cliente') for (const b of d.querySelectorAll('.u-emp')) {
      if (!$('[name=u-emp]', b).checked) continue;
      const emp = b.dataset.emp, vs = [...b.querySelectorAll('[name=u-vaga]:checked')].map((c) => c.value);
      if ($('.u-todas', b).checked) acessos.push({ empresa: emp, vaga_id: null });
      else if (vs.length) vs.forEach((v) => acessos.push({ empresa: emp, vaga_id: v }));
      else semVaga ||= emps.find((e) => e.slug === emp)?.nome;
    }
    const dados = { id: u?.id, nome: $('#u-nome').value.trim(), email: $('#u-email').value.trim(), senha: $('#u-senha').value, tipo, acessos };
    if (!dados.nome) return erro(ERROS_U.nome);
    if (!/^\S+@\S+\.\S+$/.test(dados.email)) return erro(ERROS_U.email);
    if ((novo || dados.senha) && (dados.senha.length < 8 || dados.senha.length > 72)) return erro(ERROS_U.senha_curta);
    if (semVaga) return erro(`Escolha as vagas de ${semVaga} ou marque todas as vagas da empresa.`);
    if (tipo === 'cliente' && !acessos.length) return erro(ERROS_U.acesso);
    $('#u-ok').disabled = true;
    try { await api('usuario_salvar', dados); d.close(); avisa(novo ? 'Usuário criado' : 'Usuário salvo'); telaUsuarios(); }
    catch (e) { $('#u-ok').disabled = false; erro(ERROS_U[e.message] || 'Não deu para salvar. Tente de novo.'); }
  };
  d.onclose = () => d.classList.remove('larga');
  d.showModal(); $('#u-nome').focus();
}
function trocaSenha() {
  const d = $('#caixa');
  d.innerHTML = h`<form method="dialog" novalidate><h2>Trocar minha senha</h2><p class="erro" id="s-erro" role="alert" hidden></p>
    <label for="s-nova">Nova senha</label><input id="s-nova" type="password" autocomplete="new-password" minlength="8" maxlength="72" placeholder="Mínimo de 8 caracteres">
    <label for="s-conf" style="margin-top:14px">Repita a nova senha</label><input id="s-conf" type="password" autocomplete="new-password" maxlength="72">
    <div class="acoes"><button class="bt leve" type="button" value="nao">Cancelar</button><button class="bt" id="s-ok">Trocar senha</button></div></form>`;
  $('[value=nao]', d).onclick = () => d.close();
  const erro = (t) => { $('#s-erro').textContent = t; $('#s-erro').hidden = false; };
  d.querySelector('form').onsubmit = async (ev) => {
    ev.preventDefault(); const a = $('#s-nova').value;
    if (a.length < 8 || a.length > 72) return erro(ERROS_U.senha_curta);
    if (a !== $('#s-conf').value) return erro('As duas senhas não são iguais.');
    $('#s-ok').disabled = true;
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { $('#s-ok').disabled = false; return erro(/same|different/i.test(error.message) ? 'A nova senha precisa ser diferente da atual.' : ERROS_U.senha_fraca); }
    d.close(); avisa('Senha trocada');
  };
  d.showModal(); $('#s-nova').focus();
}

function semAcesso() {
  $('#topo').innerHTML = '';
  $('#miolo').innerHTML = h`<div class="caber vaga falha"><h1>Seu acesso ainda não foi liberado</h1><p class="sub">Peça ao administrador da Trevi para liberar as vagas da sua empresa.</p><button class="bt" id="sair-x">Sair</button></div>`;
  $('#sair-x').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.replace('index.html'); };
}
function sair() { location.replace('index.html' + (location.hash.startsWith('#/') ? location.hash : '')); }

// para quem é do cliente, a decisão da triagem é da Trevi
function nomesPorPapel() {
  const t = S.eu?.cliente ? 'Decisão da Trevi' : 'Sua decisão';
  ESTAGIOS.revisao = t; const g = GRUPOS.find((x) => x.id === 'decisao'); if (g) g.nome = t;
}
let mexeu = 0; // sobe a cada mudança: uma leitura que começou antes dela já nasce velha e é descartada
async function carregaResumo() {
  const antes = mexeu, [r, t] = await Promise.all([api('resumo'), api('todos')]);
  if (antes !== mexeu) return;
  Object.assign(S, { eu: r.eu, vagas: r.vagas, decidir: r.decidir, recentes: r.recentes, inv: r.investimento || [], eventos: r.eventos || [] });
  nomesPorPapel();
  S.todos = t.candidatos.map((c) => ({ ...c, respostas: c.respostas || {}, utm: c.utm || {}, nc: c.notas_criterios || {} }));
  const visto = {}, chaves = (c) => ['e' + semAcento(c.email), 'w' + digitos(c.whatsapp).slice(-9)].map((k) => c.vaga_id + k);
  for (const c of S.todos) for (const k of chaves(c)) (visto[k] ||= new Set()).add(c.id);
  for (const c of S.todos) c.repetida = chaves(c).some((k) => k.length > c.vaga_id.length + 1 && visto[k].size > 1);
  if (S.g.vaga && !S.vagas.some((v) => v.id === S.g.vaga)) S.g.vaga = '';
  escopa();
}
// filtros de cima (período, empresa, vaga), usados na visão geral e na aba de candidatos
const PERIODOS = [['tudo', 'Todo o período'], ['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['datas', 'Escolher datas']];
const isoDia = (d) => d.toLocaleDateString('sv-SE');
const meiaNoite = (iso) => new Date(iso + 'T00:00');
function inicioPeriodo() {
  const p = S.g.periodo, d = new Date(); d.setHours(0, 0, 0, 0);
  if (p === 'hoje') return d; if (p === '7') { d.setDate(d.getDate() - 6); return d; } if (p === '30') { d.setDate(d.getDate() - 29); return d; } if (p === 'mes') { d.setDate(1); return d; }
  if (p === 'datas' && S.g.de) return meiaNoite(S.g.de);
  return null;
}
// fim do período (exclusivo): só nas datas escolhidas
function fimPeriodo() { if (S.g.periodo !== 'datas' || !S.g.ate) return null; const d = meiaNoite(S.g.ate); d.setDate(d.getDate() + 1); return d; }
const noPeriodo = (q) => { const ini = inicioPeriodo(), fim = fimPeriodo(); return (!ini || q >= ini) && (!fim || q < fim); };
const vagasG = () => S.vagas.filter((v) => (!S.g.cliente || v.cliente === S.g.cliente) && (!S.g.vaga || v.id === S.g.vaga));
function globais() { const ids = new Set(vagasG().map((v) => v.id)); return S.todos.filter((c) => ids.has(c.vaga_id) && noPeriodo(dia(c.recebido_em))); }
function escopa() { S.cands = S.escopo === 'vaga' ? S.todos.filter((c) => c.vaga_id === S.vagaId) : S.escopo === 'todos' ? globais() : []; }

/* ---------- rotas: #/ , #/vaga/<cliente>/<cargo> , #/vaga/<cliente>/<cargo>/<id> ---------- */
const rotaVaga = (v, id) => `#/vaga/${v}${id ? '/' + id : ''}`;
const rotaAqui = (id) => S.escopo === 'todos' ? `#/candidatos${id ? '/' + id : ''}` : rotaVaga(S.vagaId, id);
function entra(escopo, vagaId) {
  // quem chega por uma etapa, faixa de nota ou fila de decisão vê a lista filtrada (sem mudar a preferência salva)
  const veio = S.fila && (S.fila.grupo || S.fila.classe);
  Object.assign(S, { escopo, vagaId, sel: new Set(), f: { ...FILTRO(), ...(S.fila || {}) }, fila: null, modo: veio ? 'lista' : lerModo() });
  fechaFicha(); telaTopo(); window.scrollTo(0, 0); escopa(); telaVaga();
}
async function rota() {
  const p = decodeURIComponent(location.hash).split('/').slice(1);
  let id = null;
  if (p[0] === 'usuarios') {
    if (!S.eu.admin) { location.replace('#/'); return; }
    Object.assign(S, { escopo: 'usuarios', vagaId: null, abertoId: null, cands: [] });
    fechaFicha(); telaTopo(); window.scrollTo(0, 0); return telaUsuarios();
  }
  if (p[0] === 'candidatos') {
    id = p[1] || null;
    if (S.escopo !== 'todos') entra('todos', null);
  } else {
    const vagaId = p[0] === 'vaga' && p[2] ? `${p[1]}/${p[2]}` : null; id = p[3] || null;
    if (!vagaId) {
      Object.assign(S, { escopo: null, vagaId: null, abertoId: null, cands: [] });
      fechaFicha(); telaTopo(); window.scrollTo(0, 0); telaGeral(); return;
    }
    if (!S.vagas.some((v) => v.id === vagaId)) { location.replace('#/'); return; }
    if (vagaId !== S.vagaId || S.escopo !== 'vaga') entra('vaga', vagaId);
  }
  if (id && S.cands.some((c) => c.id === id)) abreFicha(id); else fechaFicha();
}
function erroTela(e, denovo) {
  if (['login', 'sem_acesso'].includes(e.message)) return;
  console.error(e);
  $('#miolo').innerHTML = h`<div class="caber vaga falha"><h1>Não deu para carregar as aplicações</h1><p class="sub">Verifique a sua conexão e tente de novo. Nenhum dado foi perdido.</p><button class="bt" id="denovo">Tentar de novo</button></div>`;
  $('#denovo').onclick = denovo;
}

/* ---------- telas ---------- */
const iniciais = (n) => { const p = String(n || '?').trim().split(/\s+/); return (p[0][0] + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase(); };
function telaTopo() {
  const v = S.vagas.find((x) => x.id === S.vagaId), noPainel = !v && S.escopo !== 'usuarios';
  const listaVagas = S.vagas.map((x) => { const n = total(x, ['nova', 'revisao']); return h`<a href="${rotaVaga(x.id)}" ${x.id === S.vagaId && cru('aria-current="page"')}>${marcaIco(x, 'p')}<span><b>${x.cargo}</b><span class="sub">${x.cliente}</span></span>${n > 0 && h`<span class="qtd">${n} para ver</span>`}</a>`; });
  const pendentes = S.vagas.reduce((a, x) => a + total(x, ['nova', 'revisao']), 0);
  const perfil = h`<span class="eu"><b>${S.eu.nome}</b><span class="sub">${S.eu.admin ? 'Administrador' : S.eu.cliente ? 'Cliente' : 'Equipe Trevi'}</span></span>
      ${S.eu.admin && h`<a href="#/usuarios">Usuários</a>`}${!S.eu.cliente && h`<a href="implementacao.html">Implementação</a><a href="docs.html">Documentos</a>`}
      <button data-acao="senha">Trocar minha senha</button><button data-acao="sair">Sair</button>`;
  $('#topo').innerHTML = h`<div class="caber">
    <a class="marca-l" href="#/" aria-label="Trevi Recruiter, visão geral"><img src="marca/logo-verde.png" alt="" width="67" height="38"></a>
    <a class="ir geral-l ${noPainel && 'aqui'}" href="#/" ${noPainel && cru('aria-current="page"')}>Painel</a>
    <details class="menu"><summary class="ir ${v && 'aqui'}"><span>${v ? `${v.cargo}, ${v.cliente}` : 'Vagas'}</span>${ico('desce')}</summary><div>${listaVagas}</div></details>
    <details class="menu fim"><summary aria-label="Menu de ${S.eu.nome}"><span class="rosto">${iniciais(S.eu.nome)}</span></summary><div>${perfil}</div></details></div>`;
  // celular: Vagas à esquerda, Início no meio, Perfil à direita, sempre à mão
  let nav = $('#baixo');
  if (!nav) { nav = document.createElement('nav'); nav.id = 'baixo'; nav.className = 'baixo'; nav.setAttribute('aria-label', 'Menu principal'); document.body.append(nav); }
  nav.innerHTML = h`<details class="menu b-vagas"><summary class="b-it ${v && 'aqui'}"><span class="b-bola">${ico('maleta')}${pendentes > 0 && h`<i class="b-n">${pendentes > 99 ? '99+' : pendentes}</i>`}</span><span class="b-rot">Vagas</span></summary>
      <div><span class="b-tit">Vagas</span>${listaVagas}</div></details>
    <a class="b-it b-inicio ${noPainel && 'aqui'}" href="#/" ${noPainel && cru('aria-current="page"')}><span class="b-bola">${ico('casa')}</span><span class="b-rot">Início</span></a>
    <details class="menu b-perfil"><summary class="b-it ${S.escopo === 'usuarios' && 'aqui'}" aria-label="Menu de ${S.eu.nome}"><span class="b-bola rosto">${iniciais(S.eu.nome)}</span><span class="b-rot">Perfil</span></summary><div>${perfil}</div></details>`;
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-acao]')?.dataset.acao;
  if (a === 'sair') { await sb.auth.signOut({ scope: 'local' }); location.replace('index.html'); } else if (a === 'senha') trocaSenha();
});
document.addEventListener('click', (e) => { document.querySelectorAll('.menu[open]').forEach((m) => { if (!m.contains(e.target) || e.target.closest('.menu > div a')) m.open = false; }); });

// identidade de cada cliente, a mesma dos formulários (trevi-vagas/gerador/temas.json)
const MARCAS = {
  'w2-club': { fundo: '#012E40', texto: '#F0F4E7', cor: '#7EBFBF', icone: 'marca/clientes/w2-icone.svg', nome: 'W2 CLUB', fonte: "'Inter Tight', sans-serif" },
  'mmi-clinic': { fundo: '#F5F1EC', texto: '#2C2420', cor: '#A57C5B', icone: 'marca/clientes/mmi-icone.png', mascara: '#2C2420', nome: 'MMI CLINIC', largura: 30 },
  visus: { fundo: '#10231D', texto: '#E6F0ED', cor: '#C6A662', icone: 'marca/clientes/visus-icone.png', mascara: '#C0D8D3', quadrado: true },
  teleimagem: { fundo: '#0B0C0E', texto: '#FFFFFF', cor: '#00E5A0', ponto: true, nome: 'Teleimagem' },
};
const slugDe = (v) => String(v?.id || v || '').split('/')[0];
const marcaDe = (v) => MARCAS[slugDe(v)] || { fundo: '#1A3A2A', texto: '#F7F8F5', cor: '#A8D5B5', nome: v?.cliente || slugDe(v) };
const estiloMarca = (v) => { const m = marcaDe(v); return `--m-fundo:${m.fundo};--m-texto:${m.texto};--m-cor:${m.cor}`; };
// símbolo da marca num quadrado com a cor de fundo do cliente
function marcaIco(v, tam = 'm') {
  const m = marcaDe(v);
  const corpo = m.imagem ? h`<img src="${m.imagem}" alt="">`
    : m.ponto ? h`<i class="m-ponto"></i>`
    : m.icone ? h`<i class="m-ico${m.quadrado ? ' q' : ''}" style="${`-webkit-mask-image:url(${m.icone});mask-image:url(${m.icone});background:${m.mascara || m.cor}`}"></i>`
    : h`<b>${iniciais(v?.cliente || m.nome)}</b>`;
  return h`<span class="mq ${tam}" style="${estiloMarca(v)}" aria-hidden="true">${corpo}</span>`;
}
// ícone + nome do cliente
function logo(v, tam = 'p') {
  const nome = v?.cliente || marcaDe(v).nome;
  return h`<span class="logo">${marcaIco(v, tam)}<span class="logo-n">${nome}</span></span>`;
}
const BALDES = [['p-fin', 'Finalistas'], ['p-ent', 'Entrevista'], ['p-din', 'Dinâmica'], ['p-ana', 'Em análise'], ['p-nov', 'Novas']];
function linhaVaga(v) {
  const cs = S.todos.filter((c) => c.vaga_id === v.id), n = cs.length, p = prazo(v), meta = Math.max(META_APLICACOES, n);
  const balde = (e) => ['finalista', 'contratada'].includes(e) ? 'p-fin' : e === 'entrevista' ? 'p-ent' : DINAMICA.includes(e) ? 'p-din' : e === 'nova' ? 'p-nov' : GRUPOS.at(-1).est.includes(e) ? null : 'p-ana';
  const q = Object.fromEntries(BALDES.map(([k]) => [k, 0])); for (const c of cs) { const b = balde(c.estagio); if (b) q[b]++; }
  const ver = cs.filter((c) => ['nova', 'revisao'].includes(c.estagio)).length;
  const dica = BALDES.filter(([k]) => q[k]).map(([k, t]) => `${t}: ${q[k]}`).join(', ') || 'Nenhuma aplicação ainda';
  const form = url(v.link);
  return h`<div class="vr-l"><a class="vr" href="${rotaVaga(v.id)}">
    ${marcaIco(v, 'g')}
    <span class="vr-t"><b>${v.cargo}</b><span class="sub">${v.cliente} · ${p.venceu ? h`<span class="venceu">${p.texto}</span>` : p.texto}</span></span>
    <span class="vr-n"><b>${n}</b><span class="sub">de ${meta}</span></span>
    <span class="vr-b" role="img" aria-label="${dica}" title="${dica}">${BALDES.filter(([k]) => q[k]).map(([k]) => h`<i class="${k}" style="width:${q[k] / meta * 100}%"></i>`)}</span>
    <span class="vr-p sub">${ver > 0 ? h`<b>${ver}</b> para ver` : 'Em dia'}</span></a>
    ${form && h`<div class="vr-f"><span class="sub">Formulário</span>
      <button class="mini" data-copia="${form}" aria-label="Copiar o link do formulário de ${v.cargo}, ${v.cliente}">${ico('copiar')}Copiar link</button>
      <a class="mini" href="${form}" target="_blank" rel="noopener noreferrer" aria-label="Abrir o formulário de ${v.cargo}, ${v.cliente}">${ico('abrir')}Abrir</a></div>`}</div>`;
}

const nota = (c, tam = '') => { const k = c.classe || c.nc?.classe; return c.nota == null ? h`<span class="nota sem ${tam}">Sem nota</span>` : h`<span class="nota ${classeC(c)} ${tam}" title="Classe ${k || classeDe(c.nota)}">${num(c.nota)}<i>%</i></span>`; };
const selo = (est) => h`<span class="selo g-${grupoDe(est).id}">${ESTAGIOS[est] || est}</span>`;
const pontos = (n, max = 100, anda = 0) => h`<span class="pontos" aria-hidden="true">${Array.from({ length: Math.min(n, max) }, (_, i) => anda ? h`<i style="animation-delay:${anda + i * 8}ms"></i>` : cru('<i></i>'))}</span>`;
function prazo(v) {
  const d = Math.round((dia(new Date().toLocaleDateString('sv-SE')) - dia(v.aberta_em)) / 864e5) + 1;
  return { texto: d > 21 ? `Prazo vencido há ${plural(d - 21, 'dia', 'dias')}` : `Dia ${Math.max(1, d)} de 21`, venceu: d > 21 };
}

const DINAMICA = GRUPOS.find((g) => g.id === 'dinamica').est;
// quem chegou a cada fase e continua no processo
const FASES = [
  { id: '', nome: 'Aplicações', ico: 'pessoas', est: null },
  { id: 'triadas', nome: 'Triadas', rotulo: 'Triadas', ico: 'filtro', est: Object.keys(ESTAGIOS).filter((e) => e !== 'nova') },
  { id: 'f-dinamica', nome: 'Dinâmica', rotulo: 'Dinâmica em diante', ico: 'grupo', est: [...DINAMICA, 'entrevista', 'finalista', 'contratada'] },
  { id: 'f-entrevista', nome: 'Entrevista', rotulo: 'Entrevista em diante', ico: 'conversa', est: ['entrevista', 'finalista', 'contratada'] },
  { id: 'f-finalistas', nome: 'Finalistas', rotulo: 'Finalistas e contratadas', ico: 'estrela', est: ['finalista', 'contratada'] },
  { id: 'contratadas', nome: 'Contratadas', ico: 'trofeu', est: ['contratada'] },
];
// quem é de uma empresa cliente decide só a partir da dinâmica
const POS_DINAMICA = ['dinamica', 'convidada', 'confirmada', 'dinamica_feita', 'entrevista', 'finalista', 'contratada'];
const podeMover = (c, para) => !S.eu?.cliente || (POS_DINAMICA.includes(c.estagio) && [...POS_DINAMICA, 'reprovada', 'desistiu'].includes(para));
const passosDe = (c) => (PASSOS[c.estagio] || []).filter(([k]) => podeMover(c, k));
const grupoPorId = (id) => GRUPOS.find((g) => g.id === id) || FASES.find((f) => f.id && f.id === id);
// os passos que fazem sentido num cartão: avançar, WhatsApp e reprovar
// a trilha até a contratação; voltar é sempre um passo atrás nela
const TRILHA = ['revisao', 'dinamica', 'convidada', 'confirmada', 'dinamica_feita', 'entrevista', 'finalista', 'contratada'];
const voltaDe = (c) => { const k = ['pendente', 'reserva'].includes(c.estagio) ? 'revisao' : TRILHA[TRILHA.indexOf(c.estagio) - 1]; return k && podeMover(c, k) ? k : null; };
const CURTO = { dinamica: 'Selecionar', convidada: 'Convidada', confirmada: 'Confirmou', dinamica_feita: 'Participou', entrevista: 'Entrevista', finalista: 'Finalista', contratada: 'Contratar', reserva: 'Reserva' };

function cabecalho(aba) {
  const clientes = [...new Set(S.vagas.map((v) => v.cliente))].sort(), vs = S.vagas.filter((v) => !S.g.cliente || v.cliente === S.g.cliente);
  const lista = aba === 'candidatos', vg = S.vagas.find((v) => v.id === S.g.vaga);
  const ativos = (S.g.periodo !== 'tudo') + !!S.g.cliente + !!S.g.vaga + (lista ? !!S.f.classe + !!S.f.origem : 0);
  const resumo = [S.g.periodo === 'datas' && S.g.de && S.g.ate ? `${S.g.de.split('-').reverse().slice(0, 2).join('/')} a ${S.g.ate.split('-').reverse().slice(0, 2).join('/')}` : (PERIODOS.find((p) => p[0] === S.g.periodo) || PERIODOS[0])[1],
    vg ? `${vg.cargo}, ${vg.cliente}` : S.g.cliente || 'Todas as empresas',
    lista && S.f.classe && (S.f.classe === '?' ? 'Sem nota' : `Classe ${S.f.classe}`), lista && S.f.origem].filter(Boolean).join(' · ');
  return h`<header class="pagina"><div class="pagina-l"><h1>Recrutamento</h1>
    <button class="f-abre" id="f-abre" aria-expanded="${S.filtrosAbertos ? 'true' : 'false'}" aria-controls="globais">${ico('filtro')}<span class="f-txt"><b>Filtros${ativos > 0 && h` <i class="f-n">${ativos}</i>`}</b><span class="sub">${resumo}</span></span>${ico('seta')}</button>
    <button class="f-bola" id="f-bola" aria-label="Filtros${ativos > 0 ? `, ${ativos} ativos` : ''}" aria-controls="globais">${ico('filtro')}${ativos > 0 && h`<i class="f-n">${ativos}</i>`}</button>
    ${S.filtrosAbertos && h`<div class="f-fundo" id="f-fundo"></div>`}
    <div class="globais${S.filtrosAbertos ? ' aberto' : ''}" id="globais" role="group" aria-label="Filtros" tabindex="-1">
      <div class="f-topo"><b>Filtros</b>${ativos > 0 && h`<button class="bt leve" id="f-limpa">Limpar</button>`}</div>
      <select data-gf="periodo" aria-label="Período">${opc(S.g.periodo, PERIODOS)}</select>
      ${S.g.periodo === 'datas' && h`<span class="datas"><input type="date" data-gf="de" aria-label="Data de início" value="${S.g.de}" max="${S.g.ate || isoDia(new Date())}"><span class="sub">até</span><input type="date" data-gf="ate" aria-label="Data de término" value="${S.g.ate}" min="${S.g.de}" max="${isoDia(new Date())}"></span>`}
      <select data-gf="cliente" aria-label="Empresa">${opc(S.g.cliente, [['', 'Todas as empresas'], ...clientes.map((c) => [c, c])])}</select>
      <select data-gf="vaga" aria-label="Vaga">${opc(S.g.vaga, [['', 'Todas as vagas'], ...vs.map((v) => [v.id, `${v.cargo}, ${v.cliente}`])])}</select>
      ${lista && h`<div class="f-lista"><span class="f-sec">Na lista</span>${selLista('data-lf')}</div>`}
      <button class="bt ambar f-ok" id="f-ok">Ver ${plural(lista ? filtrados().length : globais().length, 'aplicação', 'aplicações')}</button>
    </div></div>
    <nav class="abas-p" aria-label="Seções do painel"><a href="#/" ${aba === 'geral' && cru('aria-current="page"')}>Visão geral</a><a href="#/candidatos" ${aba === 'candidatos' && cru('aria-current="page"')}>Candidatos <span class="qtd">${globais().length}</span></a></nav></header>`;
}

// classe, origem e ordem da lista: na barra (attr 'id') ou na gaveta do celular (attr 'data-lf')
const CLASSES = [['', 'Todas as classes'], ['A', 'A: 80% ou mais'], ['B', 'B: 65% a 79%'], ['C', 'C: 50% a 64%'], ['D', 'D: abaixo de 50%'], ['?', 'Sem nota']];
const ORDENS = [['nota', 'Maior nota'], ['recentes', 'Mais recentes'], ['antigas', 'Mais antigas'], ['nome', 'Nome']];
function selLista(attr) {
  const origens = [...new Set(S.cands.map(origemDe))].sort(), a = (k) => cru(`${attr}="${k}"`);
  return h`<select ${a('classe')} class="sl" aria-label="Classe">${opc(S.f.classe, CLASSES)}</select>
      <select ${a('origem')} class="sl" aria-label="Origem">${opc(S.f.origem, [['', 'Todas as origens'], ...origens.map((o) => [o, o])])}</select>
      <select ${a('ordem')} class="sl" aria-label="Ordenar">${opc(S.f.ordem || (S.cands.some((c) => c.nota != null) ? 'nota' : 'recentes'), ORDENS)}</select>`;
}

// página de uma vaga, no celular: classe, origem e ordem na mesma gaveta de filtros da visão geral
function gavetaVaga() {
  const ativos = !!S.f.classe + !!S.f.origem, ordem = S.f.ordem || (S.cands.some((c) => c.nota != null) ? 'nota' : 'recentes');
  const resumo = [S.f.classe ? (S.f.classe === '?' ? 'Sem nota' : `Classe ${S.f.classe}`) : 'Todas as classes', S.f.origem || 'Todas as origens', (ORDENS.find((o) => o[0] === ordem) || ORDENS[0])[1]].join(' · ');
  return h`<div class="so-cel f-vaga"><button class="f-abre" id="f-abre" aria-expanded="${S.filtrosAbertos ? 'true' : 'false'}" aria-controls="globais">${ico('filtro')}<span class="f-txt"><b>Filtros${ativos > 0 && h` <i class="f-n">${ativos}</i>`}</b><span class="sub">${resumo}</span></span>${ico('seta')}</button></div>
    <button class="f-bola" id="f-bola" aria-label="Filtros${ativos > 0 ? `, ${ativos} ativos` : ''}" aria-controls="globais">${ico('filtro')}${ativos > 0 && h`<i class="f-n">${ativos}</i>`}</button>
    ${S.filtrosAbertos && h`<div class="f-fundo" id="f-fundo"></div>`}
    <div class="globais so-gaveta${S.filtrosAbertos ? ' aberto' : ''}" id="globais" role="group" aria-label="Filtros" tabindex="-1">
      <div class="f-topo"><b>Filtros</b>${ativos > 0 && h`<button class="bt leve" id="f-limpa">Limpar</button>`}</div>
      <div class="f-lista">${selLista('data-lf')}</div>
      <button class="bt ambar f-ok" id="f-ok">Ver ${plural(filtrados().length, 'aplicação', 'aplicações')}</button>
    </div>`;
}

const VAGAS_VISIVEIS = 4, DECISOES_VISIVEIS = 5;
function telaGeral() {
  document.title = 'Trevi Recruiter';
  const cs = globais(), vs = vagasG(), ids = new Set(vs.map((v) => v.id));
  const em = (est) => cs.filter((c) => !est || est.includes(c.estagio)).length;
  const dec = cs.filter((c) => c.estagio === 'revisao').sort((a, b) => (b.nota ?? -1) - (a.nota ?? -1));
  const fs = FASES.map((f) => ({ ...f, n: em(f.est) })), fora = em(GRUPOS.at(-1).est), topo = Math.max(1, fs[0].n);
  const notas = cs.filter((c) => c.nota != null), media = notas.length ? notas.reduce((a, c) => a + c.nota, 0) / notas.length : null;
  const abertas = vs.filter((v) => v.status === 'aberta'), posicoes = abertas.reduce((a, v) => a + (v.posicoes || 1), 0);
  const contratadas = S.todos.filter((c) => c.estagio === 'contratada' && abertas.some((v) => v.id === c.vaga_id)).length;
  const inv = S.inv.filter((i) => ids.has(i.vaga_id) && noPeriodo(dia(i.dia))), investido = inv.reduce((a, i) => a + i.valor, 0);
  const invEm = S.inv.reduce((m, i) => (i.em > m ? i.em : m), ''), cpl = cs.length && inv.length ? investido / cs.length : null;
  // no celular só o número aparece; o resto do texto fica para a tela grande
  const tx = (a, b, de, nada) => b ? h`${pct(a, b)}<span class="t-l"> ${de}</span>` : h`<span class="t-l">${nada}</span><span class="t-c" aria-hidden="true">${SEM_C}</span>`;
  const taxa = [h`<span class="t-l">${cpl != null ? `${brl(cpl)} por aplicação` : plural(vs.length, 'vaga', 'vagas')}</span>`, tx(fs[1].n, fs[0].n, 'das aplicações', 'Sem aplicações ainda'),
    tx(fs[2].n, fs[1].n, 'das triadas', 'Sem triadas ainda'), tx(fs[3].n, fs[2].n, 'da dinâmica', 'Sem dinâmica ainda'),
    tx(fs[4].n, fs[3].n, 'das entrevistas', 'Sem entrevistas ainda'), tx(fs[5].n, fs[4].n, 'dos finalistas', 'Sem finalistas ainda')];
  const kpi = (rot, val, sub, cls = '') => h`<section class="kpi ${cls}"><h3>${rot}</h3><p class="val">${val}</p><p class="sub">${sub}</p></section>`;
  const FX = [['A', '80% ou mais'], ['B', '65% a 79%'], ['C', '50% a 64%'], ['D', 'Abaixo de 50%'], ['?', 'Sem nota, ainda na triagem']].map(([k, t]) => ({ k, t, n: cs.filter((c) => classeC(c) === k).length }));
  const ab = FX[0].n + FX[1].n, aprova = !S.eu.cliente;
  const verDec = S.verDec || DECISOES_VISIVEIS, verVg = S.verVg ? vs.length : VAGAS_VISIVEIS;
  $('#miolo').innerHTML = h`<div class="caber painel">
    ${dec.length > 0 && aprova && h`<a class="decide escuro" href="#/candidatos/${dec[0].id}" data-fila="decisao">
      <span class="rostos" aria-hidden="true">${dec.slice(0, 3).map((c) => h`<i>${iniciais(c.nome)}</i>`)}${dec.length > 3 && h`<i>+${dec.length - 3}</i>`}</span>
      <span class="txt"><b>${plural(dec.length, 'pessoa espera', 'pessoas esperam')} a sua decisão</b><span>A triagem avaliou e parou onde a escolha é sua. Abre uma por vez, da maior nota para a menor.</span></span>
      <span class="bt ambar gd">Decidir agora<i>${ico('seta')}</i></span></a>`}
    ${cabecalho('geral')}
    <div class="kpis">
      <section class="kpi k-contrata"><h3>Contratações</h3><p class="val">${contratadas}<small>/${posicoes}</small></p>
        <span class="k-barra" aria-hidden="true"><i style="width:${posicoes ? contratadas / posicoes * 100 : 0}%"></i></span>
        <p class="sub">${posicoes === abertas.length ? `${plural(contratadas, 'vaga contratada', 'vagas contratadas')} de ${plural(abertas.length, 'aberta', 'abertas')}` : `${plural(contratadas, 'pessoa contratada', 'pessoas contratadas')} de ${posicoes}, em ${plural(abertas.length, 'vaga aberta', 'vagas abertas')}`}</p></section>
      ${kpi('Custo por aplicação', cpl == null ? SEM : brl(cpl), cpl == null ? 'Sem investimento no período' : `${brl(investido)} ÷ ${plural(cs.length, 'aplicação', 'aplicações')}`, 'k-custo')}
      ${kpi('Investido em anúncios', brl(investido), invEm ? `Meta Ads, atualizado em ${dataHora(invEm)}` : 'Sem dados de anúncio ainda', 'k-inv')}
    </div>
    <div class="linha1">
      <section class="card funil-c">
        <header class="card-t"><h2>Da aplicação à contratação</h2><span class="sub">Clique numa etapa para ver os candidatos</span></header>
        <ol class="degraus">${fs.map((f, i) => h`<li><a href="#/candidatos" data-fila="${f.id}" class="d${i}"><span class="rot">${ico(f.ico)}${f.nome}</span>
          <span class="trilho"><b style="width:${Math.max(9, f.n / topo * 100)}%">${f.n}</b></span><span class="taxa">${taxa[i]}</span></a></li>`)}</ol>
        <a class="perdidos" href="#/candidatos" data-fila="fora">${ico('x')}<span>Encerradas <span class="sub">(reprovadas, desistências e duplicadas)</span></span><b>${fora}</b><span class="sub">${taxaDe(fora, fs[0].n, 'das aplicações', 'Sem aplicações ainda')}</span></a>
      </section>
      <section class="card qualidade escuro">
        <header class="card-t"><h2>Qualidade dos candidatos</h2></header>
        <div class="media-q"><b class="q${media == null ? '' : classeDe(media)}">${media == null ? SEM : num(media) + '%'}</b><span>nota média${notas.length > 0 && h`<br>A e B somam ${pct(ab, notas.length)}`}</span></div>
        <div class="pilha-q" role="img" aria-label="Distribuição por classe">${FX.filter((f) => f.n).map((f) => h`<i class="c${f.k === '?' ? 'x' : f.k}" style="flex:${f.n}"></i>`)}</div>
        <ul class="faixas">${FX.map((f) => h`<li><a href="#/candidatos" data-fila="" data-classe="${f.k}"><i class="c${f.k === '?' ? 'x' : f.k}"></i><span>${f.k === '?' ? 'Sem nota' : h`Classe ${f.k} <span class="sub">${f.t}</span>`}</span><b>${f.n}</b><span class="sub">${pct(f.n, cs.length) ?? ''}</span></a></li>`)}</ul>
        <p class="sub nota-r">Nota da triagem pela régua de cada vaga. Clique numa faixa para ver quem está nela.</p>
      </section>
    </div>
    <div class="linha2">
      <section class="card movimento">
        <header class="card-t"><h2>Movimento por ${{ dia: 'dia', semana: 'semana', mes: 'mês' }[S.serie]}</h2>
          <div class="troca grande" role="group" aria-label="Agrupar por">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, t]) => h`<button data-serie="${k}" aria-pressed="${S.serie === k}">${t}</button>`)}</div></header>
        <ul class="legenda"><li class="l-ap">Aplicações</li><li class="l-din">Selecionadas para a dinâmica</li><li class="l-ent">Entrevistas</li><li class="l-con">Contratações</li></ul>
        <div id="graf" class="graf"></div>
      </section>
      <section class="card vagas-c">
        <header class="card-t"><h2>Vagas</h2><span class="sub">${plural(abertas.length, 'aberta', 'abertas')}, meta de ${META_APLICACOES} aplicações</span></header>
        <div class="vrs">${vs.slice(0, verVg).map(linhaVaga)}</div>
        ${vs.length > VAGAS_VISIVEIS && h`<button class="bt leve mais" id="mais-vg">${S.verVg ? 'Ver menos' : `Ver todas as ${vs.length} vagas`}</button>`}
        ${!vs.length && h`<p class="vazio-p sub">Nenhuma vaga com esses filtros.</p>`}
      </section>
    </div>
    ${aprova && h`<section class="card aprovar">
      <header class="card-t"><h2>Esperam a sua aprovação</h2><span class="sub">${dec.length ? `${plural(dec.length, 'pessoa', 'pessoas')}, da maior nota para a menor` : 'Ninguém esperando agora'}</span></header>
      ${dec.length ? h`<ul class="ap-l">${dec.slice(0, verDec).map((c) => { const v = vagaDe(c);
        return h`<li><a href="#/candidatos/${c.id}" data-fila="decisao">${nota(c)}<span class="ap-n"><b>${c.nome}</b><span class="sub">${[c.cidade, c.respostas.pretensao].filter(Boolean).join(' · ')}</span></span>
          <span class="ap-v">${v && marcaIco(v, 'p')}<span><b>${v?.cargo}</b><span class="sub">${v?.cliente}</span></span></span>
          <span class="ap-m sub">${c.nc.destino_motivo || c.justificativa || ''}</span><span class="ap-ir">Decidir${ico('seta')}</span></a></li>`; })}</ul>
        ${dec.length > verDec && h`<button class="bt leve mais" id="mais-dec">${dec.length - verDec <= DECISOES_VISIVEIS * 2 ? `Ver as outras ${dec.length - verDec}` : h`Ver mais ${DECISOES_VISIVEIS * 2}<span class="sub">de ${dec.length - verDec} restantes</span>`}</button>`}`
      : h`<p class="vazio-p sub">Quando a triagem parar numa pessoa para você decidir, ela aparece aqui.</p>`}
    </section>`}
    </div>`;
  if ($('#mais-dec')) $('#mais-dec').onclick = () => { S.verDec = verDec + DECISOES_VISIVEIS * 2; const y = scrollY; telaGeral(); scrollTo(0, y); };
  if ($('#mais-vg')) $('#mais-vg').onclick = () => { S.verVg = !S.verVg; const y = scrollY; telaGeral(); scrollTo(0, y); };
  desenhaGraf();
}

// gráfico: linhas para aplicações e dinâmica, barras para entrevistas e contratações
function seriesGraf() {
  const cs = globais(), ids = new Set(vagasG().map((v) => v.id)), ini = inicioPeriodo(), fim = fimPeriodo(), hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  if (fim) { hoje.setTime(fim.getTime()); hoje.setDate(hoje.getDate() - 1); }
  const comeco = ini || new Date(Math.min(hoje, ...vagasG().map((v) => dia(v.aberta_em)), ...cs.map((c) => dia(c.recebido_em))));
  const chave = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); if (S.serie === 'semana') x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); if (S.serie === 'mes') x.setDate(1); return x.getTime(); };
  const baldes = new Map();
  for (let d = new Date(chave(comeco)); d <= hoje; S.serie === 'mes' ? d.setMonth(d.getMonth() + 1) : d.setDate(d.getDate() + (S.serie === 'semana' ? 7 : 1))) baldes.set(chave(d), { t: chave(d), ap: 0, din: 0, ent: 0, con: 0 });
  const soma = (d, k) => { const b = baldes.get(chave(d)); if (b) b[k]++; };
  for (const c of cs) soma(dia(c.recebido_em), 'ap');
  const vagaDe = new Map(S.todos.map((c) => [c.id, c.vaga_id])), visto = new Set();
  for (const e of S.eventos) {
    const k = { dinamica: 'din', entrevista: 'ent', contratada: 'con' }[e.para], q = new Date(e.criado_em);
    if (!k || !ids.has(vagaDe.get(e.candidato_id)) || !noPeriodo(q) || visto.has(e.candidato_id + k)) continue;
    visto.add(e.candidato_id + k); soma(q, k);
  }
  return [...baldes.values()];
}
function desenhaGraf() {
  const alvo = $('#graf'); if (!alvo) return;
  const card = alvo.closest('.card'), lado = card?.nextElementSibling, junto = lado && lado.offsetTop === card.offsetTop;
  const fora = card ? card.offsetHeight - alvo.offsetHeight : 0, H = junto ? Math.min(420, Math.max(240, lado.offsetHeight - fora)) : 260;
  const B = seriesGraf(), W = Math.max(280, alvo.clientWidth), m = { t: 12, r: 12, b: 28, l: 34 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const maior = Math.max(4, ...B.flatMap((b) => [b.ap, b.din, b.ent, b.con]));
  const passo = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((p) => maior / p <= 5) || Math.ceil(maior / 5), topo = Math.ceil(maior / passo) * passo;
  const y = (v) => m.t + ih - v / topo * ih, larg = iw / B.length, x = (i) => m.l + larg * (i + .5);
  const rot = (t) => { const d = new Date(t); return S.serie === 'mes' ? d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const cada = Math.ceil(B.length / Math.max(2, Math.floor(iw / 56))), bw = Math.max(2, Math.min(14, larg / 3 - 2));
  const barra = (cx, v, cls) => { if (!v) return ''; const x0 = cx, y0 = y(v), hh = m.t + ih - y0, r = Math.min(3, bw / 2, hh); return `<path class="${cls}" d="M${x0},${m.t + ih}V${y0 + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${m.t + ih}z"/>`; };
  const linha = (k, cls) => `<polyline class="${cls}" points="${B.map((b, i) => `${x(i)},${y(b[k])}`).join(' ')}"/>`;
  let svg = '';
  for (let v = 0; v <= topo; v += passo) svg += `<line class="grade" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="eixo" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  B.forEach((b, i) => { svg += barra(x(i) - bw - 1, b.ent, 'b-ent') + barra(x(i) + 1, b.con, 'b-con'); if (i % cada === 0) svg += `<text class="eixo" x="${x(i)}" y="${H - 8}" text-anchor="middle">${rot(b.t)}</text>`; });
  svg += linha('din', 'l-din') + linha('ap', 'l-ap');
  if (B.length <= 45) B.forEach((b, i) => { svg += `<circle class="p-ap" cx="${x(i)}" cy="${y(b.ap)}" r="3.5"/><rect class="p-din" x="${x(i) - 3}" y="${y(b.din) - 3}" width="6" height="6"/>`; });
  svg += `<line id="guia" class="guia" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" hidden/>`;
  alvo.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Gráfico por ${S.serie}: aplicações, dinâmica, entrevistas e contratações">${svg}</svg><div class="dica" hidden></div>`;
  const dica = $('.dica', alvo), guia = $('#guia', alvo), sv = $('svg', alvo);
  sv.onmousemove = (e) => {
    const r = sv.getBoundingClientRect(), i = Math.min(B.length - 1, Math.max(0, Math.floor((e.clientX - r.left - m.l) / larg))), b = B[i];
    guia.setAttribute('x1', x(i)); guia.setAttribute('x2', x(i)); guia.hidden = false;
    dica.innerHTML = h`<b>${S.serie === 'semana' ? 'Semana de ' + rot(b.t) : S.serie === 'mes' ? new Date(b.t).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : dataCurta(new Date(b.t).toISOString())}</b>
      <span class="l-ap">Aplicações <b>${b.ap}</b></span><span class="l-din">Dinâmica <b>${b.din}</b></span><span class="l-ent">Entrevistas <b>${b.ent}</b></span><span class="l-con">Contratações <b>${b.con}</b></span>`.s;
    dica.hidden = false; const dx = x(i) + 14; dica.style.left = (dx + 180 > W ? x(i) - 194 : dx) + 'px'; dica.style.top = m.t + 'px';
  };
  sv.onmouseleave = () => { dica.hidden = true; guia.hidden = true; };
}
let medida; window.addEventListener('resize', () => { clearTimeout(medida); medida = setTimeout(desenhaGraf, 120); });

const vagaAtual = () => S.vagas.find((v) => v.id === S.vagaId);
const vagaDe = (c) => S.vagas.find((v) => v.id === c.vaga_id);
const origemDe = (c) => c.utm.utm_source ? `Anúncio ou link: ${[c.utm.utm_source, c.utm.utm_campaign, c.utm.utm_content].filter(Boolean).join(' / ')}` : c.respostas.origem || 'Não informada';
const alertasDe = (c) => [...(c.nc.alertas || []).map((a) => a.texto), c.repetida && c.estagio !== 'duplicada' && 'Mesmo e-mail ou WhatsApp em outra aplicação desta vaga'].filter(Boolean);

function filtrados() {
  const f = S.f, g = grupoPorId(f.grupo), b = semAcento(f.busca).trim(), bd = digitos(f.busca);
  const ordem = f.ordem || (S.cands.some((c) => c.nota != null) ? 'nota' : 'recentes');
  return S.cands.filter((c) => (!g || S.modo === 'etapas' || g.est.includes(c.estagio))
    && (!f.classe || classeC(c) === f.classe)
    && (!f.origem || origemDe(c) === f.origem)
    && (!b || semAcento([c.nome, c.email, c.cidade, c.respostas.area, c.respostas.caso, c.justificativa].join(' ')).includes(b) || (bd.length > 3 && digitos(c.whatsapp).includes(bd))))
    .sort((x, y) => ordem === 'nota' ? (y.nota ?? -1) - (x.nota ?? -1) || x.nome.localeCompare(y.nome, 'pt-BR')
      : ordem === 'nome' ? x.nome.localeCompare(y.nome, 'pt-BR')
      : ordem === 'antigas' ? dia(x.recebido_em) - dia(y.recebido_em) : dia(y.recebido_em) - dia(x.recebido_em));
}

function telaVaga() {
  const todos = S.escopo === 'todos', v = vagaAtual();
  document.title = todos ? 'Candidatos · Trevi Recruiter' : `${v.cargo}, ${v.cliente} · Trevi`;
  $('#miolo').innerHTML = h`<div class="caber ${todos ? 'painel' : 'vaga'}">
    ${todos ? cabecalho('candidatos') : h`<header class="vaga-t"><div>${logo(v, 'm')}<h1>${v.cargo}</h1><p class="sub">${v.cliente} · ${prazo(v).texto}, até ${dataCurta(v.prazo)}</p></div>
      <div class="acoes">${url(v.link) && h`<button class="bt" data-copia="${url(v.link)}">${ico('copiar')}<span>Copiar link<span class="so-comp"> do formulário</span></span></button>
        <a class="bt" href="${url(v.link)}" target="_blank" rel="noopener noreferrer">${ico('abrir')}Abrir formulário</a>`}
        <button class="bt" id="csv" ${!S.cands.length && cru('disabled')}>${ico('baixa')}Baixar planilha</button></div></header>
    ${gavetaVaga()}`}
    <div class="funil escuro" role="group" aria-label="Filtrar por etapa" id="funil"></div>
    <div class="filtros">
      <label class="busca">${ico('busca')}<input type="search" id="busca" placeholder="Buscar por nome, cidade, telefone ou resposta" aria-label="Buscar aplicação" value="${S.f.busca}"></label>
      ${selLista('id')}
      <div class="troca" role="group" aria-label="Visualização"><button data-modo="lista">Lista</button><button data-modo="etapas">Etapas</button></div>
      ${todos && h`<button class="bt" id="csv" ${!S.cands.length && cru('disabled')}>${ico('baixa')}Baixar planilha</button>`}
    </div>
    <div id="lista"></div><div id="lote"></div></div>`;
  $('#busca').oninput = (e) => { S.f.busca = e.target.value; telaLista(); };
  for (const k of ['classe', 'origem', 'ordem']) $('#' + k).onchange = (e) => { S.f[k] = e.target.value; telaLista(); };
  $('#csv').onclick = baixaCsv;
  $('.troca').onclick = (e) => { const m = e.target.dataset.modo; if (!m) return; S.modo = m; S.sel.clear(); try { localStorage.setItem('trevi-modo', m); } catch {} telaLista(); };
  telaLista();
}

function telaLista() {
  const l = filtrados(), rolou = $('#etapas') && [$('#etapas').scrollLeft, new Map([...document.querySelectorAll('.coluna')].map((c) => [c.dataset.g, $('.pilha', c).scrollTop]))];
  for (const id of S.sel) if (!l.some((c) => c.id === id)) S.sel.delete(id); // nunca mover quem está fora da vista
  document.querySelectorAll('.troca button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === S.modo));
  $('#funil').hidden = S.modo === 'etapas';
  const fase = FASES.find((x) => x.id && x.id === S.f.grupo && !GRUPOS.some((g) => g.id === x.id));
  $('#funil').innerHTML = h`${[{ id: '', nome: 'Todas', n: S.cands.length }, ...(fase ? [{ ...fase, nome: fase.rotulo, n: S.cands.filter((c) => fase.est.includes(c.estagio)).length }] : []), ...GRUPOS.map((g) => ({ ...g, n: S.cands.filter((c) => g.est.includes(c.estagio)).length }))]
    .map((g) => h`<button data-g="${g.id}" class="${!g.n && 'zero'} t-${g.id || 'todas'}" aria-pressed="${S.f.grupo === g.id}"><b>${g.n}</b>${g.nome}${pontos(g.n, 84)}</button>`)}`;
  if (!S.cands.length) $('#lista').innerHTML = h`<div class="bloco"><p class="vazio">${S.escopo === 'todos' ? 'Nenhuma aplicação com esses filtros de período, empresa e vaga.' : h`Nenhuma aplicação nesta vaga ainda.<br>Divulgue o link da vaga para começar a receber.`}</p></div>`;
  else if (S.modo === 'etapas') $('#lista').innerHTML = h`<div class="etapas" id="etapas">${COLUNAS.map((g) => { const cs = l.filter((c) => g.est.includes(c.estagio)); return h`
    <section class="coluna t-${g.cor || g.id} ${!cs.length && 'vazia'}" data-est="${g.est[0]}" data-g="${g.id}"><h3>${g.nome}<span>${cs.length}</span></h3><div class="pilha">
      ${cs.map((c) => { const ps = passosDe(c), pr = ps[0], z = zap(c, vagaDe(c)), al = alertasDe(c).length;
        return h`<div class="cartao" draggable="${opcoesEstagio(c.estagio, c).length > 0}" data-id="${c.id}">
        <button class="abre"><strong>${c.nome}</strong>${S.escopo === 'todos' && h`<span class="c-m">${logo(vagaDe(c))}</span>`}<span class="sub">${[c.cidade, c.respostas.pretensao].filter(Boolean).join(' · ')}</span>
          ${(g.est.length > 1 || al > 0) && h`<span class="marcas">${g.est.length > 1 && selo(c.estagio)}${al > 0 && h`<span class="alerta" title="${alertasDe(c).join(' · ')}">${ico('alerta')}${plural(al, 'alerta', 'alertas')}</span>`}</span>`}</button>
        ${c.nota != null && nota(c, 'mini')}
        <div class="rapido">${pr && h`<button class="mini avanca" data-mover="${pr[0]}" title="${pr[1]}">${CURTO[pr[0]] || pr[1]}${ico('seta')}</button>`}
          ${z && h`<a class="mini" href="${z}" target="_blank" rel="noopener noreferrer" title="Mandar mensagem no WhatsApp" aria-label="WhatsApp de ${c.nome}">${ico('zap')}</a>`}
          ${ps.some((x) => x[0] === 'reprovada') && h`<button class="mini fora" data-mover="reprovada" title="Reprovar" aria-label="Reprovar ${c.nome}">${ico('x')}</button>`}</div>
        </div>`; })}</div></section>`; })}</div>`;
  else if (!l.length) $('#lista').innerHTML = h`<div class="bloco"><div class="vazio"><p>${S.f.grupo && !S.f.busca && !S.f.classe && !S.f.origem ? 'Ninguém nesta etapa agora.' : 'Nenhuma aplicação com esses filtros.'}</p><button class="bt" id="limpar">Ver todas</button></div></div>`;
  else $('#lista').innerHTML = h`<div class="bloco">
    <div class="linha cab"><input type="checkbox" id="todos" aria-label="Selecionar todas" ${S.sel.size === l.length && cru('checked')}><span>Nota</span><span>Nome</span><span class="some">${S.escopo === 'todos' ? 'Vaga' : 'Experiência'}</span><span class="pret">Pretensão</span><span>Etapa</span><span class="quando">Chegou</span></div>
    ${l.map((c) => { const al = alertasDe(c); return h`<div class="linha ${S.sel.has(c.id) && 'marcada'}" data-id="${c.id}">
      <input type="checkbox" aria-label="Selecionar ${c.nome}" ${S.sel.has(c.id) && cru('checked')}>${nota(c)}
      <div><a class="nome" href="${rotaAqui(c.id)}">${c.nome}</a><div class="sub">${c.cidade || 'Cidade não informada'}</div></div>
      <div class="some sub">${S.escopo === 'todos' ? h`<span class="v-l">${logo(vagaDe(c))}${vagaDe(c)?.cargo}</span>` : h`${c.respostas.area}<br>${c.respostas.tempo_atuacao}`}</div><div class="pret">${c.respostas.pretensao}</div>
      <div class="est">${selo(c.estagio)}${al.length > 0 && grupoDe(c.estagio).id !== 'fora' && h`<span class="alerta" title="${al.join('\n')}">${ico('alerta')}${plural(al.length, 'alerta', 'alertas')}</span>`}</div>
      <div class="sub quando" title="${dataHora(c.recebido_em)}">${quando(c.recebido_em)}</div></div>`; })}</div>`;
  if (rolou && $('#etapas')) { $('#etapas').scrollLeft = Date.now() < rolando.ate ? rolando.x : rolou[0]; document.querySelectorAll('.coluna').forEach((c) => { $('.pilha', c).scrollTop = rolou[1].get(c.dataset.g) || 0; }); }
  if ($('#todos')) $('#todos').indeterminate = S.sel.size > 0 && S.sel.size < l.length;
  $('#lote').innerHTML = S.sel.size ? h`<div class="lote escuro"><span>${plural(S.sel.size, 'selecionada', 'selecionadas')}</span>
    <select id="lote-para" aria-label="Mover selecionadas para"><option value="">Mover para…</option>${opcoesEstagio()}</select><button class="bt vidro" id="lote-x">Limpar seleção</button></div>` : '';
  if (S.sel.size) {
    $('#lote-para').onchange = (e) => { const p = e.target.value; e.target.value = ''; if (p) mover([...S.sel], p); };
    $('#lote-x').onclick = () => { S.sel.clear(); telaLista(); };
  }
}
const opcoesEstagio = (menos, c) => Object.entries(ESTAGIOS).filter(([k]) => k !== menos && (!S.eu.cliente || (c ? podeMover(c, k) : [...POS_DINAMICA, 'reprovada', 'desistiu'].includes(k)))).map(([k, t]) => h`<option value="${k}">${k === 'nova' ? 'Nova (devolver à triagem)' : k === 'revisao' ? 'Sua decisão' : t}</option>`);

// link do formulário da vaga, no painel e na página da vaga
$('#miolo').addEventListener('click', async (e) => {
  const link = e.target.closest('[data-copia]')?.dataset.copia; if (!link) return;
  try { await navigator.clipboard.writeText(link); avisa('Link do formulário copiado'); } catch { avisa(link); }
});
$('#miolo').addEventListener('click', (e) => {
  const mv = e.target.closest('[data-mover]');
  if (mv) { mover([mv.closest('[data-id]').dataset.id], mv.dataset.mover); return; }
  const fila = e.target.closest('[data-fila]');
  if (fila) { S.fila = { grupo: fila.dataset.fila, classe: fila.dataset.classe || '' }; return; }
  const se = e.target.closest('[data-serie]');
  if (se) { S.serie = se.dataset.serie; document.querySelectorAll('[data-serie]').forEach((b) => b.setAttribute('aria-pressed', b === se)); const t = se.closest('.card')?.querySelector('h2'); if (t) t.textContent = 'Movimento por ' + { dia: 'dia', semana: 'semana', mes: 'mês' }[S.serie]; desenhaGraf(); return; }
  const g = e.target.closest('#funil button');
  if (g) { S.f.grupo = g.dataset.g; S.sel.clear(); telaLista(); $(`#funil [data-g="${g.dataset.g}"]`).focus(); return; }
  if (e.target.id === 'limpar') { S.f = FILTRO(); telaVaga(); return; }
  if (e.target.closest('.cartao a')) return;
  if (e.target.id === 'todos') { filtrados().forEach((c) => e.target.checked ? S.sel.add(c.id) : S.sel.delete(c.id)); telaLista(); $('#todos').focus(); return; }
  const card = e.target.closest('.cartao');
  if (card) { location.hash = rotaAqui(card.dataset.id); return; }
  const l = e.target.closest('.linha[data-id]');
  if (!l || e.target.closest('a')) return;
  if (e.target.type === 'checkbox') { const id = l.dataset.id; e.target.checked ? S.sel.add(id) : S.sel.delete(id); telaLista(); $(`.linha[data-id="${id}"] input`).focus(); return; }
  location.hash = rotaAqui(l.dataset.id);
});
let filtrosDe = 'f-abre';
function filtrosAbre(sim, de) {
  if (sim && de) filtrosDe = de;
  S.filtrosAbertos = sim; document.body.classList.toggle('preso', sim);
  if (S.escopo === 'todos' || S.escopo === 'vaga') telaVaga(); else telaGeral();
  (sim ? $('#globais') : $('#' + filtrosDe))?.focus({ preventScroll: true });
  bolaVe();
}
// a bolinha aparece quando o botão "Filtros" do topo some ao rolar
function bolaVe() { const b = $('#f-abre'), o = $('#f-bola'); if (b && o) o.classList.toggle('ver', b.getBoundingClientRect().bottom < 8 && !S.filtrosAbertos); }
addEventListener('scroll', bolaVe, { passive: true });
new MutationObserver(bolaVe).observe($('#miolo'), { childList: true });
$('#miolo').addEventListener('click', (e) => {
  const b = e.target.closest('#f-abre, #f-bola, #f-ok, #f-fundo, #f-limpa'); if (!b) return;
  if (b.id === 'f-limpa') {
    Object.assign(S.f, { classe: '', origem: '' });
    if (S.escopo !== 'vaga') { S.g = { periodo: 'tudo', cliente: '', vaga: '' }; try { localStorage.setItem('trevi-filtro', JSON.stringify(S.g)); } catch {} }
    if (S.escopo === 'todos') { S.sel.clear(); escopa(); }
    filtrosAbre(true); return;
  }
  filtrosAbre(b.id === 'f-abre' || b.id === 'f-bola', b.id);
  // ao ver o resultado de lá de baixo, volta para o começo do que foi filtrado
  const alvo = b.id === 'f-ok' && ($('#lista') || $('.kpis'));
  if (alvo && alvo.getBoundingClientRect().top < 0) scrollTo(0, scrollY + alvo.getBoundingClientRect().top - 80);
});
$('#miolo').addEventListener('change', (e) => {
  const lf = e.target.dataset?.lf;
  if (lf) { S.f[lf] = e.target.value; telaVaga(); $('#globais')?.focus({ preventScroll: true }); return; }
  const k = e.target.dataset?.gf; if (!k) return;
  if ((k === 'de' || k === 'ate') && !e.target.value) return;
  S.g[k] = e.target.value;
  if (k === 'periodo' && S.g.periodo === 'datas' && !(S.g.de && S.g.ate)) { const d = new Date(); S.g.ate = isoDia(d); d.setDate(d.getDate() - 29); S.g.de = isoDia(d); }
  if (S.g.de && S.g.ate && S.g.de > S.g.ate) [S.g.de, S.g.ate] = [S.g.ate, S.g.de];
  if (k === 'cliente' && S.g.cliente && S.g.vaga && !S.vagas.some((v) => v.id === S.g.vaga && v.cliente === S.g.cliente)) S.g.vaga = '';
  try { localStorage.setItem('trevi-filtro', JSON.stringify(S.g)); } catch {}
  if (S.escopo === 'todos') { S.sel.clear(); escopa(); telaVaga(); } else telaGeral();
  (S.filtrosAbertos ? $('#globais') : $(`[data-gf="${k}"]`))?.focus({ preventScroll: true });
});

/* arrastar entre etapas */
let arrasta = null;
$('#miolo').addEventListener('dragstart', (e) => { const c = e.target.closest?.('.cartao'); if (!c) return; arrasta = c.dataset.id; c.classList.add('indo'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.id); });
// vale a coluna na direção do mouse, mesmo solto abaixo dela ou no vão entre duas
function colunaEm(e) {
  const q = $('#etapas'); if (!q || !arrasta || e.clientY < q.getBoundingClientRect().top) return null;
  return [...q.querySelectorAll('.coluna')].find((c) => { const r = c.getBoundingClientRect(); return e.clientX >= r.left - 7 && e.clientX < r.right + 7; }) || null;
}
// perto da borda, o quadro anda sozinho até as colunas que não cabem na tela
let rumo = 0, passo = 0;
function anda(t) {
  const q = $('#etapas'); if (!rumo || !arrasta || !q) { rumo = passo = 0; return; }
  if (passo) q.scrollLeft += rumo * Math.min(t - passo, 500) * .8; // 800 pontos por segundo em qualquer tela
  passo = t; requestAnimationFrame(anda);
}
function fimArrasta() { arrasta = null; rumo = 0; document.querySelectorAll('.indo, .alvo').forEach((x) => x.classList.remove('indo', 'alvo')); }
document.addEventListener('dragend', fimArrasta);
document.addEventListener('dragover', (e) => {
  if (!arrasta) return;
  const parado = !rumo; rumo = e.clientX < 90 ? -1 : e.clientX > innerWidth - 90 ? 1 : 0; if (parado && rumo) { passo = 0; requestAnimationFrame(anda); }
  const c = colunaEm(e); document.querySelectorAll('.alvo').forEach((x) => x !== c && x.classList.remove('alvo'));
  if (c) { e.preventDefault(); c.classList.add('alvo'); }
});
document.addEventListener('drop', (e) => {
  const col = colunaEm(e); if (!col) return; e.preventDefault();
  const c = S.cands.find((x) => x.id === arrasta); fimArrasta();
  if (c && !COLUNAS.find((g) => g.id === col.dataset.g).est.includes(c.estagio)) mover([c.id], col.dataset.est);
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
let salvando = 0, filaSalva = Promise.resolve();
// uma mudança por vez, na ordem em que foram feitas
function salva(acao, dados) { const p = filaSalva.then(() => api(acao, dados)); filaSalva = p.catch(() => {}); return p; }
function poe(mapa, so) { mexeu++; for (const c of S.todos) if (mapa.has(c.id) && (!so || c.estagio === so)) c.estagio = mapa.get(c.id); if ($('#lista')) telaLista(); if (S.abertoId && mapa.has(S.abertoId)) telaFicha(); }
// leva o quadro até o cartão que mudou de coluna, se ela não estiver inteira na tela
let rolando = { ate: 0 }; // se a tela recarregar no meio do deslize, ele termina no lugar certo
function mostra(id) {
  const q = $('#etapas'), k = q && [...q.querySelectorAll('.cartao')].find((x) => x.dataset.id === id); if (!k) return;
  const p = k.closest('.pilha'), a = q.getBoundingClientRect(), b = k.closest('.coluna').getBoundingClientRect(), y = k.getBoundingClientRect(), z = p.getBoundingClientRect();
  if (y.top < z.top || y.bottom > z.bottom) p.scrollTop += y.top - z.top - 8;
  const f = b.right > a.right - 24 ? b.right - a.right + 24 : b.left < a.left + 24 ? b.left - a.left - 24 : 0;
  if (f) { rolando = { x: q.scrollLeft + f, ate: Date.now() + 1000 }; q.scrollTo({ left: rolando.x, behavior: 'smooth' }); }
  k.classList.add('chegou');
}
async function mover(ids, para) {
  let motivo = '';
  const todos = S.cands.filter((c) => ids.includes(c.id) && c.estagio !== para), alvo = todos.filter((c) => podeMover(c, para));
  if (todos.length && !alvo.length) return avisa('Você decide a partir da dinâmica. A triagem fica com a Trevi.');
  if (!alvo.length) return;
  const quem = alvo.length === 1 ? alvo[0].nome : plural(alvo.length, 'aplicação', 'aplicações');
  if (para === 'reprovada') {
    const r = await pergunta(`Reprovar ${quem}?`, 'O motivo fica no histórico e ajuda a calibrar a triagem. Nenhuma mensagem é enviada ao candidato.', 'Reprovar');
    if (!r) return; motivo = r.motivo;
  }
  // na fila de uma etapa, quem foi decidido sai e a próxima pessoa abre
  const prox = S.f.grupo && alvo.length === 1 && alvo[0].id === S.abertoId ? (vizinho(1) || vizinho(-1))?.id || '' : null;
  // o cartão muda de coluna na hora; se não salvar, volta para onde estava
  const antes = new Map(alvo.map((c) => [c.id, c.estagio]));
  const marcadas = S.sel; S.sel = new Set();
  salvando++; poe(new Map(alvo.map((c) => [c.id, para])));
  if (alvo.length === 1 && grupoDe(para).id !== 'fora') mostra(alvo[0].id);
  if (prox !== null && !filtrados().some((c) => c.id === alvo[0].id)) location.replace(rotaAqui(prox));
  let r;
  try { r = await salva('mover', { ids: [...antes.keys()], estagio: para, motivo }); } catch (e) {
    salvando--; if (!S.sel.size) S.sel = marcadas; poe(antes, para); falhou(e, `${quem}: a mudança não foi salva. Tente de novo.`);
    if (!salvando && !['login', 'sem_acesso'].includes(e.message)) atualiza().catch(() => {});
    return;
  }
  salvando--;
  avisa(`${quem}: ${ESTAGIOS[para]}`, r.anteriores.length && (async () => {
    const volta = new Map(r.anteriores.map((a) => [a.id, a.estagio])); salvando++; poe(volta);
    try { await salva('desfazer', { anteriores: r.anteriores }); } catch (e) { poe(new Map([...volta.keys()].map((id) => [id, para]))); throw e; } finally { salvando--; }
    if (!salvando) await atualiza(); avisa('Desfeito');
  }));
  try {
    if (!salvando) await atualiza(); // com outra mudança a caminho, só a última recarrega
  } catch (e) { falhou(e, 'A mudança foi salva, mas a tela não atualizou. Recarregue a página.'); }
}
let relogio;
function avisa(texto, desfaz) {
  const a = $('#aviso'); clearTimeout(relogio);
  a.innerHTML = h`<span>${texto}</span>${desfaz && h`<button>Desfazer</button>`}`; a.hidden = false;
  if (desfaz) $('button', a).onclick = async () => { a.hidden = true; try { await desfaz(); } catch (e) { falhou(e, 'Não deu para desfazer. Tente de novo.'); } };
  relogio = setTimeout(() => { a.hidden = true; }, desfaz ? 9000 : 4000);
}
function falhou(e, texto) { if (['login', 'sem_acesso'].includes(e.message)) return; if (e.message === 'permissao') return avisa('Você não tem permissão para isso.'); console.error(e); avisa(texto); }

async function atualiza() {
  await carregaResumo();
  telaTopo();
  if (!S.escopo) return telaGeral();
  if (S.escopo === 'usuarios') return;
  if ($('#lista')) telaLista(); else telaVaga();
  if (S.abertoId) { S.historicoDe = null; telaFicha(); }
}

function baixaCsv() {
  const v = S.escopo === 'vaga' && vagaAtual(), cel = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // evita fórmula escondida em resposta
  const col = [['Nome', (c) => c.nome], ['Vaga', (c) => vagaDe(c) && `${vagaDe(c).cargo}, ${vagaDe(c).cliente}`], ['Etapa', (c) => ESTAGIOS[c.estagio] || c.estagio], ['Nota', (c) => c.nota == null ? '' : num(c.nota)], ['Classe', (c) => c.nc.classe], ['E-mail', (c) => c.email], ['WhatsApp', (c) => c.whatsapp], ['Cidade', (c) => c.cidade],
    ['Área', (c) => c.respostas.area], ['Tempo de atuação', (c) => c.respostas.tempo_atuacao], ['Pretensão', (c) => c.respostas.pretensao], ['Início', (c) => c.respostas.disponibilidade], ['Origem', origemDe], ['Ponto forte', (c) => c.nc.ponto_forte], ['Ponto de atenção', (c) => c.nc.ponto_atencao],
    ['Justificativa', (c) => c.justificativa], ['Recebida em', (c) => dia(c.recebido_em).toLocaleString('pt-BR')]];
  const csv = '\ufeff' + [col.map((c) => cel(c[0])).join(';'), ...filtrados().map((c) => col.map((k) => cel(k[1](c))).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `aplicacoes-${v ? v.id.replace('/', '-') : 'todas'}-${new Date().toLocaleDateString('sv-SE')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
  const f = voltaFoco && $(`.linha[data-id="${voltaFoco}"] a, .cartao[data-id="${voltaFoco}"] .abre`); if (f) f.focus({ preventScroll: true }); voltaFoco = null;
}
const fechar = () => { location.hash = rotaAqui(); };
function vizinho(d) { const l = filtrados(), i = l.findIndex((c) => c.id === S.abertoId); return i < 0 ? null : l[i + d]; }

const niveis = (n, max) => h`<span class="niv" role="img" aria-label="${n == null ? 'Não avaliado' : `Nível ${n} de ${max}`}">${Array.from({ length: max }, (_, i) => h`<i class="${n != null && i < n && 'on'}"></i>`)}</span>`;
const itens = (o) => Object.entries(o || {}).map(([k, t]) => h`<li><span>${k}</span>${niveis(/^muita/i.test(t) ? 2 : /^alguma/i.test(t) ? 1 : 0, 2)}<span class="sub">${t}</span></li>`);

function telaFicha() {
  const c = S.cands.find((x) => x.id === S.abertoId); if (!c) return fechar();
  const v = vagaDe(c), nc = c.nc, r = c.respostas, al = alertasDe(c), rasc = $('#anotacao')?.dataset.id === c.id ? $('#anotacao').value : '';
  const passos = passosDe(c), volta = voltaDe(c), l = filtrados(), pos = l.findIndex((x) => x.id === c.id), cal = nc.calibracao;
  const extra = Object.keys(r).filter((k) => !['caso', 'ferramentas', 'habilidades'].includes(k) && typeof r[k] !== 'object' && r[k] !== '');
  const anexo = (u, i, t) => url(u) && h`<a class="bt leve" href="${url(u)}" target="_blank" rel="noopener noreferrer">${ico(i)}${t}</a>`;
  const ab = { avaliacao: nc.dimensoes || al.length > 0, respostas: true, historico: true }, aba = ab[S.aba] ? S.aba : 'respostas';
  const rol = [$('#f-corpo')?.scrollTop || 0, $('#ficha').scrollTop], ed = document.activeElement?.id === 'anotacao' && document.activeElement.dataset.id === c.id && [document.activeElement.selectionStart, document.activeElement.selectionEnd];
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
      ${!S.eu.cliente && nc.dimensoes && (cal || c.estagio !== 'revisao') && h`<section class="quadro concorda"><div><h3>${cal ? (cal.concorda ? 'Você concordou com a triagem' : 'Você discordou da triagem') : 'A triagem acertou?'}</h3><p class="sub">${cal && !cal.concorda ? `Mudou para ${(ESTAGIOS[cal.estagio_ramon] || '').toLowerCase()}.` : nc.destino_motivo}</p></div>${!cal && h`<button class="bt" id="concordo">Sim, concordo</button>`}</section>`}`,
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
      <div class="f-nav"><span>${pos >= 0 && `${pos + 1} de ${l.length}${S.f.grupo ? ` em ${(grupoPorId(S.f.grupo)?.rotulo || grupoPorId(S.f.grupo)?.nome || '').toLowerCase()}` : ''}`}</span>
        <button data-viz="-1" aria-label="Aplicação anterior" title="Anterior (K)" ${!vizinho(-1) && cru('disabled')}>${ico('sobe')}</button>
        <button data-viz="1" aria-label="Próxima aplicação" title="Próxima (J)" ${!vizinho(1) && cru('disabled')}>${ico('desce')}</button>
        <button id="fechar" aria-label="Fechar" title="Fechar (Esc)">${ico('x')}</button></div>
      <div class="f-id"><div><h2>${c.nome}</h2><p class="sub">${[S.escopo === 'todos' && v && v.cargo, c.cidade, `chegou em ${dataHora(c.recebido_em)}`].filter(Boolean).join(' · ')}</p>${selo(c.estagio)}</div>${nota(c)}</div>
      <div class="f-acoes">${volta && h`<button class="bt vidro volta" data-para="${volta}">${ico('seta')}Voltar para ${ESTAGIOS[volta]}</button>`}${passos.map(([k, t], i) => i === 0 ? h`<button class="bt ambar" data-para="${k}">${t}<i>${ico('seta')}</i></button>` : h`<button class="bt vidro" data-para="${k}">${t}</button>`)}
        ${(!S.eu.cliente || POS_DINAMICA.includes(c.estagio)) && h`<select id="f-para" aria-label="Mover para outra etapa"><option value="">Outra etapa</option>${opcoesEstagio(c.estagio, c)}</select>`}</div>
    </header>
    <div class="abas" role="tablist">${[['avaliacao', 'Avaliação'], ['respostas', 'Respostas'], ['historico', 'Anotações']].filter(([k]) => ab[k]).map(([k, t]) => h`<button role="tab" data-aba="${k}" aria-selected="${k === aba}">${t}</button>`)}</div>
    <div class="f-corpo" id="f-corpo" role="tabpanel" tabindex="0">
      <div class="contato">
        ${zap(c, v) && h`<a class="bt leve" href="${zap(c, v)}" target="_blank" rel="noopener noreferrer">${ico('zap')}WhatsApp</a>`}
        ${c.tem_curriculo && h`<button class="bt leve" id="cv">${ico('doc')}Currículo</button>`}${anexo(c.curriculo_link, 'doc', 'Currículo')}${anexo(c.video, 'video', 'Vídeo')}${anexo(c.linkedin, 'link', 'LinkedIn')}
        <a class="bt leve" href="mailto:${c.email}">${ico('mail')}E-mail</a></div>
      ${corpo[aba]()}
    </div>
    ${(volta || passos[0]) && h`<div class="f-pe escuro">${volta && h`<button class="bt vidro volta" data-para="${volta}" aria-label="Voltar para ${ESTAGIOS[volta]}">${ico('seta')}${ESTAGIOS[volta]}</button>`}
      ${passos[0] && h`<button class="bt ambar" data-para="${passos[0][0]}" aria-label="${passos[0][1]}">${volta && CURTO[passos[0][0]] || passos[0][1]}<i>${ico('seta')}</i></button>`}</div>`}`;
  if (ed && $('#anotacao')) { $('#anotacao').focus({ preventScroll: true }); $('#anotacao').setSelectionRange(...ed); }
  [$('#f-corpo').scrollTop, $('#ficha').scrollTop] = rol;
  document.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { S.aba = b.dataset.aba; telaFicha(); $('#f-corpo').scrollTop = 0; $(`[data-aba="${S.aba}"]`).focus(); }; });
  $('#fechar').onclick = fechar;
  document.querySelectorAll('[data-viz]').forEach((b) => { b.onclick = () => ir(+b.dataset.viz); });
  document.querySelectorAll('[data-para]').forEach((b) => { b.onclick = () => mover([c.id], b.dataset.para); });
  if ($('#f-para')) $('#f-para').onchange = (e) => { const p = e.target.value; e.target.value = ''; if (p) mover([c.id], p); };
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
function ir(d) { const p = vizinho(d); if (p) location.replace(rotaAqui(p.id)); }
$('#veu').onclick = fechar;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.menu[open]').forEach((m) => { m.open = false; $('summary', m).focus(); });
  if (e.key === 'Escape' && S.filtrosAbertos) { filtrosAbre(false); return; }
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
