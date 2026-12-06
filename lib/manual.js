// Vagas que você encontrou fora do app (Google, LinkedIn, site da empresa etc.) e colou aqui.
// O texto vem de você, então não há busca automatizada em sites de terceiros.

const crypto = require('crypto');
const { norm } = require('./text');

const MIN_DESCRICAO = 80; // sem texto suficiente a compatibilidade não tem como ser calculada

function criarVagaManual({ titulo, empresa, local, url, remoto, descricao }) {
  const t = String(titulo || '').trim();
  const d = String(descricao || '').trim();
  const link = String(url || '').trim();
  const emp = String(empresa || '').trim();

  if (!t) throw new Error('Informe o título da vaga.');
  if (d.length < MIN_DESCRICAO) {
    throw new Error(`Cole a descrição completa da vaga (pelo menos ${MIN_DESCRICAO} caracteres). É ela que mostra a compatibilidade.`);
  }
  if (link && !/^https?:\/\//i.test(link)) throw new Error('O link precisa começar com http:// ou https://.');

  const agora = Date.now();
  const hash = crypto.createHash('sha1').update(norm(`${t}|${emp}|${link}`)).digest('hex').slice(0, 12);
  const localTxt = String(local || '').trim().slice(0, 120);

  return {
    id: `man-${hash}`,
    fonte: 'Manual',
    titulo: t.slice(0, 160),
    empresa: emp.slice(0, 120) || 'Não informada',
    local: localTxt || (remoto ? 'Remoto' : 'Não informado'),
    remoto: !!remoto,
    url: link,
    data: new Date(agora).toISOString(),
    salario: '',
    tags: [],
    descricao: d.slice(0, 20000),
    descricaoParcial: false,
    completa: true,
    coletadaEm: agora,
    criadoEm: agora,
  };
}

module.exports = { criarVagaManual, MIN_DESCRICAO };
