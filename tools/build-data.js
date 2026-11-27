// Dựng www/dict.js (từ điển nén) và www/vocab.js (nghĩa tiếng Việt của từ quen thuộc).
// Chạy: node word-fever/tools/build-data.js
const fs = require("fs"), path = require("path");
const here = __dirname, www = path.join(here, "..", "www");

// 1) Từ điển ENABLE (public domain), giữ từ 2–15 chữ, bỏ từ thô tục để hợp với trẻ em.
const BLOCK = new Set(("fuck fucks fucked fucker fuckers fucking shit shits shitty shitted shitting bitch bitches bitchy " +
  "cunt cunts dick dicks cock cocks prick pricks pussy pussies twat twats wank wanks wanker wankers " +
  "slut sluts whore whores bastard bastards nigger niggers nigga faggot faggots fag fags dyke dykes " +
  "kike kikes spic spics chink chinks gook gooks wop wops retard retards boob boobs tit tits titty " +
  "arse arses asshole assholes piss pissed pisses pissing crap craps jizz cum cums dildo dildos " +
  "porn porno pornos rape raped rapes raping rapist rapists horny orgasm orgasms penis penises vagina vaginas " +
  "semen sperm sperms anal anus scrotum testes testicle testicles nazi nazis " +
  "damn damns damned damning damnit goddamn goddamned crappy crapped crapping nudie nudies sexy boobies titties").split(/\s+/));
const raw = fs.readFileSync(path.join(here, "enable1.txt"), "utf8").split(/\r?\n/)
  .map(w => w.trim().toLowerCase()).filter(w => /^[a-z]{2,15}$/.test(w) && !BLOCK.has(w));
const words = [...new Set(raw)].sort();
let out = "", prev = "";
for (const w of words) {
  let n = 0; while (n < prev.length && n < w.length && prev[n] === w[n]) n++;
  out += String.fromCharCode(65 + n) + w.slice(n); prev = w;
}
fs.writeFileSync(path.join(www, "dict.js"),
  "// Từ điển ENABLE (public domain), " + words.length + " từ 2–15 chữ, nén tiền tố: chữ in hoa = số chữ chung với từ trước.\n" +
  "window.DICT_PACKED=\"" + out + "\";\n");
console.log("dict:", words.length, "từ,", (out.length / 1024).toFixed(0), "KB");

// 2) Nghĩa tiếng Việt: lấy từ bộ từ của Lumi (chỉ từ đơn có trong từ điển).
const win = {}; new Function("window", fs.readFileSync(path.join(here, "..", "..", "lumi", "www", "words.js"), "utf8"))(win);
const set = new Set(words), vocab = {};
for (const t of win.TOPICS) for (const [en, vi, icon] of t.words) {
  const w = en.toLowerCase();
  if (/^[a-z]+$/.test(w) && set.has(w) && !vocab[w]) vocab[w] = [vi, icon];
}
fs.writeFileSync(path.join(www, "vocab.js"),
  "// Nghĩa tiếng Việt và hình của các từ quen thuộc (lấy từ bộ từ Lumi). Dạng: từ: [nghĩa, hình]\n" +
  "window.VOCAB=" + JSON.stringify(vocab).replace(/\],"/g, "],\n\"") + ";\n");
console.log("vocab:", Object.keys(vocab).length, "từ");
