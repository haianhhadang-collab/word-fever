// Đo độ phủ nghĩa: node word-fever/tools/do-nghia.js [độ dài để liệt kê từ thiếu]
const fs = require("fs"), path = require("path"), www = path.join(__dirname, "..", "www");
global.window = global; global.document = { createElement: () => ({}), head: { appendChild() { } } };
let raw = fs.readFileSync(path.join(www, "dict.js"), "utf8"); (0, eval)(raw);
const ws = []; { const s = window.DICT_PACKED; let c = "", p = ""; for (const x of s) if (x < "a") { if (c) { ws.push(c); p = c; } c = p.slice(0, x.charCodeAt(0) - 65); } else c += x; ws.push(c); }
for (const f of ["vocab.js", "lexicon.js", "tra.js", "nghia.js"]) (0, eval)(fs.readFileSync(path.join(www, f), "utf8"));
const L = {}; const thieu = [];
for (const w of ws) { const k = w.length, o = L[k] = L[k] || [0, 0]; o[0]++; if (TRA.tra(w)) o[1]++; else thieu.push(w); }
console.log(Object.entries(L).map(([k, [a, b]]) => k + " chữ: " + b + "/" + a + " " + Math.round(b / a * 100) + "%").join("\n"));
console.log("tổng", ws.length - thieu.length, "/", ws.length);
module.exports = { ws, thieu };
const n = +process.argv[2]; if (n) console.log(thieu.filter(w => w.length === n).join(" "));
for (const w of (process.argv[3] || "").split(",").filter(Boolean)) console.log(w, JSON.stringify(TRA.tra(w)));
