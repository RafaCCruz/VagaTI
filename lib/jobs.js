// Descrição completa da vaga (quando a fonte só traz trecho) e divisão em seções

const { htmlToText, norm } = require('./text');

const UA = 'VagaTI/1.0 (aplicativo pessoal de busca de vagas)';

// Busca a página da vaga e extrai o texto principal (descrição completa)
async function buscarDescricaoCompleta(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  let html = await r.text();
  html = html
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '');
  const m = html.match(/<(main|article)[\s\S]*?<\/\1>/i);
  const texto = htmlToText(m ? m[0] : html);
  if (texto.length < 200) throw new Error('página sem descrição legível');
  return texto;
}

// Títulos de seção reconhecidos (PT e EN)
const TITULOS = [
  ['Sobre a vaga', /sobre (a )?(vaga|oportunidade|empresa|nos|o time|a equipe)|descricao( da vaga)?|about (the )?(job|role|us|company|position)|overview|summary|sobre/],
  ['Responsabilidades', /responsabilidade|atribuic|atividade|o que voce (vai|ira) fazer|o que fazer|principais (tarefas|desafios)|tarefas|what you('| wi)ll do|responsibilit|your role|the role|day[- ]to[- ]day|what you do/],
  ['Requisitos', /requisito|qualificac|o que (procuramos|esperamos|buscamos|voce precisa)|perfil|conhecimento|requirement|qualification|what we('| a)re looking for|what you (bring|have|need)|you have|must have|nice to have|diferencia|who you are|skills/],
  ['Benefícios', /beneficio|oferecemos|o que oferecemos|vantagen|what we offer|benefits|perks|remuneracao|pacote/],
];

// Quebra o texto da vaga em seções (Sobre, Responsabilidades, Requisitos, Benefícios, ...)
function parseSections(texto) {
  const linhas = String(texto || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const secoes = [];
  let atual = null;
  const iniciar = (titulo) => {
    atual = { titulo, itens: [] };
    secoes.push(atual);
  };

  for (const bruta of linhas) {
    const n = norm(bruta).replace(/[:!]+$/, '').trim();
    const palavras = n.split(/\s+/).length;
    const pareceTitulo =
      (bruta.endsWith(':') && bruta.length <= 70) ||
      (palavras <= 4 && bruta.length <= 40 && !/[.!?]$/.test(bruta));
    if (pareceTitulo) {
      const achado = TITULOS.find(([, re]) => re.test(n));
      if (achado) { iniciar(achado[0]); continue; }
      if (bruta.endsWith(':') && bruta.length <= 70) { iniciar(bruta.replace(/:$/, '')); continue; }
    }
    if (!atual) iniciar('Descrição da vaga');
    const item = bruta
      .replace(/^[\s•\-*·▪►✔✓✅➢>]+/, '')
      .replace(/^\d+[.)]\s+/, '')
      .trim();
    if (item) atual.itens.push(item);
  }
  return secoes.filter((s) => s.itens.length);
}

module.exports = { buscarDescricaoCompleta, parseSections };
