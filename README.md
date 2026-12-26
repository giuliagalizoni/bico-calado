# Bico Calado

Jogo de adivinhar palavras em português do Brasil, para duas equipes e um celular. Faça sua equipe acertar a palavra sem falar as cinco proibidas.

**Jogar:** https://giuliagalizoni.github.io/bico-calado/

**In English:** the same game is called **Beak Shut**, with 200 cards of its own. Two teams, one phone: get your team to say the word without using the five forbidden ones. Play at https://giuliagalizoni.github.io/bico-calado/en/

- 610 cartas em 12 pacotes: Básico (sempre incluído), Mix fácil, médio e difícil, Comida, Brasil, Famosos, Cultura pop, Verbos, Natal, Verão e Trabalho
- Tempo, rodadas, pulos e penalidades ajustáveis
- Escuta opcional pelo microfone, que avisa quando ouve uma palavra proibida ou a resposta certa

## Microfone

É opcional: o jogo pergunta antes da primeira partida. Usa o reconhecimento de voz do navegador, que pode enviar o áudio a um serviço como o da Apple ou do Google. O jogo não guarda áudio nem texto. Funciona melhor no Safari ou no Chrome do computador; no iPhone, vozes distantes podem não ser reconhecidas.

## Código

HTML, CSS e JavaScript puros, sem instalação nem build.

- `index.html`: telas, estilos, regras do jogo e a lista de idiomas
- `pt/`, `en/`: textos, cartas, regras do microfone e link para compartilhar de cada idioma
- `listen.js`: comparação de palavras e controle do microfone
- `art.js`: desenhos dos pacotes
- `check.js`: confere textos, cartas e microfone, com `node check.js`

O idioma vem do link (`?lang=pt` ou `?lang=en`), do menu na tela inicial ou do celular. Cada idioma guarda a própria partida. O passo a passo para acrescentar pacotes e idiomas está em [AGENTS.md](AGENTS.md), em inglês.

Para rodar no computador:

```bash
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.

## Contribua · Contribute

**Português:** quer um pacote novo ou o jogo em outro idioma? Veja [CONTRIBUTING.md](CONTRIBUTING.md). O mais importante é escrever cartas com referências do lugar, e não traduzir.

**English:** want a new pack, or the game in your language? See [CONTRIBUTING.md](CONTRIBUTING.md). What matters most is cards with local references, not translations.

Languages so far: Português (Bico Calado), English (Beak Shut).

## Licença · License

**Português:** livre para uso não comercial. A licença vale para o código, as cartas e os desenhos.

**English:** free for noncommercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). It covers the code, the cards and the drawings.

Required Notice: Copyright giuliagalizoni (https://github.com/giuliagalizoni/bico-calado)
