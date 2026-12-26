// Microphone rules for English: which forms count as the same word. The fields are explained in AGENTS.md.
LANGS.en.mic = (() => {
  // Numbers and British spellings: both sides become the same word.
  const WORDS = {
    one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fifty: '50', hundred: '100',
    colour: 'color', colours: 'colors', grey: 'gray', theatre: 'theater', theatres: 'theaters', centre: 'center', metre: 'meter', litre: 'liter',
    favourite: 'favorite', neighbour: 'neighbor', neighbours: 'neighbors', flavour: 'flavor', flavours: 'flavors', humour: 'humor', honour: 'honor', rumour: 'rumor', rumours: 'rumors',
    aeroplane: 'airplane', aeroplanes: 'airplanes', pyjamas: 'pajamas', moustache: 'mustache', jewellery: 'jewelry', mum: 'mom', mums: 'moms',
    doughnut: 'donut', doughnuts: 'donuts', programme: 'program', cheque: 'check', tyre: 'tire', tyres: 'tires', plough: 'plow',
    apologise: 'apologize', organise: 'organize', recognise: 'recognize', okay: 'ok',
  };
  // Words that never inflect. Without this, "the" would become "thing" and "be" would become "bed".
  const FIXED = new Set('the she he we me be as is his has was this thus us its it our they them their to too so do no in on an at of or by and but for if not nor are were am you your my her him who how why what when than then that there here all any thing nothing something anything everything during yes less'.split(' '));
  // Pairs that look like forms of the same word but are not.
  const APART = new Set(['new news', 'cloth clothes', 'see seed', 'fee feed', 'wee weed', 'nee need', 'even evening', 'stock stocking', 'past pasted', 'ear earring', 'good goods', 'sever several', 'glass glasses', 'spectacle spectacles', 'wed wedding', 'custom customs', 'mean means', 'art arts', 'spring sprung', 'len lens', 'bing binged', 'ceil ceiling', 'pud pudding', 'bus busing', 'god goddess', 'saw sawing']);
  // Irregular forms. The first one is the base, which also takes -s and -ing.
  const IRREGULAR = `be been being;begin began begun;bite bit bitten;blow blew blown;break broke broken;bring brought;build built;buy bought;catch caught;choose chose chosen;come came;
    cut;dig dug;do does did done doing;draw drew drawn;drink drank drunk;drive drove driven;eat ate eaten;fall fell fallen;feed fed;feel felt;fight fought;find found;fly flew flown flies;
    forget forgot forgotten;forgive forgave forgiven;freeze froze frozen;get got gotten;give gave given;go went gone goes;grow grew grown;hang hung;hear heard;hide hid hidden;hit;hold held;hurt;keep kept;know knew known;
    leave left;lend lent;let;lose lost;make made;meet met;pay paid;put;read;ride rode ridden;ring rang rung;rise rose risen;run ran;say said;see saw seen;sell sold;send sent;shake shook shaken;
    shoot shot;shut;sing sang sung;sink sank sunk;sit sat;sleep slept;slide slid;speak spoke spoken;spend spent;stand stood;steal stole stolen;stick stuck;swim swam swum;swing swung;
    take took taken;teach taught;tear tore torn;tell told;think thought;throw threw thrown;wake woke woken;wear wore worn;win won;write wrote written`
    .split(';').map(x => x.trim().split(/\s+/));
  const PLURAL = 'child children;man men;woman women;person people;foot feet;tooth teeth;mouse mice;goose geese;leaf leaves;knife knives;wife wives;life lives;wolf wolves;half halves;shelf shelves;loaf loaves;thief thieves;scarf scarves;calf calves;elf elves;hoof hooves;snowman snowmen;fireman firemen;policeman policemen;quiz quizzes'
    .split(';').map(x => x.split(' '));
  const verbs = new Map(IRREGULAR.map(x => [x[0], x])), plurals = new Map(PLURAL);

  // Every form of a word: box, boxes; bake, bakes, baking, baked; run, runs, running, ran.
  const cache = new Map();
  function forms(w) {
    if (cache.has(w)) return cache.get(w);
    const out = new Set([w]);
    cache.set(w, out);
    if (w.length < 2 || FIXED.has(w) && !verbs.has(w) || !/^[a-z]+$/.test(w)) return out;
    const irregular = verbs.get(w), y = /[^aeiou]y$/.test(w), stem = w.slice(0, -1);
    if (plurals.has(w)) out.add(plurals.get(w));
    else if (y) out.add(stem + 'ies');
    else if (/(s|x|z|ch|sh)$/.test(w)) out.add(w + 'es');
    else { out.add(w + 's'); if (w.endsWith('o')) out.add(w + 'es'); }
    // Doubled final consonant: run, running. Long words have both spellings (traveling, travelling).
    const cvc = /[^aeiou][aeiouy][^aeiouwxy]$/.test(w) || /^[aeiou][^aeiouwxy]$/.test(w) || /qu[aeiou][^aeiouwxy]$/.test(w);
    const long = (w.match(/[aeiouy]+/g) || []).length > 1;
    const bases = w.endsWith('ie') ? [w.slice(0, -2) + 'y'] : /[^eoy]e$/.test(w) ? [stem] : cvc ? [w + w.at(-1), ...(long ? [w] : [])] : [w];
    for (const b of bases) out.add(b + 'ing');
    if (irregular) irregular.forEach(x => out.add(x));
    else if (w.endsWith('e')) out.add(w + 'd');
    else if (y) out.add(stem + 'ied');
    else for (const b of bases) out.add(b + 'ed');
    return out;
  }
  // Which words could w be a form of? Only those that really produce w count.
  const irregularBase = new Map();
  for (const [b, ...rest] of [...IRREGULAR, ...PLURAL]) for (const x of rest) irregularBase.set(x, [...(irregularBase.get(x) || []), b]);
  function basesOf(w) {
    const c = [w, ...(irregularBase.get(w) || [])];
    const add = x => { c.push(x, x + 'e'); if (/(.)\1$/.test(x)) c.push(x.slice(0, -1)); };
    if (/ies$|ied$/.test(w)) c.push(w.slice(0, -3) + 'y');
    if (/s$/.test(w)) c.push(w.slice(0, -1));
    if (/es$/.test(w)) c.push(w.slice(0, -2));
    if (/ying$/.test(w)) c.push(w.slice(0, -4) + 'ie');
    if (/ing$/.test(w)) add(w.slice(0, -3));
    if (/ed$/.test(w)) add(w.slice(0, -2));
    return c.filter(x => x === w || (x.length > 2 || verbs.has(x)) && /[aeiouy]/.test(x) && forms(x).has(w));
  }
  function same(f, s) {
    if (f === s) return true;
    if (FIXED.has(f) || FIXED.has(s) || APART.has(f + ' ' + s) || APART.has(s + ' ' + f)) return false;
    const b = basesOf(s);
    return basesOf(f).some(x => b.includes(x));
  }
  return {
    // The phone's own English (en-GB, en-AU...) understands the accent better.
    speech: () => (navigator.languages || [navigator.language]).find(l => /^en-[A-Z]{2}$/i.test(l)) || 'en-US',
    clean: s => s.replace(/\./g, '').replace(/['’]s\b/g, 's'), words: WORDS, accented: new Set(), article: /^(the|an?) /i, same,
    strict: (f, s) => f.slice(0, -1) === s.slice(0, -1),
    // Checked by check.js: pairs that must count as the same word, and pairs that must not.
    examples: {
      same: 'run running|running ran|box boxes|bake baking|baking baked|child children|party parties|swim swam|cry crying|tie tying|stop stopped|travel travelling|travel traveling|go went|color colours|write writing|bus buses|knife knives|see saw|dance dancing|mom mum|gray grey|leave leaves|leaf leaves|ski skiing|quiz quizzes'.split('|'),
      different: 'car card|sing single|new news|bed be|thing the|toe to|used us|car caring|hop hoping|star staring|cloth clothes|seed see|bus but|herring her|ring bring|sun son|bee be|leaf leave|cap cape|plan plane|pin pine|hat hate|bar bare|wed we|even evening|nose no|ass as'.split('|'),
    },
  };
})();
