// Banco de competências de TI reconhecidas em currículos e vagas.
// Cada item: [nome exibido, regex principal, regex de sinônimos (opcional)],
// aplicadas ao texto normalizado (sem acento, minúsculo).

const { norm } = require('./text');

const SKILLS = [
  ['JavaScript', /\bjavascript\b|\bes6\b/],
  ['TypeScript', /\btypescript\b/],
  ['Python', /\bpython\b/],
  ['Java', /\bjava\b/],
  ['C#', /\bc#|\bcsharp\b|\bc sharp\b/],
  ['C++', /\bc\+\+/],
  ['.NET', /\.net\b|\bdotnet\b|\basp\.net\b/],
  ['PHP', /\bphp\b/],
  ['Go', /\bgolang\b/],
  ['Kotlin', /\bkotlin\b/],
  ['Swift', /\bswift\b/],
  ['Dart', /\bdart\b/],
  ['Flutter', /\bflutter\b/],
  ['React', /\breact(\.?js)?\b/],
  ['Angular', /\bangular\b/],
  ['Vue', /\bvue(\.?js)?\b/],
  ['Next.js', /\bnext\.?js\b/],
  ['Node.js', /\bnode\.?js\b/],
  ['Spring', /\bspring( ?boot)?\b/],
  ['Django', /\bdjango\b/],
  ['Laravel', /\blaravel\b/],
  ['HTML', /\bhtml5?\b/],
  ['CSS', /\bcss3?\b|\bsass\b/],
  ['Tailwind', /\btailwind/],
  ['SQL', /\bsql\b/],
  ['MySQL', /\bmysql\b/],
  ['PostgreSQL', /\bpostgres(ql)?\b/],
  ['SQL Server', /sql server/],
  ['Oracle', /\boracle\b/],
  ['MongoDB', /\bmongo(db)?\b/],
  ['Git', /\bgit\b/, /\bversionamento\b|controle de versao|control de versao|\bversion control\b/],
  ['GitHub', /\bgithub\b/],
  ['Docker', /\bdocker\b/, /\bcontainers?\b|\bconteineres?\b/],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/],
  ['Linux', /\blinux\b|\bubuntu\b/, /\bunix\b/],
  ['Windows Server', /windows server/],
  ['AWS', /\baws\b|amazon web services/],
  ['Azure', /\bazure\b/],
  ['Google Cloud', /google cloud|\bgcp\b/],
  ['APIs REST', /\brest(ful)?\b|\bapis?\b/],
  ['Testes automatizados', /testes? (automatizados?|unitarios?|de software)|\bjest\b|\bcypress\b|\bselenium\b|\bjunit\b|\bplaywright\b/, /\btdd\b|\bpytest\b|testes? unitarios?/],
  ['Excel', /\bexcel\b/, /\bplanilhas?\b|google sheets/],
  ['Power BI', /power ?bi/, /\bpbi\b/],
  ['Tableau', /\btableau\b/],
  ['Pandas', /\bpandas\b/],
  ['Machine Learning', /machine learning|aprendizado de maquina|\bml\b/, /aprendizagem de maquina|deep learning/],
  ['Análise de dados', /analise de dados|data analysis|\banalista de dados\b/, /\bbusiness intelligence\b|\bdashboards?\b|\bbi\b/],
  ['Ciência de dados', /ciencia de dados|data science/],
  ['Suporte técnico', /suporte (tecnico|ti|de ti)|help ?desk|service desk|service-desk/, /\bsuporte n[1-3]\b|\bn[1-3]\b|atendimento de ti/],
  ['Redes', /\bredes\b|tcp\/ip|\bcisco\b|networking/],
  ['Segurança da informação', /seguranca da informacao|cyber ?security|ciberseguranca|pentest|seguranca cibernetica/],
  ['Banco de dados', /banco de dados|database/],
  ['Lógica de programação', /logica de programacao|algoritmos/],
  ['Orientação a objetos', /orientacao a objetos|\boop\b|object oriented/],
  ['Scrum', /\bscrum\b/],
  ['Metodologias ágeis', /\bagil\b|\bagile\b|\bkanban\b/],
  ['Jira', /\bjira\b/],
  ['Figma', /\bfigma\b/],
  ['UX/UI', /\bux\b|\bui\b|user experience|user interface|experiencia do usuario/],
  ['Automação', /automacao/, /\brpa\b|\bautomatiz/],
  ['Scripts (Bash/PowerShell)', /\bbash\b|powershell/],
  ['Power Automate', /power automate/],
  ['Inglês', /\bingles\b|\benglish\b/],
  // competências comportamentais (vagas costumam pedir)
  ['Trabalho em equipe', /trabalho em equipe|trabalhar em equipe|trabalho em grupo|team ?player|teamwork/],
  ['Comunicação', /comunicac|communication/],
  ['Proatividade', /proativ|proactiv/],
  ['Organização', /organizac|organized|organization/],
  ['Resolução de problemas', /resolucao de problemas|problem[- ]solv/],
  ['Aprendizado contínuo', /aprendizado continuo|aprender rapidamente|quick learner|continuous learning/],
  ['Pensamento crítico', /pensamento critico|critical thinking/],
  ['Atendimento ao cliente', /atendimento ao cliente|customer service/],
];

// Extrai os nomes das competências presentes no texto
function extractSkills(texto) {
  const t = norm(texto);
  const achadas = [];
  for (const [nome, re, sinonimos] of SKILLS) {
    if (re.test(t) || (sinonimos && sinonimos.test(t))) achadas.push(nome);
  }
  return achadas;
}

module.exports = { SKILLS, extractSkills };
