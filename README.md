# Palavra Proibida

Jogo de adivinhar palavras em português do Brasil, para duas equipes e um celular. Faça sua equipe acertar a palavra sem falar as cinco proibidas.

**Jogar:** https://giuliagalizoni.github.io/palavra-proibida/

**In English:** the same game is called **Beak Shut**, with 200 cards of its own. Two teams, one phone: get your team to say the word without using the five forbidden ones. Play at https://giuliagalizoni.github.io/palavra-proibida/en/

- 610 cartas em 12 pacotes: Básico (sempre incluído), Mix fácil, médio e difícil, Comida, Brasil, Famosos, Cultura pop, Verbos, Natal, Verão e Trabalho
- Tempo, rodadas, pulos e penalidades ajustáveis
- Escuta opcional pelo microfone, que avisa quando ouve uma palavra proibida ou a resposta certa

## Microfone

É opcional: o jogo pergunta antes da primeira partida. Usa o reconhecimento de voz do navegador, que pode enviar o áudio a um serviço como o da Apple ou do Google. O jogo não guarda áudio nem texto. Funciona melhor no Safari ou no Chrome do computador; no iPhone, vozes distantes podem não ser reconhecidas.

## Código

HTML, CSS e JavaScript puros, sem instalação nem build.

- `index.html`: telas, estilos e regras do jogo
- `text.js`: textos da interface, em português e inglês
- `cards.js` e `cards.en.js`: os pacotes e as cartas de cada idioma, uma por linha
- `listen.js`: comparação de palavras (com regras para cada idioma) e controle do microfone
- `en/index.html`: link em inglês para compartilhar; só abre o jogo com `?lang=en`

O idioma vem do link (`?lang=pt` ou `?lang=en`), da escolha na tela inicial ou do celular. Cada idioma guarda a própria partida.

### Mudar ou acrescentar um texto

Edite `text.js` nos dois blocos, `pt` e `en`, com a mesma chave. Em `index.html`, use `T.chave`.

### Adicionar um pacote

Acrescente um bloco à lista `PACKS_PT`, em `cards.js`, ou `PACKS_EN`, em `cards.en.js`. A tela de pacotes, as contagens e o sorteio se ajustam sozinhos.

```js
{ id: "exemplo", name: "Exemplo", cards: [
  { w: "Praia", t: ["areia", "mar", "sol", "onda", "biquíni"] },
] },
```

`id` não pode se repetir nem mudar depois. `level` (1 a 3 estrelas) e `icon` são opcionais. Cada palavra deve ficar em um só pacote.

Para rodar no computador:

```bash
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.
