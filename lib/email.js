// Emails do Gmail (IMAP com senha de app).
// Separa duas coisas: respostas às suas candidaturas e vagas recebidas por email.
// Só lê quando o usuário pede (botão Atualizar).

const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const { norm, tokens, htmlToText } = require('./text');

// busca do próprio Gmail: últimos 60 dias com palavras de recrutamento ou vagas
const CONSULTA = 'newer_than:60d (candidatura OR candidatei OR inscricao OR inscrição OR vaga OR vagas OR "processo seletivo" OR entrevista OR curriculo OR currículo OR recrutamento OR recrutador OR selecao OR seleção OR estagio OR estágio OR junior OR júnior OR oportunidade OR "job alert" OR hiring)';

const RE_RECRUTAMENTO = /candidat|inscri|vaga|processo seletivo|entrevista|curriculo|recrutament|recrutador|selecao|oportunidade|estagio|junior|analise do perfil/;
const RE_RECUSA = /infelizmente|lamentamos|nao seguir|nao sera possivel|nao foi selecionad|decidimos (seguir|nao)|outros candidatos|nao fomos|nao e o momento|nao foi possivel avancar/;
// "convite" sozinho é notificação de rede (ex.: convites de conexão do LinkedIn), não entrevista
const RE_ENTREVISTA = /entrevista|agendar (uma |a )?(conversa|reuniao|call)|convite para (uma |a )?(entrevista|conversa)|teste tecnico|desafio tecnico|proxima etapa/;
const RE_CONFIRMACAO = /recebemos|obrigad[oa] por se candidatar|candidatura (foi )?recebida|confirmamos|sua candidatura|voce se candidatou|candidatura confirmada|candidatura enviada|inscricao confirmada|agradecemos seu interesse/;
// resumo de várias vagas (newsletter), não uma vaga só
const RE_RESUMO = /\b\d+ vagas?\b|vagas? (na|em) sua regiao|se encaixa|essas \d+ vagas/;
// links que só registram cliques ou abrem a ajuda do site, e não levam à vaga
const RE_RASTREIO = /google-analytics|doubleclick|pa-cd\.com|channel-tracking|\/open\?|pixel|\/ajuda|\/help|unsubscribe|descadastr/;
const GENERICAS = new Set(['estagio', 'estagiario', 'junior', 'vaga', 'vagas', 'analista', 'desenvolvedor', 'desenvolvimento', 'software', 'suporte', 'tecnologia', 'informacao', 'programador']);
const SUFIXOS_EMPRESA = new Set(['ltda', 'eireli', 'sa', 'ltd', 'inc', 'servicos', 'servico', 'solucoes', 'solucao', 'brasil', 'grupo', 'comercio', 'industria', 'empresa', 'cia', 'company']);

// Oferta de vaga: alerta de site de emprego ou contato com a palavra vaga/oportunidade
const RE_OFERTA = /\bvagas?\b|oportunidade|alerta de vagas|novas vagas|job alert|hiring|we are hiring|estagio|junior|processo seletivo|oferta de emprego|trabalhe conosco/;
const SITES_VAGA = /linkedin|indeed|gupy|catho|vagas\.com|infojobs|glassdoor|programathor|workana|remotive|himalayas|jobicy|greenhouse|lever|ashby|adzuna|jooble|nerdin|kenoby|revelo|recrut/;
const RE_DESCADASTRO = /unsubscribe|descadastr|cancelar inscri|optout|opt-out|preferences|preferencias/;
const RE_NAO_HUMANO = /no-?reply|noreply|donotreply|do-not-reply|alertas?@|notifica/;

function erroAmigavel(e) {
  // o imapflow devolve "Command failed"; o motivo real fica em authenticationFailed / responseText
  const m = `${(e && e.message) || ''} ${(e && e.responseText) || ''} ${(e && e.serverResponseCode) || ''}`;
  if ((e && e.authenticationFailed) || /AUTHENTICATIONFAILED|Invalid credentials|authentication failed|Invalid login/i.test(m)) {
    return 'Email ou senha de app inválidos. Confira a senha de app (16 letras) e tente de novo.';
  }
  if (/ENOTFOUND|ETIMEDOUT|ECONNREFUSED|getaddrinfo|network/i.test(m)) {
    return 'Não consegui conectar ao Gmail. Verifique a internet.';
  }
  return 'Não consegui ler o email agora. Tente de novo em alguns minutos.';
}

async function conectar({ email, senha }) {
  const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: { user: email, pass: senha },
    logger: false,
  });
  await client.connect();
  return client;
}

// Só testa o login (não lê nada)
async function testar(cfg) {
  const client = await conectar(cfg);
  await client.logout().catch(() => {});
  return true;
}

// Busca as mensagens de recrutamento e de vagas da caixa de entrada
async function buscarMensagens(cfg, limite = 80) {
  const client = await conectar(cfg);
  try {
    const lock = await client.getMailboxLock('INBOX');
    try {
      const uids = await client.search({ gmraw: CONSULTA }, { uid: true });
      const alvo = uids.slice(-limite);
      const itens = [];
      if (alvo.length) {
        for await (const msg of client.fetch(alvo, { source: true, uid: true }, { uid: true })) {
          const p = await simpleParser(msg.source);
          const corpo = (p.text || htmlToText(p.html || '') || '').replace(/\s+/g, ' ').trim();
          itens.push({
            uid: msg.uid,
            de: (p.from && p.from.text) || '',
            deNome: (p.from && p.from.value && p.from.value[0] && p.from.value[0].name) || '',
            deEndereco: (p.from && p.from.value && p.from.value[0] && p.from.value[0].address) || '',
            assunto: p.subject || '(sem assunto)',
            data: p.date ? p.date.toISOString() : '',
            texto: corpo,
          });
        }
      }
      return itens;
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
}

function classificar(texto) {
  const t = norm(texto);
  if (RE_RECUSA.test(t)) return 'recusa';
  if (RE_ENTREVISTA.test(t)) return 'entrevista';
  if (RE_CONFIRMACAO.test(t)) return 'confirmacao';
  return 'outro';
}

// Liga o email à candidatura pela empresa ou por palavras-chave do cargo
function vincular(texto, candidaturas) {
  // pontuação vira espaço, para "RS3." contar como "rs3"
  const achadas = new Set(tokens(norm(texto).replace(/[^a-z0-9]+/g, ' ')));
  let melhor = null;
  let melhorNota = 0;
  for (const c of candidaturas) {
    let nota = 0;
    // a palavra principal do nome da empresa (ex.: "RS3" de "RS3 SERVICOS GERAIS LTDA")
    const nomeEmpresa = tokens(c.empresa || '').filter((w) => !SUFIXOS_EMPRESA.has(w));
    if (nomeEmpresa.some((w) => achadas.has(w))) nota += 3;
    const palavrasCargo = tokens(c.titulo || '').filter((w) => w.length >= 4 && !GENERICAS.has(w));
    nota += palavrasCargo.filter((w) => achadas.has(w)).length;
    if (nota > melhorNota && nota >= 2) {
      melhorNota = nota;
      melhor = c;
    }
  }
  return melhor ? { vagaId: melhor.vagaId, titulo: melhor.titulo, empresa: melhor.empresa } : null;
}

// É uma oferta de vaga? (alerta de site de emprego, recrutador ou anúncio)
function ehOferta(m) {
  const assunto = norm(m.assunto);
  const remetente = norm(`${m.de} ${m.deEndereco}`);
  const corpo = norm(m.texto.slice(0, 800));
  if (RE_DESCADASTRO.test(assunto)) return false;
  const temPalavra = RE_OFERTA.test(assunto) || RE_OFERTA.test(corpo);
  const deSite = SITES_VAGA.test(remetente);
  const pedeCandidatura = /candidat|aplicar|apply|inscreva|se inscreva/.test(corpo);
  return temPalavra && (deSite || RE_OFERTA.test(assunto) || pedeCandidatura);
}

// Link da vaga dentro do email (evita descadastro, imagens e links de rastreio simples)
function linkDaVaga(texto) {
  const links = (texto.match(/https?:\/\/[^\s<>"')\]]+/g) || []).map((l) => l.replace(/[.,;]+$/, ''));
  const bons = links.filter((l) => !RE_DESCADASTRO.test(norm(l)) && !RE_RASTREIO.test(l.toLowerCase())
    && !/\.(png|jpe?g|gif|svg|css|ico)(\?|$)/i.test(l));
  return bons.find((l) => /vaga|job|career|carreira|apply|candidat|opening|position|gupy|greenhouse|lever|ashby/i.test(l)) || bons[0] || '';
}

// Nome da empresa a partir do remetente (vazio quando é um endereço automático)
function empresaDe(m) {
  const nome = String(m.deNome || '').replace(/["']/g, '').trim();
  if (!nome || RE_NAO_HUMANO.test(norm(m.deEndereco || '')) || /^(vagas|jobs|alertas?|noreply)$/i.test(nome)) return '';
  return nome;
}

// Local aproximado: "Cidade - UF" no texto, ou remoto
function localDe(texto) {
  const t = norm(texto);
  if (/remoto|home ?office|remote/.test(t)) return 'Remoto';
  const m = texto.match(/([A-ZÀ-Ú][\p{L}]+(?: [A-ZÀ-Ú][\p{L}]+)*)\s*[-–\/,]\s*([A-Z]{2})\b/u);
  return m ? `${m[1]} - ${m[2]}` : 'Não informado';
}

// Transforma o email numa vaga (campos iguais aos das outras fontes)
function ofertaDe(m) {
  const texto = m.texto || '';
  return {
    uid: m.uid,
    titulo: String(m.assunto).replace(/^(re|fwd?|fw|enc):\s*/i, '').trim(),
    empresa: empresaDe(m),
    local: localDe(`${m.assunto} ${texto.slice(0, 600)}`),
    remoto: /remoto|home ?office|remote/.test(norm(`${m.assunto} ${texto.slice(0, 600)}`)),
    url: linkDaVaga(texto),
    data: m.data,
    de: m.de,
    trecho: texto.slice(0, 240),
    // texto limpo: sem HTML e sem links de rastreio
    descricao: htmlToText(texto).replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 4000),
  };
}

// prévia curta, sem links longos (rastreamento) nem espaços sobrando
function limpoParaTrecho(texto) {
  return String(texto || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 240);
}

// Junta tudo: respostas às candidaturas e ofertas de vagas, ordenados por data
function analisar(mensagens, candidaturas) {
  const ordenar = (lista) => lista.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const respostas = [];
  const ofertas = [];
  for (const m of mensagens) {
    const base = `${m.assunto} ${m.texto}`;
    const tipo = classificar(base);
    const candidatura = vincular(`${m.assunto} ${m.de} ${m.texto}`, candidaturas);
    // resposta: ligada a uma candidatura ou com tipo claro (entrevista, confirmação, recusa)
    if (candidatura || tipo !== 'outro') {
      respostas.push({
        uid: m.uid,
        de: m.de,
        assunto: m.assunto,
        data: m.data,
        trecho: limpoParaTrecho(m.texto),
        tipo,
        candidatura,
      });
    } else if (ehOferta(m) && !RE_RESUMO.test(norm(m.assunto))) {
      // oferta: alerta de site de emprego ou recrutador oferecendo uma vaga
      ofertas.push(ofertaDe(m));
    }
  }
  return { respostas: ordenar(respostas), ofertas: ordenar(ofertas) };
}

module.exports = { testar, buscarMensagens, analisar, classificar, vincular, erroAmigavel, ehOferta, ofertaDe, linkDaVaga, limpoParaTrecho };
