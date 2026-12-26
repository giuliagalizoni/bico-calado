// Regras do microfone em português: que formas contam como a mesma palavra. Os campos estão em AGENTS.md.
LANGS.pt.mic = (() => {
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
    // Conferido por check.js: pares que devem contar como a mesma palavra, e pares que não devem.
    examples: {
      same: 'dormir dormindo|cantar cantou|pão pães|avião aviões|hotel hotéis|flor flores|homem homens|gato gatinho|enfermeiro enfermeira|ficar fiquei|dois 2'.split('|'),
      different: 'parar para|comer como|entrar entre|nadar nada|Pará para|Pelé pele|coco cocô|bebê bebe|sol só|mar mal'.split('|'),
    },
  };
})();
