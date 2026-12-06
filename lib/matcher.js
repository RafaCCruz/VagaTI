// Compatibilidade (%), nível (Estágio/Júnior) e proximidade (home office / perto / longe)

const { UF_NOME, norm, escapeRe } = require('./text');
const { extractSkills } = require('./skills');

const RE_ESTAGIO = /\bestagi\w*|\binterns?\b|\binternship\b|\btrainee\b/;
const RE_JUNIOR = /\bjunior\b|\bjr\b/;
const RE_SENIOR = /\bsenior\b|\bsr\b|\bpleno\b|\blead\b|\bprincipal\b|\bstaff\b|\bgerente\b|\bcoordenador\w*|\bhead\b|\bmanager\b|\bespecialista\b|\barquitet\w*|\bsupervisor\w*/;
// frases que marcam uma competência como desejável (e não obrigatória)
const RE_DESEJAVEL = /diferencial|desejavel|nice to have|\bplus\b|bonus|preferencial|preferivel|great to have|a plus/;
const PESO_DESEJAVEL = 0.4;
const LIMITE_POUCA_INFO = 75; // teto para vagas com menos de três competências reconhecidas

// Identifica se a vaga é de estágio e/ou júnior
function niveis(vaga) {
  const titulo = norm(vaga.titulo);
  const inicio = norm((vaga.descricao || '').slice(0, 400));
  const noTitulo = { estagio: RE_ESTAGIO.test(titulo), junior: RE_JUNIOR.test(titulo) };
  const geral = {
    estagio: noTitulo.estagio || RE_ESTAGIO.test(inicio),
    junior: noTitulo.junior || RE_JUNIOR.test(inicio),
  };
  const senior = RE_SENIOR.test(titulo) && !noTitulo.estagio && !noTitulo.junior;
  return { ...geral, noTitulo, senior };
}

function rotulosNivel(lv) {
  const r = [];
  if (lv.estagio) r.push('Estágio');
  if (lv.junior) r.push('Júnior');
  return r;
}

function frase(texto, termo) {
  const t = norm(termo);
  return t.length >= 2 && new RegExp('(^|[^a-z0-9])' + escapeRe(t) + '($|[^a-z0-9])').test(texto);
}

// Separa as competências da vaga em obrigatórias e desejáveis.
// Uma competência só é desejável se TODAS as menções dela estiverem em trechos de "diferencial".
function classificarExigencias(texto) {
  const requeridas = new Set();
  const desejaveis = new Set();
  for (const trecho of texto.split(/[\n.;]/)) {
    if (!trecho.trim()) continue;
    const desejavel = RE_DESEJAVEL.test(trecho);
    for (const s of extractSkills(trecho)) {
      if (desejavel) desejaveis.add(s);
      else requeridas.add(s);
    }
  }
  for (const s of requeridas) desejaveis.delete(s);
  return { requeridas: [...requeridas], desejaveis: [...desejaveis] };
}

// Compatibilidade = peso das competências exigidas que você tem ÷ peso de todas as exigidas.
// Obrigatória vale 1; desejável vale 0,4. O nível da vaga pesa 15% do total.
function pontuar(vaga, perfil) {
  const minhas = perfil.skills || [];
  const texto = norm(`${vaga.titulo} ${(vaga.tags || []).join(' ')} ${vaga.descricao || ''}`);
  const { requeridas, desejaveis } = classificarExigencias(texto);
  const exigidas = [...requeridas, ...desejaveis];
  const minhasSet = new Set(minhas);
  const peso = (s) => (requeridas.includes(s) ? 1 : PESO_DESEJAVEL);

  const batidas = minhas.filter((s) => exigidas.includes(s) || frase(texto, s));
  const total = exigidas.reduce((n, s) => n + peso(s), 0);
  const obtido = exigidas.filter((s) => minhasSet.has(s)).reduce((n, s) => n + peso(s), 0);
  const cobertura = total ? obtido / total : 0.5; // vaga sem competências reconhecidas: neutro
  const faltam = exigidas
    .filter((s) => !minhasSet.has(s))
    .sort((a, b) => peso(b) - peso(a))
    .slice(0, 15);

  const nivelOk = niveis(vaga).noTitulo.estagio || niveis(vaga).noTitulo.junior ? 1 : 0.7;
  // uma casa decimal, sem arredondar para o inteiro (ex.: 71,7%)
  let pct = Math.round(100 * (0.85 * cobertura + 0.15 * nivelOk) * 10) / 10;
  // com poucas competências identificadas, 100% seria um palpite: limitamos e avisamos
  const poucaInfo = exigidas.length < 3;
  if (poucaInfo) pct = Math.min(pct, LIMITE_POUCA_INFO);
  return {
    pct: Math.max(0, Math.min(100, pct)),
    cobertura,
    nivelOk,
    exigidas,
    requeridas,
    desejaveis,
    batidas,
    faltam,
    poucaInfo,
  };
}

// home = home office, perto = mesma cidade, regiao = mesmo estado, longe = outro estado
function faixa(vaga, perfil) {
  const local = norm(vaga.local);
  const titulo = norm(vaga.titulo);
  if (vaga.remoto || /remot|home ?office|worldwide|anywhere|qualquer lugar/.test(local + ' ' + titulo)) {
    return 'home';
  }
  const cidade = norm(perfil.cidade).trim();
  if (cidade && local.includes(cidade)) return 'perto';

  const uf = String(perfil.estado || '').trim().toUpperCase();
  const sigla = UF_NOME[uf]
    ? uf
    : Object.keys(UF_NOME).find((k) => norm(UF_NOME[k]) === norm(perfil.estado));
  const nomeUf = sigla ? norm(UF_NOME[sigla]) : norm(perfil.estado).trim();
  if (nomeUf && new RegExp('\\b' + escapeRe(nomeUf) + '\\b').test(local)) return 'regiao';
  if (sigla && new RegExp('(^|[ ,/-])' + sigla.toLowerCase() + '($|[ ,/-])').test(local)) return 'regiao';
  return 'longe';
}

const ROTULO_FAIXA = {
  home: 'Home office',
  perto: 'Perto de você',
  regiao: 'Na sua região',
  longe: 'Longe',
};
const ORDEM_FAIXA = { home: 0, perto: 1, regiao: 2, longe: 3 };

module.exports = { niveis, rotulosNivel, pontuar, faixa, classificarExigencias, ROTULO_FAIXA, ORDEM_FAIXA, PESO_DESEJAVEL, LIMITE_POUCA_INFO };
