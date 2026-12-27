// Checks every language: texts, cards and microphone rules. Run it with: node check.js
// Errors must be fixed. Warnings are worth a look, and may be fine.
const fs = require('fs'), path = require('path'), vm = require('vm');
const at = f => path.join(__dirname, f);
const read = f => fs.readFileSync(at(f), 'utf8');
let errors = 0, warnings = 0;
const error = m => { errors++; console.log('ERROR  ' + m); };
const warn = m => { warnings++; console.log('warn   ' + m); };

// Load the files the way index.html does.
const list = (/const FILES = \[([\s\S]*?)\];/.exec(read('index.html')) || ['', ''])[1].replace(/\/\/.*/g, '');
const tags = [...list.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);
const box = vm.createContext({ navigator: { language: 'en-US', languages: ['en-US'], userAgent: '' } });
vm.runInContext('const LANGS = {};', box);
for (const f of tags) {
  if (!fs.existsSync(at(f))) { error(`index.html loads ${f}, but that file doesn't exist`); continue; }
  try { vm.runInContext(read(f), box, { filename: f }); } catch (e) { error(`${f} doesn't run: ${e.message}`); }
}
const { LANGS, Listen } = vm.runInContext('({ LANGS, Listen })', box);

for (const d of fs.readdirSync(__dirname, { withFileTypes: true })) {
  if (!d.isDirectory() || !fs.existsSync(at(d.name + '/text.js')) && !fs.existsSync(at(d.name + '/cards.js'))) continue;
  for (const f of ['text.js', 'cards.js', 'mic.js']) {
    const file = d.name + '/' + f;
    if (fs.existsSync(at(file)) && !tags.includes(file)) error(`${file} exists, but index.html doesn't load it. Add '${file}' to FILES`);
  }
}

const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
const kind = v => Array.isArray(v) ? 'list' : typeof v;
function compareTexts(where, base, mine) {
  const missing = Object.keys(base).filter(k => !Object.hasOwn(mine, k));
  if (missing.length) warn(`${where}: these will show in English: ${missing.join(', ')}`);
  for (const [k, v] of Object.entries(mine)) {
    if (!Object.hasOwn(base, k)) { error(`${where}: "${k}" isn't a text the game uses. Is it a typo?`); continue; }
    if (kind(v) !== kind(base[k])) { error(`${where}: "${k}" must be a ${kind(base[k])}, like in en/text.js`); continue; }
    if (isObject(v)) compareTexts(`${where}.${k}`, base[k], v);
    else if ([v].flat().some(x => typeof x === 'string' && /[<>]/.test(x))) error(`${where}: "${k}" can't contain < or >`);
  }
}

const saves = new Map();
for (const [id, L] of Object.entries(LANGS)) {
  const here = `[${id}]`;
  // Settings and texts
  if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(id)) error(`${here} the language id must be lowercase, like "de" or "zh-tw"`);
  for (const k of ['name', 'lang']) if (typeof L[k] !== 'string' || !L[k].trim()) error(`${here} text.js needs "${k}"`);
  if (!isObject(L.text) || !L.text.title) error(`${here} text.js needs text.title, the name of the game in this language`);
  else compareTexts(`${here} text`, LANGS.en.text, L.text);
  const save = L.save || `bico-calado-${id}-v1`;
  if (saves.has(save)) error(`${here} "save" is the same as in [${saves.get(save)}]; remove that line to get one of its own`);
  saves.set(save, id);

  // Page to share
  if (!fs.existsSync(at(id + '/index.html'))) error(`${here} ${id}/index.html is missing. Copy en/index.html and translate it`);
  else {
    const html = read(id + '/index.html');
    if (!html.includes(`location.replace('../?lang=${id}')`) || !html.includes(`href="../?lang=${id}"`)) error(`${here} ${id}/index.html must open ../?lang=${id} in both places`);
    const image = (html.match(/og:image" content="[^"]*\/bico-calado\/([^"]+)"/) || [])[1];
    if (image && image !== `${id}/preview.png`) error(`${here} ${id}/index.html shows the picture of another language. Use ${id}/preview.png, or delete the og:image lines`);
    else if (image && !fs.existsSync(at(image))) error(`${here} ${image} is missing`);
    if (id !== 'en' && html.includes('A word-guessing party game')) error(`${here} ${id}/index.html still has the English description`);
  }

  // Cards. Without mic.js, only exact words are compared.
  if (!Array.isArray(L.packs) || !L.packs.length) { error(`${here} cards.js needs at least one pack`); continue; }
  Listen.use(L.lang, L.mic || undefined);
  if (!Array.isArray(L.defaultPacks) || !L.defaultPacks.length) error(`${here} defaultPacks needs at least one pack, so a game starts with cards`);
  const ids = new Set(), answers = new Map();
  let count = 0;
  for (const p of L.packs) {
    if (!/^[a-z0-9-]+$/.test(p.id || '')) error(`${here} pack "${p.name}": id must use only a-z, 0-9 and -`);
    if (ids.has(p.id)) error(`${here} two packs have the id "${p.id}"`);
    ids.add(p.id);
    if (!p.name || /[<>]/.test(p.name)) error(`${here} pack "${p.id}" needs a name, without < or >`);
    if (p.level !== undefined && ![1, 2, 3].includes(p.level)) error(`${here} pack "${p.id}": level must be 1, 2 or 3`);
    if ('icon' in p && typeof p.icon !== 'string') error(`${here} pack "${p.id}": that drawing isn't in art.js`);
    if (!Array.isArray(p.cards) || !p.cards.length) { error(`${here} pack "${p.id}" has no cards`); continue; }
    if (p.cards.length < 50) warn(`${here} pack "${p.id}" has ${p.cards.length} cards; 50 is a good size`);
    for (const c of p.cards) {
      count++;
      const card = `${here} ${p.id} > "${c.w}"`;
      if (typeof c.w !== 'string' || !c.w.trim() || !Array.isArray(c.t) || [...c.t, ...(c.alt || [])].some(x => typeof x !== 'string' || !x.trim())) { error(`${card}: needs w (the answer) and t (five forbidden words), all as text`); continue; }
      if ([c.w, ...c.t].some(x => /[<>]/.test(x) || x !== x.trim())) error(`${card}: remove < and >, and spaces at the start or end`);
      if (c.t.length !== 5) error(`${card}: has ${c.t.length} forbidden words, needs 5`);
      if (new Set(c.t.map(x => x.toLowerCase())).size !== c.t.length) error(`${card}: repeats a forbidden word`);
      const key = c.w.toLowerCase();
      if (answers.has(key)) error(`${card}: already in the pack "${answers.get(key)}"`);
      answers.set(key, p.id);
      // The answer, or a word from it, can't be forbidden too.
      const inAnswer = Listen.hits(c.t, c.w);
      const parts = [c.w, ...Listen.tokens(c.w).filter(x => x.length > 3)];
      const bad = new Set([...inAnswer, ...c.t.filter(t => Listen.hits(parts, t).length)]);
      for (const t of bad) error(`${card}: the forbidden word "${t}" is part of the answer`);
      for (const t of c.t) if (!bad.has(t) && t.length > 3 && key.length > 3 && (key.includes(t.toLowerCase()) || t.toLowerCase().includes(key))) warn(`${card}: "${t}" looks a lot like the answer`);
    }
  }
  for (const d of L.defaultPacks || []) if (!ids.has(d)) error(`${here} defaultPacks has "${d}", but there is no pack with that id`);

  // Microphone rules
  const pairs = L.mic && L.mic.examples || {};
  for (const [list, expected] of [['same', true], ['different', false]]) for (const pair of pairs[list] || []) {
    const [a, b] = pair.split(' ');
    if (!!Listen.hits([a], b).length !== expected) error(`${here} mic.js: "${a}" and "${b}" ${expected ? 'should' : "shouldn't"} count as the same word`);
  }
  console.log(`${here} ${L.name}: ${count} cards in ${L.packs.length} packs, microphone ${L.mic === false ? 'off' : L.mic ? 'with its own rules' : 'with exact words only'}`);
}

console.log(errors ? `\n${errors} to fix, ${warnings} to look at.` : `\nAll good. ${warnings} to look at.`);
process.exitCode = errors ? 1 : 0;
