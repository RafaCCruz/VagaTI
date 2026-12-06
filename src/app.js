// Interface do VagaTI (renderer). Usa window.vagatiApi (preload.js).

const api = window.vagatiApi;

const UFS = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará',
  DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná',
  PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo',
  SE: 'Sergipe', TO: 'Tocantins',
};

const STATUS = {
  enviada: 'Enviada',
  verificar: 'Verificar no site',
  falhou: 'Falhou',
  cancelada: 'Cancelada',
  aguardando: 'Aguardando você',
  em_analise: 'Em análise',
  entrevista: 'Entrevista',
  recusada: 'Recusada',
};
const ICONES = {
  'Sobre a vaga': 'predio',
  Responsabilidades: 'ferramenta',
  Requisitos: 'check',
  Benefícios: 'presente',
  'Descrição da vaga': 'rascunho',
};

const state = {
  profile: {},
  settings: {},
  fontes: [],
  applications: [],
  answers: [],
  todas: [],
  niveis: ['estagio', 'junior'],     // o que o app busca (sempre os dois)
  nivelVisivel: ['estagio', 'junior'], // o que aparece na tela (filtro local)
  faixa: 'todas',
  selecionada: null,
  tokenSel: 0,
  vagaAuto: null,
};

// ---------- helpers de DOM ----------

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'title') el.title = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

function toast(msg, tipo = 'info') {
  const t = h('div', { class: `toast ${tipo}`, text: msg });
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 4800);
}

const iniciais = (s) => {
  const p = String(s || '?').trim().split(/\s+/).filter(Boolean);
  return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
};
const fmtData = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? '—' : d.toLocaleDateString('pt-BR');
};
const corCompat = (p) => (p >= 70 ? '#5fd39a' : p >= 45 ? '#e9b44c' : '#f472b6');

// 100 -> "100%"; 71.7 -> "71,7%"
const fmtPct = (p) => (Number.isInteger(p) ? `${p}%` : `${p.toFixed(1).replace('.', ',')}%`);

function ring(pct, tamanho = '') {
  return h('div', {
    class: `ring ${tamanho}`,
    style: `--p:${pct};--c:${corCompat(pct)}`,
  }, h('span', { text: fmtPct(pct) }));
}

// ---------- navegação ----------

function navegar(tela) {
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === tela));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + tela));
  if (tela === 'perfil') renderPerfil();
  if (tela === 'candidaturas') renderCandidaturas();
  if (tela === 'emails') carregarTelaEmails();
  if (tela === 'config') renderConfig();
  if (tela === 'inicio') renderInicio();
  if (tela === 'mercado') renderMercado();
  if (tela === 'estudos') renderEstudos();
}

// ---------- MERCADO E LACUNAS / PLANO DE ESTUDOS ----------

let mercadoCache = null;

async function carregarMercado() {
  try {
    mercadoCache = await api.mercadoAnalise();
  } catch (e) {
    toast(e.message, 'erro');
    mercadoCache = null;
  }
  return mercadoCache;
}

async function renderMercado() {
  const m = await carregarMercado();
  if (!m) return;
  $('#mercado-sub').textContent = m.totalVagas
    ? `Com base em ${m.totalVagas} vagas de estágio e júnior que estão na sua lista.`
    : 'Ainda sem vagas. Busque vagas para ver o que o mercado pede.';
  const max = m.ranking[0] ? m.ranking[0].vagas : 1;
  $('#mercado-ranking').replaceChildren(...(m.ranking.length
    ? m.ranking.map((r) => h('div', { class: 'rk-linha' },
      h('span', { class: 'rk-nome', text: r.competencia }),
      h('div', { class: 'rk-barra' }, h('i', { class: r.voce ? 'tenho' : 'falta', style: `width:${(r.vagas / max) * 100}%` })),
      h('b', { text: `${r.vagas} · ${String(r.pct).replace('.', ',')}%` }),
    ))
    : [h('p', { class: 'muted small-txt', text: 'Nenhuma competência reconhecida nas vagas ainda.' })]));
  $('#mercado-forcas').replaceChildren(...(m.forcas.length
    ? m.forcas.map((r) => h('span', { class: 'chip ok', text: r.competencia }))
    : [h('span', { class: 'muted small-txt', text: 'Nenhuma das suas competências aparece nas vagas ainda.' })]));
  $('#mercado-lacunas').replaceChildren(...(m.lacunas.length
    ? m.lacunas.slice(0, 12).map((r) => h('span', { class: 'chip miss', text: r.competencia }))
    : [h('span', { class: 'muted small-txt', text: 'Você cobre o que as vagas mais pedem.' })]));
}

async function renderEstudos() {
  const m = await carregarMercado();
  if (!m) return;
  desenharEstudos();
}

// chaves de progresso: cada recurso, cada projeto e cada meta são marcados separadamente
const chaveRecurso = (foco, url) => `${foco}|${url}`;
const chaveProjeto = (foco) => `${foco}|#projeto`;
const chaveMeta = (nome) => `meta|${nome}`;
const buscaCurso = (nome) => `https://www.google.com/search?q=${encodeURIComponent(`${nome} curso gratuito em português`)}`;
const TIPO_CLASSE = { 'Curso': 'tipo-curso', 'Documentação': 'tipo-doc', 'Exercícios': 'tipo-ex', 'Livro': 'tipo-livro' };

// desenha o plano com o que está em mercadoCache (sem refazer a análise)
function desenharEstudos() {
  const m = mercadoCache;
  if (!m) return;
  const feitos = new Set(m.feitos || []);
  const sc = $('.estudos-scroll');
  const posicao = sc ? sc.scrollTop : 0;

  // progresso geral: recursos, projetos e metas do plano
  const chaves = [];
  m.plano.forEach((s) => {
    s.recursos.forEach((r) => chaves.push(chaveRecurso(s.foco, r.url)));
    chaves.push(chaveProjeto(s.foco));
  });
  m.metas.forEach((g) => chaves.push(chaveMeta(g.nome)));
  const concluidos = chaves.filter((k) => feitos.has(k)).length;
  const pct = chaves.length ? Math.round((concluidos / chaves.length) * 100) : 0;
  $('#est-progresso-txt').textContent = chaves.length
    ? `${concluidos} de ${chaves.length} itens concluídos`
    : 'Nenhum item no plano ainda';
  $('#est-progresso-sub').textContent = m.plano.length
    ? `${m.plano.length} semanas · cerca de 4 horas por semana · ${pct}% do plano`
    : 'Busque vagas para o plano aparecer, ou adicione uma meta abaixo.';
  $('#est-progresso-barra').style.width = `${pct}%`;

  $('#estudos-lista').replaceChildren(...(m.plano.length
    ? m.plano.map((s) => cardSemana(s, feitos))
    : [h('div', { class: 'empty' },
      h('div', { class: 'big', 'data-icon': 'estudos' }),
      h('h3', { text: 'Nada para estudar agora' }),
      h('p', { text: 'Quando as vagas que você vê pedirem competências técnicas que você ainda não tem, o plano aparece aqui.' }))]));

  $('#estudos-dicas').replaceChildren(...(m.dicas.length
    ? m.dicas.map((d) => h('div', { class: 'dica-card' },
      h('div', { class: 'dc-cabeca' },
        h('b', { text: d.competencia }),
        h('span', { class: 'muted small-txt', text: `${d.vagas} vagas · ${fmtPct(d.pct)}` })),
      h('p', { class: 'small-txt', text: d.dica })))
    : [h('p', { class: 'muted small-txt', text: 'Nenhuma habilidade comportamental pendente nas vagas que você vê.' })]));

  $('#estudos-metas').replaceChildren(...(m.metas.length
    ? m.metas.map((g) => cardMeta(g, feitos))
    : [h('p', { class: 'muted small-txt', text: 'Adicione uma competência acima. Você ganha uma busca pronta e um lugar para marcar o progresso.' })]));

  if (sc) sc.scrollTop = posicao;
}

async function marcarItem(chave, feito) {
  try {
    mercadoCache.feitos = await api.marcarEstudo(chave, feito);
  } catch (err) {
    toast(err.message, 'erro');
  }
  desenharEstudos();
}

async function removerMeta(nome) {
  try {
    await api.estudoMeta('remove', nome);
    await renderEstudos();
  } catch (err) {
    toast(err.message, 'erro');
  }
}

function recursoLinha(foco, r, feitos) {
  const chave = chaveRecurso(foco, r.url);
  return h('div', { class: 'es-recurso' },
    h('input', { type: 'checkbox', checked: feitos.has(chave), onchange: (e) => marcarItem(chave, e.target.checked) }),
    h('div', { class: 'er-texto' },
      h('span', { class: `tipo ${TIPO_CLASSE[r.tipo] || ''}`, text: r.tipo || 'Recurso' }),
      h('span', { class: 'er-nome', text: r.nome })),
    h('button', { class: 'btn ghost small', text: 'Abrir ', onclick: () => api.abrirLink(r.url) }));
}

function cardSemana(s, feitos) {
  const chaveP = chaveProjeto(s.foco);
  const marcados = s.recursos.filter((r) => feitos.has(chaveRecurso(s.foco, r.url))).length + (feitos.has(chaveP) ? 1 : 0);
  const total = s.recursos.length + 1;
  const completa = marcados === total;
  return h('div', { class: `estudo-semana ${completa ? 'concluida' : ''}` },
    h('div', { class: 'es-topo' },
      h('span', { class: 'semana-num', text: String(s.semana) }),
      h('div', { class: 'es-titulo' },
        h('small', { class: 'muted', text: `Semana ${s.semana}` }),
        h('h3', { text: s.foco })),
      h('span', { class: 'es-status', text: completa ? '✓ Concluída' : `${marcados}/${total}` })),
    h('p', { class: 'es-motivo muted small-txt', text: `Pedida em ${s.vagas} das vagas que você vê (${fmtPct(s.pct)})${s.obrigatoriaEm ? `, e como requisito em ${s.obrigatoriaEm}` : ''}.` }),
    h('label', { class: 'es-projeto' },
      h('input', { type: 'checkbox', checked: feitos.has(chaveP), onchange: (e) => marcarItem(chaveP, e.target.checked) }),
      h('span', {}, h('b', { text: 'Projeto prático: ' }), s.projeto),
    ),
    h('div', { class: 'es-recursos' },
      ...(s.recursos.length
        ? s.recursos.map((r) => recursoLinha(s.foco, r, feitos))
        : [h('p', { class: 'muted small-txt', text: 'Ainda não há um curso curado para esta competência. Use a busca abaixo.' })])),
    h('button', { class: 'btn ghost small es-buscar', text: `Buscar cursos gratuitos de ${s.foco}`, onclick: () => api.abrirLink(buscaCurso(s.foco)) }),
  );
}

function cardMeta(g, feitos) {
  const chave = chaveMeta(g.nome);
  return h('div', { class: 'meta-card' },
    h('input', { type: 'checkbox', checked: feitos.has(chave), onchange: (e) => marcarItem(chave, e.target.checked) }),
    h('div', { class: 'mc-texto' },
      h('b', { text: g.nome }),
      h('small', { class: 'muted', text: g.vagas ? `Pedida em ${g.vagas} vagas (${fmtPct(g.pct)})` : 'Nenhuma vaga da sua lista pede isso ainda' })),
    h('button', { class: 'btn ghost small', text: 'Buscar', onclick: () => api.abrirLink(buscaCurso(g.nome)) }),
    h('button', { class: 'btn ghost small danger', text: 'Remover', onclick: () => removerMeta(g.nome) }),
  );
}

function renderMini() {
  const p = state.profile;
  const cv = !!p.cvArquivo;
  $('#side-card').replaceChildren(
    h('strong', { text: p.nome || 'Seu perfil' }),
    h('div', { class: cv ? 'ok' : 'warn', text: cv ? '✓ Currículo anexado' : '⚠ Anexe seu currículo' }),
    h('div', { text: `${(p.skills || []).length} competências · ${p.cidade || 'cidade não informada'}` }),
  );
  $('#count-cand').textContent = state.applications.length || '';
  $('#count-cand').dataset.zero = state.applications.length ? '0' : '1';
}

// ---------- VAGAS: lista ----------

function cardVaga(v) {
  return h('article', {
    class: `job-card tier-${v.faixa} ${state.selecionada === v.id ? 'selected' : ''}`,
    'data-id': v.id,
    onclick: () => selecionar(v.id),
  },
    h('div', { class: 'job-top' },
      h('div', { class: 'avatar', text: iniciais(v.empresa || v.titulo) }),
      h('div', { class: 'job-info' },
        h('h3', { text: v.titulo }),
        h('p', { class: 'muted', text: `${v.empresa || 'Empresa não informada'} · ${v.local}` }),
      ),
      ring(v.compatibilidade),
    ),
    h('div', { class: 'job-tags' },
      h('span', { class: `tag tier ${v.faixa}`, text: v.faixaTxt }),
      ...v.niveisTxt.map((n) => h('span', { class: 'tag lvl', text: n })),
      v.salario ? h('span', { class: 'tag money', text: v.salario }) : null,
      v.status ? h('span', { class: 'tag', text: STATUS[v.status] || v.status }) : null,
      h('span', { class: 'tag', text: v.fonte }),
    ),
    h('p', {
      class: 'job-match muted',
      text: v.batidas.length
        ? `Você tem ${v.batidas.length} competência(s) que a vaga pede: ${v.batidas.slice(0, 3).join(', ')}`
        : 'Sem competências em comum detectadas ainda',
    }),
  );
}

function renderLista() {
  const lista = $('#lista');
  // contagens por nível (sobre todas as vagas carregadas)
  // vagas que você colou não têm nível detectado: aparecem em qualquer filtro
  const comNivel = (v, n) => v.fonte === 'Manual' || v.fonte === 'Email' || v.niveisTxt.includes(n === 'estagio' ? 'Estágio' : 'Júnior');
  $('#n-estagio').textContent = state.todas.filter((v) => comNivel(v, 'estagio')).length;
  $('#n-junior').textContent = state.todas.filter((v) => comNivel(v, 'junior')).length;
  $$('#filtro-nivel .seg-btn').forEach((b) => b.classList.toggle('on', state.nivelVisivel.includes(b.dataset.nivel)));

  // vagas que passam no filtro de nível da tela
  const base = state.todas.filter((v) =>
    (state.nivelVisivel.includes('estagio') && comNivel(v, 'estagio')) ||
    (state.nivelVisivel.includes('junior') && comNivel(v, 'junior')));

  const cont = { home: 0, perto: 0, regiao: 0, longe: 0 };
  base.forEach((v) => { cont[v.faixa] = (cont[v.faixa] || 0) + 1; });
  const valores = {
    todas: base.length,
    home: cont.home,
    perto: cont.perto + cont.regiao,
    longe: cont.longe,
  };
  $$('#filtro-faixa .stat').forEach((c) => {
    const f = c.dataset.faixa;
    c.querySelector('b').textContent = valores[f];
    c.classList.toggle('on', f === state.faixa);
  });

  const fontes = (state.fontes || []).length;
  $('#resumo').textContent = state.todas.length
    ? `${base.length} vagas para o seu perfil · ${state.todas.length} no total · ${fontes} fontes disponíveis`
    : 'Nenhuma vaga carregada ainda. Clique em “Buscar vagas”.';

  let itens = base;
  if (state.faixa === 'perto') itens = itens.filter((v) => v.faixa === 'perto' || v.faixa === 'regiao');
  else if (state.faixa !== 'todas') itens = itens.filter((v) => v.faixa === state.faixa);

  lista.replaceChildren();
  lista.append(blocoLinkedin());

  if (!state.profile.cvTexto) {
    lista.append(h('div', { class: 'alerta' },
      'Anexe seu currículo em “Currículo & dados” para ver a porcentagem de compatibilidade.'));
  }
  if (!state.profile.cidade && !state.profile.estado) {
    lista.append(h('div', { class: 'alerta' },
      'Informe sua cidade e estado em “Currículo & dados” para separar vagas perto e longe.'));
  }

  if (!state.todas.length) {
    lista.append(h('div', { class: 'empty' },
      h('div', { class: 'big', 'data-icon': 'vagas' }),
      h('h3', { text: 'Nenhuma vaga carregada ainda' }),
      h('p', { text: 'Clique em “Buscar vagas” para trazer as vagas de estágio e júnior.' }),
    ));
  } else if (!itens.length) {
    lista.append(h('div', { class: 'empty' }, h('p', { text: 'Nenhuma vaga nesse filtro.' })));
  } else {
    itens.forEach((v) => lista.append(cardVaga(v)));
  }

  if (!state.selecionada || !state.todas.some((v) => v.id === state.selecionada)) {
    if (itens[0]) selecionar(itens[0].id);
    else $('#detalhe').replaceChildren(h('div', { class: 'empty' },
      h('div', { class: 'big', 'data-icon': 'seta' }),
      h('h3', { text: 'Escolha uma vaga' }),
      h('p', { text: 'A descrição completa, a compatibilidade e as opções de inscrição aparecem aqui.' })));
  }
}

async function recarregarLista() {
  try {
    state.todas = await api.listarVagas(state.niveis);
    renderLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function buscarVagas(forcar = false) {
  const b = $('#btn-buscar');
  const a = $('#btn-atualizar');
  b.disabled = a.disabled = true;
  b.textContent = 'Buscando…';
  $('#lista').replaceChildren(
    h('div', { class: 'loading' }, h('span', { class: 'spin' }), 'Buscando vagas nas fontes…'),
    h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' }),
  );
  try {
    const r = await api.buscarVagas({ forcar, niveis: state.niveis });
    state.todas = r.lista;
    r.avisos.forEach((m) => toast(m, 'aviso'));
    if (!r.lista.length) toast('Nenhuma vaga encontrada com esses filtros. Tente ajustar as buscas em Configurações.', 'aviso');
    else toast(`${r.lista.length} vagas encontradas`, 'ok');
  } catch (e) {
    toast(e.message, 'erro');
  } finally {
    b.disabled = a.disabled = false;
    b.textContent = 'Buscar vagas';
    renderLista();
  }
}

// ---------- LINKEDIN: atalhos que abrem a busca direto no site ----------

// busca do LinkedIn já filtrada: estágio e júnior (f_E=1,2); remoto (f_WT=2) ou na sua cidade
function linkLinkedin(termo, remoto) {
  const p = new URLSearchParams({
    keywords: termo,
    location: remoto ? 'Brasil' : (state.profile.cidade ? `${state.profile.cidade}, Brasil` : 'Brasil'),
    f_E: '1,2',
    sortBy: 'DD',
  });
  if (remoto) p.set('f_WT', '2');
  return `https://www.linkedin.com/jobs/search/?${p}`;
}

// bloco no topo da lista: o app não lê o conteúdo do LinkedIn; só leva você até a busca lá
function blocoLinkedin() {
  const termos = (state.settings.termosPt || []).slice(0, 4);
  const cidade = state.profile.cidade || 'Brasil';
  // recolhido por padrão: abre quando você quer os atalhos
  return h('details', { class: 'linkedin-atalhos' },
    h('summary', { class: 'li-cabeca' },
      h('b', { text: 'Vagas no LinkedIn' }),
      h('span', { class: 'muted small-txt', text: 'Atalhos que abrem a busca direto no LinkedIn, já filtrada para estágio e júnior' }),
    ),
    ...termos.map((t) => h('div', { class: 'li-linha' },
      h('span', { class: 'li-termo', text: t }),
      h('button', { class: 'btn ghost small', text: 'Remoto', onclick: () => api.abrirLink(linkLinkedin(t, true)) }),
      h('button', { class: 'btn ghost small', text: `${cidade}`, onclick: () => api.abrirLink(linkLinkedin(t, false)) }),
    )),
  );
}

// ---------- VAGAS FORA DO APP (Google, LinkedIn, colar) ----------

// termo de busca montado com o seu perfil: "estágio" + duas competências
function termoBusca() {
  const skills = (state.profile.skills || []).slice(0, 2);
  return ['estágio', ...skills].join(' ');
}

// abre a busca no navegador: você escolhe o que clicar e copia a vaga de volta
function buscarFora(site) {
  const termo = termoBusca();
  const url = site === 'google'
    ? `https://www.google.com/search?q=${encodeURIComponent(termo + ' vaga')}&ibp=htl;jobs`
    : `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(termo)}&location=${encodeURIComponent(state.profile.cidade || 'Brasil')}&f_E=1%2C2`;
  api.abrirLink(url);
  toast('Abriu no navegador. Ao achar uma vaga, copie o texto dela e use “Colar vaga”.', 'info');
}

function abrirColar() {
  ['cl-titulo', 'cl-empresa', 'cl-local', 'cl-url', 'cl-descricao'].forEach((id) => { $('#' + id).value = ''; });
  $('#cl-remoto').checked = false;
  $('#modal-colar').hidden = false;
  $('#cl-titulo').focus();
}

async function salvarColar() {
  const campos = {
    titulo: $('#cl-titulo').value,
    empresa: $('#cl-empresa').value,
    local: $('#cl-local').value,
    url: $('#cl-url').value,
    remoto: $('#cl-remoto').checked,
    descricao: $('#cl-descricao').value,
  };
  try {
    const id = await api.colarVaga(campos);
    $('#modal-colar').hidden = true;
    toast('Vaga adicionada. Veja a compatibilidade ao lado.', 'ok');
    await recarregarLista();
    await selecionar(id);
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function removerColada(id) {
  if (!window.confirm('Remover esta vaga da lista?')) return;
  try {
    await api.removerVagaColada(id);
    state.selecionada = null;
    $('#detalhe').replaceChildren(h('div', { class: 'empty' }, h('p', { text: 'Vaga removida.' })));
    toast('Vaga removida.', 'ok');
    await recarregarLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// ---------- VAGAS: detalhe ----------

async function selecionar(id) {
  state.selecionada = id;
  const tok = ++state.tokenSel;
  $$('.job-card').forEach((c) => c.classList.toggle('selected', c.dataset.id === id));
  $('#detalhe').replaceChildren(h('div', { class: 'loading', style: 'padding:30px' },
    h('span', { class: 'spin' }), 'Carregando descrição completa…'));
  try {
    const d = await api.detalheVaga(id);
    if (tok !== state.tokenSel) return;
    renderDetalhe(d);
  } catch (e) {
    if (tok === state.tokenSel) $('#detalhe').replaceChildren(h('div', { class: 'empty' }, h('p', { text: e.message })));
  }
}

function renderDetalhe(d) {
  const box = $('#detalhe');
  const sec = d.secoes.length ? d.secoes : [{ titulo: 'Descrição da vaga', itens: [d.descricaoTexto || 'Sem descrição disponível.'] }];

  const hero = h('div', { class: 'd-hero' },
    h('div', { class: 'd-top' },
      h('div', { class: 'avatar lg', text: iniciais(d.empresa || d.titulo) }),
      h('div', { class: 'txt' },
        h('span', { class: `tag tier ${d.faixa}`, text: d.faixaTxt }),
        h('h2', { text: d.titulo, style: 'margin-top:10px' }),
        h('p', { class: 'muted', text: `${d.empresa || 'Empresa não informada'} · ${d.local}` }),
      ),
    ),
    h('div', { class: 'd-tags' },
      ...d.niveisTxt.map((n) => h('span', { class: 'tag lvl', text: n })),
      d.salario ? h('span', { class: 'tag money', text: d.salario }) : null,
      ...(d.tags || []).slice(0, 5).map((t) => h('span', { class: 'tag', text: t })),
      d.status ? h('span', { class: 'tag', text: 'Status: ' + (STATUS[d.status] || d.status) }) : null,
    ),
    h('div', { class: 'd-meta' },
      meta('Publicada', fmtData(d.data)),
      meta('Fonte', d.fonte),
      meta('Salário', d.salario || 'Não informado'),
      meta('Modalidade', d.faixa === 'home' ? 'Home office' : 'Presencial / a confirmar'),
    ),
  );

  const compat = h('div', { class: 'compat' },
    ring(d.compatibilidade, 'lg'),
    h('div', {},
      h('h4', { text: 'Compatibilidade com o seu currículo' }),
      h('button', { class: 'btn outline small falta-btn', text: 'Ver o que está faltando', onclick: () => abrirFalta(d.id) }),
      d.poucaInfo ? h('p', { class: 'alerta small-txt', text: 'Esta vaga traz poucas competências reconhecíveis no texto. A porcentagem é provisória: leia a descrição antes de decidir.' }) : null,
      h('p', { class: 'muted small-txt', text: d.compatibilidade >= 70 ? 'Ótimo encaixe. Vale se candidatar.'
        : d.compatibilidade >= 45 ? 'Encaixe razoável. Reforce as competências em falta no currículo.'
        : 'Encaixe baixo pelo texto da vaga. Confira se a vaga ainda faz sentido para você.' }),
      h('div', { class: 'grupo' },
        h('small', { text: 'Você já tem' }),
        d.batidas.length
          ? h('div', { class: 'chips' }, d.batidas.map((s) => h('span', { class: 'chip ok', text: s })))
          : h('span', { class: 'muted small-txt', text: 'Nenhuma competência do seu currículo apareceu na descrição.' }),
      ),
      h('div', { class: 'grupo' },
        h('small', { text: 'Pedidos da vaga que não aparecem no seu currículo' }),
        d.faltam.length
          ? h('div', { class: 'chips' }, d.faltam.map((s) => h('span', { class: 'chip miss', text: s })))
          : h('span', { class: 'muted small-txt', text: 'Nenhum requisito técnico reconhecido.' }),
      ),
    ),
  );

  const corpo = h('div', { class: 'd-body' },
    compat,
    d.aviso ? h('div', { class: 'alerta', text: d.aviso }) : null,
    ...sec.map(cardSecao),
  );

  const esq = h('div', { class: 'esq' },
    h('button', { class: 'btn ghost small', text: 'Ver no site ', onclick: () => api.abrirLink(d.url) }),
    h('button', { class: 'btn ghost small', text: 'Carta e entrevista', onclick: () => abrirPreparo(d) }),
    d.fonte === 'Manual' ? h('button', { class: 'btn danger small', text: 'Remover vaga colada', onclick: () => removerColada(d.id) }) : null,
    d.caminhoAdaptado
      ? h('button', { class: 'btn ghost small', text: 'Abrir currículo adaptado', onclick: () => api.abrirArquivo(d.caminhoAdaptado) })
      : null,
  );
  const acoes = h('div', { class: 'acoes' },
    esq,
    h('button', { class: 'btn outline', text: 'Adaptar currículo', onclick: () => adaptar(d.id) }),
    h('button', { class: 'btn primary', text: 'Inscrição manual', onclick: () => inscricaoManual(d) }),
  );

  box.replaceChildren(h('div', { class: 'd-scroll' }, hero, corpo), acoes);
  box.querySelector('.d-scroll').scrollTop = 0;
}

function meta(rotulo, valor) {
  return h('div', { class: 'meta' }, h('small', { text: rotulo }), h('strong', { text: valor }));
}

function cardSecao(s) {
  const unico = s.itens.length === 1 && s.itens[0].length > 250;
  return h('div', { class: 'secao' },
    h('div', { class: 'secao-head' },
      h('span', { class: 'ico-s', 'data-icon': ICONES[s.titulo] || 'pin' }),
      h('h4', { text: s.titulo }),
    ),
    unico ? h('p', { class: 'par', text: s.itens[0] }) : h('ul', {}, s.itens.map((i) => h('li', { text: i }))),
  );
}

// ---------- CARTA E PREPARO PARA ENTREVISTA ----------

const prep = { id: null, titulo: '' };

async function abrirPreparo(d) {
  prep.id = d.id;
  prep.titulo = d.titulo;
  $('#pr-titulo').textContent = d.titulo;
  $('#pr-empresa').textContent = d.empresa || '';
  $('#pr-carta').value = 'Preparando a carta…';
  $('#pr-perguntas').replaceChildren();
  $('#modal-preparo').hidden = false;
  try {
    const p = await api.preparoVaga(d.id);
    $('#pr-carta').value = p.carta;
    $('#pr-perguntas').replaceChildren(...p.perguntas.map((x) => h('details', { class: 'perg' },
      h('summary', { text: x.pergunta }),
      h('p', { text: x.dica }),
    )));
  } catch (e) {
    $('#modal-preparo').hidden = true;
    toast(e.message, 'erro');
  }
}

// ---------- ADAPTAR CURRÍCULO ----------

const adapt = { id: null, ultimoPdf: '' };

async function adaptar(id) {
  if (!state.profile.cvTexto) {
    toast('Anexe seu currículo antes de adaptá-lo.', 'aviso');
    return navegar('perfil');
  }
  adapt.id = id;
  $('#modal-adaptar').hidden = false;
  await carregarAdaptacao();
}

async function carregarAdaptacao() {
  try {
    renderAdaptacao(await api.analiseCurriculo(adapt.id));
  } catch (e) {
    toast(e.message, 'erro');
  }
}

function renderAdaptacao(a) {
  $('#ad-titulo').textContent = a.titulo;
  $('#ad-empresa').textContent = `${a.empresa || 'Empresa não informada'} · ${a.nivel.join(' / ') || 'TI'}`;
  $('#ad-ring').replaceChildren(ring(a.pct, 'lg'));

  const pend = a.pendencias.length;
  $('#ad-status').textContent = a.pct === 100
    ? 'Currículo 100% compatível com a vaga'
    : `${fmtPct(a.pct)} compatível com a vaga`;
  $('#ad-msg').textContent = a.pct === 100
    ? 'Você tem todas as competências exigidas. O currículo adaptado está pronto para gerar.'
    : pend
      ? `Faltam ${pend} competência(s) para confirmar. Só entra no currículo o que for verdade.`
      : `Você marcou que não tem ${a.naoTenho.length} competência(s). Elas ficam de fora para o currículo continuar verdadeiro.`;
  $('#ad-batidas').replaceChildren(...a.batidas.map((s) => h('span', { class: 'chip ok', text: s })));

  $('#ad-checklist').replaceChildren(...a.checklist.map((c) => h('li', {},
    h('span', { class: c.ok ? 'ok' : 'no', text: c.ok ? '✓' : '!' }),
    h('div', {}, c.texto, h('small', { text: c.dica })),
  )));

  const box = $('#ad-pendencias');
  box.replaceChildren(
    ...a.pendencias.map((s) => cardPendencia(s, false)),
    ...a.naoTenho.map((s) => cardPendencia(s, true)),
  );
  if (!a.pendencias.length && !a.naoTenho.length) {
    box.append(h('p', { class: 'vazio-pend', text: 'Todas as competências da vaga já foram respondidas.' }));
  }
  $('#ad-abrir').hidden = !adapt.ultimoPdf;
}

function cardPendencia(competencia, jaNaoTenho) {
  const ta = h('textarea', { placeholder: 'Ex.: Configurei o Docker num projeto da faculdade (opcional)' });
  const descricao = h('div', { class: 'pend-desc' },
    h('small', { text: 'Uma linha sobre como você usou (opcional). Ela entra no currículo como prática complementar.' }),
    ta,
    h('div', { class: 'pend-acoes' },
      h('button', { class: 'btn primary small', text: 'Confirmar que tenho', onclick: () => responderComp(competencia, true, ta.value) }),
      h('button', { class: 'btn ghost small', text: 'Voltar', onclick: () => descricao.classList.remove('aberto') }),
    ),
  );
  const acoes = jaNaoTenho
    ? h('div', { class: 'pend-acoes' },
      h('button', { class: 'btn outline small', text: 'Agora tenho', onclick: () => descricao.classList.toggle('aberto') }))
    : h('div', { class: 'pend-acoes' },
      h('button', { class: 'btn outline small', text: '✓ Tenho', onclick: () => descricao.classList.toggle('aberto') }),
      h('button', { class: 'btn ghost small', text: '✕ Não tenho', onclick: () => responderComp(competencia, false, '') }),
    );
  return h('div', { class: 'pend' + (jaNaoTenho ? ' nao' : '') },
    h('div', { class: 'pend-top' }, h('b', { text: competencia }), acoes),
    descricao,
  );
}

async function responderComp(competencia, tenho, descricao) {
  try {
    const a = await api.responderCompetencia({ id: adapt.id, competencia, tenho, descricao });
    renderAdaptacao(a);
    toast(tenho ? `${competencia} entra no currículo.` : `${competencia} fica de fora do currículo.`, 'ok');
    await atualizarPerfil();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function atualizarPerfil() {
  const d = await api.init();
  state.profile = d.profile;
  renderMini();
  renderPerfil();
  await recarregarLista();
}

async function gerarAdaptado() {
  const btn = $('#ad-gerar');
  btn.disabled = true;
  btn.textContent = 'Gerando…';
  try {
    const caminho = await api.adaptarCurriculo(adapt.id);
    adapt.ultimoPdf = caminho;
    $('#ad-abrir').hidden = false;
    toast('Currículo adaptado gerado. Abrindo o PDF…', 'ok');
    api.abrirArquivo(caminho);
  } catch (e) {
    toast(e.message, 'erro');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gerar currículo adaptado (PDF)';
  }
}

async function fecharAdaptar() {
  $('#modal-adaptar').hidden = true;
  if (adapt.id) await selecionar(adapt.id);
}

async function inscricaoManual(d) {
  try {
    await api.inscricaoManual(d.id);
    toast('Vaga aberta no navegador. Finalize a inscrição lá e marque como enviada em “Candidaturas”.', 'ok');
    await atualizarApps();
    selecionar(d.id);
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// ---------- PERFIL ----------

function renderPerfil() {
  const p = state.profile;
  carregarAnaliseCv(); // nota e prévia acompanham os dados
  const form = $('#form-perfil');
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') el.checked = !!p[el.name];
    else el.value = p[el.name] || '';
  }
  $('#cv-nome').textContent = p.cvNome || 'Nenhum currículo anexado';
  $('#dropzone').classList.toggle('ok', !!p.cvArquivo);

  const chips = $('#chips-skills');
  chips.replaceChildren();
  if (!(p.skills || []).length) {
    chips.append(h('span', { class: 'muted small-txt', text: 'Anexe um currículo para extrair suas competências.' }));
  }
  (p.skills || []).forEach((s) => {
    chips.append(h('span', { class: 'chip' },
      s,
      h('button', { title: 'Remover', text: '×', onclick: () => removerSkill(s) }),
    ));
  });

  const lr = $('#lista-respostas');
  lr.replaceChildren();
  if (!state.answers.length) {
    lr.append(h('span', { class: 'muted small-txt', text: 'Nenhuma resposta salva ainda. Elas aparecem aqui quando um formulário pedir algo que você respondeu.' }));
  }
  state.answers.forEach((a) => {
    lr.append(h('div', { class: 'resp-item' },
      h('div', {}, h('small', { text: a.pergunta }), h('strong', { text: a.resposta })),
      h('button', { class: 'icon-btn', title: 'Apagar', 'data-icon': 'lixo', onclick: () => apagarResposta(a.chave) }),
    ));
  });
}

// ---------- NOTA E PRÉVIA DO CURRÍCULO ----------

const fmtNum = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','));

async function carregarAnaliseCv() {
  try {
    const a = await api.analiseGeralCv();
    if (!a.temCurriculo) {
      $('#nota-ring').replaceChildren();
      $('#nota-classe').textContent = 'Sem currículo';
      $('#nota-resumo').textContent = 'Anexe seu currículo para ver a nota e as melhorias.';
      $('#nota-criterios').replaceChildren();
      $('#nota-melhorias').replaceChildren();
      $('#previa-frame').srcdoc = '';
      $('#nota-mini').textContent = 'Sem nota';
      $('#cv-sub-nota').textContent = 'anexe o currículo';
      $('#cv-sub-skills').textContent = '—';
      return;
    }
    $('#nota-ring').replaceChildren(ring(a.nota, 'lg'));
    $('#nota-classe').textContent = `${a.classe} · ${a.nota}/100`;
    $('#nota-mini').textContent = `${a.nota}/100 · ${a.classe}`;
    $('#cv-sub-nota').textContent = `${a.nota}/100 · ${a.melhorias.length} melhoria(s)`;
    $('#cv-sub-skills').textContent = `${(state.profile.skills || []).length} encontradas`;
    $('#nota-resumo').textContent = a.melhorias.length
      ? `${a.melhorias.length} ponto(s) para melhorar. Veja abaixo, do mais importante ao menos.`
      : 'Nenhum ponto a melhorar nos critérios.';

    $('#nota-criterios').replaceChildren(...a.criterios.map((c) => h('div', { class: `crit ${c.status}` },
      h('b', { text: c.nome }),
      h('span', { class: 'pts', text: `${fmtNum(c.pontos)}/${c.peso}` }),
      h('div', { class: 'barra' }, h('i', { style: `width:${Math.round((c.pontos / c.peso) * 100)}%` })),
      h('small', { text: c.dica }),
    )));

    $('#nota-melhorias').replaceChildren(...(a.melhorias.length
      ? a.melhorias.map((m) => h('li', {},
        h('div', {},
          h('b', {}, m.titulo, h('span', { class: 'pp', text: `−${fmtNum(m.pontosPerdidos)} pts` })),
          h('span', { text: m.texto }),
        )))
      : [h('li', {}, h('div', {}, h('span', { text: 'Seu currículo já atende todos os critérios de estágio e júnior.' })))]));

    $('#previa-frame').srcdoc = a.previaHtml;
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function gerarPdfGeral() {
  const btn = $('#btn-pdf-geral');
  btn.disabled = true;
  btn.textContent = 'Gerando…';
  try {
    const caminho = await api.pdfGeralCv();
    toast('PDF da prévia gerado. Abrindo…', 'ok');
    api.abrirArquivo(caminho);
  } catch (e) {
    toast(e.message, 'erro');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gerar PDF desta prévia';
  }
}

async function importarCurriculo() {
  try {
    const p = await api.importarCurriculo();
    if (!p) return;
    state.profile = p;
    renderMini();
    renderPerfil();
    toast(`Currículo lido: ${p.skills.length} competências encontradas.`, 'ok');
    await recarregarLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function salvarPerfil(ev) {
  ev.preventDefault();
  const form = ev.target;
  const dados = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    dados[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  try {
    state.profile = await api.salvarPerfil(dados);
    renderMini();
    carregarAnaliseCv();
    toast('Dados salvos. Eles continuam guardados mesmo se você fechar o app.', 'ok');
    await recarregarLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function adicionarSkill() {
  const input = $('#input-skill');
  const v = input.value.trim();
  if (!v) return;
  input.value = '';
  await salvarSkills([...(state.profile.skills || []), v]);
}

async function removerSkill(s) {
  await salvarSkills((state.profile.skills || []).filter((x) => x !== s));
}

async function salvarSkills(lista) {
  try {
    state.profile = await api.salvarSkills(lista);
    renderMini();
    renderPerfil();
    await recarregarLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function apagarResposta(chave) {
  await api.apagarResposta(chave);
  await atualizarApps();
  renderPerfil();
}

// ---------- CANDIDATURAS ----------

function renderCandidaturas() {
  const lista = $('#lista-cand');
  lista.replaceChildren();
  renderLembretes();
  if (!state.applications.length) {
    lista.append(h('div', { class: 'empty' },
      h('div', { class: 'big', 'data-icon': 'candidaturas' }),
      h('h3', { text: 'Nenhuma candidatura ainda' }),
      h('p', { text: 'Quando você se inscrever numa vaga, ela aparece aqui.' }),
    ));
    return;
  }
  state.applications.forEach((a) => {
    const sel = h('select', { onchange: async (e) => {
      state.applications = await api.mudarStatus(a.vagaId, e.target.value);
      renderCandidaturas();
      renderMini();
      await recarregarLista(); // vagas enviadas/em análise/entrevista/recusada saem da busca
    } },
      ...['aguardando', 'enviada', 'em_analise', 'entrevista', 'recusada'].map((s) =>
        h('option', { value: s, selected: a.status === s, text: STATUS[s] })));
    lista.append(h('div', { class: 'cand' },
      h('span', { class: `badge ${a.status}`, text: STATUS[a.status] || a.status }),
      h('h3', { text: a.titulo }),
      h('div', { class: 'muted', text: `${a.empresa || 'Empresa não informada'} · ${a.modo === 'automatica' ? 'Automática' : 'Manual'} · ${fmtData(a.atualizadoEm)}` }),
      a.mensagem ? h('div', { class: 'muted small-txt', text: a.mensagem }) : null,
      acompanhamento(a),
      h('div', { class: 'actions-end', style: 'justify-content:space-between;align-items:center' },
        sel,
        h('div', { style: 'display:flex;gap:6px' },
          h('button', { class: 'btn ghost small', text: 'Abrir vaga ', onclick: () => api.abrirLink(a.url) }),
          h('button', {
            class: 'btn danger small',
            title: 'Remover do histórico',
            text: 'Remover',
            onclick: () => removerCandidatura(a),
          }),
        ),
      ),
    ));
  });
}

// ---------- ACOMPANHAMENTO (prazo, entrevista, anotações, agenda) ----------

// lembretes no topo de Candidaturas: entrevistas próximas, prazos e follow-ups
async function renderLembretes() {
  const box = $('#lembretes');
  if (!box) return;
  let itens = [];
  try { itens = await api.lembretes(); } catch { itens = []; }
  const ICO = { entrevista: 'calendario', prazo: 'calendario', followup: 'carta' };
  box.replaceChildren(...itens.slice(0, 6).map((l) => h('div', {
    class: `lem-item ${l.prioridade === 0 ? 'vencido' : l.prioridade === 1 ? 'alta' : ''}`,
  },
    h('span', { class: 'lem-ico', 'data-icon': ICO[l.tipo] || 'info' }),
    h('span', { text: l.texto }),
  )));
}

// painel recolhível dentro de cada candidatura
function acompanhamento(a) {
  const prazo = h('input', { type: 'date', value: a.prazo || '' });
  const entrevista = h('input', { type: 'datetime-local', value: a.entrevista || '' });
  const notas = h('textarea', { rows: 3, placeholder: 'Ex.: pediram teste técnico; contato da recrutadora' });
  notas.value = a.notas || '';
  const campos = { prazo, entrevista, notas };
  const temAlgo = !!(a.prazo || a.entrevista || a.notas);

  return h('details', { class: 'acomp', open: temAlgo },
    h('summary', { text: temAlgo ? 'Prazo, entrevista e anotações' : 'Prazo, entrevista e anotações (opcional)' }),
    h('div', { class: 'acomp-grid' },
      h('label', {}, 'Prazo para responder', prazo),
      h('label', {}, 'Data da entrevista', entrevista),
      h('label', { class: 'acomp-notas' }, 'Anotações', notas),
      h('div', { class: 'acomp-acoes' },
        h('div', { class: 'grupo-btn' },
          h('button', { class: 'btn ghost small', text: 'Agenda: prazo', onclick: () => agendar(a, 'prazo', campos) }),
          h('button', { class: 'btn ghost small', text: 'Agenda: entrevista', onclick: () => agendar(a, 'entrevista', campos) }),
        ),
        h('button', { class: 'btn outline small', text: 'Salvar', onclick: () => gravarAcomp(a, campos, true) }),
      ),
    ),
  );
}

// grava os campos do acompanhamento; devolve true se salvou
async function gravarAcomp(a, campos, avisar) {
  try {
    state.applications = await api.atualizarCandidatura(a.vagaId, {
      prazo: campos.prazo.value,
      entrevista: campos.entrevista.value,
      notas: campos.notas.value,
    });
    if (avisar) toast('Acompanhamento salvo.', 'ok');
    renderLembretes();
    return true;
  } catch (e) {
    toast(e.message, 'erro');
    return false;
  }
}

// salva o que está na tela e cria o evento de agenda (.ics), que abre no calendário
async function agendar(a, tipo, campos) {
  if (tipo === 'prazo' && !campos.prazo.value) return toast('Escolha a data do prazo antes de adicionar à agenda.', 'aviso');
  if (tipo === 'entrevista' && !campos.entrevista.value) return toast('Escolha a data da entrevista antes de adicionar à agenda.', 'aviso');
  if (!(await gravarAcomp(a, campos, false))) return;
  try {
    await api.agendaCandidatura(a.vagaId, tipo);
    toast('Evento criado. Confirme no calendário que abriu.', 'ok');
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function removerCandidatura(a) {
  if (!window.confirm(`Remover “${a.titulo}” do histórico de candidaturas?\n\nA vaga continua na lista; só o registro de candidatura sai.`)) return;
  try {
    state.applications = await api.removerCandidatura(a.vagaId);
    renderCandidaturas();
    renderMini();
    toast('Vaga removida do histórico de candidaturas.', 'ok');
    await recarregarLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function atualizarApps() {
  const d = await api.init();
  state.applications = d.applications;
  state.answers = d.answers;
  renderMini();
}

// ---------- CONFIGURAÇÕES ----------

// Alertas de vagas em segundo plano (liga/desliga, frequência, nota mínima)
async function carregarAlertas() {
  let a;
  try { a = await api.alertasConfig(); } catch { return; }
  $('#al-ativo').checked = !!a.ativo;
  $('#al-freq').value = String(a.frequenciaHoras);
  $('#al-min').value = String(a.minimo);
  $('#cfg-sub-alertas').textContent = a.ativo ? `ligados · a partir de ${a.minimo}%` : 'desligados';
  const ultima = a.ultimaBusca
    ? `Última busca: ${fmtData(a.ultimaBusca)}. ${a.ultimosAvisos ? `${a.ultimosAvisos} vaga(s) nova(s) avisada(s).` : 'Nenhuma vaga nova acima do mínimo.'}`
    : 'Ainda não buscou em segundo plano.';
  $('#al-status').textContent = ultima;
}

async function salvarAlertas() {
  try {
    await api.alertasSalvar({
      ativo: $('#al-ativo').checked,
      frequenciaHoras: Number($('#al-freq').value),
      minimo: Number($('#al-min').value),
    });
    await carregarAlertas();
    toast('Alertas salvos.', 'ok');
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function testarAlertas() {
  toast('Buscando vagas…', 'info');
  try {
    const r = await api.alertasTestar();
    await carregarAlertas();
    toast(r.novos
      ? `${r.novos} vaga(s) nova(s) com boa compatibilidade. Veja a notificação.`
      : 'Busca feita. Nenhuma vaga nova acima do mínimo.', 'ok');
    state.todas = await api.listarVagas(state.niveis);
    renderLista();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// Fontes de vagas: ativar/desativar, chaves e tutorial
function renderConfig() {
  const s = state.settings;
  const lista = $('#lista-fontes');
  lista.replaceChildren();

  const grupos = { remotas: [], empresas: [], chave: [] };
  state.fontes.forEach((f) => {
    const ativa = s.fontesAtivas[f.id] !== false;
    const comChave = f.campos.length > 0;
    const temChave = !comChave || f.campos.every((c) => !!s.chaves[c.k]);
    const estado = !f.precisaChave
      ? h('span', { class: 'estado livre', text: 'Sem chave' })
      : temChave
        ? h('span', { class: 'estado pronta', text: 'Chave salva' })
        : h('span', { class: 'estado chave', text: 'Precisa de chave' });

    const campos = f.campos.map((c) => h('label', {},
      c.rotulo,
      h('input', { 'data-chave': c.k, type: c.senha ? 'password' : 'text', value: s.chaves[c.k] || '', autocomplete: 'off', spellcheck: 'false' }),
    ));

    const linha = h('div', { class: `fonte ${ativa ? '' : 'off'}`, 'data-fonte-linha': f.id },
      h('div', { class: 'fonte-nome' }, f.nome, h('span', { class: 'fonte-tipo', text: f.tipo }), estado),
      h('div', { class: 'fonte-acoes' },
        h('label', { class: 'toggle mini' },
          h('input', { type: 'checkbox', 'data-fonte': f.id, checked: ativa }),
          h('span'),
          ativa ? 'Ativa' : 'Desligada',
        ),
        f.tutorial ? h('button', { class: 'btn outline small', text: 'Como pegar a chave', onclick: () => abrirTutorial(f.tutorial, f.nome) }) : null,
        comChave ? h('button', { class: 'btn ghost small', text: temChave ? 'Editar chave' : 'Colar chave', onclick: () => $(`[data-campos="${f.id}"]`).classList.toggle('aberto') }) : null,
      ),
      h('div', { class: 'fonte-desc', text: f.descricao }),
      comChave ? h('div', { class: `fonte-campos ${temChave ? '' : 'aberto'}`, 'data-campos': f.id }, ...campos) : null,
    );
    (f.precisaChave ? grupos.chave : f.tipo === 'Empresas' ? grupos.empresas : grupos.remotas).push(linha);
  });

  const bloco = (titulo, dica, itens) => (itens.length
    ? [h('div', { class: 'cfg-grupo' }, h('b', { text: titulo }), h('small', { text: dica })), h('div', { class: 'fontes-grid' }, ...itens)]
    : []);
  lista.append(
    ...bloco('Vagas remotas', 'Sem cadastro, ativas por padrão.', grupos.remotas),
    ...bloco('Sites de empresas', 'Vagas direto nas carreiras das empresas que você escolher.', grupos.empresas),
    ...bloco('Brasil e internacional', 'Precisam de chave gratuita. Cole a chave para ativar.', grupos.chave),
  );
  atualizarResumoCfg();
  carregarAlertas();

  $('#cfg-termos-pt').value = (s.termosPt || []).join('\n');
  $('#cfg-termos-en').value = (s.termosEn || []).join('\n');
  $('#cfg-empresas').value = (s.empresas || []).join('\n');
}

// resumo em cada item do menu de configurações
function atualizarResumoCfg() {
  const s = state.settings;
  const ativas = state.fontes.filter((f) => s.fontesAtivas[f.id] !== false).length;
  $('#cfg-sub-fontes').textContent = `${ativas} de ${state.fontes.length} ativas`;
  $('#cfg-sub-buscas').textContent = `${(s.termosPt || []).length + (s.termosEn || []).length} termos · ${(s.empresas || []).length} empresas`;
}

// troca a seção dentro da tela indicada (configurações ou currículo)
function mostrarSecCfg(sec, tela) {
  $$(`${tela} .cfg-tab`).forEach((b) => b.classList.toggle('on', b.dataset.sec === sec));
  $$(`${tela} .cfg-sec`).forEach((x) => x.classList.toggle('on', x.dataset.sec === sec));
  $(`${tela} .cfg-main`).scrollTop = 0;
}

async function salvarConfig() {
  const fontesAtivas = {};
  $$('#lista-fontes input[data-fonte]').forEach((el) => { fontesAtivas[el.dataset.fonte] = el.checked; });
  const chaves = {};
  $$('#lista-fontes input[data-chave]').forEach((el) => { chaves[el.dataset.chave] = el.value; });
  try {
    state.settings = await api.salvarConfig({
      fontesAtivas,
      chaves,
      termosPt: $('#cfg-termos-pt').value,
      termosEn: $('#cfg-termos-en').value,
      empresas: $('#cfg-empresas').value,
    });
    renderConfig();
    toast('Configurações salvas. Clique em “Atualizar” em Vagas para buscar com as novas fontes.', 'ok');
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// ---------- O QUE ESTÁ FALTANDO (conta da compatibilidade) ----------

const falta = { id: null };

async function abrirFalta(id) {
  falta.id = id;
  $('#modal-falta').hidden = false;
  try {
    renderFalta(await api.analiseCurriculo(id));
  } catch (e) {
    toast(e.message, 'erro');
  }
}

function renderFalta(a) {
  const f1 = (x) => x.toFixed(1).replace('.', ',');
  const total = a.exigidas.length;
  const tem = a.exigidas.filter((x) => x.status === 'tem').length;

  $('#fa-titulo').textContent = a.titulo;
  $('#fa-empresa').textContent = a.empresa || '';
  $('#fa-ring').replaceChildren(ring(a.pct, 'lg'));

  const linhas = [
    total
      ? ['Competências da vaga que você tem', `${tem} de ${total} = ${f1(a.cobertura * 100)}%`]
      : ['Competências da vaga', 'nenhuma reconhecida: usamos 50% neutro'],
    ['Peso das competências (85%)', f1(a.cobertura * 85)],
    ['Nível estágio/júnior (15%)', `${a.nivelOk === 1 ? '✓' : '~'} ${f1(a.nivelOk * 15)}`],
  ];
  $('#fa-formula').replaceChildren(
    ...linhas.map(([rot, val]) => h('div', { class: 'linha' }, h('span', { text: rot }), h('b', { text: val }))),
    h('div', { class: 'linha total' }, h('span', { text: 'Compatibilidade' }), h('b', { text: fmtPct(a.pct) })),
  );

  const ordem = { pendente: 0, nao: 1, tem: 2 };
  const rotulo = { tem: 'Você tem', nao: 'Você marcou que não tem', pendente: 'Ainda não respondido' };
  const icone = { tem: 'check', nao: 'x', pendente: 'info' };
  const itens = [...a.exigidas].sort((x, y) => ordem[x.status] - ordem[y.status]);
  $('#fa-lista').replaceChildren(
    ...(itens.length
      ? itens.map((x) => h('div', { class: `fa-item ${x.status}` },
        h('span', { class: 'fa-ico', 'data-icon': icone[x.status] }),
        h('b', { text: x.nome }),
        h('span', { class: 'fa-st', text: rotulo[x.status] }),
      ))
      : [h('p', { class: 'muted small-txt', text: 'A descrição desta vaga não cita competências técnicas que eu reconheça. Leia o texto completo no site.' })]),
  );

  const btn = $('#fa-responder');
  btn.textContent = a.pendencias.length ? `Responder ${a.pendencias.length} pendência(s)` : 'Sem pendências';
  btn.disabled = !a.pendencias.length;
}

// ---------- TUTORIAL (vídeo ou passo a passo animado) ----------

const TUTORIAIS = {
  adzuna: {
    titulo: 'Como pegar o App ID e a App Key da Adzuna',
    site: 'https://developer.adzuna.com/',
    passos: [
      { t: 'Abra o portal para desenvolvedores', p: 'No navegador, acesse developer.adzuna.com. É o portal gratuito da Adzuna para quem usa a API.', link: true,
        cena: { url: 'developer.adzuna.com', tela: ['Adzuna Developer', 'Build apps with job data', 'btn:Get started'] } },
      { t: 'Crie sua conta', p: 'Clique em Register (ou Sign up) e cadastre seu e-mail. É grátis e não pede cartão.', dica: 'Confirme o e-mail que chegar na caixa de entrada.',
        cena: { url: 'developer.adzuna.com/signup', tela: ['E-mail: seu@email.com', 'Senha: ••••••••', 'btn:Register'] } },
      { t: 'Crie um aplicativo', p: 'No painel, procure a opção de criar aplicativo (Create an app). Dê um nome como VagaTI. Não precisa de site.', dica: 'Se os nomes dos botões mudarem, procure por “app”, “key” ou “credentials”.',
        cena: { url: 'developer.adzuna.com/dashboard', tela: ['Minhas apps', 'Nome: VagaTI', 'btn:Create an app'] } },
      { t: 'Copie o App ID e a App Key', p: 'Na página do aplicativo aparecem duas informações: o App ID (curto) e a App Key (longa). Copie as duas.',
        cena: { url: 'developer.adzuna.com/dashboard/vagati', tela: ['App ID → 1a2b3c4d', 'App Key → 9f8e7d6c5b4a…', 'btn:Copiar'], destaque: 1 } },
      { t: 'Cole no VagaTI', p: 'Volte para Configurações, cole os dois campos da Adzuna, clique em “Salvar configurações” e depois em “Atualizar” nas Vagas.',
        cena: { url: 'VagaTI · Configurações', tela: ['App ID: 1a2b3c4d', 'App Key: ••••••••', 'btn:Salvar configurações'], destaque: 2 } },
    ],
  },
  findwork: {
    titulo: 'Como pegar o token da Findwork',
    site: 'https://findwork.dev/',
    passos: [
      { t: 'Abra o site e crie a conta', p: 'Acesse findwork.dev e clique em Sign up. Use seu e-mail.', link: true,
        cena: { url: 'findwork.dev', tela: ['Findwork', 'Vagas de tecnologia', 'btn:Sign up'] } },
      { t: 'Confirme o e-mail', p: 'Abra o e-mail de confirmação e clique no link. Depois faça login.',
        cena: { url: 'Caixa de entrada', tela: ['De: Findwork', 'Confirme sua conta', 'btn:Confirmar e-mail'] } },
      { t: 'Encontre o token', p: 'No painel, vá em Settings (ou Conta) e procure a seção de API. Lá aparece o seu token.', dica: 'O token é pessoal. Não compartilhe com ninguém.',
        cena: { url: 'findwork.dev/settings', tela: ['Configurações', 'API token', 'a1b2c3d4e5f6…'] } },
      { t: 'Cole no VagaTI', p: 'Copie o token, cole no campo “Token” da Findwork e clique em “Salvar configurações”.',
        cena: { url: 'VagaTI · Configurações', tela: ['Findwork · Token', '••••••••••••', 'btn:Salvar configurações'], destaque: 1 } },
    ],
  },
};

const tut = { id: null, idx: 0, timer: null, tocando: true };

function mockCena(cena, destaque) {
  const linhas = cena.tela.map((texto, i) => {
    if (texto.startsWith('btn:')) return h('span', { class: 'mock-btn', text: texto.slice(4) });
    const hl = destaque === i ? ' hl' : '';
    if (/[:→]/.test(texto)) return h('div', { class: 'mock-campo', text: texto.split(/[:→]/)[0].trim() }, h('div', { class: 'mock-caixa' + hl }, texto.replace(/^[^:→]+[:→]\s*/, ''), i === destaque ? h('span', { class: 'mock-cursor' }) : null));
    return h('div', { class: 'mock-campo', style: 'font-size:14px;color:#e7ebf5;font-weight:700', text: texto });
  });
  return h('div', { class: 'mock' },
    h('div', { class: 'mock-bar' }, h('i'), h('i'), h('i'), h('span', { class: 'mock-url', text: cena.url })),
    h('div', { class: 'mock-body' }, h('div', { class: 'mock-line', style: 'width:60%' }), linhas, h('div', { class: 'mock-line', style: 'width:35%;opacity:.5' })),
  );
}

function mostrarPasso(i) {
  const t = TUTORIAIS[tut.id];
  const p = t.passos[i];
  const stage = $('#tut-stage');
  stage.replaceChildren(
    h('div', { class: 'tut-texto' },
      h('div', { class: 'tut-num', text: String(i + 1) }),
      h('h4', { text: p.t }),
      h('p', { text: p.p }),
      p.dica ? h('div', { class: 'tut-dica', text: '' + p.dica }) : null,
      p.link ? h('button', { class: 'btn ghost small', text: 'Abrir site ', onclick: () => api.abrirLink(t.site) }) : null,
    ),
    h('div', { class: 'tut-visual' }, mockCena(p.cena, p.cena.destaque)),
  );
  $('#tut-contador').textContent = `Passo ${i + 1} de ${t.passos.length}`;
  $('#tut-bar').style.width = `${((i + 1) / t.passos.length) * 100}%`;
  $('#tut-ant').disabled = i === 0;
  $('#tut-prox').textContent = i === t.passos.length - 1 ? 'Recomeçar ↺' : 'Próximo →';
}

function avancarPasso(delta) {
  const n = TUTORIAIS[tut.id].passos.length;
  tut.idx = (tut.idx + delta + n) % n;
  mostrarPasso(tut.idx);
}

function tocar(sim) {
  tut.tocando = sim;
  $('#tut-play').textContent = sim ? 'Pausar' : 'Reproduzir';
  clearInterval(tut.timer);
  if (sim) tut.timer = setInterval(() => avancarPasso(1), 5000);
}

async function abrirTutorial(id, nomeFonte) {
  const t = TUTORIAIS[id];
  if (!t) return;
  tut.id = id;
  tut.idx = 0;
  $('#tut-fonte').textContent = nomeFonte;
  $('#tut-titulo').textContent = t.titulo;
  $('#modal-tutorial').hidden = false;

  const temVideo = await api.temVideoTutorial(id).catch(() => false);
  $('#tut-video').hidden = !temVideo;
  $('#tut-slides').hidden = temVideo;
  if (temVideo) {
    $('#tut-video').src = `tutoriais/${id}.mp4`;
    $('#tut-video').play().catch(() => {});
    clearInterval(tut.timer);
  } else {
    $('#tut-video').removeAttribute('src');
    mostrarPasso(0);
    tocar(true);
  }
}

function fecharTutorial() {
  clearInterval(tut.timer);
  const v = $('#tut-video');
  v.pause();
  v.removeAttribute('src');
  $('#modal-tutorial').hidden = true;
}

// ---------- RESPOSTAS POR EMAIL (Gmail) ----------

const EM_TIPOS = {
  entrevista: { rot: 'Entrevista / próxima etapa', ico: 'calendario' },
  confirmacao: { rot: 'Candidatura recebida', ico: 'carta' },
  recusa: { rot: 'Não seguiram', ico: 'x' },
  outro: { rot: 'Outro contato', ico: 'carta' },
};

const em = { cfg: null, cache: null, filtro: 'todos', adicionadas: new Set() };

async function carregarTelaEmails() {
  try {
    [em.cfg, em.cache] = await Promise.all([api.emailConfig(), api.emailCache()]);
  } catch (e) {
    toast(e.message, 'erro');
  }
  renderEmails();
}

function renderEmails() {
  const acoes = $('#em-acoes');
  const box = $('#em-conteudo');
  acoes.replaceChildren();
  box.replaceChildren();

  if (!em.cfg || !em.cfg.conectado) {
    box.append(cardConectarEmail());
    return;
  }

  acoes.append(
    h('button', { class: 'btn danger small', text: 'Desconectar Gmail', onclick: desconectarEmail }),
    h('button', { class: 'btn primary', id: 'em-atualizar', text: '↻ Atualizar respostas', onclick: atualizarEmails }),
  );

  const itens = (em.cache && em.cache.itens) || [];
  const ofertas = (em.cache && em.cache.ofertas) || [];
  const contagem = { entrevista: 0, confirmacao: 0, recusa: 0, outro: 0 };
  itens.forEach((i) => { contagem[i.tipo] = (contagem[i.tipo] || 0) + 1; });

  box.append(
    h('div', { class: 'em-aviso' },
      `Conta: ${em.cfg.email}. ${em.cache ? 'Última leitura: ' + new Date(em.cache.atualizadoEm).toLocaleString('pt-BR') + '.' : 'Ainda não li o email. Clique em Atualizar.'} ` +
      'Só guardo o começo de cada mensagem para mostrar aqui.'),
    h('div', { class: 'em-resumo' },
      ...['entrevista', 'confirmacao', 'recusa', 'outro'].map((t) =>
        h('div', { class: `em-chip ${t}` }, h('b', { text: String(contagem[t]) }), h('small', { text: EM_TIPOS[t].rot }))),
    ),
  );

  box.append(filtroEmail(ofertas.length));

  if (em.filtro !== 'vagas') {
    if (!itens.length) {
      box.append(h('div', { class: 'em-vazio', text: em.cache ? 'Nenhuma resposta às suas candidaturas nos últimos 60 dias.' : 'Clique em “Atualizar respostas” para buscar no seu Gmail.' }));
    }
    const ligados = itens.filter((i) => i.candidatura);
    const outros = itens.filter((i) => !i.candidatura);
    if (ligados.length) {
      box.append(h('div', { class: 'em-grupo-titulo', text: 'Ligadas às suas candidaturas' }), h('div', { class: 'em-lista' }, ...ligados.map(cardEmail)));
    }
    if (outros.length) {
      box.append(h('div', { class: 'em-grupo-titulo', text: 'Outras respostas de recrutamento' }), h('div', { class: 'em-lista' }, ...outros.map(cardEmail)));
    }
  }

  if (em.filtro !== 'respostas') {
    box.append(secaoVagas(ofertas));
  }
}

// filtro: tudo, só respostas às candidaturas, ou só vagas recebidas
function filtroEmail(totalVagas) {
  const opcoes = [
    ['todos', 'Tudo'],
    ['respostas', 'Respostas às candidaturas'],
    ['vagas', `Vagas recebidas (${totalVagas})`],
  ];
  return h('div', { class: 'em-filtro' }, ...opcoes.map(([valor, rot]) =>
    h('button', {
      class: `seg-btn ${em.filtro === valor ? 'on' : ''}`,
      text: rot,
      onclick: () => { em.filtro = valor; renderEmails(); },
    })));
}

function secaoVagas(ofertas) {
  if (!ofertas.length) {
    return h('div', { class: 'em-vazio', text: em.cache
      ? 'Nenhuma vaga recebida por email nos últimos 60 dias. Quando um site de emprego ou recrutador enviar uma vaga, ela aparece aqui.'
      : 'Clique em “Atualizar respostas” para procurar vagas nos seus emails.' });
  }
  return h('div', { class: 'em-vagas' },
    h('div', { class: 'em-grupo-titulo', text: `Vagas recebidas por email (${ofertas.length})` }),
    h('div', { class: 'em-lista' }, ...ofertas.map(cardOferta)),
  );
}

function cardOferta(o) {
  const adicionada = em.adicionadas.has(o.uid) || state.todas.some((v) => v.id === 'eml-' + o.uid);
  const dataTxt = o.data ? new Date(o.data).toLocaleDateString('pt-BR') : '';
  const acoes = [];
  if (adicionada) {
    acoes.push(h('button', { class: 'btn outline small', text: 'Ver na lista de vagas', onclick: () => {
      navegar('vagas');
      selecionar('eml-' + o.uid);
    } }));
  } else {
    acoes.push(h('button', { class: 'btn primary small', text: '+ Adicionar às vagas', onclick: () => adicionarOferta(o) }));
  }
  if (o.url) acoes.push(h('button', { class: 'btn ghost small', text: 'Abrir vaga ', onclick: () => api.abrirLink(o.url) }));
  acoes.push(h('button', { class: 'btn ghost small', text: 'Ver email ', onclick: () => api.abrirLink(`https://mail.google.com/mail/u/0/#search/${encodeURIComponent(o.titulo)}`) }));

  return h('div', { class: 'em-card vaga-email' },
    h('div', {},
      h('span', { class: 'em-badge vaga', text: 'Vaga por email' }),
      o.empresa ? h('div', { class: 'em-cand', text: o.empresa }) : null,
    ),
    h('div', { class: 'em-data', text: dataTxt, style: 'text-align:right' }),
    h('div', { class: 'em-assunto', text: o.titulo }),
    h('div', { class: 'em-de', text: `${o.local}${o.remoto ? ' · home office' : ''} · de ${o.de}` }),
    h('div', { class: 'em-trecho', text: o.trecho }),
    h('div', { class: 'em-acoes' }, ...acoes),
  );
}

async function adicionarOferta(o) {
  try {
    const r = await api.emailAdicionarVaga(o.uid);
    em.adicionadas.add(o.uid);
    await recarregarLista();
    toast(r.apareceNaLista
      ? 'Vaga adicionada à lista, com a compatibilidade calculada.'
      : 'Vaga adicionada. A descrição não cita estágio nem júnior, então ela não aparece com o filtro de nível.',
      r.apareceNaLista ? 'ok' : 'aviso');
    renderEmails();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

function cardConectarEmail() {
  const campoEmail = h('input', { id: 'em-email', type: 'email', placeholder: 'seu-email@gmail.com', autocomplete: 'off', value: (em.cfg && em.cfg.email) || '' });
  const campoSenha = h('input', { id: 'em-senha', type: 'password', placeholder: 'xxxx xxxx xxxx xxxx', autocomplete: 'off', spellcheck: 'false' });
  return h('div', { class: 'em-setup' },
    h('div', { class: 'card' },
      h('div', { class: 'card-title' }, h('span', { class: 'dot cyan' }), 'Como conectar seu Gmail'),
      h('ol', { class: 'em-passos' },
        h('li', {}, h('span', { class: 'n', text: '1' }), h('div', {}, 'Ative a verificação em duas etapas na sua conta Google.', h('small', { text: 'Em myaccount.google.com → Segurança.' }))),
        h('li', {}, h('span', { class: 'n', text: '2' }), h('div', {}, 'Crie uma senha de app.', h('small', { text: 'Dê o nome “VagaTI”. É uma senha de 16 letras só para o app, não é a sua senha do Gmail.' }),
          h('button', { class: 'btn outline small', style: 'margin-top:8px', text: 'Abrir senhas de app ', onclick: () => api.abrirLink('https://myaccount.google.com/apppasswords') }))),
        h('li', {}, h('span', { class: 'n', text: '3' }), h('div', {}, 'Cole o email e a senha de app ao lado e clique em Conectar.', h('small', { text: 'A senha fica guardada criptografada no seu Windows.' }))),
      ),
    ),
    h('div', { class: 'card' },
      h('div', { class: 'card-title' }, h('span', { class: 'dot violet' }), 'Conectar'),
      h('label', {}, 'Email do Gmail', campoEmail),
      h('label', {}, 'Senha de app (16 letras)', campoSenha),
      h('div', { class: 'actions-end' },
        h('button', { class: 'btn primary', text: 'Conectar e testar', onclick: () => salvarEmail(campoEmail.value, campoSenha.value) }),
      ),
    ),
  );
}

async function desconectarEmail() {
  if (!window.confirm('Desconectar o Gmail? A senha de app e as respostas guardadas saem do app.')) return;
  try {
    await api.emailDesconectar();
    em.cfg = { email: '', conectado: false };
    em.cache = null;
    toast('Gmail desconectado.', 'ok');
    renderEmails();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function salvarEmail(endereco, senha) {
  try {
    em.cfg = await api.emailSalvar({ email: endereco, senha });
    toast('Gmail conectado. Clique em Atualizar para ver as respostas.', 'ok');
    renderEmails();
  } catch (e) {
    toast(e.message, 'erro');
  }
}

async function atualizarEmails() {
  const btn = $('#em-atualizar');
  if (btn) { btn.disabled = true; btn.textContent = 'Lendo o Gmail…'; }
  try {
    em.cache = await api.emailBuscar();
    const n = em.cache.itens.length;
    toast(n ? `${n} resposta(s) de recrutamento encontrada(s).` : 'Nenhuma resposta nova de recrutamento.', n ? 'ok' : 'info');
  } catch (e) {
    toast(e.message, 'erro');
  } finally {
    renderEmails();
  }
}

function cardEmail(i) {
  const t = EM_TIPOS[i.tipo] || EM_TIPOS.outro;
  const dataTxt = i.data ? new Date(i.data).toLocaleDateString('pt-BR') : '';
  const acoes = [
    h('button', { class: 'btn ghost small', text: 'Abrir no Gmail ', onclick: () => api.abrirLink(`https://mail.google.com/mail/u/0/#search/${encodeURIComponent(i.assunto)}`) }),
  ];
  if (i.candidatura && i.tipo === 'entrevista') {
    acoes.unshift(h('button', {
      class: 'btn outline small',
      text: 'Marcar entrevista na candidatura',
      onclick: () => marcarEntrevista(i.candidatura.vagaId),
    }));
  }
  return h('div', { class: `em-card ${i.candidatura ? 'ligado' : ''}` },
    h('div', {},
      h('span', { class: `em-badge ${i.tipo}` }, h('span', { class: 'em-badge-ico', 'data-icon': t.ico }), t.rot),
      i.candidatura ? h('div', { class: 'em-cand', text: `${i.candidatura.titulo} · ${i.candidatura.empresa}` }) : null,
    ),
    h('div', { class: 'em-data', text: dataTxt, style: 'text-align:right' }),
    h('div', { class: 'em-assunto', text: i.assunto }),
    h('div', { class: 'em-de', text: `De: ${i.de}` }),
    h('div', { class: 'em-trecho', text: i.trecho }),
    h('div', { class: 'em-acoes' }, ...acoes),
  );
}

async function marcarEntrevista(vagaId) {
  try {
    state.applications = await api.mudarStatus(vagaId, 'entrevista');
    renderMini();
    renderCandidaturas();
    toast('Candidatura marcada como entrevista.', 'ok');
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// ---------- TELA DE BOAS-VINDAS ----------

const wel = { i: 0 };

// vai para uma das telas da apresentação (0 a 3)
function irBoasVindas(n) {
  const telas = $$('#welcome .wel-slide');
  wel.i = Math.max(0, Math.min(telas.length - 1, n));
  telas.forEach((t, k) => t.classList.toggle('on', k === wel.i));
  $$('#wel-dots i').forEach((d, k) => d.classList.toggle('on', k === wel.i));
  $('#wel-anterior').disabled = wel.i === 0;
  const ultima = wel.i === telas.length - 1;
  $('#wel-proximo').hidden = ultima;
  $('#wel-comecar').hidden = !ultima;
}

function abrirBoasVindas() {
  const pontos = $('#wel-dots');
  if (!pontos.children.length) {
    $$('#welcome .wel-slide').forEach((_, k) => pontos.append(h('i', { title: `Tela ${k + 1}`, onclick: () => irBoasVindas(k) })));
  }
  $('#wel-mostrar').checked = state.settings.mostrarBoasVindas !== false;
  $('#welcome').hidden = false;
  irBoasVindas(0);
  setTimeout(() => $('#wel-proximo').focus(), 60);
}

async function fecharBoasVindas() {
  const mostrar = $('#wel-mostrar').checked;
  $('#welcome').hidden = true;
  state.settings.mostrarBoasVindas = mostrar;
  try {
    await api.mostrarBoasVindas(mostrar);
  } catch (e) {
    toast(e.message, 'erro');
  }
}

// ---------- INÍCIO ----------

function bindEventos() {
  $$('.nav-item[data-view]').forEach((b) => b.addEventListener('click', () => navegar(b.dataset.view)));
  $('#nav-apresentacao').addEventListener('click', abrirBoasVindas);
  $('#mercado-ir-estudos').addEventListener('click', () => navegar('estudos'));
  $('#estudos-atualizar').addEventListener('click', renderEstudos);
  $('#meta-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const campo = $('#meta-nome');
    try {
      await api.estudoMeta('add', campo.value);
      campo.value = '';
      await renderEstudos();
      toast('Meta adicionada.', 'ok');
    } catch (err) {
      toast(err.message, 'erro');
    }
  });

  $('#btn-buscar').addEventListener('click', () => buscarVagas(false));
  $('#inicio-ver-vagas').addEventListener('click', () => navegar('vagas'));
  $('#btn-atualizar').addEventListener('click', () => buscarVagas(true));
  $('#btn-busca-google').addEventListener('click', () => buscarFora('google'));
  $('#btn-busca-linkedin').addEventListener('click', () => buscarFora('linkedin'));
  $('#btn-colar-vaga').addEventListener('click', abrirColar);
  $('#cl-salvar').addEventListener('click', salvarColar);
  $('#cl-cancelar').addEventListener('click', () => { $('#modal-colar').hidden = true; });
  $('#cl-fechar').addEventListener('click', () => { $('#modal-colar').hidden = true; });

  $('#filtro-nivel').addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    const set = new Set(state.nivelVisivel);
    set.has(b.dataset.nivel) ? set.delete(b.dataset.nivel) : set.add(b.dataset.nivel);
    if (!set.size) return toast('Mantenha pelo menos um nível selecionado.', 'aviso');
    state.nivelVisivel = [...set];
    state.selecionada = null;
    renderLista();
  });

  $('#filtro-faixa').addEventListener('click', (e) => {
    const c = e.target.closest('.stat');
    if (!c) return;
    state.faixa = c.dataset.faixa;
    renderLista();
  });

  $('#btn-cv').addEventListener('click', importarCurriculo);
  $('#dropzone').addEventListener('click', (e) => { if (e.target.id !== 'btn-cv') importarCurriculo(); });
  $('#btn-add-skill').addEventListener('click', adicionarSkill);
  $('#input-skill').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarSkill(); } });
  $('#form-perfil').addEventListener('submit', salvarPerfil);

  $('#btn-salvar-cfg').addEventListener('click', salvarConfig);
  // colar uma chave ou ligar/desligar uma fonte já salva (não depende do botão de salvar)
  $('#lista-fontes').addEventListener('change', (e) => {
    if (e.target.matches('input[data-chave], input[data-fonte]')) salvarConfig();
  });
  $('#btn-salvar-alertas').addEventListener('click', salvarAlertas);
  $('#btn-testar-alertas').addEventListener('click', testarAlertas);

  $('#pr-fechar').addEventListener('click', () => { $('#modal-preparo').hidden = true; });
  $('#pr-ok').addEventListener('click', () => { $('#modal-preparo').hidden = true; });
  $('#pr-copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#pr-carta').value);
      toast('Carta copiada.', 'ok');
    } catch {
      toast('Não consegui copiar. Selecione o texto e copie manualmente.', 'erro');
    }
  });
  $('#pr-salvar').addEventListener('click', async () => {
    try {
      const caminho = await api.salvarTexto(prep.titulo, $('#pr-carta').value);
      if (caminho) toast('Carta salva.', 'ok');
    } catch (e) {
      toast(e.message, 'erro');
    }
  });
  $$('#view-config .cfg-tab').forEach((b) => b.addEventListener('click', () => mostrarSecCfg(b.dataset.sec, '#view-config')));
  $$('#view-perfil .cfg-tab').forEach((b) => b.addEventListener('click', () => mostrarSecCfg(b.dataset.sec, '#view-perfil')));

  $('#fa-fechar').addEventListener('click', () => { $('#modal-falta').hidden = true; });
  $('#fa-ok').addEventListener('click', () => { $('#modal-falta').hidden = true; });
  $('#fa-responder').addEventListener('click', () => {
    $('#modal-falta').hidden = true;
    adaptar(falta.id);
  });

  $('#btn-pdf-geral').addEventListener('click', gerarPdfGeral);

  $('#wel-comecar').addEventListener('click', fecharBoasVindas);
  $('#btn-ver-boas-vindas').addEventListener('click', abrirBoasVindas);
  $('#wel-proximo').addEventListener('click', () => irBoasVindas(wel.i + 1));
  $('#wel-anterior').addEventListener('click', () => irBoasVindas(wel.i - 1));
  document.addEventListener('keydown', (e) => {
    if ($('#welcome').hidden) return;
    if (e.key === 'Escape') fecharBoasVindas();
    if (e.key === 'ArrowRight') irBoasVindas(wel.i + 1);
    if (e.key === 'ArrowLeft') irBoasVindas(wel.i - 1);
  });

  $('#ad-fechar').addEventListener('click', fecharAdaptar);
  $('#ad-ok').addEventListener('click', fecharAdaptar);
  $('#ad-gerar').addEventListener('click', gerarAdaptado);
  $('#ad-abrir').addEventListener('click', () => adapt.ultimoPdf && api.abrirArquivo(adapt.ultimoPdf));

  $('#tut-fechar').addEventListener('click', fecharTutorial);
  $('#tut-ok').addEventListener('click', fecharTutorial);
  $('#tut-ant').addEventListener('click', () => { avancarPasso(-1); });
  $('#tut-prox').addEventListener('click', () => avancarPasso(1));
  $('#tut-play').addEventListener('click', () => tocar(!tut.tocando));


  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (a) { e.preventDefault(); api.abrirLink(a.dataset.link); }
  });
}

// ---------- INÍCIO: resumo do seu momento ----------

const STATUS_ATIVO = ['aguardando', 'enviada', 'verificar', 'em_analise', 'entrevista'];
const ORDEM_FUNIL = ['aguardando', 'enviada', 'em_analise', 'entrevista', 'recusada'];
const ICO_LEMBRETE = { entrevista: 'calendario', prazo: 'calendario', followup: 'carta' };
const pctTxt = (x) => `${Number(x).toFixed(1).replace('.', ',')}%`;

function kpi(ico, valor, rotulo, dica) {
  return h('div', { class: 'kpi' },
    h('span', { class: 'kpi-ico', 'data-icon': ico }),
    h('b', { text: String(valor) }),
    h('small', { text: rotulo }),
    h('em', { text: dica, title: dica }),
  );
}

async function renderInicio() {
  const p = state.profile;
  const primeiro = (p.nome || '').trim().split(/\s+/)[0] || '';
  const nome = primeiro ? primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase() : '';
  $('#inicio-titulo').textContent = nome ? `Olá, ${nome}` : 'Seu painel';

  let vagas = [];
  let lembretes = [];
  let emails = null;
  try { vagas = await api.listarVagas(state.niveis); } catch { vagas = []; }
  try { lembretes = await api.lembretes(); } catch { lembretes = []; }
  try { emails = await api.emailCache(); } catch { emails = null; }

  const bons = vagas.filter((v) => v.compatibilidade >= 70);
  const melhores = vagas.slice().sort((a, b) => b.compatibilidade - a.compatibilidade);
  const ativas = state.applications.filter((a) => STATUS_ATIVO.includes(a.status));
  const entrevistas = state.applications.filter((a) => a.status === 'entrevista').length;
  const respostas = (emails && emails.itens) || [];
  const convites = respostas.filter((r) => r.tipo === 'entrevista').length;

  $('#inicio-sub').textContent = vagas.length
    ? `${vagas.length} vagas de estágio e júnior para o seu perfil, sendo ${bons.length} com 70% ou mais de compatibilidade.`
    : 'Ainda sem vagas carregadas. Clique em “Buscar vagas” na aba Vagas.';

  $('#inicio-kpis').replaceChildren(
    kpi('alvo', vagas.length, 'Vagas para você', bons.length ? `${bons.length} com 70% ou mais` : 'Nenhuma com 70% ainda'),
    kpi('candidaturas', ativas.length, 'Candidaturas em andamento', entrevistas ? `${entrevistas} em entrevista` : 'Nenhuma entrevista ainda'),
    kpi('mensagem', respostas.length, 'Respostas por email', convites ? `${convites} convite(s) de entrevista` : (emails ? 'Nenhum convite de entrevista' : 'Clique em Atualizar em Respostas')),
    kpi('estrela', melhores[0] ? pctTxt(melhores[0].compatibilidade) : '—', 'Melhor encaixe', melhores[0] ? melhores[0].titulo : 'Anexe seu currículo'),
  );

  // próximos passos: prazos, entrevistas e follow-ups, mais o que falta fazer
  const passos = lembretes.slice(0, 5).map((l) => h('div', {
    class: `lem-item ${l.prioridade === 0 ? 'vencido' : l.prioridade === 1 ? 'alta' : ''}`,
  }, h('span', { class: 'lem-ico', 'data-icon': ICO_LEMBRETE[l.tipo] || 'info' }), h('span', { text: l.texto })));
  if (!p.cvTexto) {
    passos.unshift(h('div', { class: 'inicio-acao' },
      h('span', { text: 'Anexe seu currículo para ver a compatibilidade de cada vaga.' }),
      h('button', { class: 'btn outline small', text: 'Anexar currículo', onclick: () => navegar('perfil') })));
  }
  $('#inicio-proximos').replaceChildren(
    h('h3', { text: 'Próximos passos' }),
    ...(passos.length ? passos : [h('p', { class: 'muted small-txt', text: 'Nada urgente agora. Prazos, entrevistas e follow-ups aparecem aqui.' })]),
  );

  // as melhores vagas: clique abre direto a vaga
  $('#inicio-melhores').replaceChildren(
    h('h3', { text: 'Melhores encaixes agora' }),
    ...(melhores.length
      ? melhores.slice(0, 5).map((v) => h('button', {
        class: 'inicio-vaga',
        onclick: () => { navegar('vagas'); selecionar(v.id); },
      },
        h('div', { class: 'iv-txt' },
          h('b', { text: v.titulo }),
          h('small', { class: 'muted', text: `${v.empresa || 'Empresa não informada'} · ${v.faixaTxt}` })),
        h('span', { class: 'iv-pct', text: pctTxt(v.compatibilidade) }),
      ))
      : [h('p', { class: 'muted small-txt', text: 'Sem vagas ainda.' })]),
  );

  // funil: quantas candidaturas estão em cada etapa
  const total = state.applications.length;
  $('#inicio-funil').replaceChildren(
    h('h3', { text: 'Suas candidaturas' }),
    total
      ? h('div', { class: 'funil' }, ...ORDEM_FUNIL.map((s) => {
        const n = state.applications.filter((a) => a.status === s).length;
        return h('div', { class: 'funil-linha' },
          h('span', { text: STATUS[s] }),
          h('div', { class: 'funil-barra' }, h('i', { style: `width:${(n / total) * 100}%` })),
          h('b', { text: String(n) }));
      }))
      : h('p', { class: 'muted small-txt', text: 'Você ainda não se candidatou. Abra uma vaga e use “Inscrição manual”.' }),
    h('button', { class: 'btn ghost small', text: 'Ver candidaturas', onclick: () => navegar('candidaturas') }),
  );
}

async function init() {
  // o documento não pode sair do lugar: um campo focado fora da área visível empurrava a tela inteira
  document.addEventListener('scroll', (e) => {
    if (e.target !== document) return;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, true);

  const sel = $('#form-perfil select[name="estado"]');
  for (const [sigla, nome] of Object.entries(UFS)) sel.append(h('option', { value: sigla, text: `${sigla} · ${nome}` }));

  bindEventos();

  const d = await api.init();
  state.profile = d.profile;
  state.settings = d.settings;
  state.fontes = d.fontes;
  if (d.settings.mostrarBoasVindas !== false) abrirBoasVindas();
  state.applications = d.applications;
  state.answers = d.answers;
  renderMini();
  renderPerfil();
  renderConfig();

  if (d.temVagas) {
    state.todas = await api.listarVagas(state.niveis);
    renderLista();
  } else {
    renderLista();
  }
  renderInicio();
  if (!d.profile.cvTexto) navegar('perfil');
}

init().catch((e) => toast('Erro ao iniciar: ' + e.message, 'erro'));
