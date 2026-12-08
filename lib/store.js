// Armazenamento local persistente (JSON na pasta de dados do app).
// Os dados ficam salvos mesmo que o app seja fechado e aberto de novo.

const fs = require('fs');
const path = require('path');

const TERMOS_PT = [
  'estagio ti',
  'estagiario desenvolvedor',
  'desenvolvedor junior',
  'suporte ti junior',
  'analista de dados junior',
  'qa junior',
  'estagio tecnologia da informacao',
];
const TERMOS_EN = ['junior developer', 'intern software', 'junior data analyst', 'junior frontend', 'junior support engineer', 'internship it'];
const EMPRESAS = [
  'greenhouse: ebanx', 'greenhouse: vtex', 'greenhouse: jusbrasil', 'greenhouse: inter',
  'greenhouse: gympass', 'greenhouse: pagarme', 'greenhouse: nubank', 'greenhouse: stone',
  'greenhouse: quintoandar', 'greenhouse: arco', 'ashby: loft', 'lever: neon', 'lever: ciandt',
  'lever: tractian', 'ashby: thoughtworks',
];
const FONTES_IDS = ['remotive', 'himalayas', 'jobicy', 'remoteok', 'workingnomads', 'arbeitnow', 'empresas', 'adzuna', 'careerjet', 'findwork'];

function padrao() {
  return {
    profile: {
      nome: '',
      email: '',
      telefone: '',
      cidade: '',
      estado: '',
      linkedin: '',
      github: '',
      portfolio: '',
      pretensao: '',
      aceitaPresencial: true,
      aceitaHomeOffice: true,
      cvNome: '',
      cvArquivo: '',
      cvTexto: '',
      skills: [],          // competências confirmadas (usadas na compatibilidade)
      termos: [],
      extras: [],          // competências confirmadas com descrição: [{nome, descricao}]
      naoTenho: [],        // competências da vaga que você disse não ter
    },
    settings: {
      fontesAtivas: Object.fromEntries(FONTES_IDS.map((id) => [id, true])),
      chaves: { adzunaAppId: '', adzunaAppKey: '', careerjet: '', findwork: '' },
      alertas: { ativo: false, frequenciaHoras: 6, minimo: 80, historico: [], ultimaBusca: '', ultimosAvisos: 0 },
      termosPt: TERMOS_PT,
      termosEn: TERMOS_EN,
      empresas: EMPRESAS,
    },
    answers: {},       // respostas salvas para perguntas de formulários
    applications: [],  // histórico de candidaturas
    jobs: [],          // última coleta de vagas
    cache: {},         // cache das buscas nas APIs
    tailored: {},      // jobId -> caminho do currículo adaptado (PDF)
    emailConfig: { email: '', senhaCifrada: '' }, // senha de app criptografada pelo Windows
    emailCache: null,  // última leitura das respostas por email
  };
}

let arquivo = null;
let dados = null;
let codec = null; // { encode(texto) -> texto, decode(texto) -> texto } para as chaves de API

const PREFIXO = 'enc:';

function init(dir, cifra = null) {
  fs.mkdirSync(dir, { recursive: true });
  arquivo = path.join(dir, 'vagati-dados.json');
  codec = cifra;
  dados = carregar();
  save(); // grava já no formato novo (inclui migrações)
}

// chaves gravadas com "enc:" voltam ao texto original; as antigas (sem prefixo) seguem como estão
function decifrarChaves(chaves) {
  const saida = {};
  for (const [k, v] of Object.entries(chaves || {})) {
    if (typeof v === 'string' && v.startsWith(PREFIXO)) {
      try { saida[k] = codec ? codec.decode(v.slice(PREFIXO.length)) : ''; } catch { saida[k] = ''; }
    } else {
      saida[k] = v;
    }
  }
  return saida;
}

function cifrarChaves(chaves) {
  if (!codec) return chaves;
  const saida = {};
  for (const [k, v] of Object.entries(chaves)) {
    saida[k] = typeof v === 'string' && v && !v.startsWith(PREFIXO) ? PREFIXO + codec.encode(v) : v;
  }
  return saida;
}

function carregar() {
  const base = padrao();
  let texto;
  try {
    texto = fs.readFileSync(arquivo, 'utf8');
  } catch {
    return base; // primeira abertura: ainda não existe arquivo
  }
  try {
    const bruto = JSON.parse(texto);
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) throw new Error('formato inválido');
    const s = bruto.settings || {};
    // migração da versão anterior (chaves da Adzuna ficavam direto em settings)
    const chaves = { ...base.settings.chaves, ...decifrarChaves(s.chaves) };
    if (s.adzunaAppId && !chaves.adzunaAppId) chaves.adzunaAppId = s.adzunaAppId;
    if (s.adzunaAppKey && !chaves.adzunaAppKey) chaves.adzunaAppKey = s.adzunaAppKey;
    return {
      ...base,
      ...bruto,
      profile: { ...base.profile, ...(bruto.profile || {}) },
      settings: {
        ...base.settings,
        ...s,
        fontesAtivas: { ...base.settings.fontesAtivas, ...(s.fontesAtivas || {}) },
        chaves,
        termosPt: s.termosPt || s.buscasAdzuna || base.settings.termosPt,
        termosEn: s.termosEn || s.buscasRemotas || base.settings.termosEn,
        empresas: s.empresas || base.settings.empresas,
      },
    };
  } catch {
    // arquivo danificado: guarda uma cópia para não perder os dados e começa limpo
    try { fs.copyFileSync(arquivo, arquivo.replace(/\.json$/, `.corrompido-${Date.now()}.json`)); } catch { /* sem cópia */ }
    return base;
  }
}

function get() {
  return dados;
}

function save() {
  const tmp = arquivo + '.tmp';
  const json = JSON.stringify(dados, (k, v) => (k === 'chaves' && v && typeof v === 'object' ? cifrarChaves(v) : v), 2);
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, arquivo);
}

module.exports = { init, get, save, padrao };
