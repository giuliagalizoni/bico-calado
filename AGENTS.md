# Guide for coding agents (and people)

A party word-guessing game for two teams and one phone. One person gives clues; their team guesses the word without the clue giver saying it or its five forbidden words. Plain HTML, CSS and JavaScript: no build, no dependencies, hosted on GitHub Pages.

## Files

| Path | What it is |
|---|---|
| `index.html` | Screens, styles, game rules, and the list of languages to load |
| `listen.js` | Microphone and word comparison, shared by every language |
| `art.js` | Pack drawings, shared by every language |
| `<id>/text.js` | A language's settings and interface texts |
| `<id>/cards.js` | A language's card packs |
| `<id>/mic.js` | Optional: which word forms count as the same word |
| `<id>/index.html` | The link to share, with a title and description in that language |
| `<id>/preview.png` | Picture shown when the link is shared, 1200 × 630 |
| `icon.svg`, `icon.png` | Browser tab and home screen icon |
| `check.js` | Checks everything above: `node check.js` |

## Before writing any card: ask

The contributor's knowledge is what makes a pack good. **Don't translate an existing pack, and don't write one from your own knowledge alone.** First ask, a few questions at a time:

- Which country or region, and who will play: family, friends, all ages?
- Food and drinks from home, parties and bakeries
- TV shows, songs, celebrities, characters and memes everyone knows
- Places, holidays, school memories, games and toys from childhood
- Sayings, slang, and everyday things that foreigners don't get

Draft in small batches, about 10 cards, and adjust to their reactions. Tell them which references you aren't sure about. At the end, have them read every card.

## Cards

```js
{ w: "Beach", t: ["sand", "sea", "sun", "swim", "wave"] },
{ w: "Sofa", t: ["sit", "living room", "cushion", "comfortable", "TV"], alt: ["Couch"] },
```

- `w`: the answer. Something most players would know. Short enough to read at a glance.
- `t`: exactly five forbidden words, the first ones people would say to describe it. If a clue giver could easily win without touching them, pick better ones.
- `alt`: optional, other names or spellings to accept for the same answer.
- A forbidden word can't be the answer, a form of it, or a word from it.
- Each answer appears once per language.
- Family-friendly. No jokes at the expense of a group of people.
- Original. Never copy cards from a commercial game.
- Real people: only public figures, described by what they're famous for.

## Add a pack

Add a block to the list in `<id>/cards.js`:

```js
{ id: "food", name: "Food", icon: ART.food, cards: [ /* about 50 */ ] },
```

- `id`: lowercase, no accents, unique. **Never change it later**: it's saved on people's phones.
- `icon`: optional, one of the drawings in `art.js`. You can add a new one there.
- `level`: optional, 1 to 3 stars, for general packs by difficulty.

At least one pack must stay switched on in the game, but no pack is fixed: the player can turn any pack off as long as another one stays on.

The pack screen, counts and drawing of cards adjust on their own.

## Add a language

Use a short lowercase id, such as `de`, `fr` or `zh-tw`. The examples use `de`.

1. **`de/text.js`**

   ```js
   LANGS.de = {
     name: 'Deutsch',        // shown in the language menu
     lang: 'de-DE',          // for speech recognition and screen readers
     defaultPacks: [],       // ids of packs that start switched on; at least one, so a game starts with cards
     text: {
       title: '…',           // the game's name: invent one that's fun in this language
     },
   };
   ```

   Then translate the entries of `text` in `en/text.js`, keeping the same keys. Some are functions, because of plurals. Missing ones show up in English. Choose the default team names (`names`) and the microphone test words (`micWords`) for this language instead of translating them. Adapt the rules in `helpList` where the language needs it; Portuguese, for example, has one about verbs.

   Don't name the game after an existing board game brand.

2. **`de/cards.js`**: `LANGS.de.packs = [ … ];` with at least one pack, and its id in `defaultPacks` in `de/text.js`. About 50 cards is a good start.

3. **`de/index.html`**: copy `en/index.html`, then translate `lang`, the title, the descriptions and the link text, and change `?lang=en` to `?lang=de` in both places. The preview picture has the game's name on it: make a `de/preview.png` (1200 × 630, under 300 KB) and change `en/preview.png` to `de/preview.png`, or delete the `og:image` and `twitter:card` lines.

4. **`index.html`**: add the files to the end of the `FILES` list, `text.js` first:

   ```js
   'de/text.js', 'de/cards.js',
   ```

5. **README.md**: add the language to the list.

**Right-to-left languages** (Persian, Arabic, Hebrew, Urdu...) are welcome. Cards and texts already work, but the layout still runs left to right. You can fix it in the same pull request, or open an issue and we'll sort it out together. It needs:

- `dir="rtl"` on the page for that language, set in `index.html` where `document.documentElement.lang` is set
- Styles in `index.html` that say `left` or `right` changed to follow the text direction: arrows, language menu, microphone switch, timer bar, alignment
- A look at every screen for scores like "−2" and Latin names that end up in the wrong order
- Portuguese and English looking exactly as before

### Microphone (optional)

Without `mic.js`, the microphone only matches exact words, which is a fine start. For languages written without spaces between words, such as Japanese, Chinese or Thai, add `mic: false` to `text.js`, next to `name`: comparison is word by word, so it wouldn't work.

To match word forms too, create `de/mic.js` with `LANGS.de.mic = { … }` and add it to `FILES` after `cards.js`. Every field is optional:

| Field | What it does |
|---|---|
| `same(f, s)` | Is the spoken word `s` the forbidden word `f`, or a form of it (plural, verb form)? |
| `words` | Words to swap before comparing: `{ zwei: '2' }`, spelling variants |
| `article` | Regular expression for an optional article at the start of an answer |
| `accented` | A `Set` of words that keep their accents. When given, all other words lose them |
| `clean(s)` | Text to strip before splitting into words |
| `strict(f, s)` | For long answers, one wrong letter is forgiven only when this returns `false` |
| `speech()` | Speech recognition language, when it isn't just `lang` |
| `examples` | `{ same: ['Haus Häuser'], different: ['Haus Maus'] }`, verified by `check.js` |

Words arrive in lowercase. When in doubt, miss a word rather than give a false alarm: false alarms ruin a round. See `en/mic.js` for a full example.

## Finish

1. `node check.js`: fix every error; read the warnings.
2. `python3 -m http.server 8000`, then open `http://localhost:8000/?lang=de` and play a round at phone size. Look for text that's cut off. The microphone needs Safari or Chrome.
3. Ask the contributor to read every card and play a round before opening the pull request.

## Don't change

- `save` values, `LANG_KEY` and pack ids: people would lose their games and settings.
- How `listen.js` opens and closes the microphone on iPhone. It works around a Safari bug, and it can't be tested without a real iPhone.
- Other languages, when adding yours.
- No frameworks, build steps, dependencies, trackers or requests to other servers.
