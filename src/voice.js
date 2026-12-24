/* Turns a spoken or typed sentence (English, Hinglish, Hindi) into fields. It only suggests; nothing is saved here. */
const Voice = (() => {
  const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachees: 25, pachis: 25, tees: 30, chalis: 40, pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90, dhai: 2.5, dedh: 1.5,
    एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ग्यारह: 11, बारह: 12, पंद्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90, ढाई: 2.5, डेढ़: 1.5 };
  const MUL = { hundred: 100, sau: 100, सौ: 100, thousand: 1e3, hazar: 1e3, hazaar: 1e3, hajar: 1e3, हजार: 1e3, हज़ार: 1e3, lakh: 1e5, lac: 1e5, लाख: 1e5, crore: 1e7, करोड़: 1e7 };
  const W = '[A-Za-z\\u0900-\\u097F]', has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function number(text) { // first number phrase in text
    let tot = 0, cur = 0, seen = false;
    for (const w of text.toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/₹/g, ' ').split(/[\s-]+/)) {
      const k = w.replace(/[^\d.a-z\u0900-\u097F]/g, '').replace(/\.$/, '');
      if (/^\d+(\.\d+)?$/.test(k)) { cur += Number(k); seen = true; } else if (has(NUM, k)) { cur += NUM[k]; seen = true; }
      else if (has(MUL, k) && seen) { if (MUL[k] === 100) cur *= 100; else { tot += (cur || 1) * MUL[k]; cur = 0; } }
      else if (seen) break;
    }
    return seen ? tot + cur : null;
  }
  const CATS = [[/necklace|haar\b|\bhar\b|नेकलेस|हार(?!\S)/i, 'Gold necklace'], [/chain|चेन/i, 'Gold chain'], [/ear ?rings?|jhumk|baali|झुमक|बाली|कान/i, 'Gold earrings'], [/bracelet|ब्रेसलेट/i, 'Gold bracelet'], [/bangles?|kangan|chudi|कंगन|चूड़/i, 'Gold bangles'],
    [/\brings?\b|angoothi|anguthi|अंगूठी/i, 'Gold ring'], [/coins?|sikka|सिक्क/i, 'Gold coins'], [/utensil|bartan|बर्तन/i, 'Silver utensils'], [/silver|chandi|chaandi|payal|चांदी|चाँदी|पायल/i, 'Silver jewellery']];
  function parse(t) {
    t = ' ' + t.replace(/।/g, ',').replace(/(\d),(?=\d{2,3}(?!\d))/g, '$1') + ' '; const full = t, o = {};
    const STOP = `(?=\\s*(?:[,.\\n]|\\s(?:mobile|phone|number|father|husband|pita|pati|address|pata|loan|gold|silver|one|ek|sone|hai|ka|मोबाइल|फोन|नंबर|पिता|पति|पता|है|का|सोने|एक|लोन)(?=[\\s,.])|\\d|$))`;
    const grab = re => { const m = t.match(new RegExp(re + `\\s*(?:is|hai|है|:)?\\s+(${W}[A-Za-z\\u0900-\\u097F .]*?)` + STOP, 'i')); return m ? m[1].trim() : ''; };
    o.name = grab('(?:customer(?:\\s+ka)?\\s+name|customer\\s+ka\\s+naam|grahak\\s+ka\\s+naam|name|naam|ग्राहक का नाम|नाम)');
    o.father = grab('(?:father(?:\'s)?(?:\\s+name)?|pita(?:\\s+ka\\s+naam)?|पिता(?:\\s+का\\s+नाम)?|husband(?:\'s)?(?:\\s+name)?|pati(?:\\s+ka\\s+naam)?|पति(?:\\s+का\\s+नाम)?)');
    if (/(?:father|pita|पिता|husband|pati|पति)\S*\s+(?:ka\s+|का\s+)?(?:name|naam|नाम)/i.test(t) && o.name === o.father && !/customer|grahak|ग्राहक/i.test(t)) o.name = '';
    const ad = t.match(/(?:address|pata|पता)\s*(?:is|hai|है|:)?\s+([^,.]+)/i); if (ad) o.address = ad[1].trim();
    const mob = t.match(/(?:\+?91[\s-]?)?([6-9](?:[\s-]?\d){9})(?!\d)/); if (mob) { o.mobile = mob[1].replace(/\D/g, ''); t = t.replace(mob[0], ' , '); }
    const w = t.match(/([\d.]*\d)\s*(?:grams?|gm|gms|g|ग्राम)(?=[\s,.])/i) || t.match(new RegExp(`((?:[\\d.]+|${W}+)(?:\\s+(?:[\\d.]+|${W}+)){0,2})\\s*(?:grams?|gm|gms|g|ग्राम)(?=[\\s,.])`, 'i'));
    if (w) { const ws = w[1].split(/\s+/); for (let i = 0; i < ws.length; i++) { const v = number(ws.slice(i).join(' ')); if (v && (has(NUM, ws[i].toLowerCase()) || /\d/.test(ws[i]))) { o.gross = String(v); break; } } t = t.replace(w[0], ' , '); }
    const pu = t.match(/(18|20|22|24|14)\s*(?:k\b|kt|carat|karat|कैरेट)/i); if (pu) { o.purity = pu[1] + 'K'; t = t.replace(pu[0], ' , '); }
    const ln = t.match(/(?:loan(?:\s+amount)?|amount|rakam|rupees|rupaye|लोन|रकम|राशि)\s*(?:of|is|hai|है|:|rs\.?|₹)?\s*([^,]+)/i), a = ln && number(ln[1]);
    if (a) o.loan = String(a); else { const m = t.match(/([^,]+?)\s*(?:rupees|rupaye|rupay|rs|रुपये|रुपए)/i); if (m) { const ws = m[1].split(/\s+/); for (let i = 0; i < ws.length; i++) { if (/\d/.test(ws[i]) || has(NUM, ws[i].toLowerCase())) { o.loan = String(number(ws.slice(i).join(' '))); break; } } } }
    const c = CATS.find(([re]) => re.test(full)); if (c) { o.cat = c[1]; if (/silver|chandi|chaandi|चांदी|चाँदी/i.test(full) && !/utensil/i.test(c[1])) o.cat = 'Silver jewellery'; }
    for (const k in o) if (!o[k]) delete o[k]; return o;
  }
  return { parse, number };
})();
if (typeof module !== 'undefined') module.exports = Voice;
