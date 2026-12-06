// Agenda: monta um arquivo .ics (abre no Outlook, Google Agenda ou Calendário do Windows)
// e calcula os lembretes das candidaturas.

const DIA_MS = 24 * 60 * 60 * 1000;

const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// "2026-12-10T14:30" -> "20261210T143000" (horário local, sem fuso)
function dataIcs(texto) {
  const m = String(texto || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3]}T${m[4] || '09'}${m[5] || '00'}00`;
}

function somaMinutos(dataIcsTxt, minutos) {
  const m = dataIcsTxt.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/);
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5] + minutos, +m[6]);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Gera o conteúdo de um evento. tipo: 'entrevista' (1 hora) ou 'prazo' (dia inteiro)
function gerarIcs({ titulo, descricao, empresa, dataInicio, tipo, agora = new Date() }) {
  const inicio = dataIcs(dataInicio);
  if (!inicio) throw new Error('Data inválida para a agenda.');
  const carimbo = agora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const resumo = `${tipo === 'prazo' ? 'Prazo' : 'Entrevista'}: ${titulo}${empresa ? ` · ${empresa}` : ''}`;
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VagaTI//Candidaturas//PT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:vagati-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@vagati`,
    `DTSTAMP:${carimbo}`,
  ];
  if (tipo === 'prazo') {
    const dia = inicio.slice(0, 8);
    linhas.push(`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${somaMinutos(dia + 'T000000', 24 * 60).slice(0, 8)}`);
  } else {
    linhas.push(`DTSTART:${inicio}`, `DTEND:${somaMinutos(inicio, 60)}`);
  }
  linhas.push(`SUMMARY:${escIcs(resumo)}`, `DESCRIPTION:${escIcs(descricao || '')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return linhas.join('\r\n') + '\r\n';
}

// Lembretes de uma lista de candidaturas. Cada item: {vagaId, titulo, empresa, status, prazo, entrevista, atualizadoEm}
function lembretes(candidaturas, agora = new Date()) {
  const saida = [];
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
  for (const c of candidaturas) {
    const rot = `${c.titulo}${c.empresa ? ` · ${c.empresa}` : ''}`;
    if (c.entrevista) {
      const t = new Date(c.entrevista).getTime();
      if (!isNaN(t) && t >= agora.getTime() - 60 * 60 * 1000 && t - agora.getTime() <= 3 * DIA_MS) {
        saida.push({ vagaId: c.vagaId, prioridade: 1, tipo: 'entrevista', texto: `Entrevista em ${new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}: ${rot}` });
      }
    }
    if (c.prazo && ['aguardando', 'verificar'].includes(c.status)) {
      const p = new Date(c.prazo + 'T00:00:00').getTime();
      if (!isNaN(p)) {
        const dias = Math.round((p - hoje) / DIA_MS);
        if (dias < 0) saida.push({ vagaId: c.vagaId, prioridade: 0, tipo: 'prazo', texto: `Prazo vencido há ${-dias} dia(s): ${rot}` });
        else if (dias <= 3) saida.push({ vagaId: c.vagaId, prioridade: 1, tipo: 'prazo', texto: `Prazo em ${dias === 0 ? 'hoje' : `${dias} dia(s)`}: ${rot}` });
      }
    }
    if (c.status === 'enviada' && c.atualizadoEm) {
      const dias = Math.floor((agora.getTime() - new Date(c.atualizadoEm).getTime()) / DIA_MS);
      if (dias >= 7) saida.push({ vagaId: c.vagaId, prioridade: 2, tipo: 'followup', texto: `Sem resposta há ${dias} dias: vale mandar um follow-up em ${rot}` });
    }
  }
  return saida.sort((a, b) => a.prioridade - b.prioridade);
}

module.exports = { gerarIcs, lembretes, dataIcs };
