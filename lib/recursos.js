// Plano de estudos: recursos gratuitos e um projeto prático por competência.
// Todos os endereços foram conferidos (respondem com 200) antes de entrar aqui.
// Tipos: Curso, Documentação, Exercícios, Livro.

const TIPOS = ['Curso', 'Documentação', 'Exercícios', 'Livro'];

const COMPETENCIAS = {
  'JavaScript': {
    projeto: 'Lista de tarefas com armazenamento no próprio navegador (localStorage).',
    recursos: [
      { tipo: 'Documentação', nome: 'Guia de JavaScript (MDN, em português)', url: 'https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide' },
    ],
  },
  'TypeScript': {
    projeto: 'Converta a lista de tarefas para TypeScript, com tipos para cada entidade.',
    recursos: [
      { tipo: 'Documentação', nome: 'Documentação oficial do TypeScript (em português)', url: 'https://www.typescriptlang.org/pt/docs/' },
    ],
  },
  'Python': {
    projeto: 'Script que lê um CSV de vendas e gera um relatório com totais por mês.',
    recursos: [
      { tipo: 'Documentação', nome: 'Tutorial oficial do Python (em português)', url: 'https://docs.python.org/pt-br/3/tutorial/' },
    ],
  },
  'Java': {
    projeto: 'Cadastro de estoque com classes, herança e uma lista em memória.',
    recursos: [
      { tipo: 'Curso', nome: 'Aprenda Java (Oracle Dev)', url: 'https://dev.java/learn/' },
    ],
  },
  'C#': {
    projeto: 'API de cadastro de usuários em ASP.NET Core, com as operações básicas.',
    recursos: [
      { tipo: 'Curso', nome: 'C# na Microsoft Learn (em português)', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/' },
    ],
  },
  'PHP': {
    projeto: 'Formulário de contato que grava as mensagens num banco de dados.',
    recursos: [
      { tipo: 'Documentação', nome: 'Manual oficial do PHP (em português)', url: 'https://www.php.net/manual/pt_BR/' },
    ],
  },
  'React': {
    projeto: 'Página de vagas com busca e filtros, consumindo uma API pública.',
    recursos: [
      { tipo: 'Documentação', nome: 'Documentação do React (em português)', url: 'https://pt-br.react.dev/' },
    ],
  },
  'Node.js': {
    projeto: 'API REST simples com rotas de cadastro e testes automatizados.',
    recursos: [
      { tipo: 'Curso', nome: 'Aprenda Node.js (em português)', url: 'https://nodejs.org/pt/learn' },
    ],
  },
  'SQL': {
    projeto: 'Modelo de banco de uma biblioteca, com consultas de relatório.',
    recursos: [
      { tipo: 'Exercícios', nome: 'SQLBolt: exercícios interativos de SQL', url: 'https://sqlbolt.com/' },
    ],
  },
  'PostgreSQL': {
    projeto: 'Rode o PostgreSQL num contêiner e crie um banco com três tabelas relacionadas.',
    recursos: [
      { tipo: 'Documentação', nome: 'Documentação do PostgreSQL', url: 'https://www.postgresql.org/docs/' },
    ],
  },
  'Banco de dados': {
    projeto: 'Modelo de banco de uma loja virtual, com chaves e consultas de relatório.',
    recursos: [
      { tipo: 'Documentação', nome: 'Documentação do PostgreSQL', url: 'https://www.postgresql.org/docs/' },
    ],
  },
  'Git': {
    projeto: 'Um projeto seu no GitHub, com branches, commits claros e um pull request.',
    recursos: [
      { tipo: 'Livro', nome: 'Pro Git (livro completo, em português)', url: 'https://git-scm.com/book/pt-br/v2' },
    ],
  },
  'Docker': {
    projeto: 'Coloque uma API sua num contêiner, com Dockerfile e docker-compose.',
    recursos: [
      { tipo: 'Documentação', nome: 'Docker: primeiros passos (oficial)', url: 'https://docs.docker.com/get-started/' },
    ],
  },
  'Kubernetes': {
    projeto: 'Implante a sua API num cluster local (minikube) e documente os passos.',
    recursos: [
      { tipo: 'Documentação', nome: 'Kubernetes: tutoriais (em português)', url: 'https://kubernetes.io/pt-br/docs/tutorials/' },
    ],
  },
  'Linux': {
    projeto: 'Configure um Ubuntu numa máquina virtual: usuários, permissões e um backup agendado.',
    recursos: [
      { tipo: 'Livro', nome: 'The Linux Command Line (livro gratuito)', url: 'https://linuxcommand.org/tlcl.php' },
    ],
  },
  'Redes': {
    projeto: 'Simule três redes locais no Cisco Packet Tracer e documente o roteamento entre elas.',
    recursos: [
      { tipo: 'Curso', nome: 'Cisco Networking Academy (cursos gratuitos)', url: 'https://www.netacad.com/' },
    ],
  },
  'Suporte técnico': {
    projeto: 'Documente cinco problemas comuns de computador e a solução passo a passo.',
    recursos: [
      { tipo: 'Curso', nome: 'Cisco Networking Academy: fundamentos de TI', url: 'https://www.netacad.com/' },
    ],
  },
  'AWS': {
    projeto: 'Hospede um site estático num bucket S3 e anote o custo mensal estimado.',
    recursos: [
      { tipo: 'Curso', nome: 'AWS Skill Builder (cursos gratuitos)', url: 'https://skillbuilder.aws/' },
    ],
  },
  'Azure': {
    projeto: 'Publique uma aplicação simples no Azure App Service.',
    recursos: [
      { tipo: 'Curso', nome: 'Microsoft Learn: Azure (em português)', url: 'https://learn.microsoft.com/pt-br/training/azure/' },
    ],
  },
  'Google Cloud': {
    projeto: 'Crie uma função serverless que responde a uma requisição HTTP.',
    recursos: [
      { tipo: 'Curso', nome: 'Google Cloud Skills Boost (cursos gratuitos)', url: 'https://www.cloudskillsboost.google/' },
    ],
  },
  'APIs REST': {
    projeto: 'Documente uma API sua com OpenAPI (Swagger), incluindo códigos de erro.',
    recursos: [
      { tipo: 'Documentação', nome: 'Guia de APIs REST (restfulapi.net)', url: 'https://restfulapi.net/' },
    ],
  },
  'Testes automatizados': {
    projeto: 'Adicione testes unitários a três funções de um projeto seu.',
    recursos: [
      { tipo: 'Curso', nome: 'Roadmap de QA (roadmap.sh)', url: 'https://roadmap.sh/qa' },
    ],
  },
  'Power BI': {
    projeto: 'Dashboard de vendas a partir de uma planilha pública, com três indicadores.',
    recursos: [
      { tipo: 'Curso', nome: 'Microsoft Learn: Power BI (em português)', url: 'https://learn.microsoft.com/pt-br/training/powerplatform/power-bi' },
    ],
  },
  'Excel': {
    projeto: 'Planilha de controle financeiro com tabela dinâmica, fórmulas e gráfico.',
    recursos: [
      { tipo: 'Documentação', nome: 'Suporte oficial do Excel (em português)', url: 'https://support.microsoft.com/pt-br/excel' },
    ],
  },
  'Machine Learning': {
    projeto: 'Modelo de previsão simples com um dataset público, com avaliação do resultado.',
    recursos: [
      { tipo: 'Curso', nome: 'Machine Learning Crash Course (Google, em português)', url: 'https://developers.google.com/machine-learning/crash-course?hl=pt-br' },
    ],
  },
  'Análise de dados': {
    projeto: 'Análise de um dataset público, com três gráficos e conclusões escritas.',
    recursos: [
      { tipo: 'Documentação', nome: 'Pandas: primeiros passos (documentação oficial)', url: 'https://pandas.pydata.org/docs/getting_started/index.html' },
    ],
  },
  'Pandas': {
    projeto: 'Limpe e resuma um dataset público e publique a análise num notebook.',
    recursos: [
      { tipo: 'Documentação', nome: 'Pandas: primeiros passos (documentação oficial)', url: 'https://pandas.pydata.org/docs/getting_started/index.html' },
    ],
  },
  'Scrum': {
    projeto: 'Organize um projeto pessoal em sprints de uma semana, com quadro Kanban.',
    recursos: [
      { tipo: 'Documentação', nome: 'Guia oficial do Scrum (traduções na página)', url: 'https://scrumguides.org/' },
    ],
  },
  'Jira': {
    projeto: 'Crie um quadro com histórias e tarefas de um projeto seu.',
    recursos: [
      { tipo: 'Curso', nome: 'Atlassian University (cursos gratuitos)', url: 'https://university.atlassian.com/' },
    ],
  },
  'Figma': {
    projeto: 'Redesenhe uma tela de aplicativo e documente o fluxo de navegação.',
    recursos: [
      { tipo: 'Documentação', nome: 'Figma: ajuda oficial', url: 'https://help.figma.com/' },
    ],
  },
  'UX/UI': {
    projeto: 'Redesenhe uma tela ruim de um site conhecido e explique cada mudança.',
    recursos: [
      { tipo: 'Documentação', nome: 'Figma: ajuda oficial', url: 'https://help.figma.com/' },
    ],
  },
  'HTML': {
    projeto: 'Página de portfólio responsiva, sem frameworks.',
    recursos: [
      { tipo: 'Documentação', nome: 'Aprender HTML (MDN, em português)', url: 'https://developer.mozilla.org/pt-BR/docs/Learn/HTML' },
    ],
  },
  'Segurança da informação': {
    projeto: 'Resolva cinco salas de iniciante no TryHackMe e escreva um resumo de cada uma.',
    recursos: [
      { tipo: 'Exercícios', nome: 'TryHackMe: salas gratuitas de segurança', url: 'https://tryhackme.com/' },
    ],
  },
  'Lógica de programação': {
    projeto: 'Resolva vinte exercícios de lógica em uma linguagem à sua escolha.',
    recursos: [
      { tipo: 'Documentação', nome: 'Tutorial oficial do Python (em português)', url: 'https://docs.python.org/pt-br/3/tutorial/' },
    ],
  },
  'Orientação a objetos': {
    projeto: 'Modele um sistema de biblioteca com classes, herança e encapsulamento.',
    recursos: [
      { tipo: 'Curso', nome: 'Aprenda Java (Oracle Dev)', url: 'https://dev.java/learn/' },
    ],
  },
  'Inglês': {
    projeto: 'Leia uma documentação técnica por semana e escreva um resumo em português.',
    recursos: [
      { tipo: 'Documentação', nome: 'MDN Web Docs em inglês: leitura diária', url: 'https://developer.mozilla.org/en-US/docs/Web' },
    ],
  },
};

// Habilidades comportamentais: não se estudam num curso, então recebem dicas de prática
const DICAS = {
  'Comunicação': 'Escreva um resumo de um projeto seu em uma página, sem jargão, e apresente em três minutos para alguém de fora da área.',
  'Organização': 'Use um quadro de tarefas por uma semana e registre o que foi feito, o que atrasou e por quê.',
  'Proatividade': 'Escolha um problema pequeno de um projeto ou de um grupo e resolva antes de alguém pedir.',
  'Resolução de problemas': 'Anote cada problema que resolver: o sintoma, a causa e a solução. Isso vira exemplo para entrevista.',
  'Trabalho em equipe': 'Participe de um projeto em grupo (estudo, voluntariado ou hackathon) e documente sua parte.',
  'Aprendizado contínuo': 'Reserve uma hora por semana para aprender uma ferramenta nova e registre o que aprendeu.',
  'Pensamento crítico': 'Ao usar uma solução pronta, escreva por que ela serve (ou não) para o seu caso.',
  'Atendimento ao cliente': 'Resolva dúvidas de colegas ou de familiares por escrito e registre as perguntas mais comuns.',
};

// Recursos para uma competência (lista vazia quando não há um curado)
function recursosDe(competencia) {
  return (COMPETENCIAS[competencia] && COMPETENCIAS[competencia].recursos) || [];
}

// Projeto prático sugerido para a competência
function projetoDe(competencia) {
  return (COMPETENCIAS[competencia] && COMPETENCIAS[competencia].projeto) || '';
}

function dicaDe(competencia) {
  return DICAS[competencia] || '';
}

module.exports = { COMPETENCIAS, DICAS, TIPOS, recursosDe, projetoDe, dicaDe };
