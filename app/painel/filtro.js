/* Seu Logbook · filtro automático da conversa (exigência das lojas para conversa entre usuários).
   Dois níveis:
     barrar    ofensa dirigida a alguém, discriminação, ameaça e conteúdo sexual: a mensagem não sai do aparelho.
     esconder  palavrão solto: a mensagem sai com a palavra coberta ("c******").
   Vale ao enviar e ao mostrar, então o que vier de uma versão antiga do app também aparece coberto.
   Fala de saúde e de treino passa ("dor no peito", "treino de glúteo", "esse treino quase me matou"), e quem fala
   de si mesmo também ("me sinto um idiota", "vou me matar"): quem pede ajuda nunca pode ser barrado. */
(function () {
  'use strict';
  /* cada letra vira uma só, para a posição na frase não mudar: sem acento, minúscula */
  var liso = function (t) { return Array.from(String(t == null ? '' : t)).map(function (c) { var n = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return n.length === 1 ? n : c.length === 1 ? c : ' '; }); };
  var TROCA = { a: '[a@4]', e: '[e3]', i: '[i1!]', o: '[o0]', s: '[s$5]', u: '[uv]', c: '[ck]' };
  /* palavra -> padrão que aceita letra repetida, número no lugar de letra e ponto, traço ou asterisco no meio */
  var pal = function (w) { return Array.from(w).map(function (l) { return (TROCA[l] || l) + '+'; }).join('[.\\-_*]*'); };
  var solta = function (w) { return Array.from(w).map(function (l) { return TROCA[l] || l; }).join('\\s+'); };   /* "p u t a" */
  var lista = function (s) { return s.trim().split(/\s*,\s*/); };
  /* "~" no fim: aceita feminino e plural (o, a, os, as) */
  var var1 = function (w) { return w.slice(-1) === '~' ? pal(w.slice(0, -1)) + '[ao0@4]+s*' : pal(w) + 's*'; };
  var frase = function (f) { return f.split(' ').map(function (p) { return p === '#' ? '(?:[a-z]+\\s+){0,2}?[a-z]+' : /[()[\]|?]/.test(p) ? p : pal(p); }).join('[\\s,]+'); };
  var ou = function (L) { return '(?:' + L.join('|') + ')'; };

  var PALAVRAO = lista('caralho, caralhos, porra, merda, puta, puto, foda, foder, fuder, fodase, fodeu, fudeu, fodid~, fudid~, cu, cuzinho, bosta, pqp, krl, krlh, crlh, fuck, fucking, fucked, shit, bullshit');
  var SEMPRE = lista('arrombad~, cuzao, cuzoes, cuzona, fdp, vsf, vtnc, tmnc, viado, viadinho, viadao, boiola, baitola, sapatao, traveco, bucet~, bocet~, xoxota, xereca, piroca, punhet~, siririca, boquete, estuprador, vagabunda, vadia, biscate, quenga, pirocudo, motherfucker, bitch, bitches, cunt, whore, slut, nigger, nigga, faggot, asshole, retard');
  /* só quando dirigido a alguém: "seu idiota", "você é um idiota" ou a mensagem inteira */
  var DIRIGIDO = lista('idiota, imbecil, otari~, babaca, retardad~, mongol, mongoloide, debil mental, vagabund~, desgracad~, corn~, piranha, rapariga, escrot~, verme, nojent~, lixo, burr~, gord~, baleia, vaca, macac~, veado, bicha, bichona, crioul~, safad~, ordinari~, trouxa, inutil, jumento, jumenta, demente, estupid~, merda, bosta, puta, puto, porra');
  var FRASES = ['filh(?:o|a|os|as) d(?:a|e) puta', 'vai se foder', 'vai se fuder', 'va se foder', 'vai tomar no cu', 'toma no cu', 'tomar no cu', 'enfia no cu', 'vai a merda', 'vai pra puta que pariu',
    'vou te estuprar', 'te estupro', 'vou te comer', 'quero te comer', '(?:quero|vamos|bora) transar', 'transar (?:comigo|contigo)', 'transar com (?:voce|vc)', '(?:me )?(?:manda|mande|envia|envie) (?:um |uns |uma |umas |seus? |suas? )?(?:nudes?|pelad[ao]s?)', '(?:foto|fotos|video) (?:pelad[ao]|sem roupa|nua?)(?! para| pra)',
    '(?:meu|teu|seu|chupa|chupar|chupe) (?:o |meu |a )?pau(?! d)', 'pau duro', '(?:minha|chupa|chupar) (?:minha |a )?rola', '(?:chupa|chupar) (?:o |meu )?pinto', 'pinto duro', 'goz(?:ar|ei|o) (?:em|na|no|pra) (?:voce|vc|ti|sua|seu|tua|teu)',
    'sei onde (?:voce|vc|tu) mora', 'vou acabar com (?:a sua vida|sua vida|a tua vida|tua vida)', 'vou te (?:bater|espancar|arrebentar|furar|esfaquear)', '(?:pret[ao]|negr[ao]|pobre|nordestin[ao]|baian[ao]|judeu|gay|gord[ao]) (?:imund[ao]|fedid[ao]|nojent[ao]|de merda)', 'volta pra senzala',
    'fuck (?:you|off|u)', 'suck my dick', 'your dick', 'send (?:me )?nudes?', '(?:kill|rape) (?:you|yourself)', 'go die'];
  /* brincadeira de treino ("vou te matar no agachamento") passa; ameaça seca, não */
  var TREINO = '(?!.{0,40}(?:treino|perna|agach|leg|serie|cardio|supino|academia|cansaco|rir|saudade|hoje))';
  var AMEACA = ['vou te matar', 'eu te mato', 'te mato', 'vai se matar', 'se mata'].map(function (f) { return frase(f) + '(?![a-z0-9])' + TREINO; });
  var FIM = '(?![a-z0-9])', INI = '(^|[^a-z0-9])';
  var exFrase = function (f) { return f.indexOf('(') < 0 ? frase(f) : f.replace(/ /g, '\\s+').replace(/\\s\+\)\?/g, '\\s+)?').replace(/\\s\+\|/g, '\\s+|'); };
  var ALVO = '(?:seus?|suas?|teu|tua|(?:voce|vc|tu)\\s+(?:e|eh|es)(?:\\s+(?:um|uma|mto|muito|tao|mesmo))*|que\\s+(?:mulher|homem|aluno|aluna|treinador|treinadora)|deixa\\s+de\\s+ser|sai\\s+daqui)';
  var dirig = ou(DIRIGIDO.map(function (w) { return w.split(' ').map(var1).join('\\s+'); }));

  var longas = SEMPRE.concat(['puta', 'porra', 'caralho', 'merda']).filter(function (w) { return w.slice(-1) !== '~' && w.length >= 4; });
  var RE_BARRA = [
    new RegExp(INI + '(' + ou(SEMPRE.map(var1)) + ')' + FIM, 'g'),
    new RegExp(INI + '(' + ou(FRASES.map(exFrase)) + ')' + FIM, 'g'),
    new RegExp(INI + '(' + ou(AMEACA) + ')', 'g'),
    new RegExp(INI + '(' + ALVO + '\\s+' + dirig + ')' + FIM + '(?!\\s+(?:refeic|comida|receita|dieta|carne|leite))', 'g'),
    new RegExp('^(\\W*)(' + ou(DIRIGIDO.filter(function (w) { return !/^(merda|bosta|porra|puta|puto|vaca|verme|lixo|gord~|burr~|macac~|veado|baleia)$/.test(w); }).map(function (w) { return w.split(' ').map(var1).join('\\s+'); })) + ')(?=\\W*$)', 'g'),
    new RegExp(INI + '(' + ou(longas.map(solta)) + ')' + FIM, 'g')
  ];
  var RE_COBRE = [new RegExp(INI + '(' + ou(PALAVRAO.map(var1)) + ')' + FIM, 'g')];

  function trechos(L, REs) {
    var s = L.join(''), R = [];
    REs.forEach(function (re) { re.lastIndex = 0; var m; while ((m = re.exec(s))) { var a = m.index + m[1].length, b = a + m[2].length; if (b > a) R.push([a, b]); re.lastIndex = Math.max(b, m.index + 1); } });
    return R;
  }
  function cobrir(t, R) {
    if (!R.length) return t;
    var C = Array.from(t), ini = {};
    R.forEach(function (r) { var novo = true; for (var i = r[0]; i < r[1]; i++) { if (/\s/.test(C[i])) { novo = true; continue; } if (novo) { ini[i] = ini[i] || 1; novo = false; } else ini[i] = 2; } });
    return C.map(function (c, i) { return ini[i] === 2 ? '*' : c; }).join('');
  }
  /* antes de enviar: { ok, txt } · ok = false quando a mensagem não pode sair */
  function conferir(t) {
    t = String(t == null ? '' : t); var L = liso(t);
    if (trechos(L, RE_BARRA).length) return { ok: false, txt: t };
    return { ok: true, txt: cobrir(t, trechos(L, RE_COBRE)) };
  }
  /* ao mostrar: cobre tudo o que o filtro reconhece */
  function limpar(t) { t = String(t == null ? '' : t); try { var L = liso(t); return cobrir(t, trechos(L, RE_BARRA.concat(RE_COBRE))); } catch (e) { return t; } }
  window.SL_filtro = { conferir: conferir, limpar: limpar, aviso: 'Mensagem não enviada: ela tem ofensa, ameaça ou conteúdo sexual, e isso não é permitido na conversa. Mude o texto e envie de novo.' };
})();
