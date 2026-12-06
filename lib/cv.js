// Leitura do currículo (PDF, DOCX, TXT) e extração de contatos

const fs = require('fs');
const path = require('path');

async function extractText(arquivo) {
  const ext = path.extname(arquivo).toLowerCase();
  if (ext === '.pdf') {
    const pdf = require('pdf-parse');
    const { text } = await pdf(fs.readFileSync(arquivo));
    return text || '';
  }
  if (ext === '.docx') {
    const mammoth = require('mammoth');
    const { value } = await mammoth.extractRawText({ path: arquivo });
    return value || '';
  }
  if (ext === '.txt' || ext === '.md') {
    return fs.readFileSync(arquivo, 'utf8');
  }
  throw new Error('Formato não suportado. Use PDF, DOCX ou TXT.');
}

function contacts(texto) {
  const email = (texto.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0] || '';
  const tel = (texto.match(/(?:\+?55\s?)?\(?\b\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}\b/) || [])[0] || '';
  const li = (texto.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_%-]+/i) || [])[0] || '';
  const gh = (texto.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i) || [])[0] || '';
  const comHttp = (u) => (u && !/^https?:\/\//i.test(u) ? 'https://' + u : u);
  return {
    email,
    telefone: tel.trim(),
    linkedin: comHttp(li),
    github: comHttp(gh),
  };
}

// Chuta o nome do candidato pelas primeiras linhas (o usuário pode corrigir depois)
function guessName(texto) {
  const ignorar = /curriculo|currículo|resume|curriculum|vitae|desenvolvedor|analista|estagi|junior|júnior|engenheiro/i;
  for (const linha of texto.split(/\r?\n/).slice(0, 10)) {
    const l = linha.trim();
    const partes = l.split(/\s+/);
    if (l.length >= 5 && l.length <= 50 && partes.length >= 2 && partes.length <= 5 &&
        /^[A-Za-zÀ-ÿ' ]+$/.test(l) && !ignorar.test(l)) {
      return l;
    }
  }
  return '';
}

module.exports = { extractText, contacts, guessName };
