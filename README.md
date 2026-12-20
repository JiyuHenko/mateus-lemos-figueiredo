# Mateus Lemos Figueiredo · Jiyu Henko

[English](https://jiyuhenko.github.io/mateus-lemos-figueiredo/?lang=en) · [Português](https://jiyuhenko.github.io/mateus-lemos-figueiredo/?lang=pt) · [Español](https://jiyuhenko.github.io/mateus-lemos-figueiredo/?lang=es) · [Custom Mind](https://www.custommind.com.br/)

Portfólio sobre desenvolvimento de jogos, mídia em Three.js, engenharia de software e IA aplicada. A página reúne seis projetos, experiência, habilidades e um laboratório interativo.

## Como explorar

- O site abre em inglês e lembra a escolha do visitante. O currículo, os estudos de caso e as demonstrações acompanham o idioma selecionado.
- Em **Currículo**, escolha entre o resumo de 2 páginas e o currículo completo com portfólio de 13 páginas. É possível trocar o idioma do PDF sem mudar o idioma do site.
- Passe o cursor ou deslize o dedo sobre as nuvens para espalhar as partículas. Elas acompanham o vento e voltam aos poucos. O controle de pausa congela a animação. A preferência de movimento reduzido mantém a ilustração estática.
- O botão **Minigame** abre uma partida de 30 segundos. No computador, mova o cursor para guiar o gatinho. No celular, arraste o gatinho com o dedo. O recorde fica no dispositivo.
- O som é opcional. Uma sequência original de notas é sintetizada pela Web Audio API.
- Os filtros mostram projetos por área. Cada ficha apresenta meu trabalho e os links públicos disponíveis. O filme do Método Pudim é carregado do site do projeto somente quando alguém pede para assistir.
- No laboratório, os exemplos de Violet, Playwright e Agentic SDLC são fictícios. As simulações rodam no navegador, sem consultar APIs de empregadores, executar o código do editor ou acessar arquivos do visitante.
- Os estudos de caso continuam disponíveis em inglês nas URLs originais e têm versões em português e espanhol na pasta `cases/`.

## Desenvolvimento

Site estático em HTML, CSS e JavaScript, publicado pelo GitHub Pages a partir de `main`. Para testar a animação, sirva a raiz com `python -m http.server 8000`. Não há etapa de compilação.

- Edite os textos em inglês e os atributos `data-pt` e `data-es` em `index.html`. As fichas alimentam as janelas de detalhes.
- `assets/js/sky.js` extrai as cores e posições das nuvens de `skyline.webp` e desenha partículas sobre `clear-sky.webp` com WebGL. As duas artes compartilham o enquadramento de 1860 × 846. Sem WebGL, a ilustração original permanece visível.
- A navegação, o idioma, o som e as janelas ficam em `assets/js/site.js`. O minigame e o laboratório usam `cat.js` e `lab.js`.
- Os estilos compartilhados ficam em `assets/css/base.css`. A página inicial, os artigos e as simulações têm folhas de estilo próprias.

## Créditos

As imagens dos projetos Games Retrô, Custom Mind, Expedição Compostela e Método Pudim são dos respectivos projetos. A cena de abertura e a ilustração conceitual do Vault PvP foram criadas para este portfólio com o ImageGen. A imagem do Vault PvP é uma interpretação artística. A imagem da Custom Mind usa uma adaptação do modelo facial do MediaPipe, com créditos e licença em `assets/img/NOTICE.txt` e `assets/img/mediapipe-license.txt`.

As fontes Space Grotesk, Manrope, IBM Plex Mono e Silkscreen são hospedadas localmente, com suas licenças em `assets/fonts/`. Os estudos de caso preservam os registros históricos da Violet. As referências profissionais descrevem minha experiência pessoal e não representam endosso de empresas ou clientes.
