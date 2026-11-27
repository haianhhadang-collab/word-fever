// Bản đồ: hình dạng, cỡ, bối cảnh, ô thưởng, túi chữ.
// Ô thưởng: L2/L3 nhân điểm chữ (xanh, cộng vào "điểm chữ"), W2/W3 nhân cả từ (đỏ, cộng vào "hệ số nhân").
(function () {
  "use strict";

  // Điểm và tỉ lệ chữ (tự đặt cho game này; tỉ lệ tính trên 102 quân, sau đó co giãn theo cỡ bàn).
  const LETTERS = {
    A: [1, 9], B: [3, 2], C: [3, 3], D: [2, 4], E: [1, 11], F: [4, 2], G: [3, 3], H: [3, 3], I: [1, 8],
    J: [8, 1], K: [4, 1], L: [1, 4], M: [3, 3], N: [1, 6], O: [1, 8], P: [3, 2], Q: [10, 1], R: [1, 6],
    S: [1, 5], T: [1, 7], U: [2, 4], V: [5, 1], W: [4, 2], X: [7, 1], Y: [3, 2], Z: [9, 1]
  };
  const BLANK = "?";
  function value(ch) { return ch === BLANK ? 0 : (LETTERS[ch] ? LETTERS[ch][0] : 0); }

  const SIZES = [
    { id: "xs", n: 9, vi: "Tí hon" },
    { id: "s", n: 11, vi: "Nhỏ" },
    { id: "m", n: 13, vi: "Vừa" },
    { id: "l", n: 15, vi: "Chuẩn" },
    { id: "xl", n: 19, vi: "Lớn" },
    { id: "xxl", n: 23, vi: "Khổng lồ" }
  ];

  // Mỗi hình: kích thước lưới theo cỡ n, và hàm in(u,v) với u,v ∈ [-1,1] (tâm lưới là 0,0).
  const odd = x => { x = Math.max(5, Math.round(x)); return x % 2 ? x : x + 1; };
  function starIn(u, v) {
    // Ngôi sao 5 cánh: kiểm tra điểm trong đa giác 10 đỉnh.
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.58 : 1.12;
      pts.push([Math.cos(a) * r, Math.sin(a) * r + 0.12]);
    }
    let inside = false;
    for (let i = 0, j = 9; i < 10; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  const SHAPES = [
    { id: "square", vi: "Vuông", dims: n => [n, n], in: () => true },
    { id: "circle", vi: "Tròn", dims: n => [n, n], in: (u, v) => u * u + v * v <= 1.1 },
    { id: "diamond", vi: "Trám", dims: n => [odd(n * 1.15), odd(n * 1.15)], in: (u, v) => Math.abs(u) + Math.abs(v) <= 1.06 },
    { id: "triangle", vi: "Tam giác", dims: n => [odd(n * 1.25), odd(n * 0.95)], in: (u, v) => Math.abs(u) <= (v + 1) / 2 * 1.02 + 0.06 },
    { id: "parallel", vi: "Bình hành", dims: n => [odd(n * 1.45), odd(n * 0.85)], in: (u, v) => { const s = u + v * 0.32; return Math.abs(s) <= 0.7; } },
    { id: "wide", vi: "Chữ nhật ngang", dims: n => [odd(n * 1.55), odd(n * 0.72)], in: () => true },
    { id: "tall", vi: "Chữ nhật dọc", dims: n => [odd(n * 0.72), odd(n * 1.55)], in: () => true },
    { id: "hexagon", vi: "Lục giác", dims: n => [odd(n * 1.1), odd(n * 1.0)], in: (u, v) => Math.abs(v) <= 1 && Math.abs(u) <= 1.04 - Math.abs(v) * 0.5 },
    { id: "cross", vi: "Chữ thập", dims: n => [odd(n * 1.1), odd(n * 1.1)], in: (u, v) => Math.abs(u) <= 0.36 || Math.abs(v) <= 0.36 },
    { id: "heart", vi: "Trái tim", dims: n => [odd(n * 1.1), odd(n * 1.0)], in: (u, v) => {
      const x = u * 1.22, y = -v * 1.25 + 0.2; const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; } },
    { id: "star", vi: "Ngôi sao", dims: n => [odd(n * 1.45), odd(n * 1.4)], in: starIn },
    { id: "ring", vi: "Vành khuyên", dims: n => [odd(n * 1.1), odd(n * 1.1)], in: (u, v) => { const r = u * u + v * v; return r <= 1.1 && r >= 0.16; } },
    { id: "hourglass", vi: "Đồng hồ cát", dims: n => [n, odd(n * 1.1)], in: (u, v) => Math.abs(u) <= Math.abs(v) * 0.9 + 0.22 }
  ];

  // Bối cảnh: màu nền xoáy (3 màu), màu nỉ của bàn, màu nhấn, vật trang trí trôi trên nền.
  const THEMES = [
    { id: "felt", vi: "Sòng ngọc", c: ["#0e3b2e", "#1d6b4f", "#0a2a22"], board: "#24443a", cell: "#2f5a4d", edge: "#13291f", accent: "#ffb84a", deco: ["♠", "♦", "♣", "♥"] },
    { id: "ocean", vi: "Biển sâu", c: ["#06264a", "#0f6a8f", "#03152e"], board: "#16385a", cell: "#1f4b72", edge: "#0a1e33", accent: "#5ee0ff", deco: ["🐟", "🫧", "🐠", "🐚", "🪼"] },
    { id: "forest", vi: "Rừng rậm", c: ["#173b12", "#4f7d1f", "#0e2409"], board: "#2c4a20", cell: "#3a5f2b", edge: "#172a10", accent: "#c6f25a", deco: ["🍃", "🌿", "🍀", "🦋", "🍄"] },
    { id: "desert", vi: "Sa mạc", c: ["#6b3a12", "#c9822f", "#3e1f08"], board: "#6a4524", cell: "#80562f", edge: "#3b2410", accent: "#ffd36b", deco: ["🌵", "☀️", "🦂", "🐪", "✨"] },
    { id: "volcano", vi: "Núi lửa", c: ["#3a0a0a", "#a3260f", "#1a0505"], board: "#3f1a16", cell: "#56241e", edge: "#200b09", accent: "#ff7a2e", deco: ["🔥", "✦", "☄️", "🌋"] },
    { id: "snow", vi: "Băng giá", c: ["#1b3a5c", "#6fa8cf", "#0f2238"], board: "#2a4660", cell: "#385a78", edge: "#142638", accent: "#bff0ff", deco: ["❄️", "❅", "⛄", "✧"] },
    { id: "space", vi: "Vũ trụ", c: ["#14072e", "#4b1a7a", "#05020f"], board: "#221640", cell: "#2f2055", edge: "#0f0820", accent: "#d88bff", deco: ["⭐", "🪐", "✦", "🌙", "☄️"] },
    { id: "candy", vi: "Kẹo ngọt", c: ["#5a1640", "#d0558f", "#2c0820"], board: "#5a2a48", cell: "#70365b", edge: "#2e1226", accent: "#ffc2e2", deco: ["🍬", "🍭", "🧁", "🍩", "🍓"] }
  ];

  // Dựng bàn: mask (1 = ô chơi được), prem (ô thưởng), start (ô xuất phát).
  function build(shapeId, sizeId) {
    const shape = SHAPES.find(s => s.id === shapeId) || SHAPES[0];
    const size = SIZES.find(s => s.id === sizeId) || SIZES[3];
    const [W, H] = shape.dims(size.n);
    const cx = (W - 1) / 2, cy = (H - 1) / 2;
    const mask = [];
    for (let r = 0; r < H; r++) {
      mask.push([]);
      for (let c = 0; c < W; c++) {
        const u = W > 1 ? (c - cx) / cx : 0, v = H > 1 ? (r - cy) / cy : 0;
        mask[r].push(shape.in(u, v) ? 1 : 0);
      }
    }
    // Bỏ ô đứng lẻ (không có ô kề ngang hoặc dọc), giữ vùng liền lớn nhất.
    const ok = (r, c) => r >= 0 && c >= 0 && r < H && c < W && mask[r][c];
    for (let pass = 0; pass < 2; pass++)
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++)
        if (mask[r][c] && !(ok(r, c - 1) || ok(r, c + 1)) && !(ok(r - 1, c) || ok(r + 1, c))) mask[r][c] = 0;
    const comp = Array.from({ length: H }, () => Array(W).fill(-1));
    let best = -1, bestN = 0, id = 0;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (!mask[r][c] || comp[r][c] >= 0) continue;
      let n = 0; const st = [[r, c]]; comp[r][c] = id;
      while (st.length) {
        const [y, x] = st.pop(); n++;
        for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const yy = y + dy, xx = x + dx;
          if (ok(yy, xx) && comp[yy][xx] < 0) { comp[yy][xx] = id; st.push([yy, xx]); }
        }
      }
      if (n > bestN) { bestN = n; best = id; }
      id++;
    }
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (mask[r][c] && comp[r][c] !== best) mask[r][c] = 0;

    // Tâm và ô xuất phát (ô chơi được gần tâm nhất; hình vành khuyên thì nằm ở mép trong phía trên).
    const R0 = Math.round(cy), C0 = Math.round(cx);
    let start = null, sd = 1e9;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (mask[r][c]) {
      const d = (r - cy) * (r - cy) * 1.001 + (c - cx) * (c - cx) + (r > cy ? 0.01 : 0);
      if (d < sd) { sd = d; start = [r, c]; }
    }

    // Ô thưởng: bắn tia từ tâm theo 8 hướng chính và 8 hướng phụ, đặt đối xứng.
    const prem = Array.from({ length: H }, () => Array(W).fill(""));
    const rank = { "": 0, L2: 1, L3: 2, W2: 3, W3: 4 };
    const put = (r, c, p) => { if (ok(r, c) && rank[p] > rank[prem[r][c]]) prem[r][c] = p; };
    const ray = (dx, dy) => {
      const ks = [];
      for (let k = 1; ; k++) {
        const r = R0 + dy * k, c = C0 + dx * k;
        if (r < 0 || c < 0 || r >= H || c >= W) break;
        if (mask[r][c]) ks.push(k);
      }
      return ks;
    };
    const at = (dx, dy, k, p) => put(R0 + dy * k, C0 + dx * k, p);
    const nearest = (ks, k) => ks.reduce((a, b) => Math.abs(b - k) < Math.abs(a - k) ? b : a, ks[0]);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const ks = ray(dx, dy); if (!ks.length) continue;
      const km = ks[ks.length - 1];
      if (km >= 4) at(dx, dy, km, "W3");
      if (km >= 5) at(dx, dy, nearest(ks, Math.round(km * 0.5)), "L2");
      if (km >= 10) at(dx, dy, nearest(ks, Math.round(km * 0.8)), "W2");
    }
    for (const [dx, dy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const ks = ray(dx, dy); if (!ks.length) continue;
      const km = ks[ks.length - 1];
      if (km >= 3) at(dx, dy, km, "W3");
      const step = km > 8 ? 2 : 1;
      for (const k of ks) {
        if (k === 1) at(dx, dy, k, "L2");
        else if (k === 2) at(dx, dy, k, "L3");
        else if (k < km && (k - 3) % step === 0) at(dx, dy, k, "W2");
      }
    }
    for (const [dx, dy] of [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]]) {
      const ks = ray(dx, dy); if (!ks.length) continue;
      const km = ks[ks.length - 1];
      if (km >= 2) at(dx, dy, nearest(ks, Math.max(2, Math.round(km * 0.66))), "L3");
      if (km >= 4) at(dx, dy, km, "L2");
    }
    for (const [dx, dy] of [[3, 1], [1, 3], [-1, 3], [-3, 1], [-3, -1], [-1, -3], [1, -3], [3, -1]]) {
      const ks = ray(dx, dy); if (!ks.length) continue;
      const km = ks[ks.length - 1];
      if (km >= 2) at(dx, dy, km, "L2");
      if (km >= 3) at(dx, dy, nearest(ks, Math.round(km * 0.5)), "L3");
    }
    // Bàn có ít ô nhân từ (chữ thập, bàn tí hon): thêm W2 dọc các tia cho đủ khoảng 4% số ô.
    let cells = 0; for (const row of mask) for (const m of row) cells += m;
    const countW2 = () => prem.flat().filter(p => p === "W2").length;
    const want = Math.max(4, Math.round(cells * 0.04));
    for (const f of [0.62, 0.35, 0.82]) {
      if (countW2() >= want) break;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const ks = ray(dx, dy); if (ks.length < 3) continue;
        const k = nearest(ks, Math.round(ks[ks.length - 1] * f));
        const r = R0 + dy * k, c = C0 + dx * k;
        if (ok(r, c) && rank[prem[r][c]] < rank.W2) prem[r][c] = "W2";
      }
    }
    // Ô xuất phát: nhân đôi từ đầu tiên.
    prem[start[0]][start[1]] = "W2";

    // Cắt bỏ hàng, cột trống ở rìa.
    let r0 = H, r1 = -1, c0 = W, c1 = -1;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (mask[r][c]) {
      r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c);
    }
    const crop = a => a.slice(r0, r1 + 1).map(row => row.slice(c0, c1 + 1));
    return { shape: shape.id, size: size.id, W: c1 - c0 + 1, H: r1 - r0 + 1, mask: crop(mask), prem: crop(prem),
      start: [start[0] - r0, start[1] - c0], cells };
  }

  // Túi chữ co giãn theo số ô của bàn.
  function makeBag(cells, players, rnd) {
    const total = Math.min(250, Math.max(Math.round(cells * 0.48), players * 7 + 14));
    const blanks = Math.max(1, Math.round(total * 0.02));
    const letters = Object.keys(LETTERS), sumW = letters.reduce((s, k) => s + LETTERS[k][1], 0);
    const n = total - blanks;
    const counts = {}, rem = [];
    let used = 0;
    for (const k of letters) {
      const exact = LETTERS[k][1] * n / sumW;
      counts[k] = Math.max(1, Math.floor(exact)); used += counts[k];
      rem.push([exact - Math.floor(exact), k]);
    }
    rem.sort((a, b) => b[0] - a[0]);
    for (let i = 0; used < n; i = (i + 1) % rem.length) { counts[rem[i][1]]++; used++; }
    for (let i = rem.length - 1; used > n && i >= 0; i--) if (counts[rem[i][1]] > 1) { counts[rem[i][1]]--; used--; }
    const bag = [];
    for (const k of letters) for (let i = 0; i < counts[k]; i++) bag.push(k);
    for (let i = 0; i < blanks; i++) bag.push(BLANK);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    return bag;
  }

  window.BOARDS = { LETTERS, BLANK, value, SIZES, SHAPES, THEMES, build, makeBag };
})();
