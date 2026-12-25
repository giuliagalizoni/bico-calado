# Palavra Proibida

Jogo de adivinhar palavras em português do Brasil, para duas equipes e um celular. Faça sua equipe acertar a palavra sem falar as cinco proibidas.

**Jogar:** https://giuliagalizoni.github.io/palavra-proibida/

- 261 cartas: comida, lugares, famosos, cultura pop, verbos e mais
- Tempo, rodadas, pulos e penalidades ajustáveis
- Escuta opcional pelo microfone, que avisa quando ouve uma palavra proibida ou a resposta certa

## Microfone

É opcional e vem desligado. Usa o reconhecimento de voz do navegador, que pode enviar o áudio a um serviço como o da Apple ou do Google. O jogo não guarda áudio nem texto. Funciona melhor no Safari ou no Chrome do computador; no iPhone, vozes distantes podem não ser reconhecidas.

## Código

HTML, CSS e JavaScript puros, sem instalação nem build.

- `index.html`: telas, estilos e regras do jogo
- `cards.js`: as cartas, uma por linha
- `listen.js`: comparação de palavras e controle do microfone

Para rodar no computador:

```bash
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.
