/*
  Conteúdo do portfólio. Para mudar um texto, mude aqui e rode `npm run build`.

  Um texto é uma frase só (igual nos dois idiomas) ou um par ['português', 'inglês'].

  Cada projeto é uma caixa de jogo no memory card, nesta ordem:
    cor      cor do plástico da caixa
    luz      cor do orbe que vira esta caixa
    fundo    as quatro cores da tela do projeto: em cima à esquerda, em cima à direita, embaixo à esquerda, embaixo à direita
    capa     nome do arquivo da capa (assets/capas/<capa>-pt.webp e -en.webp)
    faixa    onde o projeto roda: é a faixa colorida no alto da capa
    selo     o que vai no rodapé da capa
    abertura a palavra gigante do projeto na animação de entrada, com as cores [letra, fundo]
    papel    o que aparece escrito no fundo da tela do projeto
*/
const ABRIR = ['Abrir o site', 'Open the site'], CODIGO = ['Ver o código', 'See the code'];
const COMO = ['Como funciona', 'How it works'], FEITO = ['Feito com', 'Built with'], CAPA = ['Na capa', 'On the cover'], AVISO = ['Aviso', 'Note'];
const PARTE = ['Minha parte', 'My part'], TEM = ['O que tem', 'What is in it'], CUIDADO = ['Cuidado', 'Care'], RESULTADO = ['Resultado', 'Result'];
const INTERNO = [AVISO, ['Sistema interno da empresa, por isso não há link nem telas.', 'Internal company system, so there is no link and there are no screenshots.']];

export const PROJETOS = [
  {
    id: 'nicho-capital', nome: 'Nicho Capital', tipo: ['Projeto pessoal, 2026', 'Personal project, 2026'],
    cor: '#17171a', luz: '#ffb43c', capa: 'nicho', faixa: 'WEB', selo: [['1 jogador', '1 player'], '2026'],
    fundo: ['#8a5a1e', '#1c130a', '#3a2510', '#070503'],
    abertura: [['BOLSA', 'MARKET'], 'laranja', 'preto'],
    papel: 'ABEV3 ASAI3 AXIA3 B3SA3 BBAS3 BBDC4 BBSE3 BPAC11 CMIG4 CPLE3 CSAN3 CSNA3 CXSE3 CYRE3 EGIE3 EMBJ3 ENEV3 EQTL3 GGBR4 HAPV3 HYPE3 ITSA4 ITUB4 KLBN11 LREN3 PETR4 VALE3 WEGE3',
    resumo: ['Acompanha 47 ativos da B3, separa notícia de ruído e explica cada movimento citando a fonte.', 'Follows 47 assets on B3, the Brazilian stock exchange, tells news from noise and explains every move with its source.'],
    links: [[ABRIR, 'https://nicho-capital.vercel.app/'], [CODIGO, 'https://github.com/kauan-franca1/nicho-capital']],
    detalhes: [
      [['Para quem', 'Who it is for'], ['Quem atende clientes e precisa saber, antes da primeira ligação do dia, o que mexeu na bolsa e quem mais foi afetado.', 'People who serve clients and need to know, before the first call of the day, what moved the market and who else was hit.']],
      [COMO, ['Um pipeline em Python coleta preços, dados do Banco Central, notícias e documentos da CVM. Depois procura anomalias, mede o sentimento das notícias com o FinBERT-PT-BR e liga as empresas em grafos.', 'A Python pipeline collects prices, Central Bank data, news and filings from CVM, the Brazilian securities regulator. Then it looks for anomalies, scores the news with FinBERT-PT-BR and links the companies in graphs.']],
      [['Agente', 'Agent'], ['Mostra os passos que deu até a resposta. Tenta Gemini, Groq e Ollama, nessa ordem, e sem nenhum deles responde por regras.', 'It shows the steps it took to reach the answer. It tries Gemini, Groq and Ollama, in that order, and answers by rules when none of them is available.']],
      [['Testes', 'Tests'], ['Mais de 180, automáticos. Sem banco e sem chave de API, o site continua no ar com uma cópia real dos dados.', 'More than 180, automated. With no database and no API key, the site stays up on a real copy of the data.']],
      [FEITO, 'Python, Next.js, TypeScript, PostgreSQL, GitHub Actions'],
      [CAPA, ['Um touro montado com os códigos dos 47 ativos que o site acompanha.', 'A bull made of the tickers of the 47 assets the site follows.']],
      [AVISO, ['Projeto educacional. Não é recomendação de investimento.', 'Educational project. Not investment advice.']],
    ],
  },
  {
    id: 'el-nino', nome: ['El Niño × Rios do Brasil', 'El Niño × Rivers of Brazil'], tipo: ['Plano de aula em grupo, UFABC, 2026', 'Group lesson plan, UFABC, 2026'],
    cor: '#1d1d9e', luz: '#4f74ff', capa: 'rios', faixa: 'WEB', selo: [['Em grupo', 'Group work'], 'UFABC', '2026'],
    fundo: ['#2f63e8', '#0b1c58', '#b85a1c', '#0d0a20'],
    abertura: [['RIO', 'RIVER'], 'branco', 'azul'],
    papel: ['rio Negro 13,63 m 2010 rio Negro 12,70 m 2023 rio Negro 12,26 m 2024 ONI NOAA SGB ANA ONS seca cheia seca', 'Negro River 13.63 m 2010 Negro River 12.70 m 2023 Negro River 12.26 m 2024 ONI NOAA SGB ANA ONS drought flood'],
    resumo: ['O site de uma aula que usa rios de verdade para ensinar exponencial e logaritmo.', 'The website of a class that uses real rivers to teach exponentials and logarithms.'],
    links: [[ABRIR, 'https://kauan-franca1.github.io/Elnino-Analise/'], [CODIGO, 'https://github.com/kauan-franca1/Elnino-Analise']],
    detalhes: [
      [PARTE, ['A aula foi feita em grupo e o site ficou comigo.', 'The class was a group project and the website was my part.']],
      [TEM, ['O índice ONI, que mede o aquecimento do Pacífico, e o que aconteceu em cinco bacias nos anos de El Niño. Numa simulação, a turma escolhe quantos meses ficam sem chuva e vê até onde cada reservatório cairia.', 'The ONI index, which measures how warm the Pacific is, and what happened in five river basins in El Niño years. In a simulation, students choose how many months go without rain and see how far each reservoir would fall.']],
      [['Dados', 'Data'], ['NOAA, SGB, ANA e ONS. Onde os registros não sustentam a ligação com o El Niño, como no rio Paraguai, o site diz isso.', 'NOAA, SGB, ANA and ONS. Where the records do not support a link with El Niño, as in the Paraguay River, the site says so.']],
      [FEITO, ['JavaScript e SVG', 'JavaScript and SVG']],
      [CAPA, ['O sol contra o rio. Na régua, três recordes de seca do Rio Negro em Manaus: 13,63 m em 2010, 12,70 m em 2023 e 12,26 m em 2024.', 'The sun against the river. On the gauge, three record lows of the Negro River in Manaus: 13.63 m in 2010, 12.70 m in 2023 and 12.26 m in 2024.']],
    ],
  },
  {
    id: 'dce-ufabc', nome: 'DCE UFABC', tipo: ['Identidade visual e site, 2026', 'Visual identity and website, 2026'],
    cor: '#3a2752', luz: '#b79cff', capa: 'dce', faixa: 'WEB', selo: ['DCE UFABC', '2026'],
    fundo: ['#8467e6', '#2c1848', '#5b3a9c', '#120a1e'],
    abertura: [['LOBO', 'WOLF'], 'preto', 'lilas'],
    papel: ['lobo-guará ameixa lilás creme agenda ouvidoria sugestões campus santo andré são bernardo', 'maned wolf plum lilac cream events reports suggestions campus santo andré são bernardo'],
    resumo: ['A identidade nova e o site do diretório dos estudantes da UFABC.', 'The new identity and the website of the student union at UFABC, a federal university in Greater São Paulo.'],
    links: [[ABRIR, 'https://dce-ufabc.vercel.app/'], [CODIGO, 'https://github.com/kauan-franca1/dce-ufabc']],
    detalhes: [
      [PARTE, ['Sou diretor de Comunicação do DCE e conduzi a identidade nova.', 'I am the communications director of the union and I led the new identity.']],
      [['Identidade', 'Identity'], ['Um guia de 39 páginas com paleta, contraste, tipografia e ilustrações, 24 flyers e um guia só para o site. Quatro delas estão na pasta Visual.', 'A 39-page guide with palette, contrast, type and illustrations, 24 flyers and a guide just for the website. Four of those pages are in the Visual folder.']],
      ['Site', ['Ainda em desenvolvimento. Já tem agenda, caixa de sugestões, ouvidoria anônima e um mapa 3D dos dois campi, gerado a partir dos PDFs oficiais da universidade.', 'Still in development. It already has a calendar, a suggestion box, an anonymous reporting channel and a 3D map of both campuses, generated from the university’s official PDFs.']],
      [CUIDADO, ['O banco é separado do da campanha, porque os relatos da ouvidoria não podem ficar ao alcance de outro site.', 'Its database is kept apart from the campaign’s, because the reports people send must not be within reach of another site.']],
      [FEITO, 'JavaScript, Node.js, Supabase (PostgreSQL)'],
      [CAPA, ['O lobo-guará gravado da identidade do DCE, em ameixa, lilás e creme.', 'The engraved maned wolf from the union’s identity, in plum, lilac and cream.']],
    ],
  },
  {
    id: 'boca-no-mundo', nome: 'Boca no Mundo', tipo: ['Marca e site de campanha, 2026', 'Campaign brand and website, 2026'],
    cor: '#7d0b28', luz: '#ff7d33', capa: 'boca', faixa: 'WEB', selo: ['UFABC', '2026'],
    fundo: ['#e0681e', '#560c26', '#a30f36', '#1a050e'],
    abertura: [['GRITO', 'SHOUT'], 'amarelo', 'vermelho'],
    papel: ['boca no mundo proposta mural ideia curtida galeria moderação', 'boca no mundo proposal wall idea like gallery moderation'],
    resumo: ['O guia de marca e o site da chapa que venceu a eleição do DCE da UFABC.', 'The brand guide and the website of the group that won UFABC’s student union election. In Brazil, the name means to shout it out.'],
    links: [[ABRIR, 'https://boca-no-mundo.vercel.app/'], [CODIGO, 'https://github.com/kauan-franca1/boca-no-mundo']],
    detalhes: [
      [TEM, ['Busca de propostas, galeria e um mural em que estudantes mandavam e curtiam ideias. Toda ideia passava por moderação antes de aparecer.', 'A search for proposals, a gallery and a wall where students posted and liked ideas. Every idea was moderated before it showed up.']],
      [CUIDADO, ['O mural não guarda nome nem IP. Como o wifi da universidade junta muita gente no mesmo endereço, o limite de curtidas combina navegador e rede, para barrar abuso sem travar quem está no campus.', 'The wall stores no names and no IPs. The campus wifi puts many people behind one address, so the like limit combines browser and network: it stops abuse without blocking whoever is on campus.']],
      [FEITO, 'JavaScript, Node.js, Supabase'],
      [CAPA, ['O lobo gritando, o letreiro e os olhos de guaraná da campanha.', 'The shouting wolf, the lettering and the guaraná eyes from the campaign.']],
    ],
  },
  {
    id: 'monitor-de-ocorrencias', nome: ['Monitor de Ocorrências', 'Incident Monitor'], tipo: ['Projeto de trabalho, em produção', 'Work project, in production'],
    cor: '#141416', luz: '#ff4632', capa: 'monitor', faixa: 'ERP', selo: [['Trabalho', 'Work'], ['Em produção', 'In production']],
    fundo: ['#b02a1c', '#230d10', '#4a1111', '#080506'],
    abertura: [['ALERTA', 'ALERT'], 'preto', 'vermelho'],
    papel: ['consulta 01 ok consulta 02 ok consulta 03 ok consulta 04 ok consulta 05 ALERTA consulta 06 ok consulta 07 ok consulta 08 ok', 'query 01 ok query 02 ok query 03 ok query 04 ok query 05 ALERT query 06 ok query 07 ok query 08 ok'],
    resumo: ['Um painel dentro do ERP que avisa quando algo quebra e aponta a causa provável.', 'A panel inside the ERP that warns when something breaks and points to the likely cause.'],
    links: [],
    detalhes: [
      [COMO, ['A cada 3 minutos, 15 consultas Oracle verificam jobs, notas fiscais, faturamento e canais de venda. O painel fica dentro do Sankhya e ordena os alertas por gravidade.', 'Every 3 minutes, 15 Oracle queries check jobs, invoices, billing and sales channels. The panel lives inside Sankhya, the company’s ERP, and sorts the alerts by severity.']],
      [['Quando quebra', 'When it breaks'], ['Um fluxo no n8n lê o log do servidor, mascara os dados pessoais e pede ao Gemini a causa e o que fazer. A resposta chega em até 30 segundos.', 'An n8n flow reads the server log, masks personal data and asks Gemini for the cause and what to do. The answer arrives within 30 seconds.']],
      [FEITO, 'JavaScript, Oracle SQL, n8n, Gemini, Sankhya'],
      [CAPA, ['Quinze telas, uma para cada consulta. A vermelha é a que quebrou.', 'Fifteen screens, one for each query. The red one is the one that broke.']],
      INTERNO,
    ],
  },
  {
    id: 'xml-da-nfe', nome: ['XML da NF-e', 'NF-e XML'], tipo: ['Projeto de trabalho, validado em homologação', 'Work project, validated in staging'],
    cor: '#9dbf10', luz: '#c9ee2c', capa: 'nfe', faixa: 'ERP', selo: [['Trabalho', 'Work'], ['Em homologação', 'In staging']],
    fundo: ['#93b318', '#202e0c', '#4d6b10', '#0a1005'],
    abertura: [['NOTA', 'INVOICE'], 'preto', 'limao'],
    papel: '<det nItem="1"> <prod> <cProd/> <cEAN/> <xProd/> <NCM/> <CFOP/> <uCom/> <qCom/> <vUnCom/> <vProd/> </prod> </det>',
    resumo: ['Um evento em Java que liga cada item da nota do fornecedor ao produto certo no ERP.', 'A Java event that matches each item on a supplier’s invoice to the right product in the ERP.'],
    links: [],
    detalhes: [
      [COMO, ['Quando o XML chega ao portal de importação do Sankhya, o evento procura o produto pelo código do fornecedor ou pelo EAN, faz o vínculo e atualiza o NCM. Ninguém precisa digitar nada.', 'NF-e is Brazil’s electronic invoice. When its XML reaches the Sankhya import portal, the event looks the product up by supplier code or EAN, links it and updates the NCM, the tax code. Nobody has to type anything.']],
      [['Validação', 'Validation'], ['Em homologação, com 3 notas reais.', 'In staging, with 3 real invoices.']],
      [FEITO, 'Java, JAPE (Sankhya), Oracle, XML'],
      [CAPA, ['As etiquetas do XML caindo cada uma no seu encaixe. A branca é o NCM.', 'The XML tags falling, each one into its own slot. The white one is the NCM.']],
      INTERNO,
    ],
  },
  {
    id: 'grafo-da-matematica', nome: ['Grafo da Matemática', 'Math Graph'], tipo: ['Pesquisa em equipe, UFABC, 2024 e 2025', 'Team research, UFABC, 2024 and 2025'],
    cor: '#1414c8', luz: '#a9cdf2', capa: 'grafo', faixa: 'PYTHON', selo: [['Em equipe', 'Team work'], 'UFABC', '2025'],
    fundo: ['#4a62f0', '#0f1650', '#1c2aa0', '#05071c'],
    abertura: [['CONTA', 'MATH'], 'azul', 'branco'],
    papel: '1, 2, 3 -1 1/2 0,5 50% 2x + 3 ax + b = 0 x + y = 5 x - y = 1 f(x) = ax + b ax^2 + bx + c = 0 A = bh a^2 = b^2 + c^2 P(A)',
    resumo: ['O currículo de matemática do 6º ao 9º ano desenhado como uma rede de pré-requisitos.', 'Brazil’s 6th to 9th grade math curriculum drawn as a network of prerequisites.'],
    links: [[CODIGO, 'https://github.com/kauan-franca1/apresentacao/tree/HEAD/Rede%20Curricular%20matematica']],
    detalhes: [
      [COMO, ['Cada conteúdo da BNCC é um ponto e cada seta diz o que precisa vir antes. Com grau de saída, betweenness e PageRank, dá para medir quais conteúdos sustentam os outros.', 'Each topic of BNCC, the national curriculum, is a node, and each arrow says what has to come first. Out-degree, betweenness and PageRank measure which topics hold up the others.']],
      [RESULTADO, ['Na amostra que está no GitHub, com 17 conteúdos, o gargalo é a equação do 1º grau: sistemas, equação do 2º grau e funções dependem dela.', 'In the sample on GitHub, with 17 topics, the bottleneck is the linear equation: systems, quadratic equations and functions all depend on it.']],
      [['Artigo', 'Paper'], ['Escrito no formato IEEE.', 'Written in IEEE format.']],
      [FEITO, 'Python, NetworkX, Gephi'],
      [CAPA, ['Os 17 conteúdos da amostra viram ilhas. O castelo é o gargalo, a equação do 1º grau.', 'The 17 topics of the sample turn into islands. The castle is the bottleneck, the linear equation.']],
    ],
  },
  {
    id: 'risco-de-credito', nome: ['Risco de Crédito', 'Credit Risk'], tipo: ['Projeto pessoal, 2025', 'Personal project, 2025'],
    cor: '#d9a400', luz: '#ffd232', capa: 'credito', faixa: 'PYTHON', selo: [['1 jogador', '1 player'], '2025'],
    fundo: ['#d3941a', '#3d270a', '#8a5c10', '#130c04'],
    abertura: [['RISCO', 'RISK'], 'preto', 'amarelo'],
    papel: ['renda idade histórico parcelas score sim não sim sim não adimplente inadimplente', 'income age history installments score yes no yes yes no paid default'],
    resumo: ['Um modelo que prevê inadimplência a partir do cadastro e do histórico do cliente.', 'A model that predicts default from a customer’s profile and history.'],
    links: [[CODIGO, 'https://github.com/kauan-franca1/apresentacao/tree/HEAD/Classifica%C3%A7%C3%A3o%20de%20Risco%20de%20Cr%C3%A9dito']],
    detalhes: [
      [['Modelo', 'Model'], ['Random Forest de 100 árvores com classes balanceadas, treinado em 800 registros e testado em 200.', 'A Random Forest of 100 trees with balanced classes, trained on 800 records and tested on 200.']],
      [RESULTADO, ['99% de acerto, com AUC de 0,997.', '99% accuracy, with an AUC of 0.997.']],
      [['Ressalva', 'Caveat'], ['O número é alto porque os dados são sintéticos: a renda sozinha responde por 84% da decisão. Com uma carteira real, seria outra história.', 'The number is high because the data is synthetic: income alone accounts for 84% of the decision. With a real portfolio it would be another story.']],
      [FEITO, 'Python, Pandas, scikit-learn, Matplotlib, Seaborn'],
      [CAPA, ['As árvores são as do modelo, desenhadas com as divisões que cada uma aprendeu.', 'The trees are the model’s own, drawn with the splits each one learned.']],
    ],
  },
];

/* A pasta que vem depois dos jogos. Cada item é uma peça para mexer (cada uma é uma página de demos/, que roda por cima do palco). */
export const PASTA = {
  id: 'visual', nome: 'Visual', tipo: ['Seis peças para mexer', 'Six pieces to play with'], luz: '#f4f3ee', cor: '#e9e4d2',
  fundo: ['#3b3b3a', '#141413', '#1d1d1c', '#050505'],
  itens: [
    {
      id: 'gato', pagina: 'https://kauan-franca1.github.io/gato-tapetes/', nome: ['Gato e tapetes', 'Cat and rugs'], dica: ['Passe o ponteiro nos tapetes', 'Move the pointer over the rugs'], toque: ['Passe o dedo nos tapetes', 'Run your finger over the rugs'],
      texto: ['Um gato em 3D se estica enquanto os tapetes ondulam. Fiz de presente para uma pessoa, e é a página de verdade rodando aqui.', 'A 3D cat stretches while the rugs wave. I made it as a gift for someone, and this is the real page running.'],
      links: [[['Abrir a cena em 3D', 'Open the 3D scene'], 'https://kauan-franca1.github.io/gato-tapetes/']],
    },
    {
      id: 'guaranas', nome: ['Olhos de guaraná', 'Guaraná eyes'], dica: ['Clique na estampa', 'Click the pattern'], toque: ['Toque na estampa', 'Tap the pattern'],
      texto: ['A estampa do Boca no Mundo, com o mesmo código do site. Ela pisca sozinha e, com um clique, os olhos fecham em onda.', 'The Boca no Mundo pattern, running the same code as the site. It blinks on its own. One click and every eye closes in a wave. Guaraná is an Amazonian fruit that looks like an eye.'],
      links: [[['Ver no site da campanha', 'See it on the campaign site'], 'https://boca-no-mundo.vercel.app/']],
    },
    {
      id: 'guia', nome: ['Guia do DCE', 'Identity guide'], dica: ['Clique para virar a página', 'Click to turn the page'], toque: ['Toque para virar a página', 'Tap to turn the page'],
      texto: ['Quatro páginas do guia de identidade que fiz para o DCE UFABC. O completo tem 39 e não é público.', 'Four pages of the identity guide I made for the UFABC student union. The full one has 39 and is not public.'],
      links: [[['Ver no site do DCE', 'See it on the union’s site'], 'https://dce-ufabc.vercel.app/']],
    },
    {
      id: 'sino', nome: ['Sino de vento', 'Wind bell'], dica: ['Arraste o sino e solte. Tem som', 'Drag the bell and let go. It has sound'], toque: ['Arraste o sino. Tem som', 'Drag the bell. It has sound'],
      texto: ['O sino do meu outro portfólio, pendurado num templo. A brisa balança, você também, e ele toca quando o pingente bate. O som é feito na hora, sem gravação.', 'The bell from my other portfolio, hanging from a temple. The breeze swings it and so can you, and it rings when the tag hits. The sound is made on the spot, with no recording.'],
      links: [],
    },
    {
      id: 'mercado', nome: ['Painel de mercado', 'Market panel'], dica: ['Passe o ponteiro no gráfico', 'Move the pointer over the chart'], toque: ['Passe o dedo no gráfico', 'Run your finger over the chart'],
      texto: ['O gráfico do meu outro portfólio, com preços inventados na hora. Quando um preço salta mais do que costuma, a coluna acende em vermelho.', 'The chart from my other portfolio, with prices made up on the spot. When a price jumps more than it usually does, the column lights up in red.'],
      links: [],
    },
    {
      id: 'cavalo', nome: ['Cavalo', 'Horse'], dica: ['Passe por cima e ele empina', 'Hover and it rears'], toque: ['Toque e ele empina', 'Tap and it rears'],
      texto: ['O pôster que abre o meu outro portfólio. É desenhado só com código, sem imagem por trás.', 'The poster that opens my other portfolio. It is drawn with code alone, with no image behind it.'],
      links: [],
    },
  ],
};

/* Cada assunto é uma linha da lista e um cubo no relógio da tela "Sobre mim". */
export const SOBRE = [
  [['Quem sou', 'Who I am'], ['Estagiário de tecnologia, estudante da UFABC com foco em Ciência de Dados e diretor de Comunicação do DCE. Moro em Mauá, na Grande São Paulo.', 'Technology intern, UFABC student with a focus on data science, and communications director of its student union. I live in Mauá, in Greater São Paulo.']],
  [['Trabalho', 'Work'], ['Desenvolvo dentro de um ERP, o Sankhya: Java, Oracle, integrações por API e fluxos no n8n. Fiz o monitor de ocorrências e a leitura do XML da NF-e. Também investigo falhas em produção, como uma view que cruzava notas antigas e cancelava pedidos por engano.', 'I develop inside an ERP, Sankhya: Java, Oracle, API integrations and n8n flows. I built the incident monitor and the NF-e XML reader. I also track down failures in production, like a view that matched old invoices and cancelled orders by mistake.']],
  [['Estudo', 'Studies'], ['Bacharelado em Ciência e Tecnologia na UFABC, com foco em Ciência de Dados. Comecei em junho de 2024, com previsão de terminar em dezembro de 2028. Tenho inglês avançado.', 'Bachelor in Science and Technology at UFABC, with a focus on data science. I started in June 2024 and expect to finish in December 2028. My English is advanced.']],
  [['Ferramentas', 'Tools'], ['Python, Java, JavaScript, TypeScript, SQL e PL/SQL. Para dados, Pandas, scikit-learn e PostgreSQL. Para o que é visual, Three.js e Blender.', 'Python, Java, JavaScript, TypeScript, SQL and PL/SQL. For data, Pandas, scikit-learn and PostgreSQL. For visual work, Three.js and Blender.']],
  [['O que procuro', 'What I want'], ['Estágio ou vaga júnior em backend, integração e automação, análise de dados ou IA.', 'An internship or a junior role in backend, integration and automation, data analysis or AI.']],
];

export const CONTATO = [
  [['E-mail', 'Email'], 'kauanf380@gmail.com', 'mailto:kauanf380@gmail.com'],
  ['LinkedIn', ['Ver perfil', 'See profile'], 'https://www.linkedin.com/in/kauan-fran%C3%A7a-294b34359/'],
  ['GitHub', 'kauan-franca1', 'https://github.com/kauan-franca1'],
];

/* Textos da interface. A chave é usada em modelo.html (data-t="chave") e em app.js. */
export const TEXTOS = {
  titulo: ['Portfólio', 'Portfolio'],
  oficio: ['Desenvolvedor e analista de dados', 'Developer and data analyst'],
  projetos: ['Projetos', 'Projects'], visual: 'Visual', sobre: ['Sobre mim', 'About me'], contato: ['Contato', 'Contact'],
  quantos: ['8 projetos, 1 pasta', '8 projects, 1 folder'],
  procuro: ['Procuro estágio ou vaga júnior.', 'I am looking for an internship or a junior role.'],
  detalhes: ['Detalhes', 'Details'], voltar: ['Voltar', 'Back'], outra: ['English', 'Português'],
  novaAba: ['(abre em outra aba)', '(opens in a new tab)'], menu: 'Menu', assuntos: ['Assuntos', 'Topics'], pecas: ['Peças', 'Pieces'],
  dMenu: ['Setas escolhem, Enter abre', 'Arrows choose, Enter opens'], dGira: ['Arraste a caixa para girar', 'Drag the case to turn it'], dGiraToque: ['Arraste para girar', 'Drag to turn'],
  dSobre: ['Setas trocam de assunto', 'Arrows change the topic'], dRola: ['Role para ler mais', 'Scroll to read more'], dPula: ['Qualquer tecla pula', 'Any key skips'], dPulaToque: ['Toque para pular', 'Tap to skip'], sair: ['Sair da TV', 'Leave the TV'],
  // fora da TV
  falhou: ['não deu', 'no luck'],
  inspirado: ['Inspirado em', 'Inspired by'], pula: ['Ir direto aos projetos', 'Skip to the projects'], som: ['Som', 'Sound'], camera: ['Câmera livre', 'Free camera'], quarto: ['Quarto', 'Room'], coisas: ['No quarto', 'In the room'],
  lEntra: ['Clique em qualquer lugar para entrar', 'Click anywhere to come in'], lEntraToque: ['Toque para entrar', 'Tap to come in'],
  lTV: ['Clique na TV. O resto do quarto também responde', 'Click the TV. The rest of the room answers too'], lTVToque: ['Toque na TV ou arraste para olhar', 'Tap the TV, or drag to look around'],
  lCamera: ['Arraste para olhar em volta, role para chegar perto', 'Drag to look around, scroll to get closer'], lCameraToque: ['Arraste para olhar em volta', 'Drag to look around'],
  mes: ['Mais ouvidos deste mês', 'Most played this month'], mesPassado: ['Mais ouvidos do mês passado', 'Most played last month'], semana: ['Mais ouvidos desta semana', 'Most played this week'], ouvir: ['Abrir no Last.fm', 'Open on Last.fm'], vezes: ['vezes', 'plays'],
  noPrato: ['No prato', 'On the platter'], poeDisco: ['Pôr um disco', 'Play a record'], acende: ['Acender a luz', 'Turn the light on'], apaga: ['Apagar a luz', 'Turn the light off'],
};

/* O que aparece enquanto o quarto carrega. Cada linha espera um pedaço de verdade; a última resposta é a do gato. */
export const BOOT = [
  [['montando o quarto', 'building the room'], 'ok'], [['acendendo a luminária', 'turning the lamp on'], 'ok'], [['arrumando os jogos', 'sorting the games'], 'ok'], [['escolhendo os discos', 'picking the records'], 'ok'], [['acordando o gato', 'waking the cat up'], ['não quis', 'refused']],
];

/* O que dá para clicar no quarto: nome da coisa em sala.js, para onde leva (ou nada, se ela só faz algo ali mesmo) e a etiqueta. */
export const COISAS = [
  ['tv', 'inicio', ['Ver o portfólio', 'See the portfolio']], ...PROJETOS.map((p, i) => ['caixa' + i, p.id, p.nome]), ['pasta', 'visual', ['Pasta Visual', 'Visual folder']], ['console', 'sobre', ['Sobre mim', 'About me']], ['carta', 'contato', ['Contato', 'Contact']],
  ['caixote', 'vinis', ['Ver os discos', 'Browse the records']], ['vitrola', '', ['Vitrola', 'Turntable']], ['luminaria', '', TEXTOS.apaga], ['sino', '', ['Tocar o sino', 'Ring the bell']], ['gato', '', ['Fazer carinho', 'Pet the cat']], ['planta', '', ['Pé de guaraná', 'Guaraná plant']],
];

/* A caixa de discos: quem ouve, no máximo quantos discos, e a última semana anotada, para quando o mês não puder ser lido. Ver src/vinis.js. */
export const DISCOS = {
  usuario: 'frxncx', quantos: 9,
  chave: '', // chave da API do Last.fm, se um dia houver uma
  // a semana anotada à mão do relatório público do Last.fm: [disco, artista, vezes, endereço no Last.fm, id da capa no MusicBrainz]
  anotado: {
    quando: ['Mais ouvidos da semana, 18 a 24 de dezembro', 'Most played in the week of 18 to 24 December'],
    lista: [
      ['Handycam', 'Sophia Chablau', 15, 'Sophia+Chablau/Handycam', '29e16558-e9f1-423b-a9a6-e1825f5ffbdc'], ['Ram', 'Paul McCartney', 13, 'Paul+McCartney/Ram', '434d4068-8404-359a-9585-3376d3d1680d'],
      ['Three Imaginary Boys', 'The Cure', 8, 'The+Cure/Three+Imaginary+Boys', '76dc56cc-0f0f-31df-90cc-4522ca211a0d'], ['Ö', 'Fcukers', 7, 'Fcukers/%C3%96', '2a639b6c-bdea-42d6-b2c4-195f38b9dc55'], ['NITROUS', 'Don Toliver', 6, 'Don+Toliver/NITROUS', 'bcfd3ea2-b5ee-44a5-893d-0b47793d2d9b'],
    ],
  },
};

/* Endereço publicado, usado no cartão que aparece quando o link é compartilhado. */
export const SITE = 'https://kauan-franca1.github.io/portfolio-2027/';

export const em = (v, l) => Array.isArray(v) ? v[l] : v; // l: 0 português, 1 inglês

/* Todos os pares ['português', 'inglês'] deste arquivo. O HTML guarda só o número da frase. */
export const FRASES = [];
(function anda(v) {
  if (Array.isArray(v) && v.length == 2 && v.every(s => typeof s == 'string')) FRASES.push(v); else if (v && typeof v == 'object') Object.values(v).forEach(anda);
})([PROJETOS, PASTA, SOBRE, CONTATO, TEXTOS, BOOT, COISAS, DISCOS.anotado.quando]);
