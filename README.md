# Palavra Proibida

Jogo de adivinhar palavras em português do Brasil, para duas equipes e um celular. Faça sua equipe acertar a palavra sem falar as cinco proibidas.

**Jogar:** https://giuliagalizoni.github.io/palavra-proibida/

- 467 cartas em 12 pacotes: Básico (sempre incluído), Mix fácil, médio e difícil, Comida, Brasil, Famosos, Cultura pop, Verbos, Natal, Verão e Trabalho
- Tempo, rodadas, pulos e penalidades ajustáveis
- Escuta opcional pelo microfone, que avisa quando ouve uma palavra proibida ou a resposta certa

## Microfone

É opcional: o jogo pergunta antes da primeira partida. Usa o reconhecimento de voz do navegador, que pode enviar o áudio a um serviço como o da Apple ou do Google. O jogo não guarda áudio nem texto. Funciona melhor no Safari ou no Chrome do computador; no iPhone, vozes distantes podem não ser reconhecidas.

## Código

HTML, CSS e JavaScript puros, sem instalação nem build.

- `index.html`: telas, estilos e regras do jogo
- `cards.js`: os pacotes e as cartas, uma por linha
- `listen.js`: comparação de palavras e controle do microfone

### Adicionar um pacote

Acrescente um bloco à lista `PACKS`, em `cards.js`. A tela de pacotes, as contagens e o sorteio se ajustam sozinhos.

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
