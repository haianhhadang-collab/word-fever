// Máy chơi và gợi ý: sinh mọi nước đi hợp lệ (thuật toán neo + cây tiền tố, chạy được trên bàn mọi hình dạng).
(function () {
  "use strict";
  const ALL = (1 << 26) - 1;
  const A = 65;

  // grid ảo: cell(r,c) -> chữ ('A'..'Z') | "" (trống) | null (ngoài bàn)
  function genMoves(st, rack) {
    const L = window.LEX, t = L.trie();
    const { W, H, mask, start } = st.board, grid = st.grid;
    const cellAt = (r, c) => (r < 0 || c < 0 || r >= H || c >= W || !mask[r][c]) ? null : (grid[r][c] ? grid[r][c].ch : "");
    const first = window.RULES.isEmptyBoard(st);
    const counts = new Int8Array(27);
    for (const tl of rack) counts[tl.ch === "?" ? 26 : tl.ch.charCodeAt(0) - A]++;
    const moves = [], seen = new Set();

    for (const dir of ["H", "V"]) {
      const lines = dir === "H" ? H : W, len = dir === "H" ? W : H;
      const get = dir === "H" ? (i, j) => cellAt(i, j) : (i, j) => cellAt(j, i);
      const rc = dir === "H" ? (i, j) => [i, j] : (i, j) => [j, i];
      for (let i = 0; i < lines; i++) {
        // Kiểm tra chéo cho từng ô trống của hàng.
        const cross = new Int32Array(len), anchor = new Uint8Array(len);
        for (let j = 0; j < len; j++) {
          const x = get(i, j);
          if (x !== "") { cross[j] = 0; continue; }
          let up = "", down = "";
          for (let k = i - 1; ; k--) { const y = get(k, j); if (!y) break; up = y + up; }
          for (let k = i + 1; ; k++) { const y = get(k, j); if (!y) break; down += y; }
          if (!up && !down) cross[j] = ALL;
          else {
            let node = 0, okp = true;
            for (const ch of up) { node = L.child(t, node, ch.charCodeAt(0) - A); if (node < 0) { okp = false; break; } }
            let m = 0;
            if (okp) for (let c = t.first[node]; c >= 0; c = t.next[c]) {
              let n2 = c;
              for (const ch of down) { n2 = L.child(t, n2, ch.charCodeAt(0) - A); if (n2 < 0) break; }
              if (n2 >= 0 && t.end[n2]) m |= 1 << t.ch[c];
            }
            cross[j] = m;
          }
          if (first) {
            const [r, c] = rc(i, j);
            anchor[j] = r === start[0] && c === start[1] ? 1 : 0;
          } else {
            anchor[j] = (get(i, j - 1) || get(i, j + 1) || get(i - 1, j) || get(i + 1, j)) ? 1 : 0;
          }
        }
        const placed = []; // [j, letter, blank]
        const record = (endJ, word) => {
          if (!placed.length) return;
          const tiles = placed.map(([j, ch, blank]) => { const [r, c] = rc(i, j); return { r, c, ch, blank }; });
          const key = tiles.map(x => x.r + "," + x.c + x.ch + (x.blank ? "*" : "")).sort().join("|");
          if (seen.has(key)) return;
          seen.add(key);
          moves.push({ tiles, word, dir });
        };
        const extend = (node, j, word, anchorJ) => {
          const x = j < len ? get(i, j) : null;
          if (x === null || x === "") {
            if (t.end[node] && j > anchorJ) record(j, word);
            if (x === null) return;
            const allow = cross[j];
            for (let c = t.first[node]; c >= 0; c = t.next[c]) {
              const k = t.ch[c];
              if (!(allow & (1 << k))) continue;
              const ch = String.fromCharCode(A + k);
              if (counts[k] > 0) {
                counts[k]--; placed.push([j, ch, false]);
                extend(c, j + 1, word + ch, anchorJ);
                placed.pop(); counts[k]++;
              }
              if (counts[26] > 0) {
                counts[26]--; placed.push([j, ch, true]);
                extend(c, j + 1, word + ch, anchorJ);
                placed.pop(); counts[26]++;
              }
            }
          } else {
            const c = L.child(t, node, x.charCodeAt(0) - A);
            if (c >= 0) extend(c, j + 1, word + x, anchorJ);
          }
        };
        for (let j = 0; j < len; j++) {
          if (!anchor[j] || get(i, j) !== "") continue;
          if (get(i, j - 1)) {
            // Đã có chữ ngay bên trái: phần trái là các chữ đó.
            let s = j - 1, pre = "";
            while (get(i, s)) { pre = get(i, s) + pre; s--; }
            let node = 0;
            for (const ch of pre) { node = L.child(t, node, ch.charCodeAt(0) - A); if (node < 0) break; }
            if (node >= 0) extend(node, j, pre, j);
          } else {
            let limit = 0;
            for (let k = j - 1; k >= 0 && get(i, k) === "" && !anchor[k]; k--) limit++;
            leftParts(i, j, limit);
          }
        }
        function leftParts(i2, anchorJ, limit) {
          // Bọc extend để gán vị trí cho phần trái trước khi đi tiếp sang phải.
          const ext0 = extend;
          const go = (node, word, lim) => {
            const nLeft = placed.length;
            for (let q = 0; q < nLeft; q++) placed[q][0] = anchorJ - nLeft + q;
            // Phần trái chỉ hợp lệ nếu từng chữ qua được kiểm tra chéo.
            let ok = true;
            for (let q = 0; q < nLeft; q++) { const jj = placed[q][0]; if (!(cross[jj] & (1 << (placed[q][1].charCodeAt(0) - A)))) { ok = false; break; } }
            if (ok) ext0(node, anchorJ, word, anchorJ);
            if (lim <= 0) return;
            for (let c = t.first[node]; c >= 0; c = t.next[c]) {
              const k = t.ch[c], ch = String.fromCharCode(A + k);
              if (counts[k] > 0) { counts[k]--; placed.push([0, ch, false]); go(c, word + ch, lim - 1); placed.pop(); counts[k]++; }
              if (counts[26] > 0) { counts[26]--; placed.push([0, ch, true]); go(c, word + ch, lim - 1); placed.pop(); counts[26]++; }
            }
          };
          go(0, "", limit);
        }
      }
    }
    return moves;
  }

  // Giá trị phần chữ còn lại (máy khó): tránh giữ chữ trùng, Q thiếu U, lệch nguyên âm.
  function leaveValue(chars) {
    let v = 0; const cnt = {};
    for (const c of chars) cnt[c] = (cnt[c] || 0) + 1;
    const vow = chars.filter(c => "AEIOU".includes(c)).length, con = chars.filter(c => c !== "?" && !"AEIOU".includes(c)).length;
    if (chars.length) v -= Math.abs(vow - con * 0.8) * 1.5;
    for (const c in cnt) if (cnt[c] > 1 && c !== "?") v -= (cnt[c] - 1) * 2.5;
    if (cnt.Q && !cnt.U) v -= 7;
    v += (cnt["?"] || 0) * 9 + (cnt.S || 0) * 3;
    for (const c of "JXZV") if (cnt[c]) v -= 1.5;
    return v;
  }

  // Độ quen của từ: 2 = có trong bộ từ vựng của trẻ; 1 = từ gốc có ít nhất 2 dạng biến thể trong từ điển; 0 = từ lạ.
  const famCache = new Map();
  function fam(w) {
    if (famCache.has(w)) return famCache.get(w);
    let f = 0;
    if (window.VOCAB[w.toLowerCase()]) f = 2;
    else if (w.length >= 3) {
      let n = 0;
      for (const suf of ["S", "ES", "ED", "D", "ING", "ER", "LY", "Y"]) if (window.LEX.has(w + suf)) n++;
      if (w.endsWith("E") && window.LEX.has(w.slice(0, -1) + "ING")) n++;
      f = n >= 2 ? 1 : 0;
    }
    famCache.set(w, f);
    return f;
  }
  // Nước "dễ hiểu": mọi từ tạo ra đều quen.
  const friendly = m => m.an.words.every(w => fam(w.text) >= 1 || w.text.length === 2 && /^(AM|AN|AS|AT|BE|BY|DO|GO|HE|HI|IF|IN|IS|IT|ME|MY|NO|OF|OH|OK|ON|OR|SO|TO|UP|US|WE)$/.test(w.text));

  // Chấm điểm mọi nước bằng đúng luật tính điểm của game.
  function scored(st, rack, opts) {
    const moves = genMoves(st, rack);
    const out = [];
    for (const m of moves) {
      const an = window.RULES.analyze(st, m.tiles, opts);
      if (!an.ok) continue;
      m.score = an.total; m.an = an; m.word = an.main.text;
      out.push(m);
    }
    return out;
  }

  // Ưu tiên nước mà mọi từ tạo ra đều có nghĩa tiếng Việt, để cuối ván tra được.
  const nhoDich = new Map();
  function dich(w) {
    if (!window.TRA || !window.TRA.xong()) return true;
    if (!nhoDich.has(w)) nhoDich.set(w, !!window.TRA.tra(w));
    return nhoDich.get(w);
  }
  const coNghia = m => m.an.words.every(w => dich(w.text));

  // Gắn quân trong giá vào từng ô của nước đi.
  function bindTiles(m, rack) {
    const pool = rack.slice();
    return m.tiles.map(x => {
      let i = x.blank ? pool.findIndex(t => t.ch === "?") : pool.findIndex(t => t.ch === x.ch);
      const tile = pool.splice(i, 1)[0];
      return { r: x.r, c: x.c, ch: x.ch, blank: x.blank, id: tile.id };
    });
  }

  function choose(st, player) {
    const rack = player.rack;
    let all = scored(st, rack, st.cfg);
    if (!all.length) return null;
    if (player.type !== "bot3") { const co = all.filter(coNghia); if (co.length) all = co; }
    let pick;
    if (player.type === "bot3") {
      for (const m of all) {
        const used = m.tiles.map(x => x.blank ? "?" : x.ch);
        const rest = rack.map(t => t.ch).slice();
        for (const u of used) { const i = rest.indexOf(u); if (i >= 0) rest.splice(i, 1); }
        m.value = m.score + (st.bag.length > 0 ? leaveValue(rest) : 0);
      }
      all.sort((a, b) => b.value - a.value);
      pick = all.find(m => m.value >= all[0].value - 8 && coNghia(m)) || all[0];
    } else {
      // Máy dễ: nước điểm vừa phải, từ ngắn, ưu tiên từ quen thuộc. Máy vừa: nhóm điểm cao nhưng không phải cao nhất.
      const mid = player.type === "bot2";
      const kind = all.filter(friendly);
      const base = kind.length >= 3 ? kind : all;
      const easy = base.filter(m => m.word.length <= (mid ? 7 : 5) && !m.tiles.some(x => x.blank));
      const pool = (easy.length ? easy : base).sort((a, b) => a.score - b.score);
      const lo = Math.floor(pool.length * (mid ? 0.8 : 0.45)), hi = Math.max(lo + 1, Math.floor(pool.length * (mid ? 0.97 : 0.8)));
      const band = pool.slice(lo, hi);
      const known = band.filter(m => window.VOCAB[m.word.toLowerCase()]);
      const src = known.length && Math.random() < 0.6 ? known : band;
      pick = src[Math.floor(Math.random() * src.length)];
    }
    return { tiles: bindTiles(pick, rack), score: pick.score, word: pick.word };
  }

  function hint(st, player) {
    let all = scored(st, player.rack, st.cfg);
    if (!all.length) return null;
    const co = all.filter(coNghia); if (co.length) all = co;
    all.sort((a, b) => b.score - a.score);
    // Gợi ý cho trẻ: ưu tiên từ trong bộ từ vựng, rồi tới từ quen, miễn điểm không kém quá xa nước tốt nhất.
    const best = all[0].score;
    const vocab = all.find(m => fam(m.word) === 2 && friendly(m) && m.score >= best * 0.45);
    const kind = all.find(m => friendly(m) && m.score >= best * 0.6);
    const pick = vocab || kind || all.find(friendly) || all[0];
    return { tiles: bindTiles(pick, player.rack), score: pick.score, word: pick.word, count: all.length };
  }

  // Chữ máy nên đổi khi không có nước: giữ chữ tốt, đổi phần còn lại.
  function swapChoice(player) {
    const keep = new Set();
    const order = player.rack.slice().sort((a, b) => "?SEARTNIOL".indexOf(b.ch) - "?SEARTNIOL".indexOf(a.ch));
    for (const t of order) if (keep.size < 2 && "?SEAR".includes(t.ch)) keep.add(t.id);
    return player.rack.filter(t => !keep.has(t.id)).map(t => t.id);
  }

  window.AI = { genMoves, scored, choose, hint, swapChoice, fam };
})();
