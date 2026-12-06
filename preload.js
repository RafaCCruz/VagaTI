// Ponte segura entre a interface (src/) e o processo principal (main.js)

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vagatiApi', {
  init: () => ipcRenderer.invoke('app:init'),
  salvarPerfil: (dados) => ipcRenderer.invoke('profile:save', dados),
  salvarSkills: (lista) => ipcRenderer.invoke('profile:skills', lista),
  importarCurriculo: () => ipcRenderer.invoke('cv:import'),
  apagarResposta: (chave) => ipcRenderer.invoke('answers:delete', chave),
  salvarConfig: (cfg) => ipcRenderer.invoke('settings:save', cfg),
  temVideoTutorial: (id) => ipcRenderer.invoke('tutorial:video', id),

  buscarVagas: (opts) => ipcRenderer.invoke('jobs:search', opts),
  listarVagas: (niveis) => ipcRenderer.invoke('jobs:list', niveis),
  detalheVaga: (id) => ipcRenderer.invoke('jobs:detail', id),
  adaptarCurriculo: (id) => ipcRenderer.invoke('jobs:tailor', id),
  analiseCurriculo: (id) => ipcRenderer.invoke('cv:analise', id),
  responderCompetencia: (dados) => ipcRenderer.invoke('cv:responder', dados),
  analiseGeralCv: () => ipcRenderer.invoke('cv:analiseGeral'),
  mostrarBoasVindas: (valor) => ipcRenderer.invoke('app:mostrarBoasVindas', valor),
  pdfGeralCv: () => ipcRenderer.invoke('cv:pdfGeral'),
  abrirLink: (url) => ipcRenderer.invoke('url:open', url),
  abrirArquivo: (caminho) => ipcRenderer.invoke('file:open', caminho),

  inscricaoManual: (id) => ipcRenderer.invoke('apply:manual', id),
  mudarStatus: (id, status) => ipcRenderer.invoke('apply:status', { id, status }),
  removerCandidatura: (id) => ipcRenderer.invoke('apply:remove', id),
  atualizarCandidatura: (id, campos) => ipcRenderer.invoke('apply:atualizar', { id, campos }),
  agendaCandidatura: (id, tipo) => ipcRenderer.invoke('apply:ics', { id, tipo }),
  preparoVaga: (id) => ipcRenderer.invoke('vaga:preparo', id),
  salvarTexto: (nome, texto) => ipcRenderer.invoke('vaga:salvarTexto', { nome, texto }),
  alertasConfig: () => ipcRenderer.invoke('alertas:config'),
  alertasSalvar: (c) => ipcRenderer.invoke('alertas:salvar', c),
  alertasTestar: () => ipcRenderer.invoke('alertas:testar'),
  lembretes: () => ipcRenderer.invoke('apply:lembretes'),
  mercadoAnalise: () => ipcRenderer.invoke('mercado:analise'),
  marcarEstudo: (chave, feito) => ipcRenderer.invoke('estudo:marcar', { chave, feito }),
  estudoMeta: (acao, nome) => ipcRenderer.invoke('estudo:meta', { acao, nome }),
  colarVaga: (campos) => ipcRenderer.invoke('vaga:colar', campos),
  removerVagaColada: (id) => ipcRenderer.invoke('vaga:removerColada', id),

  emailConfig: () => ipcRenderer.invoke('email:config'),
  emailSalvar: (dados) => ipcRenderer.invoke('email:salvar', dados),
  emailDesconectar: () => ipcRenderer.invoke('email:desconectar'),
  emailBuscar: () => ipcRenderer.invoke('email:buscar'),
  emailCache: () => ipcRenderer.invoke('email:cache'),
  emailAdicionarVaga: (uid) => ipcRenderer.invoke('email:adicionarVaga', uid),
});
