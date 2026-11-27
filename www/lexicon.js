// Từ điển: giải nén DICT_PACKED thành tập từ (chữ in hoa) và dựng cây tiền tố (trie) khi máy cần tìm nước đi.
(function () {
  "use strict";
  const words = [];
  (function decode() {
    const s = window.DICT_PACKED; let cur = "", prev = "";
    for (let i = 0; i < s.length; i++) {
      const k = s.charCodeAt(i);
      if (k < 97) { if (cur) { words.push(cur); prev = cur; } cur = prev.slice(0, k - 65); }
      else cur += s[i];
    }
    if (cur) words.push(cur);
    window.DICT_PACKED = null;
  })();
  const set = new Set();
  for (let i = 0; i < words.length; i++) set.add(words[i].toUpperCase());

  // Trie dạng mảng: con đầu, anh em kế, chữ (0..25), cờ kết thúc từ. Từ đã sắp xếp nên dựng một lượt.
  let T = null;
  function trie() {
    if (T) return T;
    let cap = 1 << 19, n = 1;
    let first = new Int32Array(cap).fill(-1), next = new Int32Array(cap).fill(-1), last = new Int32Array(cap).fill(-1);
    let ch = new Uint8Array(cap), end = new Uint8Array(cap);
    const grow = () => {
      cap *= 2;
      const g = (a, F, fill) => { const b = new F(cap); if (fill !== undefined) b.fill(fill); b.set(a); return b; };
      first = g(first, Int32Array, -1); next = g(next, Int32Array, -1); last = g(last, Int32Array, -1);
      ch = g(ch, Uint8Array); end = g(end, Uint8Array);
    };
    const path = [0]; let prev = "";
    for (const w of words) {
      let p = 0; while (p < prev.length && p < w.length && prev[p] === w[p]) p++;
      path.length = p + 1;
      for (let i = p; i < w.length; i++) {
        if (n >= cap) grow();
        const parent = path[i], node = n++;
        ch[node] = w.charCodeAt(i) - 97;
        if (last[parent] < 0) first[parent] = node; else next[last[parent]] = node;
        last[parent] = node;
        path.push(node);
      }
      end[path[w.length]] = 1;
      prev = w;
    }
    T = { first, next, ch, end, size: n };
    return T;
  }
  function child(t, node, k) {
    for (let c = t.first[node]; c >= 0; c = t.next[c]) { if (t.ch[c] === k) return c; if (t.ch[c] > k) return -1; }
    return -1;
  }
  window.LEX = {
    has: w => set.has(w),
    count: words.length,
    trie, child
  };
})();
