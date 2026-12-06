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

function init(dir) {
  fs.mkdirSync(dir, { recursive: true });
  arquivo = path.join(dir, 'vagati-dados.json');
  dados = carregar();
  save(); // grava já no formato novo (inclui migrações)
}

function carregar() {
  const base = padrao();
  try {
    const bruto = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    const s = bruto.settings || {};
    // migração da versão anterior (chaves da Adzuna ficavam direto em settings)
    const chaves = { ...base.settings.chaves, ...(s.chaves || {}) };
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
    return base;
  }
}

function get() {
  return dados;
}

function save() {
  const tmp = arquivo + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(dados, null, 2), 'utf8');
  fs.renameSync(tmp, arquivo);
}

module.exports = { init, get, save, padrao };
