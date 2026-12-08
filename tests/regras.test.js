// Testes das regras do VagaTI. Rodar com: npm test
const test = require('node:test');
const assert = require('node:assert/strict');

const { extractSkills } = require('../lib/skills');
const { pontuar, classificarExigencias, niveis, faixa } = require('../lib/matcher');
const { estruturar, detectaSecao, montarHtml, checklist } = require('../lib/tailor');
const { classificar, vincular, ehOferta, analisar } = require('../lib/email');
const { selecionarAlertas, atualizarHistorico, textoNotificacao } = require('../lib/alertas');
const { gerarIcs, lembretes } = require('../lib/agenda');
const { prepararVaga } = require('../lib/preparo');
const { avaliarCurriculo } = require('../lib/nota-cv');

const CV = `Maria Silva
maria@teste.com
RESUMO
Estudante de sistemas com foco em web.
EXPERIÊNCIA PROFISSIONAL
Suporte técnico N2 em empresa de TI
- Reduzi o tempo de resposta em 20% com triagem de chamados
- Atendi 150 chamados por mês em Linux e Windows Server
PROJETOS
Loja virtual em React e Node.js
- Desenvolvi o carrinho de compras com testes automatizados
FORMAÇÃO
Análise e Desenvolvimento de Sistemas
IDIOMAS
Inglês técnico (leitura)`;

test('competências reconhecem sinônimos', () => {
  assert.ok(extractSkills('experiência com help desk e TDD').includes('Suporte técnico'));
  assert.ok(extractSkills('experiência com help desk e TDD').includes('Testes automatizados'));
  assert.ok(extractSkills('trabalho com containers na infra').includes('Docker'));
});

test('exigidas e desejáveis são separadas pela frase do texto', () => {
  const texto = 'Requisitos: Python e SQL.\nDiferencial: Docker e Kubernetes.';
  const { requeridas, desejaveis } = classificarExigencias(texto.toLowerCase());
  assert.ok(requeridas.includes('Python'));
  assert.ok(requeridas.includes('SQL'));
  assert.ok(desejaveis.includes('Docker'));
  assert.ok(!requeridas.includes('Docker'));
});

test('compatibilidade chega a 100% só com todas as exigidas, e usa uma casa decimal', () => {
  const vaga = { titulo: 'Estágio em Desenvolvimento', descricao: 'Requisitos: Python, SQL e Git.', tags: [] };
  const parcial = pontuar(vaga, { skills: ['Python'] });
  assert.ok(parcial.pct < 100);
  assert.equal(parcial.pct, Math.round(parcial.pct * 10) / 10);
  const total = pontuar(vaga, { skills: ['Python', 'SQL', 'Git'] });
  assert.equal(total.pct, 100);
});

test('vaga com poucas competências não mostra 100% (limite provisório)', () => {
  const vaga = { titulo: 'Estágio', descricao: 'Requisitos: Python e SQL.', tags: [] };
  const sc = pontuar(vaga, { skills: ['Python', 'SQL'] });
  assert.equal(sc.poucaInfo, true);
  assert.ok(sc.pct <= 75);
});

test('competência desejável pesa menos que a obrigatória', () => {
  const vaga = { titulo: 'Estágio', descricao: 'Requisitos: Python e Java.\nDiferencial: Docker.', tags: [] };
  const so_python = pontuar(vaga, { skills: ['Python'] });
  const python_e_docker = pontuar(vaga, { skills: ['Python', 'Docker'] });
  const python_e_java = pontuar(vaga, { skills: ['Python', 'Java'] });
  // Docker (desejável) ajuda, mas menos do que Java (obrigatória)
  assert.ok(python_e_docker.pct > so_python.pct);
  assert.ok(python_e_java.pct > python_e_docker.pct);
});

test('níveis e faixa de localização', () => {
  assert.ok(niveis({ titulo: 'Estágio em TI', descricao: '' }).estagio);
  assert.ok(niveis({ titulo: 'Desenvolvedor Júnior', descricao: '' }).junior);
  assert.ok(niveis({ titulo: 'Desenvolvedor Sênior', descricao: '' }).senior);
  assert.equal(faixa({ titulo: 'x', local: 'Remoto', remoto: true }, {}), 'home');
  assert.equal(faixa({ titulo: 'x', local: 'Recife, PE' }, { cidade: 'Recife', estado: 'PE' }), 'perto');
});

test('seções do currículo são reconhecidas com acento e sem acento', () => {
  assert.equal(detectaSecao('EXPERIÊNCIA PROFISSIONAL'), 'experiencia');
  assert.equal(detectaSecao('Experiência profissionais'), 'experiencia');
  assert.equal(detectaSecao('Projetos Acadêmicos'), 'projetos');
  assert.equal(detectaSecao('Suporte técnico N2 em empresa de TI'), null);
  const S = estruturar(CV);
  assert.ok(S.experiencia && S.experiencia.length >= 2);
  assert.ok(S.projetos && S.projetos.length >= 1);
});

test('o currículo gerado não cita prática sem evidência', () => {
  const perfil = { nome: 'Maria', cvTexto: 'Estudante de sistemas.', skills: ['Java'] };
  const html = montarHtml({ perfil, vaga: { titulo: 'Estágio', descricao: 'Java', tags: [] }, batidas: ['Java'] });
  assert.ok(html.includes('Java'));
  assert.ok(!html.includes('prática demonstrada'));
});

test('checklist e nota ficam nos limites', () => {
  const perfil = { cvTexto: CV, email: 'a@b.com', telefone: '1', cidade: 'X', estado: 'PE', linkedin: 'l', skills: ['React'] };
  const itens = checklist({ perfil, vaga: { batidas: ['React'] } });
  assert.ok(itens.length >= 5);
  const nota = avaliarCurriculo(perfil);
  assert.ok(nota.nota >= 0 && nota.nota <= 100);
});

test('emails: classificação, vínculo e ofertas', () => {
  assert.equal(classificar('Infelizmente não seguiremos com sua candidatura'), 'recusa');
  assert.equal(classificar('Convite para entrevista amanhã'), 'entrevista');
  const cands = [{ vagaId: 'a', titulo: 'Estágio em Desenvolvimento de Software', empresa: 'RS3 SERVICOS GERAIS LTDA' }];
  const v = vincular('Recebemos sua candidatura para a vaga na RS3.', cands);
  assert.equal(v && v.vagaId, 'a');
  const alerta = { de: '"Gupy" <no-reply@gupy.io>', deEndereco: 'no-reply@gupy.io', assunto: 'Nova vaga: Estágio em TI', texto: 'Candidate-se em https://portal.gupy.io/job/1' };
  assert.equal(ehOferta(alerta), true);
  const r = analisar([alerta], cands);
  assert.equal(r.ofertas.length, 1);
  assert.equal(r.respostas.length, 0);
});

test('alertas: sem repetir o mesmo aviso', () => {
  const lista = [{ id: 'a', compatibilidade: 85, titulo: 'A' }, { id: 'b', compatibilidade: 40, titulo: 'B' }, { id: 'c', compatibilidade: 90, titulo: 'C' }];
  const novos = selecionarAlertas({ lista, minimo: 80, ja: [] });
  assert.deepEqual(novos.map((v) => v.id), ['c', 'a']);
  const ja = atualizarHistorico([], novos);
  assert.deepEqual(selecionarAlertas({ lista, minimo: 80, ja }), []);
  assert.ok(textoNotificacao(novos).titulo.includes('2 vagas'));
});

test('agenda: arquivo .ics válido para entrevista e prazo', () => {
  const ics = gerarIcs({ titulo: 'Estágio', empresa: 'Acme', dataInicio: '2026-12-10T14:30', tipo: 'entrevista' });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART:20261210T143000'));
  assert.ok(ics.includes('END:VCALENDAR'));
  const prazo = gerarIcs({ titulo: 'Estágio', dataInicio: '2026-12-15', tipo: 'prazo' });
  assert.ok(prazo.includes('DTSTART;VALUE=DATE:20261215'));
});

test('lembretes: entrevista próxima, prazo e follow-up', () => {
  const agora = new Date('2026-12-10T10:00:00');
  const itens = lembretes([
    { vagaId: '1', titulo: 'A', status: 'entrevista', entrevista: '2026-12-10T15:00' },
    { vagaId: '2', titulo: 'B', status: 'aguardando', prazo: '2026-12-11' },
    { vagaId: '3', titulo: 'C', status: 'enviada', atualizadoEm: '2026-12-01T10:00:00' },
  ], agora);
  const tipos = itens.map((i) => i.tipo);
  assert.ok(tipos.includes('entrevista'));
  assert.ok(tipos.includes('prazo'));
  assert.ok(tipos.includes('followup'));
});

test('preparo: carta e perguntas usam só o que está no currículo', () => {
  const perfil = { nome: 'Maria', email: 'a@b.com', cvTexto: CV, skills: ['React', 'Linux', 'Kubernetes'], extras: [] };
  const vaga = { titulo: 'Estágio em TI', empresa: 'Acme', descricao: 'Requisitos: React, Linux e Kubernetes.', tags: [] };
  const { carta, perguntas } = prepararVaga({ perfil, vaga, batidas: ['React', 'Linux'], exigidas: ['React', 'Linux', 'Kubernetes'] });
  assert.ok(carta.includes('Maria'));
  assert.ok(carta.includes('Na prática, usei Linux') || carta.includes('Na prática, usei React'));
  // Kubernetes é exigida e você não tem: não pode aparecer como prática na carta
  assert.ok(!/usei Kubernetes|Tenho conhecimento em [^.]*Kubernetes/.test(carta));
  // mas a entrevista deve perguntar sobre ela, com resposta honesta
  assert.ok(perguntas.some((p) => /Kubernetes/.test(p.pergunta)));
  assert.ok(perguntas.length >= 8);
});

const { criarVagaManual } = require('../lib/manual');

test('mercado: conta competências pedidas, separa forças e lacunas e monta o plano', () => {
  const { analisarMercado } = require('../lib/mercado');
  const vagas = [
    { titulo: 'Estágio', descricao: 'Requisitos: Python, SQL e Docker.', tags: [] },
    { titulo: 'Estágio', descricao: 'Requisitos: Python e Git.', tags: [] },
    { titulo: 'Júnior', descricao: 'Requisitos: Python, Linux e Git.', tags: [] },
  ];
  const r = analisarMercado(vagas, { skills: ['Python', 'Git'] });
  assert.equal(r.totalVagas, 3);
  const py = r.ranking.find((x) => x.competencia === 'Python');
  assert.equal(py.vagas, 3);
  assert.equal(py.pct, 100);
  assert.equal(py.voce, true);
  assert.ok(r.lacunas.some((x) => x.competencia === 'SQL') || r.lacunas.some((x) => x.competencia === 'Linux'));
  assert.ok(r.forcas.every((x) => x.voce));
  assert.ok(r.plano.length >= 1 && r.plano.length <= 4);
  assert.ok(r.plano.every((s) => s.vagas >= 1 && s.vagas <= 3 && s.pct > 0));
  assert.ok(r.plano.every((s) => typeof s.projeto === 'string'));
  // habilidades comportamentais nunca viram semana de curso: viram dica
  assert.ok(r.plano.every((s) => !['Comunicação', 'Organização'].includes(s.foco)));
  assert.ok(r.dicas.every((d) => d.dica.length > 0));
});

test('vaga colada: valida o texto, gera id estavel e entra no calculo de compatibilidade', () => {
  assert.throws(() => criarVagaManual({ titulo: 'Estagio', descricao: 'curta' }), /descri/);
  assert.throws(() => criarVagaManual({ titulo: 'Estagio', url: 'ftp://x', descricao: 'a'.repeat(100) }), /http/);
  const descricao = 'Requisitos: Python e SQL. Voce trabalha com APIs REST e Git em equipe. Diferencial: Docker.';
  const v = criarVagaManual({ titulo: 'Desenvolvedor', empresa: 'Acme', descricao, remoto: true });
  assert.equal(criarVagaManual({ titulo: 'Desenvolvedor', empresa: 'Acme', descricao, remoto: true }).id, v.id);
  assert.equal(v.fonte, 'Manual');
  assert.equal(v.completa, true);
  assert.equal(v.local, 'Remoto');
  const sc = pontuar(v, { skills: ['Python', 'SQL'] });
  assert.ok(sc.requeridas.includes('Python') && sc.pct > 0);
});

const { linkDaVaga, ofertaDe } = require('../lib/email');

test('email: confirmação de candidatura não vira vaga (Infojobs e Vagas.com)', () => {
  const infojobs = {
    uid: 1, de: '"Infojobs" <noreply@infojobs.com.br>', deNome: 'Infojobs', deEndereco: 'noreply@infojobs.com.br',
    assunto: 'Ana, você se candidatou à vaga de Desenvolvedor Júnior.', data: '2026-11-01T10:00:00Z',
    texto: 'Olá, você se candidatou à vaga de Desenvolvedor PLC JÚNIOR E PLENO na Confidencial. Boa sorte!',
  };
  const vagasCom = {
    uid: 2, de: 'Vagas.com <contato@vagas.com.br>', deNome: 'Vagas.com', deEndereco: 'contato@vagas.com.br',
    assunto: 'Candidatura confirmada - Vaga Estagiário/a de Informática (v2845821)', data: '2026-11-02T10:00:00Z',
    texto: 'Agradecemos seu interesse em fazer parte do nosso time. Sua candidatura foi recebida.',
  };
  const r = analisar([infojobs, vagasCom], []);
  assert.equal(r.ofertas.length, 0);
  assert.equal(r.respostas.length, 2);
  assert.ok(r.respostas.every((x) => x.tipo === 'confirmacao'));
});

test('email: newsletter com resumo de várias vagas não vira uma vaga', () => {
  const catho = {
    uid: 3, de: '"Catho" <vagas@catho.com.br>', deNome: 'Catho', deEndereco: 'vagas@catho.com.br',
    assunto: 'Seu perfil se encaixa perfeitamente com essas 7 vagas para Tecnologia', data: '2026-11-03T10:00:00Z',
    texto: 'FARMÁCIA INDIANA e outras empresas contratando na sua região. Vagas de estágio e júnior. Candidate-se em https://www.catho.com.br/vagas/123',
  };
  assert.equal(analisar([catho], []).ofertas.length, 0);
});

test('email: link de rastreio não é usado como link da vaga', () => {
  const texto = 'Veja a vaga: http://www.google-analytics.com/collect?v=1 e também https://www.empresa.com.br/vagas/estagio-ti';
  assert.equal(linkDaVaga(texto), 'https://www.empresa.com.br/vagas/estagio-ti');
});

test('email: convite de rede do LinkedIn não é entrevista e a prévia não tem links', () => {
  const convite = {
    uid: 5, de: 'LinkedIn <notifications-noreply@linkedin.com>', deNome: 'LinkedIn', deEndereco: 'notifications-noreply@linkedin.com',
    assunto: 'Você tem 2 convites novos', data: '2026-12-04T10:00:00Z',
    texto: 'Você tem 2 convites novos Visualizar convites: https://www.linkedin.com/comm/mynetwork/?lipi=urn%3Ali',
  };
  assert.equal(classificar(convite.assunto + ' ' + convite.texto), 'outro');
  const r = analisar([convite], []);
  assert.ok(r.respostas.every((x) => !/https?:\/\//.test(x.trecho)));
  assert.ok(r.respostas.every((x) => x.tipo !== 'entrevista'));
});

test('email: descrição da vaga vem sem HTML nem links', () => {
  const m = {
    uid: 4, de: 'Recrutador <rh@acme.com>', deNome: 'Recrutador', deEndereco: 'rh@acme.com',
    assunto: 'Vaga de estagio em TI', data: '2026-11-04T10:00:00Z',
    texto: '<p>Olá!</p> Vaga de estágio em Recife. Candidate-se em https://acme.com/vagas/1 agora.',
  };
  const v = ofertaDe(m);
  assert.ok(!/<|https?:\/\//.test(v.descricao));
  assert.ok(v.descricao.includes('Recife'));
});

// ---------- segurança e armazenamento ----------

test('segurança: só links http(s) são abertos', () => {
  const { urlSegura } = require('../lib/seguranca');
  assert.equal(urlSegura('https://exemplo.com/vaga?id=1'), 'https://exemplo.com/vaga?id=1');
  assert.equal(urlSegura('http://exemplo.com'), 'http://exemplo.com/');
  for (const ruim of ['file:///C:/Windows/System32/calc.exe', 'javascript:alert(1)', 'ms-msdt:/x', '\\\\servidor\\pasta', 'exemplo.com', '', null, undefined]) {
    assert.equal(urlSegura(ruim), null, String(ruim));
  }
});

test('segurança: arquivo precisa estar dentro da pasta do app', () => {
  const path = require('node:path');
  const { dentroDaPasta } = require('../lib/seguranca');
  const raiz = path.resolve('dados', 'VagaTI');
  assert.equal(dentroDaPasta(raiz, path.join(raiz, 'curriculos', 'a.pdf')), true);
  assert.equal(dentroDaPasta(raiz, raiz), false);
  assert.equal(dentroDaPasta(raiz, path.join(raiz + '-outra', 'a.pdf')), false); // prefixo parecido
  assert.equal(dentroDaPasta(raiz, path.join(raiz, '..', 'segredo.txt')), false);
  assert.equal(dentroDaPasta(raiz, path.join(raiz, 'a', '..', '..', 'x')), false);
});

test('armazenamento: chaves criptografadas no disco e arquivo corrompido guardado', () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const store = require('../lib/store');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vagati-'));
  const cifra = {
    encode: (t) => Buffer.from(t.split('').reverse().join('')).toString('base64'),
    decode: (t) => Buffer.from(t, 'base64').toString().split('').reverse().join(''),
  };
  try {
    store.init(dir, cifra);
    store.get().settings.chaves.findwork = 'SEGREDO123';
    store.save();
    const arq = path.join(dir, 'vagati-dados.json');
    const noDisco = fs.readFileSync(arq, 'utf8');
    assert.ok(!noDisco.includes('SEGREDO123'), 'a chave não pode estar em texto puro');
    assert.ok(noDisco.includes('"enc:'));
    assert.equal(store.get().settings.chaves.findwork, 'SEGREDO123'); // memória segue legível

    store.init(dir, cifra); // reabrir lê de volta a chave original
    assert.equal(store.get().settings.chaves.findwork, 'SEGREDO123');

    // dados antigos em texto puro continuam funcionando e passam a ser criptografados
    const antigo = JSON.parse(noDisco);
    antigo.settings.chaves.findwork = 'ANTIGA';
    fs.writeFileSync(arq, JSON.stringify(antigo));
    store.init(dir, cifra);
    assert.equal(store.get().settings.chaves.findwork, 'ANTIGA');
    assert.ok(!fs.readFileSync(arq, 'utf8').includes('ANTIGA'));

    // arquivo danificado: começa limpo, mas deixa uma cópia ao lado
    fs.writeFileSync(arq, '{ isto nao e json');
    store.init(dir, cifra);
    assert.deepEqual(store.get().applications, []);
    const copias = fs.readdirSync(dir).filter((n) => n.includes('corrompido'));
    assert.equal(copias.length, 1);
    assert.equal(fs.readFileSync(path.join(dir, copias[0]), 'utf8'), '{ isto nao e json');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
