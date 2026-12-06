// Nota do currículo para estágio e júnior de TI.
// Cada critério tem peso; a nota é a soma dos pontos obtidos sobre o total possível.
// As melhorias saem dos critérios que não deram a pontuação cheia, da mais importante para a menos.

const { norm } = require('./text');
const { estruturar } = require('./tailor');

const VERBOS = ['desenvolv', 'criei', 'criar', 'implement', 'automatiz', 'analis', 'reduz', 'otimiz', 'configur',
  'integr', 'lider', 'organiz', 'resolvi', 'atendi', 'document', 'monitor', 'testei', 'construi', 'coordenei',
  'melhorei', 'migrei', 'projetei', 'estrutur'];

const RE_NUMERO = /\d+\s?(%|x\b|vezes|usuarios?|clientes?|pessoas|chamados?|horas?|dias?|meses|projetos?|alunos?|linhas|testes?|mil\b|k\b|reais|r\$)|\d+%|r\$\s?\d/i;
const RE_DISPONIBILIDADE = /disponibilidade|h\/dia|horas? por (dia|semana)|h\/semana|horas semanais|inicio imediato|início imediato|disponivel|disponível|data de inicio|início em/;

function criterio(nome, peso, pontos, dica, melhoria) {
  return { nome, peso, pontos: Math.round(Math.min(peso, Math.max(0, pontos)) * 10) / 10, dica, melhoria };
}

function avaliarCurriculo(perfil) {
  const texto = perfil.cvTexto || '';
  const t = norm(texto);
  const S = estruturar(texto);
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const entradasProj = (S.projetos || []).filter((l) => l.length > 20).length;
  const expLinhas = (S.experiencia || []).filter((l) => l.length > 20).length;
  const numerosLinhas = linhas.filter((l) => RE_NUMERO.test(l) && l.length > 15).length;
  const verbosUsados = VERBOS.filter((v) => t.includes(v)).length;
  const secoes = Object.keys(S).length;
  const contatos = [perfil.email, perfil.telefone, perfil.cidade && perfil.estado, perfil.linkedin || perfil.github].filter(Boolean).length;
  const skills = (perfil.skills || []).length;

  const criterios = [
    criterio('Contatos completos', 10, contatos >= 4 ? 10 : contatos * 2.5,
      `${contatos} de 4 contatos preenchidos (e-mail, telefone, cidade/UF, LinkedIn ou GitHub).`,
      'Preencha e-mail, telefone, cidade/UF e LinkedIn ou GitHub em “Seus dados”. Recrutadores procuram esses contatos logo no topo.'),
    criterio('Resumo ou objetivo', 6, S.resumo ? 6 : 0,
      S.resumo ? 'Há um resumo no currículo.' : 'Não há resumo no currículo.',
      'Escreva um resumo de 2 a 3 linhas: quem você é, o que sabe fazer e o tipo de vaga que busca.'),
    criterio('Competências técnicas', 10, skills >= 10 ? 10 : skills >= 6 ? 6 : skills * 0.6,
      `${skills} competências reconhecidas.`,
      'Liste pelo menos 10 tecnologias ou ferramentas que você realmente domina. Vagas e sistemas de triagem buscam termos específicos.'),
    criterio('Projetos com descrição', 12, entradasProj >= 2 ? 12 : entradasProj * 6,
      `${entradasProj} projeto(s) com descrição.`,
      'Descreva pelo menos 2 projetos: o que foi feito, com quais tecnologias e qual foi o resultado.'),
    criterio('Experiência ou prática', 10, expLinhas >= 1 || entradasProj >= 2 ? 10 : 4,
      expLinhas >= 1 ? 'Experiência profissional registrada.' : 'Sem experiência profissional registrada.',
      'Se você não tem emprego formal, destaque estágio, voluntariado ou projetos acadêmicos como experiência prática.'),
    criterio('Resultados com números', 10, numerosLinhas >= 2 ? 10 : numerosLinhas * 5,
      `${numerosLinhas} linha(s) com números ou métricas.`,
      'Quantifique resultados: “reduzi o tempo de resposta em 20%”, “3 projetos com 200 usuários”. Use só números verdadeiros.'),
    criterio('Verbos de ação', 8, verbosUsados >= 4 ? 8 : verbosUsados * 2,
      `${verbosUsados} verbos de ação diferentes.`,
      'Comece cada item com verbo de ação: desenvolvi, implementei, automatizei, analisei, resolvi, organizei.'),
    criterio('Formação', 6, S.formacao ? 6 : 0,
      S.formacao ? 'Formação registrada.' : 'Formação não encontrada.',
      'Inclua sua formação: curso, instituição e período (ou previsão de conclusão).'),
    criterio('Idiomas', 5, /ingles|english|idioma/.test(t) ? 5 : 0,
      /ingles|english|idioma/.test(t) ? 'Idioma citado.' : 'Idioma não citado.',
      'Informe seu nível de inglês (ex.: leitura técnica, intermediário). Muitas vagas de TI exigem.'),
    criterio('Cursos e certificações', 5, S.cursos ? 5 : 0,
      S.cursos ? 'Cursos ou certificações listados.' : 'Nenhum curso ou certificação listado.',
      'Liste cursos e certificações relevantes, com instituição e ano.'),
    criterio('Tamanho adequado', 5, texto.length <= 4000 ? 5 : texto.length <= 5500 ? 2.5 : 0,
      texto.length <= 4000 ? 'Cabe em uma página.' : 'Pode passar de uma página.',
      'Reduza para caber em uma página: retire itens antigos e pouco relevantes para estágio ou júnior.'),
    criterio('Estrutura com títulos padrão', 5, secoes >= 4 ? 5 : secoes >= 2 ? 2.5 : 0,
      `${secoes} seção(ões) identificadas.`,
      'Use títulos padrão e separados: Resumo, Competências, Experiência, Projetos, Formação, Cursos.'),
    criterio('GitHub ou portfólio', 5, perfil.github || perfil.portfolio ? 5 : 0,
      perfil.github || perfil.portfolio ? 'Link de código ou portfólio informado.' : 'Sem GitHub ou portfólio.',
      'Adicione seu GitHub ou portfólio com projetos publicados: para vagas de TI, isso pesa muito.'),
    criterio('Disponibilidade', 3, RE_DISPONIBILIDADE.test(t) ? 3 : 0,
      RE_DISPONIBILIDADE.test(t) ? 'Disponibilidade informada.' : 'Disponibilidade não informada.',
      'Informe sua disponibilidade: carga horária por semana e data de início.'),
  ];

  const total = criterios.reduce((n, c) => n + c.peso, 0);
  const obtido = criterios.reduce((n, c) => n + c.pontos, 0);
  const nota = Math.round((obtido / total) * 100);
  const classe = nota >= 85 ? 'Excelente' : nota >= 70 ? 'Muito bom' : nota >= 50 ? 'Bom, mas pode melhorar' : 'Precisa de ajustes';

  // melhorias: critérios sem a pontuação cheia, do que mais perde para o que menos perde
  const melhorias = criterios
    .filter((c) => c.pontos < c.peso)
    .map((c) => ({ ...c, perda: c.peso - c.pontos }))
    .sort((a, b) => b.perda - a.perda)
    .map((c) => ({ titulo: c.nome, pontosPerdidos: Math.round(c.perda * 10) / 10, texto: c.melhoria }));

  return {
    nota,
    classe,
    criterios: criterios.map((c) => ({ nome: c.nome, pontos: c.pontos, peso: c.peso, dica: c.dica, status: c.pontos >= c.peso ? 'ok' : c.pontos > 0 ? 'parcial' : 'falta' })),
    melhorias,
  };
}

module.exports = { avaliarCurriculo };
