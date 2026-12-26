// Escuta: compara o que foi falado com as palavras proibidas e controla o microfone.
// Na dúvida, prefere deixar passar uma palavra a dar um alarme falso.
const Listen = (() => {
  // ---- Regras de cada idioma ----
  // speech: idioma do reconhecimento; clean: o que tirar do texto; words: palavras a trocar (números, grafias);
  // accented: palavras que mantêm o acento; article: artigo opcional no início da resposta;
  // same(f, s): s é a palavra proibida f ou uma forma dela?; strict(f, s): aqui não tolerar uma letra diferente.
  const PT = (() => {
    const WORDS = { um: '1', dois: '2', tres: '3', quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9', dez: '10', quatorze: '14', catorze: '14', cinquenta: '50' };
    // Palavras comuns que parecem formas de verbos (parar, comer, entrar, nadar...).
    const COMMON = new Set(['para', 'como', 'entre', 'nada', 'sobre', 'era', 'uma', 'pela', 'pelo']);
    const ENDINGS = {
      a: 'o a as amos am e es emos em ei ou aste aram ava avas avam avamos ando ado ada arei ara arao aremos aria ariam ar ares arem armos asse assem',
      e: 'o e es emos em a as amos am i eu este eram ia ias iam iamos endo ido ida erei era erao eremos eria eriam er eres erem ermos esse essem',
      i: 'o e es imos em a as amos am i iu iste iram ia ias iam iamos indo ido ida irei ira irao iremos iria iriam ir ires irem irmos isse issem',
    };
    for (const k in ENDINGS) ENDINGS[k] = new Set(ENDINGS[k].split(' '));

    // Estas mantêm o acento, para não se confundir com "para", "pele", "bebe" e "coco".
    const ACCENTED = new Set(['pará', 'pelé', 'bebê', 'bebês', 'cocô']);

    function singular(w) {
      if (w.length < 4 || !w.endsWith('s')) return w;
      if (/(oes|aes)$/.test(w)) return w.slice(0, -3) + 'ao';
      if (/ais$/.test(w)) return w.slice(0, -2) + 'l';
      if (/eis$/.test(w)) return w.slice(0, -2) + 'l';
      if (/ns$/.test(w)) return w.slice(0, -2) + 'm';
      if (/[rz]es$/.test(w)) return w.slice(0, -2);
      if (/[aeouê]s$/.test(w)) return w.slice(0, -1);
      return w;
    }
    // w é uma forma conjugada do infinitivo inf?
    function conjugated(inf, w) {
      const m = /^(.{3,})([aei])r$/.exec(inf);
      if (!m) return false;
      const [, root, v] = m, ends = ENDINGS[v];
      if (w.startsWith(root) && ends.has(w.slice(root.length))) return true;
      const alt = root.endsWith('c') ? root.slice(0, -1) + 'qu' : root.endsWith('g') ? root + 'u' : '';
      return !!alt && w.startsWith(alt + 'e') && ends.has(w.slice(alt.length));
    }
    function diminutive(base, w) {
      const m = /^(.{3,}?)z?inh([oa])$/.exec(w);
      if (!m) return false;
      const [, root, v] = m;
      return base === root + v || base === root + 'e' || (base === root && !/[aeiou]$/.test(base));
    }
    function same(f, s) {
      if (f === s) return true;
      if (COMMON.has(s)) return false;
      const a = singular(f), b = singular(s);
      if (a === b) return true;
      if (a.length <= 3 || b.length <= 3) return false;
      if (conjugated(a, s) || conjugated(a, b)) return true;
      if (a.length >= 6 && conjugated(b, a)) return true;
      if (diminutive(a, b)) return true;
      if (a.endsWith('r') && b === a + 'a' || b.endsWith('r') && a === b + 'a') return true;
      return a.length >= 7 && a.slice(0, -1) === b.slice(0, -1) && /[oa]$/.test(a) && /[oa]$/.test(b);
    }

    return {
      speech: () => 'pt-BR', clean: s => s.replace(/\./g, ''), words: WORDS, accented: ACCENTED, article: /^(o|a|os|as) /i, same,
      // Não vale para verbos (a forma conta) nem quando só muda a vogal final (carteiro/carteira).
      strict: (f, s) => /[aei]r$/.test(f) || f.slice(0, -1) === s.slice(0, -1),
    };
  })();

  const EN = (() => {
    // Números e grafias britânicas: os dois lados viram a mesma palavra.
    const WORDS = {
      one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fifty: '50', hundred: '100',
      colour: 'color', colours: 'colors', grey: 'gray', theatre: 'theater', theatres: 'theaters', centre: 'center', metre: 'meter', litre: 'liter',
      favourite: 'favorite', neighbour: 'neighbor', neighbours: 'neighbors', flavour: 'flavor', flavours: 'flavors', humour: 'humor', honour: 'honor', rumour: 'rumor', rumours: 'rumors',
      aeroplane: 'airplane', aeroplanes: 'airplanes', pyjamas: 'pajamas', moustache: 'mustache', jewellery: 'jewelry', mum: 'mom', mums: 'moms',
      doughnut: 'donut', doughnuts: 'donuts', programme: 'program', cheque: 'check', tyre: 'tire', tyres: 'tires', plough: 'plow',
      apologise: 'apologize', organise: 'organize', recognise: 'recognize', okay: 'ok',
    };
    // Palavras que não variam. Sem isto, "the" viraria "thing" e "be" viraria "bed".
    const FIXED = new Set('the she he we me be as is his has was this thus us its it our they them their to too so do no in on an at of or by and but for if not nor are were am you your my her him who how why what when than then that there here all any thing nothing something anything everything during yes less'.split(' '));
    // Pares que parecem formas da mesma palavra, mas não são.
    const APART = new Set(['new news', 'cloth clothes', 'see seed', 'fee feed', 'wee weed', 'nee need', 'even evening', 'stock stocking', 'past pasted', 'ear earring', 'good goods', 'sever several', 'glass glasses', 'spectacle spectacles', 'wed wedding', 'custom customs', 'mean means', 'art arts', 'spring sprung', 'len lens', 'bing binged', 'ceil ceiling', 'pud pudding', 'bus busing', 'god goddess', 'saw sawing']);
    // Formas irregulares. O primeiro termo é a base, que também aceita -s e -ing.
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

    // Todas as formas de uma palavra: box, boxes; bake, bakes, baking, baked; run, runs, running, ran.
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
      // Consoante final dobrada: run, running. Em palavras longas as duas grafias existem (traveling, travelling).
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
    // De que palavras w pode ser uma forma? Só valem as que realmente geram w.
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
      // O inglês do próprio celular (en-GB, en-AU...) reconhece melhor o sotaque.
      speech: () => (navigator.languages || [navigator.language]).find(l => /^en-[A-Z]{2}$/i.test(l)) || 'en-US',
      clean: s => s.replace(/\./g, '').replace(/['’]s\b/g, 's'), words: WORDS, accented: new Set(), article: /^(the|an?) /i, same,
      strict: (f, s) => f.slice(0, -1) === s.slice(0, -1),
    };
  })();

  let R = PT;
  const use = lang => { R = lang === 'en' ? EN : PT; };

  // ---- Comparação, igual para todos os idiomas ----
  const plain = w => R.accented.has(w) ? w : w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tokens = s => (R.clean(s.normalize('NFC').toLowerCase()).match(/[\p{L}\p{N}]+/gu) || []).map(plain).map(w => Object.hasOwn(R.words, w) ? R.words[w] : w);

  // Quais palavras proibidas aparecem no que foi falado?
  function hits(words, said) {
    const t = Array.isArray(said) ? said : tokens(said);
    return words.filter(word => {
      const f = tokens(word), joined = f.join('');
      return t.some((w, i) => (f.length > 1 && w === joined) || f.every((x, k) => t[i + k] !== undefined && R.same(x, t[i + k])));
    });
  }

  // Uma letra trocada, a mais ou a menos, em palavras longas: comum quando a voz está longe.
  function near(f, s) {
    if (f === s) return true;
    if (f.length < 8 || Math.abs(f.length - s.length) > 1 || R.strict(f, s)) return false;
    let i = 0, a = f.length, b = s.length;
    while (i < a && i < b && f[i] === s[i]) i++;
    while (a > i && b > i && f[a - 1] === s[b - 1]) { a--; b--; }
    return a - i <= 1 && b - i <= 1;
  }

  // A palavra da carta foi dita? Aqui vale só a forma exata: "dormindo" não acerta "dormir".
  // O artigo inicial é opcional ("Auto da Compadecida"); card.alt traz outras grafias.
  function guessed(card, said) {
    const t = Array.isArray(said) ? said : tokens(said);
    return [card.w, ...(card.alt || [])].some(name => {
      const f = tokens(name.replace(R.article, '')), joined = f.join('');
      return t.some((w, i) => (f.length > 1 && near(joined, w)) || f.every((x, k) => t[i + k] !== undefined && near(x, t[i + k])));
    });
  }

  const Engine = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

  // iPhone e iPad: depois da primeira sessão, as seguintes podem ficar mudas sem dar erro
  // (https://bugs.webkit.org/show_bug.cgi?id=321436). Por isso, lá a sessão fica aberta entre as vezes.
  const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  // Diagnóstico: só eventos, nunca o que foi falado.
  const log = [], t0 = Date.now();
  const note = x => { log.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + x); if (log.length > 40) log.shift(); };

  // Contorno relatado no WebKit: uma fala curta antes de reabrir ajuda o iPhone a voltar a ouvir.
  const prime = () => new Promise(done => {
    let ok = false;
    const end = how => { if (!ok) { ok = true; note('preparo: ' + how); done(); } };
    try {
      const u = new SpeechSynthesisUtterance('ok');
      u.lang = R.speech(); u.volume = 0; u.rate = 2;
      u.onend = () => end('ok'); u.onerror = () => end('erro');
      speechSynthesis.speak(u);
    } catch { return end('indisponível'); }
    setTimeout(() => end('tempo esgotado'), 2500);
  });

  // Mantém o microfone ouvindo até stop(). O navegador costuma encerrar sozinho; aí recomeça.
  // onText(texto da sessão atual, nº da sessão, outras versões do trecho mais recente); onState('starting' | 'on' | 'off', motivo)
  function listener({ onText, onState }) {
    let rec = null, want = false, timer = 0, quick = 0, session = 0, run = 0, last = 0, deaf = 0;
    async function open() {
      const E = Engine(), mine = ++run;
      if (!E) { want = false; return onState('off', 'unsupported'); }
      if (session && ios()) { await prime(); if (mine !== run || !want) return; }
      const r = rec = new E(), n = ++session;
      const born = last = Date.now();
      let fatal = '', got = false, count = 0, mark = born;
      note('sessão ' + n + ' aberta');
      r.lang = R.speech(); r.continuous = true; r.interimResults = true; r.maxAlternatives = 5;
      r.onstart = () => { if (r === rec) { last = Date.now(); note('sessão ' + n + ' ligada'); onState('on'); } };
      r.onresult = e => {
        if (r !== rec) return;
        if (!got) { got = true; note('sessão ' + n + ' ouviu algo'); }
        quick = deaf = 0;
        last = Date.now();
        const all = Array.from(e.results), tail = all[all.length - 1];
        const base = all.slice(0, -1).map(x => x[0].transcript).join(' ');
        const text = base + ' ' + tail[0].transcript;
        count++;
        if (last - mark >= 30000) {
          note(count + ' atualizações em ' + Math.round((last - mark) / 1000) + ' s, ' + all.length + ' trechos, ' + text.split(/\s+/).length + ' palavras, ' + tail.length + ' opções');
          count = 0; mark = last;
        }
        onText(text.trim(), n, Array.from(tail).slice(1).map(x => base + ' ' + x.transcript));
      };
      r.onerror = e => {
        note('sessão ' + n + ' erro: ' + e.error);
        if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) fatal = e.error;
      };
      r.onend = () => {
        note('sessão ' + n + ' encerrada' + (r === rec ? ' pelo navegador' : ''));
        if (r !== rec) return;
        rec = null;
        if (!want) return;
        quick = Date.now() - born < 1000 ? quick + 1 : 0;
        if (fatal || quick >= 4) { want = false; return onState('off', fatal || 'unstable'); }
        onState('starting');
        timer = setTimeout(open, 150 + quick * 300);
      };
      try { r.start(); } catch (e) { note('não abriu: ' + e.name); rec = null; want = false; onState('off', 'unstable'); }
    }
    function close() {
      clearTimeout(timer);
      run++;
      const r = rec;
      rec = null;
      try { ios() ? r?.stop() : r?.abort(); } catch {}
    }
    return {
      start() { if (want) return; want = true; quick = deaf = 0; onState('starting'); open(); },
      stop() { const was = want; want = false; close(); if (was) { note('desligado pelo jogo'); onState('off', 'stopped'); } },
      // Durante a vez alguém está sempre falando: silêncio longo quer dizer que a sessão ficou muda.
      calm() { last = Date.now(); },
      check() {
        if (!rec || !want || Date.now() - last < 12000) return;
        note('sessão ' + session + ' muda há 12 s');
        close();
        if (++deaf > 1) { want = false; return onState('off', 'deaf'); }
        onState('starting');
        open();
      },
    };
  }
  return { use, hits, guessed, tokens, listener, ios, log, supported: () => !!Engine() };
})();
if (typeof module !== 'undefined') module.exports = Listen;
