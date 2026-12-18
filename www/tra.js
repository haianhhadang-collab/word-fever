// Tra nghĩa tiếng Việt: tải nghia.js sau khi trang đã hiện, tìm thẳng rồi suy từ dạng gốc (feted → fete, remelt → melt).
(function () {
  "use strict";
  let M = null; const cho = [];
  function nap() {
    if (M || !window.NGHIA_GOI) return;
    M = new Map();
    for (const d of window.NGHIA_GOI.split("\n")) { const k = d.indexOf("\t"); if (k > 0) M.set(d.slice(0, k), d.slice(k + 1)); }
    window.NGHIA_GOI = null;
    cho.splice(0).forEach(f => f());
  }
  window.NGHIA_XONG = nap;
  function tai() {
    if (M || tai.dang) return; tai.dang = true;
    const s = document.createElement("script"); s.src = "nghia.js";
    s.onerror = () => { tai.dang = false; s.remove(); cho.splice(0).forEach(f => f()); };
    document.head.appendChild(s);
  }
  // Các dạng gốc có thể có của một từ, dạng chắc hơn đứng trước.
  function goc(w) {
    const r = [], n = w.length, e = s => w.endsWith(s), b = k => w.slice(0, n - k);
    const kep = s => s.length > 3 && s[s.length - 1] === s[s.length - 2] ? [s.slice(0, -1)] : [];
    const V = s => kep(s).concat(s, s + "e");
    if (e("iest") || e("iers")) r.push(b(4) + "y");
    if (e("ies") || e("ied") || e("ier")) r.push(b(3) + "y", b(1), b(2));
    if (e("ily")) r.push(b(3) + "y");
    if (e("iness")) r.push(b(5) + "y");
    if (e("ves")) r.push(b(3) + "f", b(3) + "fe");
    if (e("men")) r.push(b(2) + "an");
    if (e("ae")) r.push(b(1));
    if (e("s") && !e("ss")) { r.push(b(1)); if (e("es")) r.push(b(2)); }
    if (e("ing")) r.push(...V(b(3)));
    if (e("ings")) r.push(b(1), ...V(b(4)));
    if (e("ed")) r.push(b(1), ...V(b(2)));
    if (e("est")) r.push(b(2), ...V(b(3)));
    if (e("er")) r.push(b(1), ...V(b(2)));
    if (e("ers")) r.push(b(1), b(2), ...V(b(3)));
    if (e("nesses")) r.push(b(6));
    if (e("ness")) r.push(b(4));
    if (e("ly")) r.push(b(2), b(1) + "e", b(2) + "le");
    if (e("able")) r.push(...V(b(4)));
    if (e("like") || e("less") || e("ship")) r.push(b(4));
    if (e("y") && n > 4) r.push(...V(b(1)));
    return r.filter(x => x.length >= 2 && x !== w);
  }
  const TRUOC = [["non", "không phải"], ["anti", "chống"], ["over", "quá mức"], ["under", "dưới mức"], ["out", "vượt, hơn"], ["mis", "sai"], ["pre", "trước"], ["re", "lại"], ["un", "không, ngược lại"], ["de", "bỏ, ngược lại"]];
  function tim(w, sau) {
    const v = M.get(w);
    if (v) return v[0] === "=" ? (M.get(v.slice(1)) ? { vi: M.get(v.slice(1)), goc: v.slice(1) } : null) : { vi: v, goc: "" };
    if (sau <= 0) return null;
    for (const g of goc(w)) if (window.LEX.has(g.toUpperCase()) || M.has(g)) { const x = tim(g, sau - 1); if (x) return { vi: x.vi, goc: x.goc || g, truoc: x.truoc }; }
    for (const [t, y] of TRUOC) if (w.startsWith(t) && w.length - t.length >= 3) {
      const g = w.slice(t.length); if (!window.LEX.has(g.toUpperCase())) continue;
      const x = tim(g, sau - 1); if (x && !x.truoc) return { vi: x.vi, goc: x.goc || g, truoc: t + "- " + y };
    }
    return null;
  }
  // Trả { vi, icon, goc, truoc } hoặc null nếu chưa có nghĩa.
  function tra(tu) {
    const w = String(tu).toLowerCase(), q = window.VOCAB[w];
    if (q) return { vi: q[0], icon: q[1], goc: "" };
    if (!M) return null;
    const x = tim(w, 3);
    if (x && x.goc && window.VOCAB[x.goc]) x.icon = window.VOCAB[x.goc][1];
    return x;
  }
  window.TRA = { tra, tai, xong: () => !!M, khiXong: f => { if (M) f(); else { cho.push(f); tai(); } } };
})();
