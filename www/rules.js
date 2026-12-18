// Luật chơi: kiểm tra nước đi, tính điểm (điểm chữ × hệ số nhân), lượt, kết thúc ván.
(function () {
  "use strict";
  const B = window.BOARDS;
  const RACK = 7, BINGO = 50;
  const PREM = { L2: { lm: 2, wm: 1 }, L3: { lm: 3, wm: 1 }, W2: { lm: 1, wm: 2 }, W3: { lm: 1, wm: 3 } };

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

  function newGame(cfg, seats) {
    const board = B.build(cfg.shape, cfg.size);
    const seed = (Math.random() * 1e9) | 0, rnd = rng(seed);
    const bag = B.makeBag(board.cells, seats.length, rnd);
    const grid = Array.from({ length: board.H }, () => Array(board.W).fill(null));
    let uid = 1;
    const players = seats.map(s => ({ name: s.name, type: s.type, color: s.color, av: s.av, score: 0, rack: [],
      hints: cfg.hints, words: [], best: null }));
    const st = { v: 1, cfg, board, grid, bag, players, turn: 0, round: 1, moves: 0, scoreless: 0, history: [],
      over: false, uid, seed, lastMove: [], startTurn: Math.floor(rnd() * players.length) };
    for (const p of players) draw(st, p);
    st.turn = st.startTurn;
    return st;
  }
  function draw(st, p) {
    while (p.rack.length < RACK && st.bag.length) p.rack.push({ id: st.uid++, ch: st.bag.pop() });
  }
  const isEmptyBoard = st => !st.grid.some(row => row.some(x => x));

  // placements: [{r, c, ch (chữ thật, kể cả quân trắng đã chọn), blank}]
  function analyze(st, placements, opts) {
    const { board, grid } = st, { W, H, mask, prem } = board;
    opts = opts || st.cfg;
    const res = { ok: false, error: "", words: [], total: 0, bingo: 0, main: null };
    if (!placements.length) { res.error = ""; return res; }
    const at = new Map();
    for (const p of placements) {
      if (p.r < 0 || p.c < 0 || p.r >= H || p.c >= W || !mask[p.r][p.c] || grid[p.r][p.c]) { res.error = T("Ô này không đặt được"); return res; }
      at.set(p.r * W + p.c, p);
    }
    const letter = (r, c) => {
      if (r < 0 || c < 0 || r >= H || c >= W || !mask[r][c]) return null;
      const p = at.get(r * W + c); if (p) return { ch: p.ch, blank: !!p.blank, isNew: true };
      const g = grid[r][c]; return g ? { ch: g.ch, blank: g.blank, isNew: false } : null;
    };
    const rows = new Set(placements.map(p => p.r)), cols = new Set(placements.map(p => p.c));
    let dir;
    if (rows.size === 1 && cols.size === 1) {
      const p = placements[0];
      dir = (letter(p.r, p.c - 1) || letter(p.r, p.c + 1)) ? "H" : (letter(p.r - 1, p.c) || letter(p.r + 1, p.c)) ? "V" : "H";
    } else if (rows.size === 1) dir = "H";
    else if (cols.size === 1) dir = "V";
    else { res.error = T("Đặt chữ trên cùng một hàng hoặc một cột"); return res; }
    const [dr, dc] = dir === "H" ? [0, 1] : [1, 0];
    // Các ô từ chữ đầu đến chữ cuối phải liền nhau.
    const sorted = placements.slice().sort((a, b) => (a.r - b.r) || (a.c - b.c));
    const a = sorted[0], z = sorted[sorted.length - 1];
    for (let r = a.r, c = a.c; r !== z.r + dr || c !== z.c + dc; r += dr, c += dc) {
      if (!letter(r, c)) { res.error = T("Các chữ phải liền nhau, không để ô trống ở giữa"); return res; }
    }
    const first = isEmptyBoard(st);
    if (first) {
      if (!at.has(board.start[0] * W + board.start[1])) { res.error = T("Từ đầu tiên phải đi qua ô ★"); return res; }
    }
    // Đọc một từ theo hướng (rr, cc) đi qua ô (r, c).
    const readWord = (r, c, rr, cc) => {
      while (letter(r - rr, c - cc)) { r -= rr; c -= cc; }
      const cells = [];
      while (letter(r, c)) { const L = letter(r, c); cells.push({ r, c, ch: L.ch, blank: L.blank, isNew: L.isNew }); r += rr; c += cc; }
      return cells;
    };
    const words = [];
    const main = readWord(a.r, a.c, dr, dc);
    if (main.length >= 2) words.push({ cells: main, main: true });
    for (const p of placements) {
      const cw = readWord(p.r, p.c, dc, dr);
      if (cw.length >= 2) words.push({ cells: cw, main: false });
    }
    if (!words.length) { res.error = T(first ? "Từ cần ít nhất 2 chữ" : "Chữ phải nối với chữ đã có trên bàn"); return res; }
    if (!first) {
      const touches = words.some(w => w.cells.some(x => !x.isNew));
      if (!touches) { res.error = T("Từ phải nối với chữ đã có trên bàn"); return res; }
    }
    if (!words[0].main) words[0].main = true; // một chữ đặt dọc: từ dọc là từ chính
    // Tính điểm.
    let total = 0;
    for (const w of words) {
      w.text = w.cells.map(x => x.ch).join("");
      w.valid = window.LEX.has(w.text);
      let chips = 0, wm = 1;
      for (const x of w.cells) {
        const pr = x.isNew ? PREM[prem[x.r][x.c]] : null;
        x.val = x.blank ? 0 : B.value(x.ch);
        x.lm = pr ? pr.lm : 1; x.wm = pr ? pr.wm : 1;
        chips += x.val * x.lm; wm *= x.wm;
      }
      const len = w.cells.length;
      w.lenBonus = w.main && opts.lenBonus ? Math.max(0, len - 4) : 0;
      w.chips = chips; w.wm = wm; w.mult = (1 + w.lenBonus) * wm;
      w.score = chips * w.mult;
      total += w.score;
    }
    res.words = words; res.main = words[0]; res.dir = dir;
    res.bingo = placements.length >= RACK ? BINGO : 0;
    res.total = total + res.bingo;
    const bad = words.filter(w => !w.valid);
    if (bad.length) { res.error = T("{0} không có trong từ điển", bad.map(w => "“" + w.text + "”").join(", ")); res.bad = bad.map(w => w.text); return res; }
    res.ok = true;
    return res;
  }

  function commitPlay(st, placements, an) {
    const p = st.players[st.turn];
    for (const x of placements) {
      st.grid[x.r][x.c] = { ch: x.ch, blank: !!x.blank, owner: st.turn, move: st.moves };
      const i = p.rack.findIndex(t => t.id === x.id);
      if (i >= 0) p.rack.splice(i, 1);
    }
    p.score += an.total;
    const ws = an.words.map(w => w.text);
    p.words.push(...ws);
    if (!p.best || an.total > p.best.score) p.best = { word: an.main.text, score: an.total };
    st.history.push({ p: st.turn, type: "play", words: an.words.map(w => ({ text: w.text, score: w.score })), score: an.total, bingo: an.bingo });
    st.lastMove = placements.map(x => [x.r, x.c]);
    st.scoreless = 0;
    draw(st, p);
    return endTurn(st);
  }
  function pass(st) {
    st.history.push({ p: st.turn, type: "pass", score: 0 });
    st.scoreless++;
    return endTurn(st);
  }
  // Đổi được khi mọi quân đều có trong giá của người đang chơi và túi còn đủ chữ.
  const canSwap = (st, ids) => ids.length > 0 && ids.length <= st.bag.length && new Set(ids).size === ids.length &&
    ids.every(id => st.players[st.turn].rack.some(t => t.id === id));
  function swap(st, ids) {
    const p = st.players[st.turn];
    if (!ids.length || st.bag.length < ids.length) return false;
    const out = [];
    for (const id of ids) { const i = p.rack.findIndex(t => t.id === id); if (i >= 0) out.push(p.rack.splice(i, 1)[0]); }
    draw(st, p);
    for (const t of out) st.bag.splice(Math.floor(Math.random() * (st.bag.length + 1)), 0, t.ch);
    st.history.push({ p: st.turn, type: "swap", n: out.length, score: 0 });
    st.scoreless++;
    return endTurn(st);
  }
  // Trả về thông tin kết thúc nếu ván hết.
  function endTurn(st) {
    st.moves++;
    const p = st.players[st.turn];
    const out = p.rack.length === 0 && st.bag.length === 0;
    const stuck = st.scoreless >= st.players.length * 2;
    if (out || stuck) return finish(st, out ? st.turn : -1);
    st.turn = (st.turn + 1) % st.players.length;
    if (st.turn === st.startTurn) st.round++;
    return null;
  }
  function finish(st, outIdx) {
    let pool = 0;
    const adj = st.players.map((p, i) => {
      const left = p.rack.reduce((s, t) => s + B.value(t.ch), 0);
      if (i !== outIdx) { p.score -= left; pool += left; return -left; }
      return 0;
    });
    if (outIdx >= 0) { st.players[outIdx].score += pool; adj[outIdx] = pool; }
    st.over = true;
    st.result = { outIdx, adj };
    return st.result;
  }

  window.RULES = { RACK, BINGO, PREM, newGame, analyze, commitPlay, pass, swap, canSwap, isEmptyBoard, rng };
})();
