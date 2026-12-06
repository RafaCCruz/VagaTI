// Ícones de interface: traço de 1,75 px, grade de 24, cor herdada do texto.
// Um elemento com data-icon="nome" recebe o desenho automaticamente, mesmo quando é criado depois.

const CAMINHOS = {
  inicio: '<path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-4v-6h-8v6H4a.5.5 0 0 1-.5-.5z"/>',
  vagas: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  mercado: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  estudos: '<path d="M2.5 6.5 12 3l9.5 3.5L12 10z"/><path d="M6 8.5V14c0 1.5 2.7 3 6 3s6-1.5 6-3V8.5"/>',
  candidaturas: '<path d="M3 13.5 5.5 5h13L21 13.5"/><path d="M3 13.5V19h18v-5.5h-5l-1.5 2h-5l-1.5-2z"/>',
  emails: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  perfil: '<path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14.5 3.5V8H19"/><path d="M10 12.5h6M10 16h6"/>',
  apresentacao: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18"/>',
  globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
  alvo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  mensagem: '<path d="M4 5.5h16v11H9.5L5 20.5v-4H4z"/>',
  camadas: '<path d="m12 3.5 8.5 4.5L12 12.5 3.5 8z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/>',
  olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  estrela: '<path d="m12 3.5 2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9-4.4-4.1 6-.8z"/>',
  lapis: '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="m13.5 7 3 3"/>',
  lista: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="17.5" r=".8"/>',
  pin: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  carta: '<path d="M4 4.5h16v15H4z"/><path d="m4 5 8 7 8-7M8 15.5h8"/>',
  presente: '<rect x="4" y="9" width="16" height="11.5" rx="1.5"/><path d="M3 9h18M12 9v11.5M12 9C10 4.5 7 5 8 7.5S12 9 12 9zm0 0c2-4.5 5-4 4 -2.5S12 9 12 9z"/>',
  predio: '<path d="M5 21V4.5l7-2 7 2V21"/><path d="M9.5 8h1M13.5 8h1M9.5 12h1M13.5 12h1M9.5 16h1M13.5 16h1M3 21h18"/>',
  ferramenta: '<path d="M14.5 6.5a4 4 0 0 0 4.9 4.9l-9.3 9.3a2.1 2.1 0 0 1-3-3l9.3-9.3a4 4 0 0 0-1.9-1.9z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  pasta: '<path d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4.5l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
  dica: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.2.9 1.9V16h5.2v-.2c0-.7.3-1.4.9-1.9A6 6 0 0 0 12 3z"/>',
  maleta: '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3 12.5h18"/>',
  livro: '<path d="M12 6.5C10 5 7 4.5 4 4.5v14c3 0 6 .5 8 2 2-1.5 5-2 8-2v-14c-3 0-6 .5-8 2z"/><path d="M12 6.5v14"/>',
  salvar: '<path d="M5 3.5h11l3 3V20.5H5z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
  atualizar: '<path d="M19.5 11.5A7.5 7.5 0 1 0 17 17"/><path d="M19.5 5v6.5H13"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  externo: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-13a.5.5 0 0 1 .5-.5H10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  sino: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  vazio: '<path d="M3 13.5 5.5 5h13L21 13.5V19H3z"/><path d="M3 13.5h5l1 2h6l1-2h5"/>',
  alerta: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  casa: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 10v9.5h12V10"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  usuario: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
  predio2: '<path d="M4 21V5h10v16M14 9h6v12"/><path d="M7.5 9h3M7.5 12.5h3M7.5 16h3"/>',
  rascunho: '<path d="M5 3.5h9l5 5V20.5H5z"/><path d="M9 13h6M9 16.5h4"/>',
  grafico: '<path d="M4 19.5V4.5M4 19.5h16"/><path d="m7.5 15 4-4 3 3 5-6"/>',
};

function criarIcone(nome) {
  const corpo = CAMINHOS[nome];
  if (!corpo) return null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'icone');
  svg.innerHTML = corpo;
  return svg;
}

// preenche os elementos [data-icon] que ainda estão vazios
function preencherIcones(raiz) {
  const alvos = [];
  if (raiz.nodeType === 1 && raiz.hasAttribute && raiz.hasAttribute('data-icon')) alvos.push(raiz);
  if (raiz.querySelectorAll) alvos.push(...raiz.querySelectorAll('[data-icon]'));
  for (const el of alvos) {
    if (el.querySelector('svg')) continue;
    const svg = criarIcone(el.getAttribute('data-icon'));
    if (svg) el.append(svg);
  }
}

// vigia a tela: elementos criados depois (cartões, modais) também ganham ícone
new MutationObserver((mudancas) => {
  for (const m of mudancas) for (const n of m.addedNodes) preencherIcones(n);
}).observe(document.documentElement, { childList: true, subtree: true });

document.addEventListener('DOMContentLoaded', () => preencherIcones(document.body));
