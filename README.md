<p align="center">
  <img src="src/logo.png" width="104" alt="Logo do VagaTI">
</p>

<h1 align="center">VagaTI</h1>

<p align="center">
  <strong>Encontre estágios e vagas júnior de TI que combinam com o seu currículo.</strong><br>
  Mostra o que falta para cada vaga, adapta o currículo a ela e acompanha suas candidaturas, tudo no seu computador.
</p>

<p align="center">
  <img alt="Plataforma: Windows" src="https://img.shields.io/badge/plataforma-Windows%2010%20%2F%2011-0078D6">
  <img alt="Feito com Electron" src="https://img.shields.io/badge/feito%20com-Electron-47848F">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-LTS-339933">
  <img alt="Licença: a definir" src="https://img.shields.io/badge/licen%C3%A7a-a%20definir-lightgrey">
</p>

---

## Sumário

- [Baixar e usar](#baixar-e-usar)
- [Primeiros passos](#primeiros-passos)
- [O que o app faz](#o-que-o-app-faz)
- [Fontes de vagas](#fontes-de-vagas)
- [Privacidade e dados](#privacidade-e-dados)
- [Limites conhecidos](#limites-conhecidos)
- [Para desenvolvedores](#para-desenvolvedores)
- [Licença](#licença)

---

## Baixar e usar

### Opção 1: usar o app (recomendado)

Não precisa instalar nada.

1. Abra a [página de releases](https://github.com/RafaCCruz/VagaTI/releases).
2. Baixe o arquivo **`VagaTI-1.0.1.exe`** da versão mais recente.
3. Dê dois cliques nele.

> **Aviso do Windows:** na primeira vez, o Windows pode mostrar "O Windows protegeu o computador". Clique em **Mais informações** e depois em **Executar assim mesmo**. Esse aviso aparece porque o app não tem assinatura digital.

**Requisitos:** Windows 10 ou 11, com o Microsoft Edge ou o Google Chrome instalado (o app usa um deles para abrir as vagas).

### Opção 2: rodar pelo código

Para quem programa. Requisitos: [Git](https://git-scm.com) e [Node.js LTS](https://nodejs.org).

```bash
git clone https://github.com/RafaCCruz/VagaTI.git
cd VagaTI
npm install
npm start
```

Depois do primeiro `npm install`, o arquivo `Iniciar VagaTI.bat` abre o app com dois cliques.

---

## Primeiros passos

Quando o app abre, uma apresentação de quatro telas explica o essencial. Depois, siga esta ordem:

1. **Anexe seu currículo** em *Currículo & dados* (PDF, DOCX ou TXT). O app lê e identifica suas competências.
2. **Confirme as competências.** Para cada vaga que pede algo que não está no seu currículo, o app pergunta se você tem. Só entra no currículo adaptado o que você confirmar.
3. **Informe cidade e estado** também em *Currículo & dados*. É isso que separa as vagas em *Perto de você*, *Na sua região* e *Longe*.
4. **Ligue as fontes** em *Configurações* e cole as chaves gratuitas, se quiser mais vagas (veja [Fontes de vagas](#fontes-de-vagas)).
5. **Busque vagas** na aba *Vagas*. A busca leva alguns segundos. Depois disso, o botão *Atualizar* refaz a busca sem usar o cache.

---

## O que o app faz

| Recurso | Como funciona |
|---|---|
| **Início** | Resumo do seu momento: vagas para você, candidaturas em andamento, respostas do email, próximos prazos e os melhores encaixes. |
| **Vagas** | Lista de estágios e vagas júnior, com home office primeiro, depois as vagas da sua cidade, da região e as de outros estados. |
| **Compatibilidade** | Mostra a porcentagem de competências da vaga que você já tem e a lista do que falta. |
| **Currículo adaptado** | Gera um PDF para cada vaga, reorganizado para destacar o que é relevante. Não acrescenta nenhuma competência que você não confirmou. |
| **Nota do currículo** | Avalia estrutura e conteúdo, com melhorias por prioridade, e mostra a prévia do documento. |
| **Carta e entrevista** | Uma carta de apresentação editável e perguntas prováveis de entrevista, com dicas baseadas no seu currículo. |
| **Candidaturas** | Histórico com status, prazo para responder, data da entrevista e anotações. |
| **Agenda** | Cria um evento (.ics) para o prazo ou a entrevista, que abre no calendário do Windows, com aviso 30 minutos antes. |
| **Respostas por email** | Lê o seu Gmail só quando você clica em *Atualizar* e reúne as respostas ligadas às suas candidaturas e as vagas recebidas por email. |
| **Mercado e lacunas** | Mostra as competências que as vagas da sua lista mais pedem, o que você já tem e o que falta. |
| **Plano de estudos** | Um plano de seis semanas no máximo, com um projeto prático e cursos gratuitos por competência, e caixas para marcar o progresso. |
| **Alertas** | Busca vagas em segundo plano e avisa pela notificação do Windows quando surge uma vaga com a compatibilidade que você escolheu. |

### Como a compatibilidade é calculada

- **85%** pelas competências: cada competência obrigatória vale 1 ponto e cada uma marcada como diferencial vale 0,4.
- **15%** pelo nível: vagas com estágio ou júnior no título recebem a pontuação cheia.
- Para chegar a **100%**, você precisa ter todas as competências obrigatórias da vaga.
- Se a vaga traz menos de três competências reconhecíveis no texto, a porcentagem é limitada a 75%, e o detalhe avisa que ela é provisória. Assim, um 100% sempre tem informação por trás.

### Vagas de fora do app (Google, LinkedIn e sites de empresas)

- **Colar vaga:** encontrou uma vaga no Google, no LinkedIn ou no site de uma empresa? Copie o texto dela e cole em *Colar vaga*. Ela entra na sua lista com a compatibilidade calculada.
- **Atalhos:** os botões *Google* e *LinkedIn* abrem a busca no seu navegador, já com estágio e as suas competências.

### Alertas em segundo plano

Em *Configurações → Alertas de vagas* você escolhe a frequência (de 2 horas a 1 dia) e a compatibilidade mínima (60% a 90%). Cada vaga avisa uma única vez. Com o alerta ligado, fechar a janela deixa o app na bandeja do Windows, perto do relógio.

---

## Fontes de vagas

| Fonte | Tipo | Precisa de chave? |
|---|---|---|
| Remotive, Himalayas, Jobicy, RemoteOK, Working Nomads, Arbeitnow | Vagas remotas | Não |
| Sites de carreiras de empresas (Greenhouse, Ashby e Lever) | Empresas que você escolhe | Não |
| Adzuna | Brasil, presencial e remoto | Sim, gratuita |
| Findwork | Internacional, muitas remotas | Sim, gratuita |
| Careerjet | Agregador com resultados no Brasil | Sim, chave de parceiro |

As buscas usam os termos de *Configurações → Buscas e empresas*. Os resultados ficam em cache por 6 horas. Para buscar agora, use *Atualizar*.

**Como colar uma chave:** em *Configurações → Fontes de vagas*, clique em *Colar chave* ao lado da fonte e depois em *Salvar configurações*. Se a fonte tiver o botão *Como pegar a chave*, ele mostra o passo a passo.

---

## Privacidade e dados

- **Tudo fica no seu computador.** Os dados, o currículo, as vagas e os PDFs gerados ficam em `%APPDATA%\VagaTI`, no arquivo `vagati-dados.json`.
- **Senhas e chaves são criptografadas** pelo próprio Windows, usando a proteção de dados do sistema.
- **O Gmail usa uma senha de app** (16 letras), não a sua senha. Você cria essa senha na sua conta do Google, e o app só lê as mensagens quando você clica em *Atualizar*.
- **Nenhum dado vai para servidores do VagaTI**, porque o app não tem servidor. O app só se conecta às fontes de vagas, ao seu Gmail e às chaves que você cadastrar.
- **Backup:** copie a pasta `%APPDATA%\VagaTI` para guardar seus dados.
- **Arquivo danificado:** se o `vagati-dados.json` ficar ilegível, o app guarda uma cópia (`vagati-dados.corrompido-….json`) na mesma pasta antes de começar do zero, para você não perder nada.

---

## Limites conhecidos

- **LinkedIn:** não há integração automática, porque o LinkedIn não oferece API pública de busca e proíbe a raspagem de dados nos termos de uso. Use os atalhos e a opção *Colar vaga*.
- **Gupy, Indeed, Vagas.com e InfoJobs:** não estão nas fontes automáticas pelo mesmo motivo: não oferecem acesso público para busca.
- **Careerjet** só traz vagas depois que você cadastra uma chave de parceiro.
- **Executável sem assinatura digital:** o Windows mostra um aviso na primeira abertura (veja [Baixar e usar](#baixar-e-usar)).
- **Apenas Windows:** o app foi feito para Windows. Ele não roda em celulares.
- **Nota do currículo:** é uma avaliação por regras sobre o texto. Mede estrutura e conteúdo, não a qualidade da escrita.

---

## Para desenvolvedores

### Estrutura

```
main.js              processo principal: busca, banco de dados local, alertas e IPC
preload.js           ponte segura entre a interface e o processo principal
src/                 interface (HTML, JavaScript e CSS)
  design.css         tokens e componentes do sistema visual
  icons.js           conjunto de ícones próprio
lib/                 regras do app, sem interface
  matcher.js         compatibilidade e localização
  skills.js          dicionário de competências
  tailor.js          currículo adaptado (PDF)
  nota-cv.js         nota e melhorias do currículo
  email.js           leitura do Gmail e classificação das respostas
  fontes.js          provedores de vagas
  mercado.js         análise de mercado e plano de estudos
  recursos.js        cursos gratuitos e projetos por competência
  agenda.js          eventos .ics e lembretes
  seguranca.js       validação de links e de caminhos de arquivo
  alertas.js         regra dos avisos em segundo plano
  preparo.js         carta e perguntas de entrevista
tests/               testes automatizados
build/               ícones do aplicativo
```

### Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências. |
| `npm start` | Abre o app em modo de desenvolvimento. |
| `npm test` | Roda os testes das regras (compatibilidade, currículo, emails, alertas, agenda, mercado e carta). |
| `npm run build` | Gera o executável portátil em `dist/`. |

### Tecnologias

Electron, Node.js, imapflow e mailparser (Gmail), mammoth (DOCX), pdf-parse (PDF). A interface não usa framework: HTML, CSS e JavaScript puros.

### Contribuir

Sugestões e correções são bem-vindas. Abra uma *issue* descrevendo o problema e, se possível, os passos para reproduzi-lo. Antes de enviar um *pull request*, rode `npm test`.

---

## Licença

Este projeto ainda não tem uma licença de uso definida. Enquanto isso, o código é público para leitura, mas o uso, a cópia e a redistribuição dependem de autorização do autor.
