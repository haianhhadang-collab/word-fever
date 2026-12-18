// Giao diện Word Fever: màn chính, thiết lập ván, màn chơi (kéo thả quân chữ, gõ phím), máy chơi, hoạt ảnh tính điểm, chúc mừng, kết quả.
(function () {
  "use strict";
  const B = window.BOARDS, R = window.RULES, FX = window.FX;
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const COLORS = ["#ff5a4e", "#2e9cff", "#ffa52b", "#36c58c"];
  const AVATARS = ["🦊", "🐼", "🐯", "🐸", "🐧", "🦄", "🐙", "🐵", "🐱", "🐶", "🦁", "🐰", "🦉", "🐢", "🐨", "🐲"];
  const TYPES = [["human", "Người"], ["bot1", "Máy dễ"], ["bot2", "Máy vừa"], ["bot3", "Máy khó"], ["off", "Trống"]];
  const BOT_NAMES = { bot1: "Máy Rùa", bot2: "Máy Cú", bot3: "Máy Cáo" };
  // Chạy trong app robot Mai Ca: báo sự kiện để robot cổ vũ người chơi (chạy riêng thì không có window.MaiCa, bỏ qua).
  // Chỉ gửi kèm từ quen trong VOCAB (Mai Ca có giọng đọc sẵn); từ lạ trong từ điển thì chỉ khen.
  function maiCa(k, tu) { try { if (window.MaiCa) window.MaiCa.suKien(k, tu || ""); } catch (e) { } }
  const HINTS = [[0, "Không"], [3, "3 lần"], [5, "5 lần"], [-1, "Không giới hạn"]];
  const TIMERS = [[0, "Tắt"], [60, "60 giây"], [90, "90 giây"], [120, "2 phút"]];
  const TIERS = [[0, "Được!"], [10, "Hay lắm!"], [20, "Tuyệt!"], [35, "Xuất sắc!"], [60, "Siêu đỉnh!"], [100, "Huyền thoại!"]];

  // ---------- Lưu thiết lập ----------
  const DEF = {
    seats: [
      { name: "Bạn", type: "human", av: "🦊" },
      { name: "Máy Cú", type: "bot2", av: "🦉" },
      { name: "Người 3", type: "off", av: "🐼" },
      { name: "Người 4", type: "off", av: "🐸" }
    ],
    shape: "square", size: "l", theme: "felt", lenBonus: true, hints: 3, hide: true, timer: 0,
    sound: true, music: true, speak: true, fast: false
  };
  let P;
  try { P = Object.assign({}, DEF, JSON.parse(localStorage.getItem("wf.prefs") || "{}")); } catch (e) { P = Object.assign({}, DEF); }
  if (!Array.isArray(P.seats) || P.seats.length !== 4) P.seats = DEF.seats;
  const savePrefs = () => { try { localStorage.setItem("wf.prefs", JSON.stringify(P)); } catch (e) { } };
  FX.sound = P.sound; FX.music = P.music; FX.speak = P.speak;

  // ---------- Màn hình ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
    if (id === "scrGame") requestAnimationFrame(fit);
  }
  function toast(msg, info, ms) {
    const t = $("toast");
    t.textContent = msg; t.className = "show" + (info ? " info" : "");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.className = info ? "info" : "", ms || 2200);
  }
  function modal(html) {
    $("modalBody").innerHTML = html;
    $("modal").classList.remove("hide");
  }
  function closeModal() { $("modal").classList.add("hide"); $("modalBody").innerHTML = ""; }
  const themeOf = id => B.THEMES.find(t => t.id === id) || B.THEMES[0];
  function applyTheme(th) {
    FX.theme(th);
    const st = document.documentElement.style;
    st.setProperty("--board", th.board); st.setProperty("--cellc", th.cell); st.setProperty("--edge", th.edge); st.setProperty("--accent", th.accent);
    document.querySelector('meta[name="theme-color"]').content = th.c[0];
  }

  // ---------- Màn chính ----------
  function buildLogo() {
    const el = document.querySelector(".logo-tiles");
    el.innerHTML = "";
    // Mỗi từ một nhóm để màn hẹp xuống dòng thành WORD / FEVER
    let i = 0;
    ["WORD", "FEVER"].forEach((w, wi) => {
      const g = document.createElement("div");
      g.className = "lw";
      [...w].forEach(ch => {
        const d = document.createElement("div");
        d.className = "lt" + (wi ? " hot" : "");
        d.innerHTML = ch + "<i>" + B.value(ch) + "</i>";
        d.style.setProperty("--r", ((i % 3) - 1) * 3 + "deg");
        d.style.animationDelay = (i * 0.12) + "s";
        g.appendChild(d); i++;
      });
      el.appendChild(g);
    });
  }
  function hasSave() { try { return !!localStorage.getItem("wf.save"); } catch (e) { return false; } }
  function titleScreen() {
    applyTheme(themeOf(P.theme));
    $("tCont").classList.toggle("hide", !hasSave());
    $("tSound").textContent = P.sound ? "ÂM THANH: BẬT" : "ÂM THANH: TẮT";
    show("scrTitle");
  }

  // ---------- Thiết lập ván ----------
  function drawMask(cv, board, theme, px, withPrem) {
    const { W, H, mask, prem, start } = board;
    const dpr = devicePixelRatio || 1;
    const cw = Math.round((cv.clientWidth || 44) * dpr), ch = Math.round((cv.clientHeight || 44) * dpr);
    cv.width = cw; cv.height = ch;
    const k = Math.min(cw / W, ch / H), ox = (cw - W * k) / 2, oy = (ch - H * k) / 2;
    const g = cv.getContext("2d");
    g.clearRect(0, 0, cw, ch);
    const col = { L2: "#4aa6f0", L3: "#2164c9", W2: "#ef6f86", W3: "#d1303a" };
    const pad = !px && k >= 5 ? Math.max(0.6, k * 0.08) : 0;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (mask[r][c]) {
      g.fillStyle = withPrem && prem[r][c] ? col[prem[r][c]] : (theme ? theme.cell : "#dfe6e9");
      if (withPrem && r === start[0] && c === start[1]) g.fillStyle = "#e2a221";
      g.fillRect(Math.round(ox + c * k + pad), Math.round(oy + r * k + pad), Math.max(1, Math.round(k - pad * 2)), Math.max(1, Math.round(k - pad * 2)));
    }
  }
  function stepper(el, label, list, idx, onChange, dots) {
    el.innerHTML = `<div class="lbl">${label}</div><div class="row"><button class="arrow">◀</button><div class="val"></div><button class="arrow">▶</button></div>` + (dots ? `<div class="dots"></div>` : "");
    const val = el.querySelector(".val"), [l, r] = el.querySelectorAll(".arrow"), dd = el.querySelector(".dots");
    const draw = () => {
      val.textContent = list[idx][1];
      if (dd) dd.innerHTML = list.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("");
    };
    l.onclick = () => { idx = (idx - 1 + list.length) % list.length; FX.sfx("click"); draw(); onChange(list[idx][0]); };
    r.onclick = () => { idx = (idx + 1) % list.length; FX.sfx("click"); draw(); onChange(list[idx][0]); };
    draw();
  }
  function miniStep(list, idx, onChange, cls) {
    const w = document.createElement("div"); w.className = "mini-step " + (cls || "");
    w.innerHTML = `<button class="arrow">◀</button><span></span><button class="arrow">▶</button>`;
    const sp = w.querySelector("span"), [l, r] = w.querySelectorAll("button");
    const draw = () => sp.textContent = list[idx][1];
    const go = d => { const ni = onChange(idx, d); if (ni === false) return; idx = ni; FX.sfx("click"); draw(); };
    l.onclick = () => go(-1); r.onclick = () => go(1);
    draw();
    return w;
  }
  function setupScreen() {
    applyTheme(themeOf(P.theme));
    // Ghế người chơi
    const seats = $("seats"); seats.innerHTML = "";
    P.seats.forEach((s, i) => {
      const row = document.createElement("div");
      row.className = "seat" + (s.type === "off" ? " off" : "");
      row.style.setProperty("--pc", COLORS[i]);
      row.innerHTML = `<button class="av" title="Đổi hình">${s.av}</button><input maxlength="12" value="${esc(s.name)}" aria-label="Tên người chơi ${i + 1}">`;
      const av = row.querySelector(".av"), inp = row.querySelector("input");
      av.onclick = () => { s.av = AVATARS[(AVATARS.indexOf(s.av) + 1) % AVATARS.length]; av.textContent = s.av; FX.sfx("click"); savePrefs(); };
      inp.oninput = () => { s.name = inp.value.trim() || "Người " + (i + 1); savePrefs(); };
      inp.addEventListener("keydown", e => e.stopPropagation());
      const ti = TYPES.findIndex(t => t[0] === s.type);
      row.appendChild(miniStep(TYPES, ti < 0 ? 0 : ti, (idx, d) => {
        let ni = idx;
        for (let k = 0; k < TYPES.length; k++) {
          ni = (ni + d + TYPES.length) % TYPES.length;
          const active = P.seats.filter((x, j) => j !== i && x.type !== "off").length + (TYPES[ni][0] === "off" ? 0 : 1);
          if (active >= 2) break;
        }
        const old = s.type;
        s.type = TYPES[ni][0];
        // Đổi giữa người và máy thì gợi ý tên mới cho hợp.
        if (s.type.startsWith("bot") && (!old.startsWith("bot") || Object.values(BOT_NAMES).includes(s.name))) { s.name = BOT_NAMES[s.type]; inp.value = s.name; }
        if (s.type === "human" && Object.values(BOT_NAMES).includes(s.name)) { s.name = "Người " + (i + 1); inp.value = s.name; }
        row.classList.toggle("off", s.type === "off");
        savePrefs();
        return ni;
      }));
      seats.appendChild(row);
    });
    // Tùy chọn
    const opts = $("opts"); opts.innerHTML = "";
    const addOpt = (label, list, key) => {
      const d = document.createElement("div"); d.className = "opt";
      d.innerHTML = `<div class="lbl">${label}</div>`;
      let idx = Math.max(0, list.findIndex(x => x[0] === P[key]));
      d.appendChild(miniStep(list, idx, (i, dd) => { const ni = (i + dd + list.length) % list.length; P[key] = list[ni][0]; savePrefs(); return ni; }));
      opts.appendChild(d);
    };
    addOpt("Thưởng từ dài (+1 nhân mỗi chữ từ chữ thứ 5)", [[true, "Bật"], [false, "Tắt"]], "lenBonus");
    addOpt("Gợi ý mỗi người", HINTS, "hints");
    addOpt("Giờ mỗi lượt", TIMERS, "timer");
    addOpt("Che giá chữ khi đổi lượt", [[true, "Bật"], [false, "Tắt"]], "hide");
    // Hình dạng
    const sh = $("shapes"); sh.innerHTML = "";
    B.SHAPES.forEach(s => {
      const b = document.createElement("button");
      b.className = "shape-btn" + (s.id === P.shape ? " sel" : "");
      b.innerHTML = `<canvas width="44" height="44"></canvas><span>${s.vi}</span>`;
      b.onclick = () => { P.shape = s.id; savePrefs(); FX.sfx("click"); sh.querySelectorAll(".shape-btn").forEach(x => x.classList.toggle("sel", x === b)); drawPreview(); };
      sh.appendChild(b);
      requestAnimationFrame(() => drawMask(b.querySelector("canvas"), B.build(s.id, "m"), null, true, false));
    });
    const si = B.SIZES.findIndex(s => s.id === P.size);
    stepper($("stSize"), "Cỡ bàn", B.SIZES.map(s => [s.id, s.vi]), si < 0 ? 3 : si, v => { P.size = v; savePrefs(); drawPreview(); }, true);
    const thi = B.THEMES.findIndex(t => t.id === P.theme);
    stepper($("stTheme"), "Bối cảnh", B.THEMES.map(t => [t.id, t.vi]), thi < 0 ? 0 : thi, v => { P.theme = v; savePrefs(); applyTheme(themeOf(v)); drawPreview(); }, true);
    show("scrSetup");
    requestAnimationFrame(drawPreview);
  }
  function drawPreview() {
    const b = B.build(P.shape, P.size), th = themeOf(P.theme);
    drawMask($("preview"), b, th, false, true);
    const n = P.seats.filter(s => s.type !== "off").length;
    const bag = B.makeBag(b.cells, n, Math.random).length;
    const cnt = { L2: 0, L3: 0, W2: 0, W3: 0 };
    b.prem.flat().forEach(p => p && cnt[p]++);
    $("previewInfo").innerHTML = `<b>${B.SHAPES.find(s => s.id === P.shape).vi}</b> · ${B.SIZES.find(s => s.id === P.size).vi}<br>
      Lưới ${b.W}×${b.H} · <b>${b.cells}</b> ô<br>Túi chữ: <b>${bag}</b> quân<br>Bối cảnh: <b>${th.vi}</b>
      <div class="legend"><span style="background:#4aa6f0">×2 chữ ${cnt.L2}</span><span style="background:#2164c9">×3 chữ ${cnt.L3}</span>
      <span style="background:#ef6f86">×2 từ ${cnt.W2}</span><span style="background:#d1303a">×3 từ ${cnt.W3}</span></div>`;
  }

  // ---------- Màn chơi: trạng thái ----------
  let G = null;            // trạng thái ván (RULES)
  let pending = [];        // quân đang đặt thử: {r, c, ch, blank, id}
  let sel = null;          // id quân đang chọn trong giá
  let swapMode = false, swapSel = new Set();
  let cursor = null;       // ô con trỏ khi gõ phím: {r, c, dir}
  let busy = false, revealed = true, timerId = null, timeLeft = 0, passArm = 0;
  let van = 0;             // số hiệu phiên ván: rời hoặc mở ván khác thì tăng, lượt cũ đang chạy dở tự dừng
  let cellEls = [];
  const cur = () => G.players[G.turn];
  const isHuman = p => p.type === "human";
  const humans = () => G.players.filter(isHuman).length;
  const pendAt = (r, c) => pending.find(x => x.r === r && x.c === c);

  function startGame(state) {
    const v = ++van; huyKeo();
    G = state;
    pending = []; sel = null; swapMode = false; swapSel.clear(); cursor = null; busy = false;
    applyTheme(themeOf(G.cfg.theme));
    buildBoard();
    $("log").innerHTML = "";
    G.history.forEach((h, i) => addLog(h, true));
    const shp = B.SHAPES.find(s => s.id === G.board.shape), sz = B.SIZES.find(s => s.id === G.board.size);
    $("mapName").textContent = shp.vi;
    $("mapSub").textContent = sz.vi + " · " + themeOf(G.cfg.theme).vi;
    show("scrGame");
    requestAnimationFrame(() => {
      if (v !== van) return;
      drawMask($("miniMap"), G.board, themeOf(G.cfg.theme), false, true);
      fit();
      maiCa("bat_dau", "");
      beginTurn(true);
    });
  }
  function newGameFromPrefs() {
    const seats = [];
    P.seats.forEach((s, i) => { if (s.type !== "off") seats.push({ name: s.name || "Người " + (i + 1), type: s.type, av: s.av, color: COLORS[i] }); });
    const cfg = { shape: P.shape, size: P.size, theme: P.theme, lenBonus: P.lenBonus, hints: P.hints, hide: P.hide, timer: P.timer };
    const st = R.newGame(cfg, seats);
    try { localStorage.removeItem("wf.save"); } catch (e) { }
    startGame(st);
  }
  function save() {
    if (!G) return;
    try { if (G.over) localStorage.removeItem("wf.save"); else localStorage.setItem("wf.save", JSON.stringify(G)); } catch (e) { }
  }

  // ---------- Bàn cờ ----------
  function buildBoard() {
    const b = G.board, el = $("board");
    el.style.setProperty("--W", b.W);
    el.innerHTML = ""; cellEls = [];
    const lab = { L2: ["×2", "CHỮ"], L3: ["×3", "CHỮ"], W2: ["×2", "TỪ"], W3: ["×3", "TỪ"] };
    for (let r = 0; r < b.H; r++) {
      const row = [];
      for (let c = 0; c < b.W; c++) {
        const d = document.createElement("div");
        d.className = "cell";
        if (!b.mask[r][c]) d.classList.add("void");
        else {
          const p = b.prem[r][c], isStart = r === b.start[0] && c === b.start[1];
          const sq = document.createElement("div");
          sq.className = "sq " + (isStart ? "start" : p);
          if (isStart) sq.innerHTML = `<span class="pv">★</span>`;
          else if (p) sq.innerHTML = `<span class="pv">${lab[p][0]}</span><span class="pl">${lab[p][1]}</span>`;
          d.appendChild(sq);
          d.dataset.r = r; d.dataset.c = c;
        }
        el.appendChild(d); row.push(d);
      }
      cellEls.push(row);
    }
  }
  function fit() {
    if (!G) return;
    const rw = $("rackWrap").clientWidth - 30;
    const rs = Math.max(36, Math.min(74, Math.floor(rw / 7.9), Math.floor(innerHeight / 9.5)));
    document.documentElement.style.setProperty("--rs", rs + "px");
    const wrap = $("boardWrap"), b = G.board;
    const w = wrap.clientWidth - 8, h = wrap.clientHeight - 8;
    const cs = Math.max(12, Math.min(68, Math.floor(Math.min(w / b.W, h / b.H))));
    document.documentElement.style.setProperty("--cs", cs + "px");
    document.querySelectorAll(".sq .pl").forEach(x => x.style.display = cs < 30 ? "none" : "");
  }
  addEventListener("resize", () => { fit(); });

  function tileHTML(ch, blank) { return ch + "<i>" + (blank ? 0 : B.value(ch)) + "</i>"; }
  function drawTiles() {
    const b = G.board, last = new Set((G.lastMove || []).map(([r, c]) => r + "," + c));
    $("board").style.setProperty("--pc", cur().color);
    for (let r = 0; r < b.H; r++) for (let c = 0; c < b.W; c++) {
      if (!b.mask[r][c]) continue;
      const cell = cellEls[r][c], g = G.grid[r][c], p = pendAt(r, c);
      let t = cell.querySelector(".tile");
      if (!g && !p) { if (t) t.remove(); continue; }
      const x = g || p, isLast = !!g && last.has(r + "," + c);
      const key = x.ch + (x.blank ? "*" : "") + (p ? "p" : "") + (isLast ? "l" : "");
      if (t && t.dataset.k === key) continue;
      const fresh = !t;
      if (!t) { t = document.createElement("div"); cell.appendChild(t); }
      t.dataset.k = key;
      t.className = "tile" + (x.blank ? " blank" : "") + (p ? " pend" : "") + (isLast ? " last" : "") + (fresh && p ? " drop-in" : "");
      if (isLast) t.style.setProperty("--pc", G.players[g.owner] ? G.players[g.owner].color : "#ffd25a"); else t.style.removeProperty("--pc");
      t.innerHTML = tileHTML(x.ch, x.blank);
    }
    cellEls.flat().forEach(el => el.classList.remove("cursor"));
    if (cursor) {
      const el = cellEls[cursor.r][cursor.c];
      el.classList.add("cursor"); el.querySelector(".sq").dataset.dir = cursor.dir === "H" ? "→" : "↓";
    }
  }

  // ---------- Giá chữ ----------
  function drawRack(who) {
    const p = who || cur(), rack = $("rack");
    const hidden = !isHuman(p) || !revealed;
    rack.innerHTML = "";
    p.rack.forEach((t, i) => {
      const d = document.createElement("div");
      const used = pending.some(x => x.id === t.id);
      d.className = "rtile" + (hidden ? " back" : "") + (t.ch === "?" ? " blank" : "") + (used ? " used" : "") +
        (sel === t.id ? " sel" : "") + (swapSel.has(t.id) ? " swap" : "");
      d.dataset.id = t.id;
      d.innerHTML = t.ch === "?" ? `★<i>0</i>` : `${t.ch}<b>${t.ch}</b><i>${B.value(t.ch)}</i>`;
      rack.appendChild(d);
    });
    $("bagCount").textContent = G.bag.length + " chữ";
    $("rackCover").classList.toggle("hide", who ? true : (revealed || !isHuman(p)));
  }
  function dealAnim() {
    $("rack").querySelectorAll(".rtile").forEach((d, i) => { d.classList.add("deal"); d.style.animationDelay = (i * 0.05) + "s"; });
  }
  // Nghiêng quân theo chuột như lá bài.
  $("rack").addEventListener("pointermove", e => {
    const t = e.target.closest(".rtile"); if (!t || dragging) return;
    const r = t.getBoundingClientRect();
    t.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 24 + "deg");
    t.style.setProperty("--rx", -((e.clientY - r.top) / r.height - 0.5) * 24 + "deg");
  });
  $("rack").addEventListener("pointerout", e => { const t = e.target.closest(".rtile"); if (t) { t.style.removeProperty("--rx"); t.style.removeProperty("--ry"); } });

  // ---------- Bảng bên ----------
  function drawSide(who) {
    const p = who || cur(), ti = G.players.indexOf(p);
    $("turnBox").style.setProperty("--pc", p.color);
    $("turnName").textContent = p.av + " " + p.name;
    $("turnSub").textContent = (isHuman(p) ? "Lượt của bạn" : "Máy đang chơi") + " · Vòng " + G.round;
    const box = $("playersBox"); box.innerHTML = "";
    G.players.forEach((q, i) => {
      const d = document.createElement("div");
      d.className = "prow" + (i === ti ? " now" : "");
      d.style.setProperty("--pc", q.color);
      const kind = q.type === "human" ? "Người" : TYPES.find(t => t[0] === q.type)[1];
      d.innerHTML = `<div class="av">${q.av}</div><div><div class="nm">${esc(q.name)}</div><div class="sub">${kind} · ${q.rack.length} chữ</div></div><div class="sc" data-i="${i}">${q.score}</div>`;
      box.appendChild(d);
    });
    const h = p.hints;
    $("gHint").textContent = h < 0 ? "GỢI Ý" : "GỢI Ý (" + h + ")";
    $("gHint").disabled = busy || !isHuman(p) || h === 0;
    updateActions();
  }
  function updateActions() {
    if (!G) return;
    const p = cur(), human = isHuman(p) && !busy && revealed;
    const an = pending.length ? R.analyze(G, pending) : null;
    // Từ chưa hợp lệ: nút chỉ mờ đi chứ vẫn bấm được, để doPlay báo lý do.
    $("aPlay").disabled = !human || swapMode;
    $("aPlay").classList.toggle("khoa", !an || !an.ok);
    $("aShuffle").disabled = !human; $("aRecall").disabled = !human || !pending.length;
    $("aSwap").disabled = !human || G.bag.length === 0 || (swapMode && !swapSel.size);
    $("aPass").disabled = !human;
    $("actions").classList.toggle("swapmode", swapMode);
    $("aSwap").textContent = swapMode ? "ĐỔI " + swapSel.size + " CHỮ" : "ĐỔI CHỮ";
    $("aPass").textContent = swapMode ? "HỦY" : (passArm > Date.now() ? "CHẮC CHƯA?" : "BỎ LƯỢT");
  }
  function setHand(name, chips, mult, total, extra, cls) {
    const hn = $("handName");
    hn.textContent = name; hn.className = cls || "";
    $("chips").textContent = chips; $("mult").textContent = mult;
    $("handTotal").textContent = total; $("handExtra").innerHTML = extra || "";
  }
  function preview() {
    if (!pending.length) { setHand(swapMode ? "Chọn chữ muốn đổi" : "Đặt chữ lên bàn", 0, 0, 0, ""); markBad([]); updateActions(); return; }
    const an = R.analyze(G, pending);
    if (!an.words.length) { setHand(an.error || "…", 0, 0, 0, "", "bad"); markBad(pending); updateActions(); return; }
    const m = an.main, extra = [];
    if (m.lenBonus) extra.push(`từ dài +${m.lenBonus} nhân`);
    if (an.words.length > 1) extra.push(`+${an.words.length - 1} từ phụ: ${an.words.slice(1).map(w => w.text).join(", ")}`);
    if (an.bingo) extra.push(`+${an.bingo} dùng hết chữ`);
    if (an.ok) { setHand(m.text, m.chips, m.mult, an.total, extra.join(" · "), "good"); markBad([]); }
    else {
      setHand(an.error, m.chips, m.mult, an.total, extra.join(" · "), "bad");
      const badCells = an.words.filter(w => !w.valid).flatMap(w => w.cells.filter(x => x.isNew));
      markBad(badCells.length ? badCells : pending);
    }
    updateActions();
  }
  function markBad(list) {
    const s = new Set(list.map(x => x.r + "," + x.c));
    pending.forEach(x => { const t = cellEls[x.r][x.c].querySelector(".tile"); if (t) t.classList.toggle("bad", s.has(x.r + "," + x.c)); });
  }

  // ---------- Lượt chơi ----------
  function beginTurn(resume) {
    pending = []; sel = null; swapMode = false; swapSel.clear(); cursor = null; passArm = 0;
    $("handBox").classList.remove("fire");
    const p = cur();
    revealed = !(isHuman(p) && G.cfg.hide && humans() >= 2);
    $("coverText").innerHTML = `${p.av} ${esc(p.name)}<br><small>chạm để xem chữ</small>`;
    $("rackCover").style.setProperty("--pc", p.color);
    drawTiles(); drawRack(); drawSide(); preview();
    if (revealed) dealAnim();
    if (!resume) FX.sfx("turn");
    stopTimer();
    if (!isHuman(p)) runBot();
    else if (revealed) startTimer();
  }
  function startTimer() {
    stopTimer();
    if (!G.cfg.timer) { $("timerBar").classList.remove("on"); return; }
    timeLeft = G.cfg.timer; $("timerBar").classList.add("on");
    const bar = $("timerBar").firstElementChild;
    bar.style.width = "100%";
    timerId = setInterval(() => {
      if (busy || !$("modal").classList.contains("hide")) return;
      timeLeft -= 0.25;
      bar.style.width = Math.max(0, timeLeft / G.cfg.timer * 100) + "%";
      bar.style.background = timeLeft < 10 ? "#ff5a4e" : "#fff";
      if (timeLeft <= 0) { stopTimer(); pending = []; toast("Hết giờ! Mất lượt"); FX.sfx("err"); doPass(true); }
    }, 250);
  }
  function stopTimer() { clearInterval(timerId); timerId = null; }

  async function doPlay() {
    if (!G || busy || swapMode) return;
    if (!pending.length) { toast("Đặt chữ lên bàn trước đã nhé"); FX.sfx("err"); return; }
    const an = R.analyze(G, pending), v = van;
    if (!an.ok) { toast(an.error || "Nước đi chưa hợp lệ"); FX.sfx("err"); FX.shake(4); if (isHuman(cur())) maiCa("sai", ""); return; }
    busy = true; stopTimer(); updateActions(); $("gHint").disabled = true;
    const p = cur(), placed = pending.slice();
    // Hiệu ứng lỗi thì bỏ qua, không được làm kẹt lượt chơi.
    try { await scoreAnim(an); } catch (e) { console.error(e); }
    if (v !== van) return;
    const end = R.commitPlay(G, placed, an);
    pending = [];
    save();
    try { await mungTu(an, p); } catch (e) { console.error(e); }
    if (v !== van) return;
    await sleep(P.fast ? 850 : 1700);
    if (v !== van) return;
    busy = false;
    if (end) return results();
    beginTurn();
  }
  async function mungTu(an, p) {
    drawTiles(); $("board").style.setProperty("--pc", p.color);
    // Trong lúc ăn mừng vẫn hiện người vừa chơi; giá chữ mới bốc thêm (che lại nếu đang chơi chuyền máy).
    if (isHuman(p) && G.cfg.hide && humans() >= 2) revealed = false;
    drawRack(p); if (revealed && isHuman(p)) dealAnim();
    drawSide(p); updateActionsBusy();
    celebrate(an, p);
    if (isHuman(p)) { const w = an.main.text.toLowerCase(); maiCa("dung", window.VOCAB[w] ? w : ""); }
    addLog(G.history[G.history.length - 1]);
    await countScore(G.players.indexOf(p), p);
  }
  async function doPass(timeout) {
    if (busy) return;
    const p = cur();
    if (!timeout && isHuman(p) && passArm < Date.now()) { passArm = Date.now() + 2500; updateActions(); setTimeout(updateActions, 2600); return; }
    passArm = 0;
    pending = [];
    const end = R.pass(G);
    addLog(G.history[G.history.length - 1]);
    if (!timeout) toast(p.name + " bỏ lượt", true, 1400);
    save();
    if (end) return results();
    beginTurn();
  }
  async function doSwap() {
    if (busy) return;
    const p = cur();
    if (!swapMode) {
      if (G.bag.length === 0) { toast("Túi đã hết chữ, không đổi được"); return; }
      pending = []; sel = null; cursor = null; swapMode = true; swapSel.clear();
      toast("Chạm vào chữ muốn đổi, rồi bấm ĐỔI", true);
      drawTiles(); drawRack(); preview(); return;
    }
    if (!swapSel.size) return;
    if (swapSel.size > G.bag.length) { toast("Túi chỉ còn " + G.bag.length + " chữ"); return; }
    const n = swapSel.size;
    FX.sfx("swap");
    R.swap(G, [...swapSel]);
    swapMode = false; swapSel.clear();
    addLog(G.history[G.history.length - 1]);
    toast(p.name + " đổi " + n + " chữ", true, 1400);
    save();
    beginTurn();
  }

  // Máy chơi.
  async function runBot() {
    busy = true; updateActions();
    const p = cur(), v = van;
    $("turnSub").textContent = "Đang nghĩ…";
    await sleep(P.fast ? 350 : 750);
    if (v !== van) return;
    let mv = null;
    try { mv = window.AI.choose(G, p); } catch (e) { console.error(e); }
    if (mv) {
      $("turnSub").textContent = "Đặt chữ…";
      const order = mv.tiles.slice().sort((a, b) => (a.r - b.r) || (a.c - b.c));
      for (const t of order) {
        pending.push(t);
        drawTiles(); drawRack(); FX.sfx("place");
        await sleep(P.fast ? 120 : 260);
        if (v !== van) return;
      }
      preview();
      await sleep(P.fast ? 200 : 450);
      if (v !== van) return;
      busy = false;
      return doPlay();
    }
    busy = false;
    if (G.bag.length >= 1) {
      const ids = window.AI.swapChoice(p).slice(0, G.bag.length);
      if (ids.length) { swapMode = true; ids.forEach(i => swapSel.add(i)); return doSwap(); }
    }
    return doPass(true);
  }

  // ---------- Hoạt ảnh tính điểm ----------
  function centerOf(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function bump(el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  async function scoreAnim(an) {
    const f = P.fast ? 0.5 : 1;
    let total = 0, tick = 0;
    $("handTotal").textContent = 0;
    for (const w of an.words) {
      $("handName").textContent = w.text; $("handName").className = "good";
      let chips = 0, mult = 1;
      $("chips").textContent = 0; $("mult").textContent = 1;
      for (const x of w.cells) {
        const t = cellEls[x.r][x.c].querySelector(".tile");
        if (t) { t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); }
        const [px, py] = centerOf(cellEls[x.r][x.c]);
        const add = x.val * x.lm;
        FX.pop(px, py - 10, x.lm > 1 ? `+${x.val}×${x.lm}` : `+${add}`, "chip");
        chips += add; $("chips").textContent = chips; bump($("chips"));
        FX.sfx("tick", tick++);
        if (x.lm > 1) FX.sparks(px, py, "#4aa6f0", 12);
        await sleep(Math.max(70, 150 - w.cells.length * 6) * f);
      }
      for (const x of w.cells) if (x.wm > 1) {
        const [px, py] = centerOf(cellEls[x.r][x.c]);
        mult *= x.wm; $("mult").textContent = mult; bump($("mult"));
        FX.pop(px, py - 10, "×" + x.wm, "mul"); FX.sparks(px, py, "#ff5a4e", 16); FX.sfx("mult", mult);
        await sleep(230 * f);
      }
      if (w.lenBonus) {
        const [px, py] = centerOf($("mult"));
        mult = (1 + w.lenBonus) * w.wm; $("mult").textContent = mult; bump($("mult"));
        FX.pop(px, py - 20, `+${w.lenBonus} từ dài`, "mul"); FX.sfx("mult", mult);
        await sleep(260 * f);
      }
      total += w.score;
      const mid = w.cells[Math.floor(w.cells.length / 2)];
      const [mx, my] = centerOf(cellEls[mid.r][mid.c]);
      FX.pop(mx, my - 30, "= " + w.score, "gold");
      $("handTotal").textContent = total; FX.sfx("total");
      await sleep(380 * f);
    }
    if (an.bingo) {
      total += an.bingo;
      const [bx, by] = centerOf($("boardWrap"));
      FX.pop(bx, by, `+${an.bingo} DÙNG HẾT CHỮ!`, "gold"); FX.sfx("cheer", 3); FX.confetti(bx, by, 80);
      $("handTotal").textContent = total;
      await sleep(600 * f);
    }
    const m = an.main;
    setHand(m.text, m.chips, m.mult, an.total, an.words.length > 1 ? `${an.words.length} từ` : "", "good");
    if (an.total >= 40) $("handBox").classList.add("fire");
  }
  function updateActionsBusy() { ["aPlay", "aShuffle", "aRecall", "aSwap", "aPass", "gHint"].forEach(id => $(id).disabled = true); }
  async function countScore(i, who) {
    const el = $("playersBox").querySelector(`.sc[data-i="${i}"]`), to = G.players[i].score;
    if (!el) return drawSide(who);
    const from = parseInt(el.textContent, 10) || 0, steps = 14;
    FX.sfx("coin");
    for (let k = 1; k <= steps; k++) { el.textContent = Math.round(from + (to - from) * k / steps); await sleep(28); }
    el.classList.add("up");
    await sleep(150);
    drawSide(who); updateActionsBusy();
  }
  function celebrate(an, p) {
    let tier = 0; TIERS.forEach((t, i) => { if (an.total >= t[0]) tier = i; });
    const m = an.main, v = window.VOCAB[m.text.toLowerCase()];
    const ban = $("banner");
    ban.style.setProperty("--pc", p.color);
    ban.querySelector(".ban-tag").textContent = TIERS[tier][1];
    ban.querySelector(".ban-word").textContent = m.text;
    ban.querySelector(".ban-mean").textContent = v ? v[1] + " " + v[0] : "";
    ban.querySelector(".ban-score").innerHTML = `<b>${m.chips}</b> × <u>${m.mult}</u> = ${m.score}` + (an.total !== m.score ? ` · cả lượt ${an.total}` : "");
    ban.style.animationDuration = P.fast ? "1.4s" : "2.3s";
    ban.classList.remove("show"); void ban.offsetWidth; ban.classList.add("show");
    const [bx, by] = centerOf($("boardWrap"));
    FX.confetti(bx, by - 40, 30 + tier * 28, p.color);
    if (tier >= 3) FX.rain(60 + tier * 30);
    FX.excite(1 + tier * 0.5);
    FX.shake(2 + tier * 2);
    FX.sfx("cheer", tier);
    setTimeout(() => FX.say(m.text), 350);
  }

  // ---------- Nhật ký ----------
  function addLog(h, quiet) {
    const p = G.players[h.p], d = document.createElement("div");
    d.style.setProperty("--pc", p.color);
    if (h.type === "play") {
      const main = h.words[0].text, v = window.VOCAB[main.toLowerCase()];
      d.className = "lg";
      d.innerHTML = `<div class="w">${main}<em>+${h.score}</em></div><div class="m">${p.av} ${esc(p.name)}${v ? " · " + v[1] + " " + esc(v[0]) : ""}${h.words.length > 1 ? " · +" + h.words.slice(1).map(w => w.text).join(", ") : ""}</div>`;
      d.onclick = () => { FX.say(main); if (v) toast(main + " = " + v[0], true, 1600); };
    } else {
      d.className = "lg minor";
      d.innerHTML = `<div class="m">${p.av} ${esc(p.name)} ${h.type === "pass" ? "bỏ lượt" : "đổi " + h.n + " chữ"}</div>`;
    }
    const log = $("log");
    log.insertBefore(d, log.firstChild);
  }

  // ---------- Đặt, nhấc quân ----------
  function rackTile(id) { return cur().rack.find(t => t.id === id); }
  function placeTile(id, r, c) {
    const t = rackTile(id);
    if (!t || !G.board.mask[r][c] || G.grid[r][c] || pendAt(r, c)) return false;
    const old = pending.findIndex(x => x.id === id);
    if (old >= 0) pending.splice(old, 1);
    if (t.ch === "?") {
      pickLetter(ch => {
        if (!ch) { drawTiles(); drawRack(); preview(); return; }
        pending.push({ r, c, ch, blank: true, id });
        FX.sfx("place"); drawTiles(); drawRack(); preview();
      });
      return true;
    }
    pending.push({ r, c, ch: t.ch, blank: false, id });
    FX.sfx("place");
    sel = null;
    drawTiles(); drawRack(); preview();
    return true;
  }
  function unplace(r, c) {
    const i = pending.findIndex(x => x.r === r && x.c === c);
    if (i < 0) return;
    pending.splice(i, 1); FX.sfx("back");
    drawTiles(); drawRack(); preview();
  }
  function recall() { if (!pending.length) return; pending = []; FX.sfx("back"); drawTiles(); drawRack(); preview(); }
  function shuffle() {
    const r = cur().rack;
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    FX.sfx("shuffle"); drawRack(); dealAnim();
  }
  function pickLetter(cb) {
    let html = `<h2>Quân ★ thay chữ nào?</h2><div class="letters">`;
    for (let i = 0; i < 26; i++) { const ch = String.fromCharCode(65 + i); html += `<button data-ch="${ch}">${ch}</button>`; }
    html += `</div><div class="mbtns"><button class="b grey" id="lpCancel">Thôi</button></div>`;
    modal(html);
    $("modalBody").querySelectorAll(".letters button").forEach(b => b.onclick = () => { closeModal(); cb(b.dataset.ch); });
    $("lpCancel").onclick = () => { closeModal(); cb(null); };
  }

  // Kéo thả bằng con trỏ (chuột và cảm ứng).
  let drag = null, dragging = false;
  function cellFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest(".cell");
    if (!cell || cell.classList.contains("void") || cell.dataset.r === undefined) return null;
    return { r: +cell.dataset.r, c: +cell.dataset.c, el: cell };
  }
  function canAct() { return G && !busy && isHuman(cur()) && revealed && $("modal").classList.contains("hide"); }
  // Bỏ cú kéo dở (hệ thống ngắt, chạm ngón thứ hai, hết lượt): quân về chỗ cũ.
  function huyKeo() {
    if (!drag) return;
    if (drag.ghost) drag.ghost.remove();
    drag.el.style.opacity = "";
    drag = null; dragging = false;
    document.querySelectorAll(".cell.drop").forEach(x => x.classList.remove("drop"));
  }
  document.addEventListener("pointercancel", e => { if (drag && e.pointerId === drag.pid) huyKeo(); });
  document.addEventListener("pointerdown", e => {
    if (drag) { if (e.pointerId !== drag.pid) return; huyKeo(); }
    if (!canAct() || e.button > 0) return;
    const rt = e.target.closest(".rtile");
    const bt = e.target.closest(".tile.pend");
    if (rt && !rt.classList.contains("back")) drag = { kind: "rack", id: +rt.dataset.id, el: rt, x: e.clientX, y: e.clientY, pid: e.pointerId };
    else if (bt && !swapMode) {
      const cell = bt.closest(".cell"), p = pendAt(+cell.dataset.r, +cell.dataset.c);
      if (p) drag = { kind: "board", id: p.id, el: bt, x: e.clientX, y: e.clientY, from: p, pid: e.pointerId };
    }
  });
  document.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!canAct()) { huyKeo(); return; }
    if (!dragging) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7 || swapMode) return;
      dragging = true;
      const t = drag.kind === "rack" ? rackTile(drag.id) : drag.from;
      const g = document.createElement("div");
      g.className = "rtile drag" + ((t.blank || t.ch === "?") ? " blank" : "");
      g.innerHTML = t.ch === "?" ? `★<i>0</i>` : `${t.ch}<i>${t.blank ? 0 : B.value(t.ch)}</i>`;
      document.body.appendChild(g); drag.ghost = g;
      drag.el.style.opacity = 0.25;
      FX.sfx("pick");
    }
    const rs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--rs"));
    drag.ghost.style.left = (e.clientX - rs / 2) + "px"; drag.ghost.style.top = (e.clientY - rs * 0.6) + "px";
    document.querySelectorAll(".cell.drop").forEach(x => x.classList.remove("drop"));
    const c = cellFromPoint(e.clientX, e.clientY);
    if (c && !G.grid[c.r][c.c] && !pendAt(c.r, c.c)) c.el.classList.add("drop");
  });
  document.addEventListener("pointerup", e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!canAct()) { huyKeo(); return; }
    const d = drag; drag = null;
    document.querySelectorAll(".cell.drop").forEach(x => x.classList.remove("drop"));
    if (!dragging) { tapOn(d); return; }
    dragging = false;
    d.ghost.remove(); d.el.style.opacity = "";
    const c = cellFromPoint(e.clientX, e.clientY);
    if (c && !G.grid[c.r][c.c] && !pendAt(c.r, c.c)) {
      if (d.kind === "board") { const p = d.from; p.r = c.r; p.c = c.c; FX.sfx("place"); drawTiles(); drawRack(); preview(); }
      else placeTile(d.id, c.r, c.c);
      return;
    }
    const rackR = $("rack").getBoundingClientRect();
    if (e.clientY > rackR.top - 20) {
      // Thả vào giá: trả quân về hoặc đổi chỗ trong giá.
      const rack = cur().rack, from = rack.findIndex(t => t.id === d.id);
      const els = [...$("rack").querySelectorAll(".rtile:not(.used)")].filter(x => +x.dataset.id !== d.id);
      let idx = els.findIndex(x => { const r = x.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
      const tile = rack.splice(from, 1)[0];
      let to = idx < 0 ? rack.length : rack.findIndex(t => t.id === +els[idx].dataset.id);
      rack.splice(to, 0, tile);
      if (d.kind === "board") { pending = pending.filter(x => x.id !== d.id); FX.sfx("back"); } else FX.sfx("place");
      drawTiles(); drawRack(); preview();
      return;
    }
    drawTiles(); drawRack();
  });
  function tapOn(d) {
    if (d.kind === "board") { unplace(d.from.r, d.from.c); return; }
    if (swapMode) {
      swapSel.has(d.id) ? swapSel.delete(d.id) : swapSel.add(d.id);
      FX.sfx("click"); drawRack(); updateActions(); return;
    }
    if (cursor) { placeAtCursor(rackTile(d.id)); return; }
    sel = sel === d.id ? null : d.id;
    FX.sfx("pick"); drawRack();
  }
  // Bấm vào ô trống của bàn.
  $("board").addEventListener("click", e => {
    if (!canAct() || swapMode) return;
    if (e.target.closest(".tile")) return;
    const cell = e.target.closest(".cell"); if (!cell || cell.classList.contains("void")) return;
    const r = +cell.dataset.r, c = +cell.dataset.c;
    if (G.grid[r][c]) return;
    if (sel != null) { placeTile(sel, r, c); return; }
    if (cursor && cursor.r === r && cursor.c === c) cursor.dir = cursor.dir === "H" ? "V" : "H";
    else cursor = { r, c, dir: cursor ? cursor.dir : "H" };
    FX.sfx("click"); drawTiles();
  });

  // Gõ phím: chữ cái đặt vào ô con trỏ rồi tiến tới.
  function advanceCursor() {
    if (!cursor) return;
    const [dr, dc] = cursor.dir === "H" ? [0, 1] : [1, 0];
    let r = cursor.r + dr, c = cursor.c + dc;
    const b = G.board;
    while (r < b.H && c < b.W && b.mask[r][c] && (G.grid[r][c] || pendAt(r, c))) { r += dr; c += dc; }
    if (r < b.H && c < b.W && b.mask[r][c]) { cursor.r = r; cursor.c = c; } else cursor = null;
  }
  function placeAtCursor(tile, asCh) {
    if (!cursor || !tile) return;
    if (G.grid[cursor.r][cursor.c] || pendAt(cursor.r, cursor.c)) { advanceCursor(); if (!cursor) return; }
    if (tile.ch === "?" && asCh) {
      pending.push({ r: cursor.r, c: cursor.c, ch: asCh, blank: true, id: tile.id });
      FX.sfx("place");
    } else if (!placeTile(tile.id, cursor.r, cursor.c)) return;
    if (tile.ch === "?" && !asCh) return; // chọn chữ trong hộp thoại, con trỏ đứng yên
    advanceCursor(); drawTiles(); drawRack(); preview();
  }
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT") return;
    if (!$("modal").classList.contains("hide")) { if (e.key === "Escape") { const c = $("lpCancel"); c ? c.click() : closeModal(); } return; }
    if (!canAct()) return;
    const k = e.key;
    if (/^[a-zA-Z]$/.test(k) && cursor && !swapMode) {
      const ch = k.toUpperCase(), rack = cur().rack.filter(t => !pending.some(x => x.id === t.id));
      const t = rack.find(x => x.ch === ch);
      if (t) placeAtCursor(t);
      else { const bl = rack.find(x => x.ch === "?"); if (bl) placeAtCursor(bl, ch); else { FX.sfx("err"); toast("Không có chữ " + ch + " trong giá"); } }
      e.preventDefault();
    } else if (k === "Backspace" && pending.length) {
      const p = pending.pop(); cursor = { r: p.r, c: p.c, dir: cursor ? cursor.dir : "H" };
      FX.sfx("back"); drawTiles(); drawRack(); preview(); e.preventDefault();
    } else if (k === "Enter") { doPlay(); e.preventDefault(); }
    else if (k === "Escape") { cursor = null; recall(); drawTiles(); }
    else if (k === " ") { shuffle(); e.preventDefault(); }
    else if (cursor && k.startsWith("Arrow")) {
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      const r = cursor.r + d[0], c = cursor.c + d[1];
      if (r >= 0 && c >= 0 && r < G.board.H && c < G.board.W && G.board.mask[r][c]) { cursor.r = r; cursor.c = c; cursor.dir = d[0] ? "V" : "H"; drawTiles(); }
      e.preventDefault();
    }
  });

  // ---------- Gợi ý ----------
  async function doHint() {
    if (!canAct() || cur().hints === 0) return;
    const p = cur(), v = van;
    busy = true; updateActions();
    $("handName").textContent = "Đang tìm từ…"; $("handName").className = "";
    await sleep(60);
    if (v !== van) return;
    let h = null;
    try { h = window.AI.hint(G, p); } catch (e) { console.error(e); }
    if (!h) { busy = false; toast("Không tìm được từ nào. Thử đổi chữ nhé!"); preview(); drawSide(); return; }
    if (p.hints > 0) p.hints--;
    pending = []; swapMode = false; cursor = null;
    for (const t of h.tiles) {
      pending.push(t); drawTiles(); drawRack(); FX.sfx("place");
      await sleep(140);
      if (v !== van) return;
    }
    busy = false;
    preview(); drawSide();
    toast(`Gợi ý: ${h.word} (${h.score} điểm) — bấm CHƠI TỪ để đánh`, true, 3000);
    save();
  }

  // ---------- Kết quả ----------
  function results() {
    stopTimer();
    pending = []; drawTiles(); drawSide(); updateActionsBusy();
    $("turnSub").textContent = "Ván đã kết thúc";
    const order = G.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score);
    const top = order[0].p.score;
    if (humans()) maiCa(order[0].p.type === "human" ? "thang" : "thua");
    const adj = G.result ? G.result.adj : [];
    let html = `<h2>${order[0].p.av} ${esc(order[0].p.name)} THẮNG!</h2><div class="res-list">`;
    order.forEach(({ p, i }, k) => {
      const a = adj[i] || 0;
      html += `<div class="res ${p.score === top ? "win" : ""}" style="--pc:${p.color}"><div class="rk">${k + 1}</div><div class="av">${p.av}</div>
        <div><div class="nm">${esc(p.name)}</div><div class="sub">${p.words.length} từ${p.best ? " · hay nhất: " + p.best.word + " (" + p.best.score + ")" : ""}${a > 0 ? " · +" + a + " nhờ đặt hết chữ" : a < 0 ? " · " + a + " vì còn chữ trong giá" : ""}</div></div>
        <div class="sc">${p.score}</div></div>`;
    });
    html += `</div>`;
    const seen = new Set(), learned = [];
    G.history.forEach(h => h.type === "play" && h.words.forEach(w => {
      const v = window.VOCAB[w.text.toLowerCase()];
      if (v && !seen.has(w.text)) { seen.add(w.text); learned.push(`<span data-w="${w.text}">${v[1]} <b>${w.text}</b> ${esc(v[0])}</span>`); }
    }));
    if (learned.length) html += `<div class="ptitle green small">TỪ ĐÃ HỌC</div><div class="learned">${learned.join("")}</div>`;
    html += `<div class="mbtns"><button class="b blue" id="rAgain">CHƠI LẠI</button><button class="b orange" id="rSetup">ĐỔI BẢN ĐỒ</button><button class="b grey" id="rHome">MÀN CHÍNH</button></div>`;
    save();
    modal(html);
    $("modalBody").querySelectorAll(".learned span").forEach(s => s.onclick = () => FX.say(s.dataset.w));
    $("rAgain").onclick = () => { closeModal(); newGameFromPrefsSame(); };
    $("rSetup").onclick = () => { closeModal(); setupScreen(); };
    $("rHome").onclick = () => { closeModal(); titleScreen(); };
    FX.sfx("win"); FX.rain(220); FX.excite(3);
    setTimeout(() => FX.say("Congratulations"), 600);
  }
  function newGameFromPrefsSame() {
    const seats = G.players.map(p => ({ name: p.name, type: p.type, av: p.av, color: p.color }));
    const st = R.newGame(Object.assign({}, G.cfg), seats);
    startGame(st);
  }

  // ---------- Hộp thoại tùy chọn, luật chơi ----------
  function rulesHTML() {
    return `<h2>LUẬT CHƠI</h2><div class="rules">
      <p>🎯 Mỗi người có <b>7 quân chữ</b>. Đến lượt, đặt chữ thành <b>từ tiếng Anh</b> trên một hàng ngang hoặc dọc, nối với chữ đã có trên bàn.</p>
      <p>★ Từ đầu tiên phải đi qua ô <span class="k" style="background:#e2a221">★</span>. Mọi từ mới tạo ra (kể cả từ phụ cắt ngang) đều phải có trong từ điển.</p>
      <p>🔵 <b>Điểm chữ</b> = tổng điểm các quân. Ô <span class="k" style="background:#4aa6f0">×2 CHỮ</span> <span class="k" style="background:#2164c9">×3 CHỮ</span> nhân điểm quân đặt lên.</p>
      <p>🔴 <b>Hệ số nhân</b>: ô <span class="k" style="background:#ef6f86">×2 TỪ</span> <span class="k" style="background:#d1303a">×3 TỪ</span> nhân cả từ. Bật “thưởng từ dài” thì từ 5 chữ +1 nhân, 6 chữ +2…</p>
      <p>💥 Điểm từ = <b style="color:#7cc4ff">điểm chữ</b> × <b style="color:#ff8d84">hệ số nhân</b>. Dùng hết 7 quân trong một lượt: <b>+50</b>.</p>
      <p>★ Quân trắng thay được mọi chữ, không có điểm.</p>
      <p>🔁 Có thể <b>đổi chữ</b> (mất lượt) hoặc <b>bỏ lượt</b>. Ván kết thúc khi túi hết chữ và có người đặt hết quân, hoặc cả bàn bỏ lượt 2 vòng liền. Chữ còn lại trong giá bị trừ điểm.</p>
      <p>⌨️ Trên máy tính: bấm một ô trống rồi gõ chữ; bấm lại ô để đổi hướng; Enter = chơi, Backspace = nhấc chữ, Space = trộn.</p>
    </div><div class="mbtns"><button class="b blue" id="mClose">ĐÃ HIỂU</button></div>`;
  }
  function showRules(back) { modal(rulesHTML()); $("mClose").onclick = () => { closeModal(); if (back) back(); }; }
  function menu() {
    const t = (on) => on ? "BẬT" : "TẮT";
    modal(`<h2>TÙY CHỌN</h2><div class="toggles">
      <button class="b ${P.sound ? "green" : "grey"}" id="mSound">Âm thanh: ${t(P.sound)}</button>
      <button class="b ${P.music ? "green" : "grey"}" id="mMusic">Nhạc nền: ${t(P.music)}</button>
      <button class="b ${P.speak ? "green" : "grey"}" id="mSpeak">Đọc to từ: ${t(P.speak)}</button>
      <button class="b ${P.fast ? "green" : "grey"}" id="mFast">Hiệu ứng: ${P.fast ? "NHANH" : "THƯỜNG"}</button>
    </div><div class="mbtns">
      <button class="b blue" id="mBack">TIẾP TỤC CHƠI</button>
      <button class="b orange" id="mRules">LUẬT CHƠI</button>
      <button class="b red" id="mHome">VỀ MÀN CHÍNH</button>
      <button class="b grey" id="mQuit">BỎ VÁN NÀY</button>
    </div>`);
    $("mSound").onclick = () => { P.sound = FX.sound = !P.sound; savePrefs(); menu(); };
    $("mMusic").onclick = () => { P.music = !P.music; FX.setMusic(P.music); savePrefs(); menu(); };
    $("mSpeak").onclick = () => { P.speak = FX.speak = !P.speak; savePrefs(); menu(); };
    $("mFast").onclick = () => { P.fast = !P.fast; savePrefs(); menu(); };
    $("mBack").onclick = closeModal;
    $("mRules").onclick = () => showRules(menu);
    $("mHome").onclick = () => { closeModal(); save(); stopTimer(); van++; G = null; titleScreen(); };
    $("mQuit").onclick = () => { try { localStorage.removeItem("wf.save"); } catch (e) { } closeModal(); stopTimer(); van++; G = null; titleScreen(); };
  }

  // ---------- Nút ----------
  $("tNew").onclick = () => { FX.sfx("click"); setupScreen(); };
  $("tCont").onclick = () => {
    FX.sfx("click");
    try { const st = JSON.parse(localStorage.getItem("wf.save")); if (st && st.board) return startGame(st); } catch (e) { }
    toast("Không mở được ván đã lưu"); $("tCont").classList.add("hide");
  };
  $("tRules").onclick = () => { FX.sfx("click"); showRules(); };
  $("tSound").onclick = () => { P.sound = FX.sound = !P.sound; P.music = P.sound; FX.setMusic(P.music); savePrefs(); titleScreen(); };
  $("sBack").onclick = () => { FX.sfx("click"); titleScreen(); };
  $("sStart").onclick = () => { FX.sfx("total"); newGameFromPrefs(); };
  $("aPlay").onclick = doPlay;
  $("aPass").onclick = () => { if (swapMode) { swapMode = false; swapSel.clear(); drawRack(); preview(); return; } doPass(); };
  $("aSwap").onclick = doSwap;
  $("aShuffle").onclick = () => canAct() && shuffle();
  $("aRecall").onclick = () => { if (canAct()) { cursor = null; recall(); } };
  $("gHint").onclick = doHint;
  $("gMenu").onclick = () => { FX.sfx("click"); menu(); };
  $("rackCover").onclick = () => { revealed = true; FX.sfx("shuffle"); drawRack(); dealAnim(); drawSide(); startTimer(); };
  $("modal").addEventListener("pointerdown", e => { if (e.target.id === "modal" && $("lpCancel") === null && !$("rAgain")) closeModal(); });

  // ---------- Vỏ Android: nút Back, rời app ----------
  const onScr = id => $(id).classList.contains("on");
  window.__back = function () {
    if (!$("modal").classList.contains("hide")) {
      if ($("lpCancel")) $("lpCancel").click();
      else if ($("rHome")) $("rHome").click();
      else if ($("mBack")) $("mBack").click();
      else if ($("mClose")) $("mClose").click();
      else closeModal();
      return true;
    }
    if (onScr("scrGame")) { if (G && !busy) menu(); return true; }
    if (onScr("scrSetup")) { titleScreen(); return true; }
    return false; // màn chính: thoát app
  };
  window.__pause = function () {
    if (!G || G.over || !onScr("scrGame")) return;
    save();
    if (!busy && $("modal").classList.contains("hide")) menu();
  };

  // ---------- Khởi động ----------
  FX.init();
  buildLogo();
  titleScreen();
  window.WF = { get G() { return G; }, P, startGame, newGameFromPrefs, setupScreen, results };
})();
