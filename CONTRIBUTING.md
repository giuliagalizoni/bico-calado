# Contributing

Want to play in your language, or add a pack about something you love? You're very welcome.

**The one thing that matters most: write for your culture, don't translate.** The Portuguese version is fun because of brigadeiro, Chaves and festa junina. Your version should have the food, TV shows, places and sayings that people around you would shout out right away.

## How to do it

1. Fork this repo and clone your fork.
2. Open it in Claude Code or another coding agent and paste one of these prompts, or follow [AGENTS.md](AGENTS.md) yourself.

   A new language:

   > Read AGENTS.md. I want to add [language], as spoken in [place]. Interview me about local references first, then write the cards with me.

   A new pack:

   > Read AGENTS.md. I want to add a pack about [theme] to the [language] version. Ask me for references first, then write the cards with me.

3. Read every card yourself. Agents make up references and miss jokes; you won't.
4. Run the check, then play a round:

   ```bash
   node check.js
   ```

   ```bash
   python3 -m http.server 8000
   ```

   Open http://localhost:8000 and choose the language in the menu at the top.
5. Open a pull request.

A new language can start with a single pack of 50 cards. Interface texts you haven't translated show up in English, and the microphone works with exact words until someone writes rules for it.

Fixing a typo, a card that's too hard or a missing microphone word is just as welcome.

## License

The game is free for noncommercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). By contributing, you agree to share your contribution under that same license.
