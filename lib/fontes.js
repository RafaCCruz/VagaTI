// Registro de fontes de vagas. Cada fonte devolve vagas no mesmo formato.
// Fontes com "precisaChave" só rodam quando a chave estiver preenchida em Configurações.

const { htmlToText, decodeEntities, norm } = require('./text');

const UA = 'VagaTI/1.0 (aplicativo pessoal de busca de vagas)';
const TIMEOUT = 20000;
// Frases que indicam que a vaga aceita candidatos do Brasil
const ELEGIVEL = /\b(worldwide|anywhere|brazil|brasil|latin|latam|south america|americas|global|remote|any|qualquer|mundo)\b/i;
const REMOTO_TEXTO = /home ?office|100% remoto|trabalho remoto|vaga remota|\bremoto\b|\bremote\b/;
const PRESENCIAL_TEXTO = /hibrid|presencial|on-?site/;

async function getJson(url, headers = {}) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); // sem expor a URL (pode conter chaves)
  return r.json();
}

async function postJson(url, corpo) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const plano = (s) => htmlToText(String(s || '')).replace(/\n+/g, ' ').trim();

function detectaRemoto(texto) {
  const t = norm(texto);
  return REMOTO_TEXTO.test(t) && !PRESENCIAL_TEXTO.test(t);
}

// Formato padrão de vaga
function vaga({ prefixo, id, titulo, empresa, local, remoto, url, data, salario, tags, descricao, parcial }) {
  return {
    id: `${prefixo}-${id}`,
    fonte: '',
    titulo: plano(titulo),
    empresa: plano(empresa),
    local: plano(local) || 'Não informado',
    remoto: !!remoto,
    url: url || '',
    data: data || '',
    salario: plano(salario),
    tags: listaTags(tags).map((x) => String(x).trim())
      .filter((x) => x && !/^(unknown|null|undefined|n\/a)$/i.test(x))
      .slice(0, 8),
    descricao: descricao || '',
    descricaoParcial: !!parcial,
    coletadaEm: Date.now(),
  };
}

const limpaTermos = (lista, max) => (lista || []).filter(Boolean).slice(0, max);

// tags podem vir como lista ou como texto "a, b, c"
const listaTags = (t) => (Array.isArray(t) ? t : typeof t === 'string' ? t.split(',') : []);

// ---------- fontes sem chave ----------

async function remotive({ termosEn }) {
  const saida = [];
  for (const q of limpaTermos(termosEn, 6)) {
    const data = await getJson(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(q)}&limit=60`);
    for (const j of data.jobs || []) {
      const local = j.candidate_required_location || 'Worldwide';
      if (!ELEGIVEL.test(local)) continue;
      saida.push({ ...vaga({
        prefixo: 'rem', id: j.id, titulo: j.title, empresa: j.company_name,
        local: 'Remoto · ' + local, remoto: true, url: j.url, data: j.publication_date,
        salario: j.salary, tags: j.tags, descricao: htmlToText(j.description), parcial: false,
      }), fonte: 'Remotive' });
    }
  }
  return saida;
}

async function himalayas() {
  const data = await getJson('https://himalayas.app/jobs/api?limit=100');
  const saida = [];
  for (const j of data.jobs || []) {
    const restricoesLista = (j.locationRestrictions || []).join(', ');
    if (restricoesLista && !ELEGIVEL.test(restricoesLista)) continue;
    // lista longa de países vira um rótulo curto
    const restricoes = restricoesLista.length > 60 ? 'várias regiões' : restricoesLista;
    saida.push({ ...vaga({
      prefixo: 'him', id: j.guid || j.applicationLink || j.title, titulo: j.title, empresa: j.companyName,
      local: 'Remoto · ' + (restricoes || 'Worldwide'), remoto: true, url: j.applicationLink || j.guid,
      data: j.pubDate, salario: j.minSalary ? `${j.currency || ''} ${j.minSalary}${j.maxSalary ? ' – ' + j.maxSalary : ''}` : '',
      tags: [j.seniority, j.employmentType].filter(Boolean), descricao: htmlToText(j.description), parcial: false,
    }), fonte: 'Himalayas' });
  }
  return saida;
}

async function jobicy() {
  const data = await getJson('https://jobicy.com/api/v2/remote-jobs?count=100&geo=brazil');
  return (data.jobs || []).map((j) => ({ ...vaga({
    prefixo: 'jby', id: j.id, titulo: j.jobTitle, empresa: j.companyName,
    local: 'Remoto · ' + (j.jobGeo || 'Worldwide'), remoto: true, url: j.url, data: j.pubDate,
    tags: [j.jobIndustry, j.jobLevel].filter(Boolean), descricao: htmlToText(j.jobDescription), parcial: false,
  }), fonte: 'Jobicy' }));
}

async function remoteok() {
  const data = await getJson('https://remoteok.com/api');
  const saida = [];
  for (const j of Array.isArray(data) ? data.slice(1) : []) { // o primeiro item é aviso legal
    if (!ELEGIVEL.test(j.location || 'Worldwide')) continue;
    saida.push({ ...vaga({
      prefixo: 'rok', id: j.id || j.slug, titulo: j.position, empresa: j.company,
      local: 'Remoto · ' + (j.location || 'Worldwide'), remoto: true, url: j.url || j.apply_url, data: j.date,
      salario: j.salary_min ? `US$ ${j.salary_min}${j.salary_max ? ' – ' + j.salary_max : ''}` : '',
      tags: j.tags, descricao: htmlToText(j.description), parcial: false,
    }), fonte: 'RemoteOK' });
  }
  return saida;
}

async function workingNomads() {
  const data = await getJson('https://www.workingnomads.com/api/exposed_jobs/');
  const saida = [];
  for (const j of Array.isArray(data) ? data : []) {
    if (!ELEGIVEL.test(j.location || 'Worldwide')) continue;
    saida.push({ ...vaga({
      prefixo: 'wn', id: j.url, titulo: j.title, empresa: j.company_name,
      local: 'Remoto · ' + (j.location || 'Worldwide'), remoto: true, url: j.url, data: j.pub_date,
      tags: j.tags, descricao: htmlToText(j.description), parcial: false,
    }), fonte: 'Working Nomads' });
  }
  return saida;
}

async function arbeitnow() {
  const data = await getJson('https://www.arbeitnow.com/api/job-board-api');
  return (data.data || []).filter((j) => j.remote === true).map((j) => ({ ...vaga({
    prefixo: 'anw', id: j.slug, titulo: j.title, empresa: j.company_name,
    local: 'Remoto · ' + (j.location || 'Europa'), remoto: true, url: j.url, data: j.created_at,
    tags: j.tags, descricao: htmlToText(j.description), parcial: false,
  }), fonte: 'Arbeitnow' }));
}

// Sites de carreiras de empresas (Greenhouse, Ashby, Lever): você escolhe as empresas
async function empresas({ empresas: lista }) {
  const saida = [];
  const tarefas = (lista || []).map(async ({ plataforma, slug }) => {
    try {
      if (plataforma === 'greenhouse') {
        const data = await getJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
        for (const j of data.jobs || []) {
          const local = j.location?.name || '';
          saida.push({ ...vaga({
            prefixo: 'gh-' + slug, id: j.id, titulo: j.title, empresa: j.company_name || slug,
            local, remoto: detectaRemoto(local + ' ' + j.title), url: j.absolute_url, data: j.first_published || j.updated_at,
            descricao: htmlToText(decodeEntities(j.content || '')), parcial: false,
          }), fonte: 'Greenhouse' });
        }
      } else if (plataforma === 'ashby') {
        const data = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
        for (const j of data.jobs || []) {
          saida.push({ ...vaga({
            prefixo: 'ash-' + slug, id: j.id, titulo: j.title, empresa: slug,
            local: j.location || (j.isRemote ? 'Remoto' : ''), remoto: j.isRemote || detectaRemoto(j.location || ''),
            url: j.jobUrl, data: j.publishedAt, tags: [j.department], descricao: j.descriptionPlain || '', parcial: false,
          }), fonte: 'Ashby' });
        }
      } else if (plataforma === 'lever') {
        const data = await getJson(`https://api.lever.co/v0/postings/${slug}?mode=json`);
        for (const j of Array.isArray(data) ? data : []) {
          const local = j.categories?.location || '';
          saida.push({ ...vaga({
            prefixo: 'lev-' + slug, id: j.id, titulo: j.text, empresa: slug,
            local, remoto: j.workplaceType === 'remote' || detectaRemoto(local), url: j.hostedUrl,
            data: j.createdAt ? new Date(j.createdAt).toISOString() : '', tags: [j.categories?.team],
            descricao: j.descriptionPlain || htmlToText(j.description), parcial: false,
          }), fonte: 'Lever' });
        }
      }
    } catch {
      // um slug errado não derruba as outras empresas
    }
  });
  await Promise.all(tarefas);
  return saida;
}

// ---------- fontes com chave gratuita ----------

async function adzuna({ termos, chaves }) {
  const saida = [];
  // duas páginas por termo (até 100 resultados); a segunda página falhando não derruba a primeira
  for (const [q, pagina] of limpaTermos(termos, 6).flatMap((t) => [[t, 1], [t, 2]])) {
    const url = `https://api.adzuna.com/v1/api/jobs/br/search/${pagina}` +
      `?app_id=${encodeURIComponent(chaves.adzunaAppId)}&app_key=${encodeURIComponent(chaves.adzunaAppKey)}` +
      `&results_per_page=50&what=${encodeURIComponent(q)}&content-type=application/json`;
    let data;
    try {
      data = await getJson(url);
    } catch (e) {
      if (pagina === 1) throw e;
      continue;
    }
    for (const j of data.results || []) {
      const titulo = plano(j.title);
      const descricao = htmlToText(j.description); // trecho; a descrição completa é buscada ao abrir
      saida.push({ ...vaga({
        prefixo: 'adz', id: j.id, titulo, empresa: j.company?.display_name,
        local: j.location?.display_name || 'Brasil', remoto: detectaRemoto(titulo + ' ' + descricao.slice(0, 600)),
        url: j.redirect_url, data: j.created, salario: formatarSalario(j),
        tags: [j.category?.label], descricao, parcial: true,
      }), fonte: 'Adzuna' });
    }
  }
  return saida;
}

function formatarSalario(j) {
  const a = j.salary_min, b = j.salary_max;
  if (!a && !b) return '';
  const f = (n) => Math.round(n).toLocaleString('pt-BR');
  if (a && b && a !== b) return `R$ ${f(a)} – R$ ${f(b)}`;
  return `R$ ${f(a || b)}`;
}

// Careerjet: API para parceiros (chave própria). Autenticação básica: a chave como usuário, senha vazia.
async function careerjet({ termos, chaves }) {
  const saida = [];
  const auth = 'Basic ' + Buffer.from(`${chaves.careerjet}:`).toString('base64');
  for (const q of limpaTermos(termos, 6)) {
    const params = new URLSearchParams({
      locale_code: 'pt_BR', keywords: q, location: 'Brasil', page_size: '50', sort: 'date',
      // a API pede o IP e o agente de quem busca; o app roda no seu computador, então usa valores fixos
      user_ip: '127.0.0.1', user_agent: UA,
    });
    const data = await getJson(`https://search.api.careerjet.net/v4/query?${params}`, { Authorization: auth });
    for (const j of data.jobs || []) {
      const titulo = plano(j.title);
      const local = plano(j.locations);
      saida.push({ ...vaga({
        prefixo: 'cj', id: j.url, titulo, empresa: j.company, local,
        remoto: detectaRemoto(`${local} ${titulo} ${j.description || ''}`), url: j.url, data: j.date,
        salario: j.salary, tags: [], descricao: htmlToText(j.description), parcial: true,
      }), fonte: 'Careerjet' });
    }
  }
  return saida;
}

// Findwork (internacional// Findwork (internacional, muitas vagas remotas): token gratuito
async function findwork({ termosEn, chaves }) {
  const saida = [];
  for (const q of limpaTermos(termosEn, 6)) {
    const data = await getJson(`https://findwork.dev/api/jobs/?search=${encodeURIComponent(q)}`,
      { Authorization: `Token ${chaves.findwork}` });
    for (const j of data.results || []) {
      saida.push({ ...vaga({
        prefixo: 'fw', id: j.id || j.url, titulo: j.role, empresa: j.company_name, local: j.location || (j.remote ? 'Remoto' : ''),
        remoto: !!j.remote, url: j.url, data: j.date_posted, tags: [j.employment_type, ...(j.keywords || [])],
        descricao: htmlToText(j.text), parcial: false,
      }), fonte: 'Findwork' });
    }
  }
  return saida;
}

// ---------- registro ----------

const FONTES = [
  { id: 'remotive', nome: 'Remotive', tipo: 'Remotas', descricao: 'Vagas remotas de tecnologia. Busca em inglês.', precisaChave: false, buscar: remotive },
  { id: 'himalayas', nome: 'Himalayas', tipo: 'Remotas', descricao: 'Vagas remotas aceitas no Brasil.', precisaChave: false, buscar: himalayas },
  { id: 'jobicy', nome: 'Jobicy', tipo: 'Remotas', descricao: 'Vagas remotas abertas para o Brasil.', precisaChave: false, buscar: jobicy },
  { id: 'remoteok', nome: 'RemoteOK', tipo: 'Remotas', descricao: 'Grande catálogo de vagas remotas de TI.', precisaChave: false, buscar: remoteok },
  { id: 'workingnomads', nome: 'Working Nomads', tipo: 'Remotas', descricao: 'Vagas remotas de tecnologia e design.', precisaChave: false, buscar: workingNomads },
  { id: 'arbeitnow', nome: 'Arbeitnow', tipo: 'Remotas', descricao: 'Vagas remotas da Europa, em inglês.', precisaChave: false, buscar: arbeitnow },
  { id: 'empresas', nome: 'Sites de carreiras de empresas', tipo: 'Empresas', descricao: 'Vagas direto nos sites de carreiras das empresas que você escolher (Greenhouse, Ashby, Lever).', precisaChave: false, buscar: empresas },
  {
    id: 'adzuna', nome: 'Adzuna', tipo: 'Brasil', descricao: 'Vagas presenciais e remotas no Brasil. Principal fonte para estágio e júnior.',
    precisaChave: true, tutorial: 'adzuna',
    campos: [{ k: 'adzunaAppId', rotulo: 'App ID' }, { k: 'adzunaAppKey', rotulo: 'App Key', senha: true }],
    temChave: (c) => !!(c.adzunaAppId && c.adzunaAppKey), buscar: adzuna,
  },
  {
    id: 'careerjet', nome: 'Careerjet', tipo: 'Brasil',
    descricao: 'Agregador de vagas de vários sites, com resultados no Brasil. Precisa de chave de parceiro em careerjet.com/partners/api.',
    precisaChave: true,
    campos: [{ k: 'careerjet', rotulo: 'Chave de API (parceiro)', senha: true }],
    temChave: (c) => !!c.careerjet, buscar: careerjet,
  },
  {
    id: 'findwork', nome: 'Findwork', tipo: 'Internacional', descricao: 'Vagas de tecnologia, muitas remotas.',
    precisaChave: true, tutorial: 'findwork',
    campos: [{ k: 'findwork', rotulo: 'Token', senha: true }],
    temChave: (c) => !!c.findwork, buscar: findwork,
  },
];

module.exports = { FONTES };
