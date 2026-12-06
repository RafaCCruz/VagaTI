// Carta de apresentação e preparação para entrevista, a partir da vaga e do seu currículo.
// Regra de honestidade: só usa competências que você confirmou e exemplos que estão no seu currículo.

const { norm } = require('./text');
const { extractSkills } = require('./skills');
const { niveis } = require('./matcher');
const { estruturar } = require('./tailor');

// Linhas do currículo (projetos e experiência) que citam uma competência
function evidencias(perfil, competencia) {
  const S = estruturar(perfil.cvTexto || '');
  const alvo = norm(competencia);
  const linhas = [...(S.projetos || []), ...(S.experiencia || [])];
  return linhas.filter((l) => norm(l).includes(alvo) && l.length > 15).map((l) => l.slice(0, 140));
}

// "NOME SOBRENOME" -> "Nome Sobrenome" (preposições ficam minúsculas)
const PREPOSICOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
function nomeProprio(nome) {
  return String(nome || '').trim().toLowerCase().split(/\s+/)
    .map((p, i) => (i > 0 && PREPOSICOES.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ');
}

function tipoVaga(vaga) {
  const lv = niveis(vaga);
  if (lv.estagio && !lv.junior) return 'uma vaga de estágio';
  if (lv.junior && !lv.estagio) return 'uma vaga júnior';
  return 'uma vaga de estágio ou júnior';
}

function montarCarta(perfil, vaga, batidas) {
  const empresa = vaga.empresa ? ` ${vaga.empresa}` : ' de vocês';
  const paragrafos = [];
  paragrafos.push(`Olá, equipe de recrutamento${vaga.empresa ? ` da${empresa}` : ''}.`);
  paragrafos.push(`Meu nome é ${nomeProprio(perfil.nome) || '[seu nome]'} e venho me candidatar a ${tipoVaga(vaga)} como ${vaga.titulo}.`);

  if (batidas.length) {
    paragrafos.push(`Tenho conhecimento em ${batidas.slice(0, 5).join(', ')}.`);
    const comProva = batidas.filter((s) => evidencias(perfil, s).length > 0).slice(0, 2);
    for (const s of comProva) {
      paragrafos.push(`Na prática, usei ${s} em um dos meus projetos: ${evidencias(perfil, s)[0]}`);
    }
  }
  const praticas = (perfil.extras || []).slice(0, 2);
  if (praticas.length) {
    paragrafos.push(`Também pratiquei: ${praticas.map((p) => `${p.nome} (${p.descricao})`).join('; ')}.`);
  }

  paragrafos.push('Tenho interesse nesta oportunidade porque quero evoluir na área e contribuir com entregas de qualidade, aprendendo com a equipe desde o início.');
  paragrafos.push('Fico à disposição para uma conversa. Obrigado pela atenção.');
  paragrafos.push(`${nomeProprio(perfil.nome)}${perfil.email ? `\n${perfil.email}` : ''}${perfil.telefone ? ` · ${perfil.telefone}` : ''}`.trim());
  return paragrafos.join('\n\n');
}

// Perguntas prováveis, com dica baseada no seu currículo
function montarPerguntas(perfil, vaga, batidas, exigidas) {
  const perguntas = [
    { pergunta: 'Fale um pouco sobre você.', dica: 'Use 30 a 60 segundos: formação, o que você constrói e o que busca agora.' },
    { pergunta: `Por que você quer a vaga de ${vaga.titulo}${vaga.empresa ? ` na ${vaga.empresa}` : ''}?`, dica: 'Relacione o que a vaga faz com um projeto seu que você gostou.' },
    { pergunta: 'Qual é o seu maior ponto forte?', dica: 'Escolha um ponto e dê um exemplo real de quando ele apareceu.' },
    { pergunta: 'Conte uma dificuldade que você superou.', dica: 'Use o formato: situação, o que você fez, resultado.' },
    { pergunta: 'Onde você se vê daqui a dois anos?', dica: 'Mostre interesse em crescer na área, sem prometer tempo nem cargo exato.' },
    { pergunta: 'Quando você consegue começar?', dica: 'Informe a sua disponibilidade real de horas por semana e a data de início.' },
  ];

  // perguntas técnicas: uma por competência exigida que você tem (até 5)
  for (const s of batidas.slice(0, 5)) {
    const provas = evidencias(perfil, s);
    perguntas.push({
      pergunta: `Como você usou ${s}? Dê um exemplo.`,
      dica: provas.length
        ? `No seu currículo: “${provas[0]}”. Explique o problema, a sua parte e o resultado.`
        : `Não encontrei um projeto seu com ${s}. Se você estudou, conte o que fez e o que aprendeu, sem exagerar.`,
    });
  }

  // competências exigidas que você ainda não tem: prepare uma resposta honesta
  const faltando = exigidas.filter((s) => !batidas.includes(s)).slice(0, 2);
  for (const s of faltando) {
    perguntas.push({
      pergunta: `A vaga pede ${s}. Você tem experiência com isso?`,
      dica: 'Seja honesto: diga o que já conhece e o que pretende aprender. Recrutadores valorizam isso.',
    });
  }
  return perguntas;
}

// Monta a carta e as perguntas de entrevista para uma vaga
function prepararVaga({ perfil, vaga, batidas, exigidas }) {
  return {
    carta: montarCarta(perfil, vaga, batidas || []),
    perguntas: montarPerguntas(perfil, vaga, batidas || [], exigidas || extractSkills(vaga.titulo || '')),
  };
}

module.exports = { prepararVaga, evidencias };
