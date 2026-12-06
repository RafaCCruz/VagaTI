// Currículo adaptado para a vaga (HTML -> PDF) seguindo boas práticas de ATS:
// uma coluna, títulos padrão, objetivo específico, competências com os termos da vaga,
// projetos e experiências mais relevantes primeiro. Não inventa nada: só usa o que
// está no currículo e nas competências que o usuário confirmou.

const { norm, escapeRe } = require('./text');
const { niveis, rotulosNivel } = require('./matcher');
const { extractSkills } = require('./skills');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const BULLET = /^[•\-*·▪►✔✓]\s*/;

// Seções padrão de currículo (PT e EN)
const SECOES = [
  ['resumo', /^(resumo|resumo profissional|sobre mim|perfil|perfil profissional|objetivo|summary|profile|about)$/],
  ['experiencia', /^(experiencias?( profissiona(l|is))?|historico profissional|work experience|experience)$/],
  ['projetos', /^(projetos?( academicos?| pessoais)?|projects?|portfolio)$/],
  ['formacao', /^(formacao( academica)?|formacoes|educacao|academico|education)$/],
  ['cursos', /^(cursos?( complementares| extras| tecnicos)?|cursos e certificacoes|certificacoes?|certificados?|treinamentos?|courses?|certifications?)$/],
  ['habilidades', /^(habilidades( tecnicas)?|competencias( tecnicas)?|skills|tecnologias|conhecimentos( tecnicos)?|stack)$/],
  ['idiomas', /^(idiomas?( e disponibilidade)?|languages?)$/],
  ['voluntariado', /^(voluntariado|volunteer(ing)?)$/],
];

// Título de seção: linha curta, sem ponto final, com até 5 palavras
function detectaSecao(linha) {
  if (linha.length > 45 || /[.!?]$/.test(linha)) return null;
  const n = norm(linha).replace(/[:.\s]+$/, '').trim();
  if (n.split(/\s+/).length > 5) return null;
  const achada = SECOES.find(([, re]) => re.test(n));
  return achada ? achada[0] : null;
}

// "Analista de Dados Júnior | CLT | Híbrido – São Paulo" -> "Analista de Dados Júnior"
function tituloVaga(t) {
  const limpo = String(t || '').split(/\s\|\s|\s[–-]\s/)[0].trim();
  return limpo.length >= 3 ? limpo : String(t || '').trim();
}

// Separa o texto do currículo em seções
function estruturar(texto) {
  const linhas = String(texto || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const secoes = {};
  let atual = null;
  for (const l of linhas) {
    const s = detectaSecao(l);
    if (s) {
      atual = s;
      secoes[s] = secoes[s] || [];
      continue;
    }
    if (atual) secoes[atual].push(l);
  }
  return secoes;
}

// Agrupa linhas em entradas (cargo/projeto + itens)
function entradas(linhas) {
  const saida = [];
  let atual = null;
  for (const l of linhas) {
    if (BULLET.test(l)) {
      if (!atual) { atual = { titulo: '', itens: [] }; saida.push(atual); }
      atual.itens.push(l.replace(BULLET, ''));
    } else if (!atual || atual.itens.length) {
      atual = { titulo: l, itens: [] };
      saida.push(atual);
    } else {
      atual.itens.push(l); // descrição logo abaixo do título
    }
  }
  return saida;
}

// Quantas competências exigidas pela vaga a entrada cita
function relevancia(entrada, exigidas) {
  const achadas = extractSkills(norm(`${entrada.titulo} ${entrada.itens.join(' ')}`));
  return achadas.filter((s) => exigidas.includes(s)).length;
}

// Destaca (em negrito) as competências da vaga que o usuário tem
function destacar(textoEscapado, termos) {
  let r = textoEscapado;
  for (const t of termos) {
    const re = new RegExp('(?<![\\p{L}\\d])(' + escapeRe(esc(t)) + ')(?![\\p{L}\\d])', 'giu');
    r = r.replace(re, '<strong>$1</strong>');
  }
  return r;
}

function renderEntrada(e, termos) {
  return `<div class="ent">${e.titulo ? `<div class="ent-t">${destacar(esc(e.titulo), termos)}</div>` : ''}` +
    (e.itens.length ? `<ul>${e.itens.map((i) => `<li>${destacar(esc(i), termos)}</li>`).join('')}</ul>` : '') +
    '</div>';
}

function tipoVaga(lv) {
  if (lv.estagio && !lv.junior) return 'uma vaga de estágio';
  if (lv.junior && !lv.estagio) return 'uma vaga júnior';
  return 'uma vaga de estágio ou júnior';
}

// Ajustes de espaçamento/fonte para caber em uma página (nível 0 = normal)
function cssCompacto(nivel) {
  if (nivel === 1) return `body{font-size:9.2pt;line-height:1.3}h1{font-size:18pt}h2{margin:9px 0 4px}.ent{margin:3px 0 4px}@page{margin:9mm}`;
  if (nivel >= 2) return `body{font-size:8.6pt;line-height:1.22}h1{font-size:16pt}h2{font-size:9.4pt;margin:7px 0 3px}.ent{margin:2px 0 3px}ul{margin-left:12px}.chip{font-size:8pt}@page{margin:8mm}`;
  return '';
}

function montarHtml({ perfil, vaga, batidas: batidasIn, compacto = 0 }) {
  const batidas = batidasIn || [];
  // sem vaga: prévia geral do currículo, sem objetivo específico
  const geral = !vaga;
  if (geral) vaga = { titulo: 'Currículo', empresa: '', descricao: '', tags: [] };
  const exigidas = extractSkills(norm(`${vaga.titulo} ${(vaga.tags || []).join(' ')} ${vaga.descricao || ''}`));
  const lv = niveis(vaga);
  const S = estruturar(perfil.cvTexto);
  const extras = perfil.extras || [];

  // competências que aparecem em experiência/projetos: só essas podem ser descritas como "prática"
  const textoProva = norm([...(S.experiencia || []), ...(S.projetos || [])].join(' '));
  const provadas = batidas.filter((s) => textoProva.includes(norm(s)) || extractSkills(textoProva).includes(s));

  const empresa = vaga.empresa ? ` na ${vaga.empresa}` : '';
  let objetivo = `Busco ${tipoVaga(lv)} como ${tituloVaga(vaga.titulo)}${empresa}.`;
  if (batidas.length) {
    objetivo += ` Tenho conhecimentos em ${batidas.slice(0, 5).join(', ')}`;
    objetivo += provadas.length ? `, com prática demonstrada em ${provadas.slice(0, 3).join(', ')}.` : '.';
  }

  const contatos = [
    perfil.email,
    perfil.telefone,
    [perfil.cidade, perfil.estado].filter(Boolean).join(' / '),
    perfil.linkedin,
    perfil.github,
    perfil.portfolio,
  ].filter(Boolean).map(esc).join('  •  ');

  // competências: as da vaga que você tem primeiro, depois as demais
  const chips = [...batidas, ...(perfil.skills || []).filter((s) => !batidas.includes(s))]
    .slice(0, 18)
    .map((s) => `<span class="chip${batidas.includes(s) ? ' hit' : ''}">${esc(s)}</span>`)
    .join('');

  // experiência e projetos: os mais relevantes primeiro; o resto vai para "Outras"
  const ordenar = (lista) => {
    const comNota = lista.map((e) => ({ e, n: relevancia(e, exigidas) }));
    const relevantes = comNota.filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.e);
    const outros = comNota.filter((x) => x.n === 0).map((x) => x.e);
    return { relevantes, outros };
  };
  const exp = ordenar(entradas(S.experiencia || []));
  const proj = ordenar(entradas(S.projetos || []));
  const expPrimeiro = exp.relevantes.length >= proj.relevantes.length;

  const blocoExp = (titulo, grupo) => {
    if (!grupo.relevantes.length && !grupo.outros.length) return '';
    const corpo = grupo.relevantes.map((e) => renderEntrada(e, batidas)).join('');
    const outros = grupo.relevantes.length && grupo.outros.length
      ? `<div class="outros"><b>Outras atividades:</b> ${grupo.outros.map((e) => esc(e.titulo || e.itens[0] || '')).filter(Boolean).join(' · ')}</div>`
      : grupo.outros.map((e) => renderEntrada(e, batidas)).join('');
    return `<h2>${titulo}</h2>${corpo}${outros}`;
  };

  const secaoExp = expPrimeiro
    ? blocoExp('Experiência', exp) + blocoExp('Projetos', proj)
    : blocoExp('Projetos', proj) + blocoExp('Experiência', exp);

  const linhasSecao = (chave) => (S[chave] || []).map((l) => `<p>${destacar(esc(l), batidas)}</p>`).join('');
  // detalhamento das tecnologias (o que você escreveu além das chips)
  const detalheHab = (S.habilidades || []).length ? `<div class="detalhe">${linhasSecao('habilidades')}</div>` : '';
  const extrasHtml = extras.length
    ? `<h2>Práticas complementares</h2>${extras.map((x) => `<div class="ent"><div class="ent-t">${destacar(esc(x.nome), batidas)}</div><ul><li>${destacar(esc(x.descricao), batidas)}</li></ul></div>`).join('')}`
    : '';

  const resumoCv = (S.resumo || []).length ? `<p>${destacar(esc(S.resumo.join(' ')), batidas)}</p>` : '';
  const formacao = (S.formacao || []).length ? `<h2>Formação</h2>${linhasSecao('formacao')}` : '';
  const cursos = (S.cursos || []).length ? `<h2>Cursos e certificações</h2>${linhasSecao('cursos')}` : '';
  const idiomas = (S.idiomas || []).length ? `<h2>Idiomas</h2>${linhasSecao('idiomas')}` : '';
  const voluntariado = (S.voluntariado || []).length ? `<h2>Voluntariado</h2>${linhasSecao('voluntariado')}` : '';

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Currículo - ${esc(vaga.titulo)}</title>
<style>
  @page { size: A4; margin: 11mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1f2937; font-size: 10pt; line-height: 1.4; margin: 0; }
  header { border-bottom: 2px solid #2f5d50; padding-bottom: 8px; margin-bottom: 8px; }
  h1 { font-size: 20pt; margin: 0 0 3px; color: #111827; letter-spacing: .2px; }
  .contato { color: #4b5563; font-size: 9pt; }
  .objetivo { margin: 8px 0 2px; }
  h2 { font-size: 10.5pt; color: #2f5d50; text-transform: uppercase; letter-spacing: .6px; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px; margin: 12px 0 5px; }
  p { margin: 2px 0; }
  strong { color: #111827; font-weight: 700; }
  .chips { margin: 2px 0; }
  .chip { display: inline-block; margin: 2px 4px 2px 0; padding: 1px 7px; border-radius: 4px; background: #eef5f1; color: #2f5d50; font-size: 8.8pt; border: 1px solid #e0e7ff; }
  .chip.hit { background: #ecfdf5; color: #065f46; border-color: #a7f3d0; font-weight: 600; }
  .ent { margin: 5px 0 6px; }
  .ent-t { font-weight: 700; color: #111827; }
  ul { margin: 2px 0 0 16px; padding: 0; }
  li { margin: 1px 0; }
  .outros { margin-top: 4px; color: #4b5563; font-size: 9pt; }
${cssCompacto(compacto)}
</style></head>
<body>
<header>
  <h1>${esc(perfil.nome || 'Seu nome')}</h1>
  <div class="contato">${contatos}</div>
</header>
${geral ? '' : `<p class="objetivo"><b>Objetivo:</b> ${destacar(esc(objetivo), batidas)}</p>`}
${resumoCv}
<h2>Competências</h2>
<div class="chips">${chips || '<span class="chip">Adicione competências no app</span>'}</div>
${detalheHab}
${secaoExp}
${extrasHtml}
${formacao}
${cursos}
${idiomas}
${voluntariado}
</body></html>`;
}

// Checklist de boas práticas, mostrado na tela de adaptação
function checklist({ perfil, vaga, paginas }) {
  const texto = perfil.cvTexto || '';
  const batidas = vaga.batidas || [];
  const contatos = !!(perfil.email && perfil.telefone && (perfil.linkedin || perfil.github));
  const comNumero = texto.split('\n').some((l) => /\d/.test(l) && l.length > 25);
  // usa o número real de páginas do PDF gerado; se ainda não foi gerado, estima pelo tamanho
  const cabePagina = paginas ? paginas === 1
    : texto.length + (perfil.extras || []).reduce((n, x) => n + x.descricao.length + x.nome.length, 0) < 3000;
  const textoPagina = paginas
    ? (cabePagina ? 'PDF gerado com 1 página.' : `PDF gerado com ${paginas} páginas: remova projetos ou atividades menos relevantes.`)
    : 'Ainda não gerado: o tamanho será conferido ao gerar o PDF.';
  return [
    { texto: 'Cabe em uma página', ok: cabePagina, dica: textoPagina },
    { texto: 'Contatos no topo (e-mail, telefone, LinkedIn ou GitHub)', ok: contatos,
      dica: contatos ? 'Contatos completos.' : 'Preencha e-mail, telefone e LinkedIn ou GitHub em “Currículo & dados”.' },
    { texto: 'Objetivo específico para a vaga', ok: true, dica: 'Gerado com o cargo e as competências da vaga.' },
    { texto: 'Competências com os mesmos termos da vaga', ok: batidas.length > 0,
      dica: batidas.length ? `Você já tem ${batidas.length}: ${batidas.slice(0, 4).join(', ')}.` : 'Nenhuma competência exigida confirmada ainda.' },
    { texto: 'Projetos e experiências mais relevantes primeiro', ok: true, dica: 'Ordenados pela relação com a vaga.' },
    { texto: 'Uma coluna, sem tabelas, fotos ou ícones', ok: true, dica: 'Formato que o robô de triagem lê corretamente.' },
    { texto: 'Títulos padrão: Experiência, Formação, Competências', ok: true, dica: 'Títulos que os sistemas reconhecem.' },
    { texto: 'Resultados com números', ok: comNumero,
      dica: comNumero ? 'Seu currículo já tem números.' : 'Se for verdade, inclua números: quantidade, tempo ou porcentagem.' },
    { texto: 'Só o que você realmente tem', ok: true, dica: 'Cada competência extra precisa da sua confirmação.' },
  ];
}

module.exports = { montarHtml, checklist, rotulosNivel, estruturar, detectaSecao };
