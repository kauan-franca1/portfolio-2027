# Portfólio 2027

Um portfólio dentro de um quarto em 3D. Na TV de tubo, cada projeto é uma caixa de jogo num memory card, e a pasta Visual guarda seis peças para mexer. Em volta há uma vitrola com os discos mais ouvidos, um gato dormindo no tapete e outras coisas que respondem ao clique. Em português e inglês.

No ar em https://kauan-franca1.github.io/portfolio-2027/

## Mudar um texto ou um projeto

O conteúdo todo está em `src/projetos.js`, nos dois idiomas, com uma explicação de cada campo no começo. Depois de editar:

    npm install       (só na primeira vez)
    npm run build     (gera as páginas de novo)

Saem dois arquivos com o mesmo conteúdo: `index.html`, que é o que vai para o ar, e `kauan-franca.html`, que tem tudo embutido e abre com dois cliques, sem internet.

Para ver as mudanças enquanto edita, rode `npm run dev` e abra http://localhost:8770. A página é montada de novo a cada visita.

## Mudar uma capa

As capas são desenhadas por código em `tools/capas.js`: verso, lombada e frente, em português e em inglês. Com `npm run dev` rodando, abra http://localhost:8770/tools/gerar-capas.html?ver=nicho para ver uma (`&l=1` mostra em inglês, `&modo=folha` mostra a caixa aberta), e chame `salvar()` no console para gravar todas em `assets/capas/`.

## Os discos da caixa

A caixa mostra os mais ouvidos da semana ou do mês, escolhidos por um botão. A lista fica em `discos.json`. Toda segunda de manhã o GitHub roda `tools/discos.mjs`, que lê a API do Last.fm, procura as capas e publica a lista nova (`.github/workflows/discos.yml`). Terça e quarta ele só tenta de novo se a segunda falhou.

Para funcionar, o repositório precisa de um segredo chamado `LASTFM_KEY` com uma chave da API do Last.fm. Sem ele, a lista fica como está. Para atualizar na hora: aba Actions, Discos da semana, Run workflow.

## Mudar uma peça da pasta Visual

Edite a página dela em `demos/fonte/` e rode `node tools/demos.mjs`.

## Mudar o quarto

Os objetos são modelados por código em `tools/cena/quarto.mjs`. Depois de mexer, rode `node tools/cena/luz.mjs`: leva alguns minutos, calcula a luz e grava `assets/quarto/`.

## O que faz cada arquivo

| Arquivo | Função |
|---|---|
| `src/projetos.js` | Textos nos dois idiomas, links e cores |
| `src/modelo.html` e `src/estilo.css` | As telas, o tamanho do texto e a versão de celular |
| `src/app.js` | Endereços, idioma, mouse, teclado e toque |
| `src/sala.js` | A câmera e os objetos do quarto |
| `src/quarto.js` e `src/frajola.js` | Os materiais do quarto e o pelo do gato |
| `src/papel.js` | Os papéis e etiquetas do quarto |
| `src/vinis.js` | A lista de discos |
| `src/sons.js` | Os sons, feitos por código |
| `src/tv.js` | O que passa na TV: as caixas e o efeito de tubo |
| `src/abertura.js` | A abertura que passa quando a TV liga |
| `src/letras.js` e `src/grade.js` | A fonte de pixels e a grade onde ela é escrita |
| `src/texto.js` | Redesenha o texto da página dentro da TV |
| `build.mjs` | Junta tudo |

A página de verdade é HTML comum, com foco, títulos e links: o 3D é só o jeito de mostrar. Sem placa de vídeo ela aparece numa versão simples em CSS, sem JavaScript vira uma lista corrida, e quem pede menos movimento no sistema não vê a entrada.

## Créditos

Fonte Archivo (SIL Open Font License, em `assets/fontes/`), numa versão reduzida e renomeada. Three.js (MIT). As capas de jogo, o quarto, as peças e o código daqui são próprios.
