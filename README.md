# VagaTI · Vagas de TI para Estágio e Júnior

App para Windows que:

- lê seu currículo (PDF, DOCX ou TXT) e extrai suas competências;
- busca vagas de **Estágio** e **Júnior** em várias fontes, numa lista só e sem repetição;
- mostra a **compatibilidade** com cada vaga (quanto do que ela pede você já tem) e o que falta;
- separa as vagas em **Home office** (prioridade), **Perto de você**, **Na sua região** e **Longe**;
- mostra a descrição completa da vaga, dividida em Sobre, Responsabilidades, Requisitos e Benefícios;
- gera um **currículo adaptado** para cada vaga (PDF), só com o que é verdade;
- dá uma **nota** ao seu currículo, com as melhorias por prioridade, e mostra uma **prévia** do currículo;
- lê as **respostas de recrutadores** no seu Gmail (só quando você pede) e reúne vagas recebidas por email;
- acompanha cada candidatura com **prazo, data de entrevista e anotações**, mostra **lembretes** e gera um **evento de agenda** (.ics) para entrevistas e prazos;
- gera uma **carta de apresentação** e **perguntas prováveis de entrevista** para cada vaga, usando só o que está no seu currículo;
- pode **avisar pela notificação do Windows** quando surgir uma vaga com boa compatibilidade (opcional);
- abre numa tela **Início** com o resumo do seu momento: vagas para você, candidaturas em andamento, respostas do email, próximos prazos e os melhores encaixes;
- mostra **Mercado e lacunas**: quais competências as vagas que você vê mais pedem, o que você já tem e o que falta;
- gera um **Plano de estudos** de quatro semanas com as lacunas que têm recurso gratuito, com caixas para marcar o que já concluiu;
- guarda tudo no seu computador: dados, currículo, respostas e histórico de candidaturas continuam salvos ao fechar e abrir o app.

## Como baixar

### Opção 1: usar o app (Windows, sem instalar nada)

1. Abra a página de [releases](https://github.com/RafaCCruz/VagaTI/releases).
2. Baixe o arquivo `VagaTI 1.0.0.exe` da versão mais recente.
3. Dê dois cliques no arquivo. Ele é portátil: não precisa instalar.
4. Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**. Esse aviso aparece porque o app não tem assinatura digital paga.

Requisito: Windows 10 ou 11 com o Microsoft Edge ou o Google Chrome instalado.

### Opção 2: rodar pelo código (para quem programa)

Requisitos: [Git](https://git-scm.com) e [Node.js LTS](https://nodejs.org).

```bash
git clone https://github.com/RafaCCruz/VagaTI.git
cd VagaTI
npm install
npm start
```

Depois do primeiro `npm install`, você também pode abrir o app com dois cliques em `Iniciar VagaTI.bat`.

## Como rodar

Pré-requisitos: **Node.js LTS** e **Microsoft Edge** ou Google Chrome.

```bash
npm install
npm start
```

Ou dê duplo clique em **`Iniciar VagaTI.bat`**.

## Configuração (uma vez)

1. **Fontes de vagas:** em **Configurações → Fontes de vagas** você liga ou desliga cada fonte. As fontes Brasil e internacional pedem uma chave gratuita; o botão **“Como pegar a chave”** mostra o passo a passo.
2. **Seus dados:** em **Currículo & dados**, anexe o currículo, confira os dados extraídos e informe cidade e estado (usado para separar vagas perto e longe).
3. **Gmail (opcional):** em **Respostas por email**, conecte sua conta com uma senha de app do Google. O passo a passo está na própria tela.

## Fontes de vagas

| Fonte | Tipo | Precisa de chave? |
|---|---|---|
| Remotive, Himalayas, Jobicy, RemoteOK, Working Nomads, Arbeitnow | Vagas remotas | Não |
| Sites de carreiras de empresas (Greenhouse, Ashby, Lever) | Empresas que você escolhe (já vêm 13 empresas brasileiras e de tecnologia) | Não |
| Adzuna | Brasil (presencial e remoto) | Sim, gratuita |
| Careerjet | Brasil | Sim, chave de parceiro |
| Findwork | Internacional, muitas remotas | Sim, gratuita |

As buscas usam os termos de **Configurações → Buscas e empresas**. Os resultados ficam em cache por 6 horas; use **Atualizar** para buscar na hora.

## Vagas encontradas fora do app (Google, LinkedIn, site da empresa)

O app não lê o LinkedIn nem o Google automaticamente: o LinkedIn proíbe raspagem nos termos de uso, e o Google fechou a API de busca para novos projetos. Por isso o caminho é você trazer a vaga:

1. Na aba **Vagas**, clique em **🔎 Buscar no Google** ou **💼 Buscar no LinkedIn**. O app abre a busca no seu navegador, com estágio e as suas duas principais competências.
2. Ao achar uma vaga, copie o texto dela (a descrição inteira) e clique em **＋ Colar vaga**.
3. O app calcula a compatibilidade e a vaga aparece na lista, com a etiqueta de fonte "Manual". Ela não passa pelo filtro de nível, então vaga sem a palavra "estágio" ou "júnior" também aparece.

Vagas coladas ficam na lista até você removê-las pelo botão **🗑 Remover vaga colada**.

## Como funciona a compatibilidade

A compatibilidade é o percentual das competências exigidas pela vaga que você tem:

- **85%** pelas competências: quantas das exigidas você possui;
- **15%** pelo nível: vagas marcadas como estágio ou júnior no título.

Quando a vaga traz menos de três competências reconhecíveis no texto, a porcentagem fica limitada a 75% e o detalhe avisa que ela é provisória. Assim um 100% sempre tem informação por trás.

Para chegar a 100%, todas as competências da vaga precisam ser suas. O app pergunta sobre cada uma que não estiver no seu currículo (“Tenho” ou “Não tenho”). Só entra no currículo o que você confirmar.

## Acompanhamento das candidaturas

Na aba **Candidaturas**, cada vaga tem o painel **Prazo, entrevista e anotações**:

- **Prazo para responder** e **data da entrevista** geram lembretes no topo da aba (prazo em até 3 dias ou vencido, entrevista nas próximas 72 horas, e follow-up após 7 dias sem resposta).
- **📅 Agenda** cria um arquivo `.ics` que abre no Outlook, Google Agenda ou Calendário do Windows, com aviso 30 minutos antes.

## Carta e preparo para entrevista

No detalhe da vaga, **✉️ Carta e entrevista** mostra uma carta de apresentação editável e perguntas prováveis, com dicas. A carta usa só o seu nome, contatos e as competências que você confirmou. Quando você não tem uma competência exigida, a pergunta sugere uma resposta honesta, sem inventar experiência.

## Alertas de vagas

Em **Configurações → Alertas de vagas** você liga o aviso, escolhe a frequência (de 2 horas a 1 dia) e a compatibilidade mínima (60% a 90%). Com o alerta ligado:

- o app busca vagas em segundo plano e avisa pela notificação do Windows;
- cada vaga avisa uma única vez;
- fechar a janela deixa o VagaTI na bandeja do Windows, perto do relógio.

Ao ligar o alerta, as vagas que já estão na lista não geram aviso: só as que chegarem depois.

## Testes

```bash
npm test
```

Testa as regras de compatibilidade, a leitura de seções do currículo, a classificação de emails, os alertas, a agenda e a carta.

## Onde ficam os dados

Pasta do usuário do Windows: `%APPDATA%\VagaTI` (arquivo `vagati-dados.json`, currículos e PDFs gerados). A senha de app do Gmail e as chaves de API ficam criptografadas pelo Windows. Para fazer backup, copie essa pasta.

## Limites

- **Sites de vagas sem API pública** (Gupy, LinkedIn, Indeed, Vagas.com) não entram na busca, porque não oferecem acesso oficial para isso.
- **Vagas recebidas por email** dependem de o texto citar estágio ou júnior para aparecer no filtro de nível.
- **A nota do currículo** é uma avaliação por regras sobre o texto. Ela mede estrutura e conteúdo, não a qualidade da escrita.

## Gerar o executável (opcional)

```bash
npm run build
```

Gera um `.exe` portátil em `dist/`, que pode ser copiado para outro computador com Windows.
