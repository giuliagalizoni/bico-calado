// Escuta: compara o que foi falado com as palavras proibidas e controla o microfone.
// Na dúvida, prefere deixar passar uma palavra a dar um alarme falso.
const Listen = (() => {
  const NUM = { um: '1', dois: '2', tres: '3', quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9', dez: '10', quatorze: '14', catorze: '14', cinquenta: '50' };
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
  const plain = w => ACCENTED.has(w) ? w : w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tokens = s => (s.normalize('NFC').toLowerCase().replace(/\./g, '').match(/[\p{L}\p{N}]+/gu) || []).map(plain).map(w => NUM[w] || w);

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
  // Quais palavras proibidas aparecem no que foi falado?
  function hits(words, said) {
    const t = Array.isArray(said) ? said : tokens(said);
    return words.filter(word => {
      const f = tokens(word), joined = f.join('');
      return t.some((w, i) => (f.length > 1 && w === joined) || f.every((x, k) => t[i + k] !== undefined && same(x, t[i + k])));
    });
  }

  // Uma letra trocada, a mais ou a menos, em palavras longas: comum quando a voz está longe.
  // Não vale para verbos (a forma conta) nem quando só muda a vogal final (carteiro/carteira).
  function near(f, s) {
    if (f === s) return true;
    if (f.length < 8 || /[aei]r$/.test(f) || Math.abs(f.length - s.length) > 1 || f.slice(0, -1) === s.slice(0, -1)) return false;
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
      const f = tokens(name.replace(/^(o|a|os|as) /i, '')), joined = f.join('');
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
      u.lang = 'pt-BR'; u.volume = 0; u.rate = 2;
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
      r.lang = 'pt-BR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5;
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
  return { hits, guessed, tokens, listener, ios, log, supported: () => !!Engine() };
})();
if (typeof module !== 'undefined') module.exports = Listen;
