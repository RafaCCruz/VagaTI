// Processo principal do VagaTI (Electron)

const { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, Notification, nativeImage, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');

const store = require('./lib/store');
const cv = require('./lib/cv');
const jobs = require('./lib/jobs');
const fontes = require('./lib/fontes');
const matcher = require('./lib/matcher');
const { norm } = require('./lib/text');
const { extractSkills } = require('./lib/skills');
const { topTerms } = require('./lib/text');
const tailor = require('./lib/tailor');
const { montarHtml } = tailor;
const { avaliarCurriculo } = require('./lib/nota-cv');
const agenda = require('./lib/agenda');
const preparo = require('./lib/preparo');
const alertasLib = require('./lib/alertas');
const manual = require('./lib/manual');
const mercado = require('./lib/mercado');
const { urlSegura, dentroDaPasta } = require('./lib/seguranca');

// tela de boas-vindas ao abrir o app (ligada por padrão)
ipcMain.handle('app:mostrarBoasVindas', (_e, valor) => {
  dados().settings.mostrarBoasVindas = !!valor;
  salvar();
  return dados().settings.mostrarBoasVindas !== false;
});



const instanciaUnica = app.requestSingleInstanceLock();
if (!instanciaUnica) app.quit();

let win = null;
let bandeja = null;
let saindo = false;
let timerAlertas = null;
let timerPrimeiraBusca = null;
let buscandoAlertas = false;
const SEIS_HORAS = 6 * 60 * 60 * 1000;
const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const QUARENTA_E_CINCO_DIAS = 45 * 24 * 60 * 60 * 1000;
// status que significam "já me candidatei": a vaga sai da busca
const STATUS_CANDIDATADO = ['enviada', 'em_analise', 'entrevista', 'recusada'];

const dirDados = () => app.getPath('userData');
const caminhoDados = (...p) => path.join(dirDados(), ...p);
const dados = () => store.get();
const salvar = () => store.save();

function criarJanela() {
  win = new BrowserWindow({
    width: 1420,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    title: 'VagaTI · Vagas de TI',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    backgroundColor: '#0b0f1c',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // a interface nunca abre janelas nem navega para fora: links vão para o navegador do sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    const ok = urlSegura(url);
    if (ok) shell.openExternal(ok);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.on('close', (e) => {
    if (!saindo && alertasAtivos()) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  if (!instanciaUnica) return; // segunda instância: não mexe nos dados
  // chaves de API ficam criptografadas pelo Windows (quando disponível)
  const cifra = safeStorage.isEncryptionAvailable()
    ? {
      encode: (t) => safeStorage.encryptString(t).toString('base64'),
      decode: (t) => safeStorage.decryptString(Buffer.from(t, 'base64')),
    }
    : null;
  store.init(dirDados(), cifra);
  app.setAppUserModelId('com.vagati.app');
  // tira da lista guardada as vagas antigas que não são de estágio ou júnior (sem sênior)
  dados().jobs = dados().jobs.filter(relevante);
  salvar();
  criarJanela();
  reagendarAlertas();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on('window-all-closed', () => {
  if (!alertasAtivos()) app.quit();
});

app.on('before-quit', () => { saindo = true; });

// ---------- helpers ----------

function acharVaga(id) {
  const v = dados().jobs.find((j) => j.id === id);
  if (!v) throw new Error('Vaga não encontrada. Faça uma nova busca.');
  return v;
}

function resumo(v, perfil) {
  const lv = matcher.niveis(v);
  const sc = matcher.pontuar(v, perfil);
  const faixa = matcher.faixa(v, perfil);
  return {
    id: v.id,
    titulo: v.titulo,
    empresa: v.empresa,
    local: v.local,
    fonte: v.fonte,
    remoto: !!v.remoto,
    url: v.url,
    data: v.data,
    salario: v.salario,
    tags: v.tags || [],
    descricaoParcial: !!v.descricaoParcial,
    completa: !!v.completa,
    niveisTxt: matcher.rotulosNivel(lv),
    faixa,
    faixaTxt: matcher.ROTULO_FAIXA[faixa],
    compatibilidade: sc.pct,
    poucaInfo: !!sc.poucaInfo,
    batidas: sc.batidas,
    faltam: sc.faltam,
    adaptado: !!(dados().tailored[v.id] && fs.existsSync(dados().tailored[v.id])),
    status: candidaturaDe(v.id)?.status || null,
  };
}

function candidaturaDe(id) {
  return dados().applications.find((a) => a.vagaId === id) || null;
}

function listar(niveis) {
  const d = dados();
  const limite = Date.now() - QUARENTA_E_CINCO_DIAS;
  const quer = {
    estagio: (niveis || []).includes('estagio'),
    junior: (niveis || []).includes('junior'),
  };
  return d.jobs
    // vagas que você colou entram sempre, sem limite de data
    .filter((j) => j.fonte === 'Manual' || j.fonte === 'Email' || (j.coletadaEm || 0) >= limite)
    // vagas já candidatadas (marcadas no histórico) saem da busca
    .filter((j) => {
      const c = candidaturaDe(j.id);
      return !(c && STATUS_CANDIDATADO.includes(c.status));
    })
    .filter((j) => {
      if (j.fonte === 'Manual' || j.fonte === 'Email') return true; // o que você escolheu não passa pelo filtro de nível
      const lv = matcher.niveis(j);
      if (lv.senior) return false;
      return (quer.estagio && lv.estagio) || (quer.junior && lv.junior);
    })
    .map((j) => resumo(j, d.profile))
    .sort((a, b) =>
      matcher.ORDEM_FAIXA[a.faixa] - matcher.ORDEM_FAIXA[b.faixa] ||
      b.compatibilidade - a.compatibilidade);
}

async function emCache(chave, forcar, buscar) {
  const d = dados();
  const c = d.cache[chave];
  if (!forcar && c && Date.now() - c.em < SEIS_HORAS) return c.itens;
  const itens = await buscar();
  d.cache[chave] = { em: Date.now(), itens };
  // descarta buscas antigas (termos que você já mudou) para o arquivo não crescer sem limite
  for (const k of Object.keys(d.cache)) {
    if (Date.now() - (d.cache[k].em || 0) > SETE_DIAS) delete d.cache[k];
  }
  return itens;
}

// mesma vaga publicada em duas fontes = mesmo título + empresa
const chaveVaga = (v) => norm(`${v.titulo}|${v.empresa}`).replace(/\s+/g, ' ').trim();

// só guardamos vaga de estágio ou júnior (sem sênior); as que você escolheu ficam sempre
function relevante(j) {
  if (j.fonte === 'Manual' || j.fonte === 'Email') return true;
  const lv = matcher.niveis(j);
  return !lv.senior && (lv.estagio || lv.junior);
}

function mesclarVagas(novas) {
  const d = dados();
  const mapa = new Map(d.jobs.filter(relevante).map((j) => [j.id, j]));
  const porChave = new Map([...mapa.values()].map((j) => [chaveVaga(j), j.id]));
  for (const n of novas.filter(relevante)) {
    const antiga = mapa.get(n.id);
    if (antiga) {
      if (antiga.completa && !n.completa) {
        n.descricao = antiga.descricao;
        n.completa = true;
        n.descricaoParcial = false;
      }
      Object.assign(antiga, n);
    } else {
      const k = chaveVaga(n);
      if (porChave.has(k) && porChave.get(k) !== n.id) continue; // duplicada de outra fonte
      porChave.set(k, n.id);
      mapa.set(n.id, { ...n, criadoEm: Date.now() });
    }
  }
  // vagas coladas pelo usuário nunca são cortadas pelo limite
  const ordenadas = [...mapa.values()].sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
  d.jobs = [
    ...ordenadas.filter((j) => j.fonte === 'Manual'),
    ...ordenadas.filter((j) => j.fonte !== 'Manual').slice(0, 600),
  ];
}

function registrarCandidatura(vaga, modo, status, mensagem) {
  const d = dados();
  const existente = d.applications.find((a) => a.vagaId === vaga.id);
  const reg = {
    vagaId: vaga.id,
    titulo: vaga.titulo,
    empresa: vaga.empresa,
    url: vaga.url,
    modo,
    status,
    mensagem: mensagem || '',
    atualizadoEm: new Date().toISOString(),
  };
  if (existente) Object.assign(existente, reg);
  else d.applications.unshift(reg);
  salvar();
}

function linhas(texto, max = 15) {
  return String(texto || '')
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
}

async function imprimirPdf(html) {
  const janela = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  try {
    await janela.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(html, 'utf8').toString('base64'));
    return await janela.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
  } finally {
    janela.destroy();
  }
}

// número de páginas de um PDF (conta os objetos /Type /Page, sem /Pages)
const contarPaginas = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length;

const nomeSeguro = (s) => String(s || 'vaga').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60);

// ---------- IPC: estado e perfil ----------

ipcMain.handle('app:init', () => {
  const d = dados();
  return {
    profile: d.profile,
    settings: d.settings,
    fontes: fontes.FONTES.map(({ id, nome, tipo, descricao, precisaChave, campos, tutorial }) => ({
      id, nome, tipo, descricao, precisaChave, campos: campos || [], tutorial: tutorial || null,
    })),
    applications: d.applications,
    answers: Object.entries(d.answers).map(([k, v]) => ({ chave: k, ...v })),
    temVagas: d.jobs.length > 0,
  };
});

ipcMain.handle('profile:save', (_e, dadosForm) => {
  const p = dados().profile;
  for (const c of ['nome', 'email', 'telefone', 'cidade', 'estado', 'linkedin', 'github', 'portfolio', 'pretensao']) {
    if (typeof dadosForm[c] === 'string') p[c] = dadosForm[c].trim();
  }
  if (typeof dadosForm.aceitaPresencial === 'boolean') p.aceitaPresencial = dadosForm.aceitaPresencial;
  if (typeof dadosForm.aceitaHomeOffice === 'boolean') p.aceitaHomeOffice = dadosForm.aceitaHomeOffice;
  salvar();
  return p;
});

ipcMain.handle('profile:skills', (_e, lista) => {
  const p = dados().profile;
  p.skills = [...new Set((lista || []).map((s) => String(s).trim()).filter(Boolean))].slice(0, 60);
  salvar();
  return p;
});

ipcMain.handle('cv:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Escolha seu currículo',
    properties: ['openFile'],
    filters: [{ name: 'Currículo', extensions: ['pdf', 'docx', 'txt', 'md'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;

  const origem = r.filePaths[0];
  const destino = caminhoDados('curriculos', `${Date.now()}-${path.basename(origem).replace(/[^\w.\- ]/g, '_')}`);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origem, destino);

  const texto = await cv.extractText(destino);
  if (!texto || texto.trim().length < 30) {
    throw new Error('Não consegui ler texto deste arquivo. Se for PDF escaneado (imagem), envie em DOCX ou TXT.');
  }

  const d = dados();
  const p = d.profile;
  const c = cv.contacts(texto);
  if (!p.email && c.email) p.email = c.email;
  if (!p.telefone && c.telefone) p.telefone = c.telefone;
  if (!p.linkedin && c.linkedin) p.linkedin = c.linkedin;
  if (!p.github && c.github) p.github = c.github;
  if (!p.nome) p.nome = cv.guessName(texto) || '';

  p.cvNome = path.basename(origem);
  p.cvArquivo = destino;
  p.cvTexto = texto;
  p.skills = extractSkills(texto);
  p.termos = topTerms(texto, 80);
  salvar();
  return p;
});

ipcMain.handle('answers:delete', (_e, chave) => {
  delete dados().answers[chave];
  salvar();
  return true;
});

ipcMain.handle('settings:save', (_e, s) => {
  const st = dados().settings;
  if (s.fontesAtivas && typeof s.fontesAtivas === 'object') {
    st.fontesAtivas = { ...st.fontesAtivas, ...s.fontesAtivas };
  }
  if (s.chaves && typeof s.chaves === 'object') {
    for (const k of Object.keys(st.chaves)) {
      if (typeof s.chaves[k] === 'string') st.chaves[k] = s.chaves[k].trim();
    }
  }
  st.termosPt = linhas(s.termosPt, 12);
  st.termosEn = linhas(s.termosEn, 12);
  st.empresas = linhas(s.empresas, 60);
  salvar();
  return st;
});

// vídeo do tutorial: se existir src/tutoriais/<id>.mp4, a interface toca o vídeo
ipcMain.handle('tutorial:video', (_e, id) => {
  if (!/^[a-z0-9-]+$/.test(id)) return false;
  return fs.existsSync(path.join(__dirname, 'src', 'tutoriais', `${id}.mp4`));
});

// ---------- IPC: vagas ----------

// "plataforma: slug" -> { plataforma, slug } (só linhas válidas)
function parseEmpresas(lista) {
  return (lista || []).map((linha) => {
    const m = String(linha).match(/^\s*(greenhouse|ashby|lever)\s*:\s*([a-z0-9_-]+)\s*$/i);
    return m ? { plataforma: m[1].toLowerCase(), slug: m[2].toLowerCase() } : null;
  }).filter(Boolean);
}

function contextoFontes(st) {
  return {
    termos: st.termosPt || [],
    termosEn: st.termosEn || [],
    empresas: parseEmpresas(st.empresas),
    chaves: st.chaves || {},
  };
}

async function buscarVagasTodas(forcar = false, niveis = []) {
  const st = dados().settings;
  const ctx = contextoFontes(st);
  const ativas = fontes.FONTES.filter((f) => st.fontesAtivas[f.id] !== false);
  const avisos = [];
  const semChave = [];

  const resultados = await Promise.allSettled(ativas.map(async (f) => {
    if (f.precisaChave && !f.temChave(st.chaves)) {
      semChave.push(f.nome);
      return;
    }
    const chave = [f.id, ...ctx.termos, '|', ...ctx.termosEn, '|', ...ctx.empresas.map((e) => e.slug)].join(' ');
    const itens = await emCache(chave, forcar, () => f.buscar(ctx));
    mesclarVagas(itens);
  }));

  resultados.forEach((r, i) => {
    if (r.status === 'rejected') {
      const msg = /HTTP (401|403)/.test(r.reason.message)
        ? 'chave inválida ou sem permissão'
        : r.reason.message;
      avisos.push(`${ativas[i].nome}: ${msg}`);
    }
  });
  if (semChave.length) {
    avisos.push(`Fontes que precisam de chave gratuita (Configurações): ${semChave.join(', ')}.`);
  }

  salvar();
  return { avisos, lista: listar(niveis) };
}

ipcMain.handle('jobs:search', (_e, { forcar = false, niveis = [] } = {}) => buscarVagasTodas(forcar, niveis));

ipcMain.handle('jobs:list', (_e, niveis) => listar(niveis));

ipcMain.handle('jobs:detail', async (_e, id) => {
  const d = dados();
  const v = acharVaga(id);
  let aviso = '';
  if (!v.completa && v.descricaoParcial && urlSegura(v.url)) {
    try {
      v.descricao = await jobs.buscarDescricaoCompleta(v.url);
      v.completa = true;
      v.descricaoParcial = false;
      salvar();
    } catch {
      aviso = 'Não consegui carregar a descrição completa automaticamente. Use “Ver no site” para ler tudo.';
    }
  }
  return {
    ...resumo(v, d.profile),
    secoes: jobs.parseSections(v.descricao),
    descricaoTexto: v.descricao || '',
    caminhoAdaptado: d.tailored[id] && fs.existsSync(d.tailored[id]) ? d.tailored[id] : '',
    aviso,
  };
});

ipcMain.handle('jobs:tailor', async (_e, id) => {
  const d = dados();
  const v = acharVaga(id);
  if (!d.profile.cvTexto) throw new Error('Importe seu currículo primeiro.');
  const sc = matcher.pontuar(v, d.profile);
  // tenta o normal e, se passar de uma página, reduz a fonte e as margens até caber
  let pdf = null;
  let paginas = 0;
  for (let nivel = 0; nivel <= 2; nivel++) {
    const html = montarHtml({ perfil: d.profile, vaga: v, batidas: sc.batidas, compacto: nivel });
    pdf = await imprimirPdf(html);
    paginas = contarPaginas(pdf);
    if (paginas <= 1) break;
  }
  const saida = caminhoDados('curriculos-adaptados', `${nomeSeguro(v.empresa)}-${nomeSeguro(v.titulo)}-${nomeSeguro(v.id)}.pdf`);
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, pdf);
  d.tailored[id] = saida;
  d.tailoredInfo = d.tailoredInfo || {};
  d.tailoredInfo[id] = { paginas, geradoEm: new Date().toISOString() };
  salvar();
  return saida;
});

// ---------- adaptação do currículo ----------

function analiseCurriculo(id) {
  const d = dados();
  const v = acharVaga(id);
  const p = d.profile;
  const sc = matcher.pontuar(v, p);
  const naoTenho = p.naoTenho || [];
  const minhas = new Set(p.skills || []);
  return {
    id,
    titulo: v.titulo,
    empresa: v.empresa,
    nivel: matcher.rotulosNivel(matcher.niveis(v)),
    pct: sc.pct,
    cobertura: sc.cobertura,
    nivelOk: sc.nivelOk,
    batidas: sc.batidas,
    // todas as competências exigidas, com o status de cada uma
    exigidas: sc.exigidas.map((s) => ({
      nome: s,
      status: minhas.has(s) ? 'tem' : naoTenho.includes(s) ? 'nao' : 'pendente',
      desejavel: sc.desejaveis.includes(s),
    })),
    pendencias: sc.faltam.filter((s) => !naoTenho.includes(s)),
    naoTenho: sc.faltam.filter((s) => naoTenho.includes(s)),
    checklist: tailor.checklist({
      perfil: p,
      vaga: { ...v, batidas: sc.batidas },
      paginas: (d.tailoredInfo && d.tailoredInfo[id] && d.tailoredInfo[id].paginas) || 0,
    }),
    temCurriculo: !!p.cvTexto,
    adaptado: !!(d.tailored[id] && fs.existsSync(d.tailored[id])),
  };
}

ipcMain.handle('cv:analise', (_e, id) => analiseCurriculo(id));

// nota do currículo, melhorias e prévia no formato padrão (sem adaptar a uma vaga)
ipcMain.handle('cv:analiseGeral', () => {
  const p = dados().profile;
  const nota = avaliarCurriculo(p);
  const previaHtml = p.cvTexto ? montarHtml({ perfil: p, vaga: null, batidas: [] }) : '';
  return { ...nota, temCurriculo: !!p.cvTexto, previaHtml };
});

// PDF da prévia geral (mesmo ajuste de uma página do PDF adaptado)
ipcMain.handle('cv:pdfGeral', async () => {
  const p = dados().profile;
  if (!p.cvTexto) throw new Error('Importe seu currículo primeiro.');
  let pdf = null;
  for (let nivel = 0; nivel <= 2; nivel++) {
    pdf = await imprimirPdf(montarHtml({ perfil: p, vaga: null, batidas: [], compacto: nivel }));
    if (contarPaginas(pdf) <= 1) break;
  }
  const saida = caminhoDados('curriculos-gerais', 'curriculo-geral.pdf');
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, pdf);
  return saida;
});

// Só entra no currículo o que o usuário confirma: "Tenho" (com descrição opcional) ou "Não tenho"
ipcMain.handle('cv:responder', (_e, { id, competencia, tenho, descricao }) => {
  const p = dados().profile;
  const nome = String(competencia);
  p.naoTenho = (p.naoTenho || []).filter((x) => x !== nome);
  if (tenho) {
    if (!p.skills.includes(nome)) p.skills.push(nome);
    const desc = String(descricao || '').trim().slice(0, 300);
    p.extras = (p.extras || []).filter((e) => e.nome !== nome);
    if (desc) p.extras.push({ nome, descricao: desc });
  } else {
    p.naoTenho = [...new Set([...p.naoTenho, nome])];
  }
  salvar();
  return analiseCurriculo(id);
});


// ---------- alertas em segundo plano e bandeja ----------

function alertasAtivos() {
  const d = dados();
  return !!(d && d.settings && d.settings.alertas && d.settings.alertas.ativo);
}

function mostrarJanela() {
  if (!win || win.isDestroyed()) {
    criarJanela();
    return;
  }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function criarBandeja() {
  const icone = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.ico'));
  bandeja = new Tray(icone);
  bandeja.setToolTip('VagaTI · vagas de TI');
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir VagaTI', click: mostrarJanela },
    { label: 'Buscar vagas agora', click: () => rodarAlertas({ manual: true }).catch(() => {}) },
    { type: 'separator' },
    { label: 'Sair', click: () => { saindo = true; app.quit(); } },
  ]));
  bandeja.on('click', mostrarJanela);
}

// roda a busca e avisa só sobre vagas novas com compatibilidade acima do mínimo
async function rodarAlertas({ manual = false } = {}) {
  if (buscandoAlertas) return { novos: 0, avisos: ['Já existe uma busca em andamento.'], manual };
  buscandoAlertas = true;
  try {
    return await executarAlertas(manual);
  } finally {
    buscandoAlertas = false;
  }
}

async function executarAlertas(manual) {
  const d = dados();
  const a = d.settings.alertas;
  const { avisos } = await buscarVagasTodas(false, ['estagio', 'junior']);
  const lista = listar(['estagio', 'junior']);
  const novos = alertasLib.selecionarAlertas({ lista, minimo: a.minimo, ja: a.historico || [] });
  a.ultimaBusca = new Date().toISOString();
  a.ultimosAvisos = novos.length;
  if (novos.length) {
    const texto = alertasLib.textoNotificacao(novos);
    if (Notification.isSupported()) {
      const aviso = new Notification({ title: texto.titulo, body: texto.corpo });
      aviso.on('click', mostrarJanela);
      aviso.show();
    }
    a.historico = alertasLib.atualizarHistorico(a.historico || [], novos);
  }
  salvar();
  return { novos: novos.length, avisos, manual };
}

function reagendarAlertas() {
  if (timerAlertas) clearInterval(timerAlertas);
  if (timerPrimeiraBusca) clearTimeout(timerPrimeiraBusca);
  timerAlertas = null;
  timerPrimeiraBusca = null;
  const a = dados().settings.alertas;
  // a bandeja só existe enquanto os alertas estão ligados
  if (!a || !a.ativo) {
    if (bandeja) { bandeja.destroy(); bandeja = null; }
    return;
  }
  if (!bandeja) criarBandeja();
  // primeira busca dois minutos depois de abrir, depois na frequência escolhida
  timerPrimeiraBusca = setTimeout(() => rodarAlertas().catch(() => {}), 2 * 60 * 1000);
  timerAlertas = setInterval(() => rodarAlertas().catch(() => {}), a.frequenciaHoras * 60 * 60 * 1000);
}

ipcMain.handle('alertas:config', () => {
  const a = dados().settings.alertas;
  return { ativo: !!a.ativo, frequenciaHoras: a.frequenciaHoras, minimo: a.minimo, ultimaBusca: a.ultimaBusca || '', ultimosAvisos: a.ultimosAvisos || 0 };
});

ipcMain.handle('alertas:salvar', (_e, c) => {
  const a = dados().settings.alertas;
  const estavaAtivo = !!a.ativo;
  a.ativo = !!c.ativo;
  a.frequenciaHoras = [2, 4, 6, 12, 24].includes(Number(c.frequenciaHoras)) ? Number(c.frequenciaHoras) : 6;
  a.minimo = [60, 70, 80, 90].includes(Number(c.minimo)) ? Number(c.minimo) : 80;
  if (a.ativo && !estavaAtivo) {
    // ao ligar, as vagas que já estão na lista não geram aviso: só as que chegarem depois
    a.historico = listar(['estagio', 'junior']).filter((v) => v.compatibilidade >= a.minimo).map((v) => v.id);
  }
  salvar();
  reagendarAlertas();
  return { ativo: a.ativo, frequenciaHoras: a.frequenciaHoras, minimo: a.minimo };
});

ipcMain.handle('alertas:testar', () => rodarAlertas({ manual: true }));

// ---------- acompanhamento das candidaturas ----------

ipcMain.handle('apply:atualizar', (_e, { id, campos }) => {
  const c = candidaturaDe(id);
  if (!c) throw new Error('Candidatura não encontrada.');
  if (typeof campos.prazo === 'string') c.prazo = campos.prazo.slice(0, 10);
  if (typeof campos.entrevista === 'string') c.entrevista = campos.entrevista.slice(0, 16);
  if (typeof campos.notas === 'string') c.notas = campos.notas.slice(0, 2000);
  c.atualizadoCamposEm = new Date().toISOString();
  salvar();
  return dados().applications;
});

// gera um evento de agenda (entrevista ou prazo) e abre no calendário do Windows
ipcMain.handle('apply:ics', async (_e, { id, tipo }) => {
  const c = candidaturaDe(id);
  if (!c) throw new Error('Candidatura não encontrada.');
  const dataInicio = tipo === 'prazo' ? c.prazo : c.entrevista;
  if (!dataInicio) throw new Error(tipo === 'prazo' ? 'Defina o prazo antes de adicionar à agenda.' : 'Defina a data da entrevista antes de adicionar à agenda.');
  const conteudo = agenda.gerarIcs({
    titulo: c.titulo,
    empresa: c.empresa,
    descricao: c.url ? `Vaga: ${c.url}` : '',
    dataInicio,
    tipo: tipo === 'prazo' ? 'prazo' : 'entrevista',
  });
  const pasta = caminhoDados('agenda');
  fs.mkdirSync(pasta, { recursive: true });
  const arquivo = path.join(pasta, `${tipo === 'prazo' ? 'prazo' : 'entrevista'}-${nomeSeguro(c.vagaId)}.ics`);
  fs.writeFileSync(arquivo, conteudo, 'utf8');
  await shell.openPath(arquivo);
  return arquivo;
});

// ---------- carta e preparo para entrevista ----------

ipcMain.handle('vaga:preparo', (_e, id) => {
  const d = dados();
  const v = acharVaga(id);
  const sc = matcher.pontuar(v, d.profile);
  return preparo.prepararVaga({ perfil: d.profile, vaga: v, batidas: sc.batidas, exigidas: sc.requeridas });
});

ipcMain.handle('vaga:salvarTexto', async (_e, { nome, texto }) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Salvar carta de apresentação',
    defaultPath: nomeSeguro(nome) + '.txt',
    filters: [{ name: 'Texto', extensions: ['txt'] }],
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, String(texto || ''), 'utf8');
  return r.filePath;
});

// mercado e lacunas: competências que as vagas pedem, comparadas com o seu perfil
ipcMain.handle('mercado:analise', () => {
  const d = dados();
  const ids = new Set(listar(['estagio', 'junior']).map((v) => v.id));
  const metas = (d.estudo && d.estudo.metas) || [];
  const r = mercado.analisarMercado(d.jobs.filter((j) => ids.has(j.id)), d.profile, { metas });
  r.feitos = (d.estudo && d.estudo.feitos) || [];
  return r;
});

// metas próprias: competências que você quer estudar além das que as vagas pedem
ipcMain.handle('estudo:meta', (_e, { acao, nome }) => {
  const d = dados();
  d.estudo = d.estudo || { feitos: [] };
  d.estudo.metas = d.estudo.metas || [];
  const limpo = String(nome || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (acao === 'add') {
    if (!limpo) throw new Error('Escreva o nome da competência.');
    if (d.estudo.metas.length >= 12) throw new Error('Você já tem 12 metas. Remova uma antes de adicionar outra.');
    if (!d.estudo.metas.some((m) => m.toLowerCase() === limpo.toLowerCase())) d.estudo.metas.push(limpo);
  } else if (acao === 'remove') {
    d.estudo.metas = d.estudo.metas.filter((m) => m !== limpo);
  }
  salvar();
  return d.estudo.metas;
});

// marca ou desmarca um recurso do plano de estudos
ipcMain.handle('estudo:marcar', (_e, { chave, feito }) => {
  const d = dados();
  d.estudo = d.estudo || { feitos: [] };
  const set = new Set(d.estudo.feitos);
  if (feito) set.add(String(chave).slice(0, 300));
  else set.delete(String(chave));
  d.estudo.feitos = [...set].slice(-300);
  salvar();
  return d.estudo.feitos;
});

// vaga encontrada fora do app, colada pelo usuário
ipcMain.handle('vaga:colar', (_e, campos) => {
  const d = dados();
  const v = manual.criarVagaManual(campos || {});
  if (d.jobs.some((j) => j.id === v.id)) throw new Error('Essa vaga já está na sua lista.');
  d.jobs.unshift(v);
  salvar();
  return v.id;
});

ipcMain.handle('vaga:removerColada', (_e, id) => {
  const d = dados();
  const antes = d.jobs.length;
  d.jobs = d.jobs.filter((j) => !(j.id === id && (j.fonte === 'Manual' || j.fonte === 'Email')));
  if (d.jobs.length === antes) throw new Error('Vaga colada não encontrada.');
  salvar();
  return true;
});

// lembretes de prazo, entrevista e follow-up das candidaturas
ipcMain.handle('apply:lembretes', () => agenda.lembretes(dados().applications));

ipcMain.handle('url:open', (_e, url) => {
  const ok = urlSegura(url);
  if (!ok) throw new Error('Link inválido.');
  return shell.openExternal(ok);
});

ipcMain.handle('file:open', (_e, arquivo) => {
  const real = path.resolve(String(arquivo || ''));
  if (!dentroDaPasta(dirDados(), real)) throw new Error('Arquivo fora da pasta do app.');
  return shell.openPath(real);
});

// ---------- IPC: candidaturas ----------

ipcMain.handle('apply:manual', (_e, id) => {
  const v = acharVaga(id);
  const link = urlSegura(v.url);
  if (!link) throw new Error('Esta vaga não tem um link válido para se candidatar.');
  shell.openExternal(link);
  registrarCandidatura(v, 'manual', 'aguardando', 'Finalize a inscrição no site da vaga.');
  return true;
});

ipcMain.handle('apply:status', (_e, { id, status }) => {
  const c = candidaturaDe(id);
  if (c) {
    c.status = status;
    c.atualizadoEm = new Date().toISOString();
    salvar();
  }
  return dados().applications;
});

// ---------- respostas por email (Gmail, IMAP com senha de app) ----------

const email = require('./lib/email');

function senhaSalva() {
  const c = dados().emailConfig;
  if (!c || !c.senhaCifrada) return '';
  return safeStorage.decryptString(Buffer.from(c.senhaCifrada, 'base64'));
}

function credenciais() {
  const c = dados().emailConfig;
  if (!c || !c.email || !c.senhaCifrada) throw new Error('Conecte seu Gmail primeiro.');
  return { email: c.email, senha: senhaSalva() };
}

ipcMain.handle('email:config', () => {
  const c = dados().emailConfig || {};
  return { email: c.email || '', conectado: !!c.senhaCifrada };
});

ipcMain.handle('email:salvar', async (_e, { email: endereco, senha }) => {
  const addr = String(endereco || '').trim();
  const pass = String(senha || '').replace(/\s+/g, '');
  if (!addr.includes('@')) throw new Error('Digite o email completo, como nome@gmail.com.');
  const d = dados();
  const senhaFinal = pass || senhaSalva();
  if (!senhaFinal) throw new Error('Cole a senha de app de 16 letras.');
  if (!safeStorage.isEncryptionAvailable()) throw new Error('O Windows não liberou a criptografia para guardar a senha com segurança.');
  try {
    await email.testar({ email: addr, senha: senhaFinal });
  } catch (e) {
    throw new Error(email.erroAmigavel(e));
  }
  d.emailConfig = { email: addr, senhaCifrada: safeStorage.encryptString(senhaFinal).toString('base64') };
  salvar();
  return { email: addr, conectado: true };
});

ipcMain.handle('email:desconectar', () => {
  dados().emailConfig = { email: '', senhaCifrada: '' };
  dados().emailCache = null;
  salvar();
  return true;
});

// só lê o Gmail quando o usuário pede (botão Atualizar)
ipcMain.handle('email:buscar', async () => {
  const d = dados();
  let mensagens;
  try {
    mensagens = await email.buscarMensagens(credenciais());
  } catch (e) {
    if (/Conecte seu Gmail/.test(e.message)) throw e;
    throw new Error(email.erroAmigavel(e));
  }
  const { respostas, ofertas } = email.analisar(mensagens, d.applications.map((a) => ({
    vagaId: a.vagaId, titulo: a.titulo, empresa: a.empresa,
  })));
  d.emailCache = { atualizadoEm: new Date().toISOString(), itens: respostas, ofertas };
  salvar();
  return d.emailCache;
});

// o cache guarda só o começo de cada email: reclassifica com as regras atuais
// (assim um "convite de rede" antigo não continua contado como entrevista)
ipcMain.handle('email:cache', () => {
  const c = dados().emailCache;
  if (!c) return c;
  return {
    ...c,
    itens: (c.itens || []).map((i) => {
      if (i.tipo !== 'entrevista') return i;
      const novo = email.classificar(`${i.assunto || ''} ${i.trecho || ''}`);
      return { ...i, tipo: novo === 'entrevista' ? i.tipo : novo };
    }).map((i) => ({ ...i, trecho: email.limpoParaTrecho(i.trecho) })),
  };
});

// adiciona uma vaga recebida por email à lista de vagas (ganha a compatibilidade)
ipcMain.handle('email:adicionarVaga', (_e, uid) => {
  const d = dados();
  const oferta = ((d.emailCache && d.emailCache.ofertas) || []).find((o) => o.uid === uid);
  if (!oferta) throw new Error('Esta vaga não está mais na lista. Clique em Atualizar.');
  const vaga = {
    id: 'eml-' + oferta.uid,
    fonte: 'Email',
    titulo: oferta.titulo,
    empresa: oferta.empresa,
    local: oferta.local,
    remoto: oferta.remoto,
    url: oferta.url,
    data: oferta.data,
    salario: '',
    tags: [],
    descricao: oferta.descricao,
    descricaoParcial: false,
    completa: true,
    coletadaEm: Date.now(),
  };
  mesclarVagas([vaga]);
  salvar();
  const lv = matcher.niveis(vaga);
  // vagas escolhidas por você sempre aparecem na lista (ver listar)
  return { id: vaga.id, apareceNaLista: true, nivelDetectado: !lv.senior && (lv.estagio || lv.junior) };
});

// remove a vaga do histórico de candidaturas (não apaga a vaga nem o currículo)
ipcMain.handle('apply:remove', (_e, id) => {
  const d = dados();
  d.applications = d.applications.filter((a) => a.vagaId !== id);
  salvar();
  return d.applications;
});



