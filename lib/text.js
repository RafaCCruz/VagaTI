// Utilidades de texto (normalização, tokens, HTML -> texto)

const UF_NOME = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará',
  DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão',
  MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará',
  PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima',
  SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};

// minúsculo, sem acento
function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const STOP = new Set((
  'para com sem uma uns umas dos das por que nao mais como mas ser sao ter tem foi seu sua seus suas ' +
  'ele ela eles elas nos voce pelo pela pelos pelas entre sobre tambem ainda muito muitos muitas mesmo ' +
  'ate quando onde qual quais este esta isso isto esse essa aqui the and for with you your are our ' +
  'from that this will have has was were not all can job vaga vagas empresa trabalho ano anos ' +
  'meu minha seu nas nos num numa que ja sou esta estou fazer faz atuar atuacao'
).split(/\s+/));

function tokens(s) {
  return norm(s)
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
}

// palavras mais frequentes de um texto (usado para comparar currículo x vaga)
function topTerms(s, n = 80) {
  const freq = new Map();
  for (const t of tokens(s)) freq.set(t, (freq.get(t) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map((e) => e[0]);
}

const ENTIDADES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  bull: '•', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', middot: '·',
};

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n.toLowerCase()] ?? m);
}

// Converte HTML de vagas em texto com quebras de linha (listas viram "• item")
function htmlToText(html) {
  let s = String(html || '');
  s = s
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<h[1-6][^>]*>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<(br|\/p|\/div|\/li|\/ul|\/ol|\/tr|\/section|\/article)\s*\/?>/gi, '\n')
    .replace(/<p[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  s = decodeEntities(s).replace(/\r/g, '');
  const linhas = s
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim());
  // remove excesso de linhas em branco
  const saida = [];
  for (const l of linhas) {
    if (l === '' && (saida.length === 0 || saida[saida.length - 1] === '')) continue;
    saida.push(l);
  }
  return saida.join('\n').trim();
}

module.exports = { UF_NOME, norm, escapeRe, tokens, topTerms, htmlToText, decodeEntities };
