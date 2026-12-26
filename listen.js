// Listening: compares speech with the forbidden words and controls the microphone. Shared by every language.
// When in doubt, it misses a word rather than give a false alarm.
const Listen = (() => {
  // What a language uses when it has no mic.js, or leaves a field out: only exact words count.
  const EXACT = {
    clean: s => s.replace(/\./g, ''),   // text to strip before splitting into words
    words: {},                          // words to swap: numbers, spelling variants
    accented: { has: () => true },      // words that keep their accents
    article: /^$/,                      // optional article at the start of an answer
    same: (f, s) => f === s,            // is s the forbidden word f, or a form of it?
    strict: () => true,                 // for this pair, don't forgive a one-letter difference
  };
  let R = null;
  // rules = false turns the microphone off for that language.
  const use = (lang, rules) => { R = rules === false ? null : { ...EXACT, speech: () => lang, ...rules }; };

  const plain = w => R.accented.has(w) ? w : w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tokens = s => (R.clean(s.normalize('NFC').toLowerCase()).match(/[\p{L}\p{M}\p{N}]+/gu) || []).map(plain).map(w => Object.hasOwn(R.words, w) ? R.words[w] : w);

  // Which forbidden words show up in what was said?
  function hits(words, said) {
    const t = Array.isArray(said) ? said : tokens(said);
    return words.filter(word => {
      const f = tokens(word), joined = f.join('');
      return t.some((w, i) => (f.length > 1 && w === joined) || f.every((x, k) => t[i + k] !== undefined && R.same(x, t[i + k])));
    });
  }

  // One letter swapped, added or missing in long words: common when the voice is far away.
  function near(f, s) {
    if (f === s) return true;
    if (f.length < 8 || Math.abs(f.length - s.length) > 1 || R.strict(f, s)) return false;
    let i = 0, a = f.length, b = s.length;
    while (i < a && i < b && f[i] === s[i]) i++;
    while (a > i && b > i && f[a - 1] === s[b - 1]) { a--; b--; }
    return a - i <= 1 && b - i <= 1;
  }

  // Was the word on the card said? Only the exact form counts here: "sleeping" is not a correct guess for "sleep".
  // A leading article is optional; card.alt holds other names and spellings.
  function guessed(card, said) {
    const t = Array.isArray(said) ? said : tokens(said);
    return [card.w, ...(card.alt || [])].some(name => {
      const f = tokens(name.replace(R.article, '')), joined = f.join('');
      return t.some((w, i) => (f.length > 1 && near(joined, w)) || f.every((x, k) => t[i + k] !== undefined && near(x, t[i + k])));
    });
  }

  const Engine = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

  // iPhone and iPad: after the first session, later ones can go deaf without any error
  // (https://bugs.webkit.org/show_bug.cgi?id=321436). That's why the session stays open between turns there.
  const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  // Diagnostics (in Portuguese): events only, never what was said.
  const log = [], t0 = Date.now();
  const note = x => { log.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + x); if (log.length > 40) log.shift(); };

  // Workaround reported to WebKit: a short utterance before reopening helps the iPhone hear again.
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

  // Keeps the microphone listening until stop(). Browsers often end the session on their own; then it restarts.
  // onText(text of this session, session number, other versions of the latest part); onState('starting' | 'on' | 'off', reason)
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
      // During a turn someone is always talking: a long silence means the session went deaf.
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
  return { use, hits, guessed, tokens, listener, ios, log, supported: () => !!R && !!Engine(), off: () => !R };
})();
