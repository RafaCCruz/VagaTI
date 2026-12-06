// Mercado e lacunas: conta as competências que as vagas pedem, compara com o seu perfil
// e monta o plano de estudos. Usa só as vagas que você já tem no app.

const matcher = require('./matcher');
const { recursosDe, projetoDe, dicaDe } = require('./recursos');

const TOP = 20;
const SEMANAS = 6;

function analisarMercado(vagas, profile, { metas = [] } = {}) {
  const minhas = new Set(profile.skills || []);
  const contagem = new Map(); // competência -> { vagas, obrigatoriaEm }
  const lista = (vagas || []).filter((v) => v);

  for (const v of lista) {
    const sc = matcher.pontuar(v, profile);
    for (const s of sc.exigidas) {
      const c = contagem.get(s) || { vagas: 0, obrigatoriaEm: 0 };
      c.vagas += 1;
      if (sc.requeridas.includes(s)) c.obrigatoriaEm += 1;
      contagem.set(s, c);
    }
  }

  const total = lista.length;
  const todas = [...contagem.entries()]
    .map(([competencia, c]) => ({
      competencia,
      vagas: c.vagas,
      obrigatoriaEm: c.obrigatoriaEm,
      pct: total ? Math.round((c.vagas / total) * 1000) / 10 : 0,
      voce: minhas.has(competencia),
      recursos: recursosDe(competencia),
      projeto: projetoDe(competencia),
      dica: dicaDe(competencia),
    }))
    .sort((a, b) => b.vagas - a.vagas);

  const ranking = todas.slice(0, TOP);
  const forcas = ranking.filter((r) => r.voce);
  const lacunas = ranking.filter((r) => !r.voce);

  // plano: lacunas que se estudam (têm recurso ou projeto); habilidades comportamentais viram dicas
  const estudaveis = todas.filter((r) => !r.voce && !r.dica && (r.recursos.length || r.projeto));
  const plano = estudaveis.slice(0, SEMANAS).map((r, i) => ({
    semana: i + 1,
    foco: r.competencia,
    vagas: r.vagas,
    pct: r.pct,
    obrigatoriaEm: r.obrigatoriaEm,
    projeto: r.projeto,
    recursos: r.recursos,
  }));

  const dicas = todas
    .filter((r) => !r.voce && r.dica)
    .slice(0, 6)
    .map((r) => ({ competencia: r.competencia, vagas: r.vagas, pct: r.pct, dica: r.dica }));

  const metasNormalizadas = (metas || []).map((nome) => {
    const achada = todas.find((r) => r.competencia.toLowerCase() === String(nome).toLowerCase());
    return { nome, vagas: achada ? achada.vagas : 0, pct: achada ? achada.pct : 0 };
  });

  return {
    totalVagas: total,
    ranking,
    forcas,
    lacunas,
    plano,
    dicas,
    metas: metasNormalizadas,
  };
}

module.exports = { analisarMercado };
