// Alertas de vagas em segundo plano: decide quais vagas merecem um aviso,
// sem repetir o mesmo aviso duas vezes.

const LIMITE_HISTORICO = 400;

// lista: vagas já com compatibilidade (campo compatibilidade). ja: ids já avisados.
function selecionarAlertas({ lista, minimo, ja = [] }) {
  const vistos = new Set(ja);
  return lista
    .filter((v) => v.compatibilidade >= minimo && !vistos.has(v.id))
    .sort((a, b) => b.compatibilidade - a.compatibilidade);
}

// Acrescenta os novos avisos ao histórico (mantém só os mais recentes)
function atualizarHistorico(ja, novos) {
  return [...new Set([...novos.map((v) => v.id), ...ja])].slice(0, LIMITE_HISTORICO);
}

// Texto curto da notificação
function textoNotificacao(novos) {
  if (!novos.length) return null;
  const topo = novos[0];
  const titulo = novos.length === 1
    ? `Vaga com ${topo.compatibilidade.toFixed(1).replace('.', ',')}% de compatibilidade`
    : `${novos.length} vagas novas com boa compatibilidade`;
  const corpo = novos.length === 1
    ? `${topo.titulo}${topo.empresa ? ` · ${topo.empresa}` : ''}`
    : `Melhor: ${topo.titulo} (${topo.compatibilidade.toFixed(1).replace('.', ',')}%)`;
  return { titulo, corpo };
}

module.exports = { selecionarAlertas, atualizarHistorico, textoNotificacao, LIMITE_HISTORICO };
