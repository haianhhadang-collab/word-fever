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
    sound: true, music: true, speak: true, fast: false, en: false, ten: "", av: "🦊"
  };
  let P;
  try { P = Object.assign({}, DEF, JSON.parse(localStorage.getItem("wf.prefs") || "{}")); } catch (e) { P = Object.assign({}, DEF); }
  if (!Array.isArray(P.seats) || P.seats.length !== 4) P.seats = DEF.seats;
  const savePrefs = () => { try { localStorage.setItem("wf.prefs", JSON.stringify(P)); } catch (e) { } };
  const ten = p => LANG.ten(p.name);
  FX.sound = P.sound; FX.music = P.music; FX.speak = P.speak;

  // ---------- Màn hình ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
    $("banner").classList.remove("show");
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
    $("tSound").textContent = T(P.sound ? "ÂM THANH: BẬT" : "ÂM THANH: TẮT");
    $("tLang").textContent = T("NGÔN NGỮ: TIẾNG VIỆT");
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
    el.innerHTML = `<div class="lbl">${T(label)}</div><div class="row"><button class="arrow">◀</button><div class="val"></div><button class="arrow">▶</button></div>` + (dots ? `<div class="dots"></div>` : "");
    const val = el.querySelector(".val"), [l, r] = el.querySelectorAll(".arrow"), dd = el.querySelector(".dots");
    const draw = () => {
      val.textContent = T(list[idx][1]);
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
    const draw = () => sp.textContent = T(list[idx][1]);
    const go = d => { const ni = onChange(idx, d); if (ni === false) return; idx = ni; FX.sfx("click"); draw(); };
    l.onclick = () => go(-1); r.onclick = () => go(1);
    draw();
    return w;
  }
  // Cấu hình đang hiện: khách trong phòng thấy bản đồ của chủ phòng.
  const CH = () => ON && ON.role === "khach" && ON.cfg ? ON.cfg : P;
  function setupScreen() {
    const khach = !!ON && ON.role === "khach";
    applyTheme(themeOf(CH().theme));
    $("scrSetup").classList.toggle("khach", khach);
    $("roomCode").classList.toggle("hide", !ON);
    $("sStart").classList.toggle("hide", khach); $("sWait").classList.toggle("hide", !khach);
    $("seatTitle").textContent = T(ON ? "PHÒNG" : "NGƯỜI CHƠI");
    $("sBack").textContent = T(ON ? "RỜI PHÒNG" : "◀ QUAY LẠI");
    $("sStart").disabled = false;
    // Ghế người chơi
    const seats = $("seats"); seats.innerHTML = "";
    if (ON) vePhong();
    else P.seats.forEach((s, i) => {
      const row = document.createElement("div");
      row.className = "seat" + (s.type === "off" ? " off" : "");
      row.style.setProperty("--pc", COLORS[i]);
      row.innerHTML = `<button class="av" title="${T("Đổi hình")}">${s.av}</button><input maxlength="12" value="${esc(ten(s))}" aria-label="${T("Tên người chơi {0}", i + 1)}">`;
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
        if (s.type.startsWith("bot") && (!old.startsWith("bot") || Object.values(BOT_NAMES).includes(s.name))) { s.name = BOT_NAMES[s.type]; inp.value = ten(s); }
        if (s.type === "human" && Object.values(BOT_NAMES).includes(s.name)) { s.name = "Người " + (i + 1); inp.value = ten(s); }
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
      d.innerHTML = `<div class="lbl">${T(label)}</div>`;
      let idx = Math.max(0, list.findIndex(x => x[0] === P[key]));
      d.appendChild(miniStep(list, idx, (i, dd) => { const ni = (i + dd + list.length) % list.length; P[key] = list[ni][0]; savePrefs(); baoPhong(); return ni; }));
      opts.appendChild(d);
    };
    addOpt("Thưởng từ dài (+1 nhân mỗi chữ từ chữ thứ 5)", [[true, "Bật"], [false, "Tắt"]], "lenBonus");
    addOpt("Gợi ý mỗi người", HINTS, "hints");
    addOpt("Giờ mỗi lượt", TIMERS, "timer");
    if (!ON) addOpt("Che giá chữ khi đổi lượt", [[true, "Bật"], [false, "Tắt"]], "hide");
    // Hình dạng
    const sh = $("shapes"); sh.innerHTML = "";
    B.SHAPES.forEach(s => {
      const b = document.createElement("button");
      b.className = "shape-btn" + (s.id === P.shape ? " sel" : "");
      b.innerHTML = `<canvas width="44" height="44"></canvas><span>${T(s.vi)}</span>`;
      b.onclick = () => { P.shape = s.id; savePrefs(); FX.sfx("click"); sh.querySelectorAll(".shape-btn").forEach(x => x.classList.toggle("sel", x === b)); drawPreview(); baoPhong(); };
      sh.appendChild(b);
      requestAnimationFrame(() => drawMask(b.querySelector("canvas"), B.build(s.id, "m"), null, true, false));
    });
    const si = B.SIZES.findIndex(s => s.id === P.size);
    stepper($("stSize"), "Cỡ bàn", B.SIZES.map(s => [s.id, s.vi]), si < 0 ? 3 : si, v => { P.size = v; savePrefs(); drawPreview(); baoPhong(); }, true);
    const thi = B.THEMES.findIndex(t => t.id === P.theme);
    stepper($("stTheme"), "Bối cảnh", B.THEMES.map(t => [t.id, t.vi]), thi < 0 ? 0 : thi, v => { P.theme = v; savePrefs(); applyTheme(themeOf(v)); drawPreview(); baoPhong(); }, true);
    show("scrSetup");
    requestAnimationFrame(drawPreview);
  }
  function drawPreview() {
    const C = CH(), b = B.build(C.shape, C.size), th = themeOf(C.theme);
    drawMask($("preview"), b, th, false, true);
    const n = ON ? Math.max(2, ON.ds.filter(Boolean).length) : P.seats.filter(s => s.type !== "off").length;
    const bag = B.makeBag(b.cells, n, Math.random).length;
    const cnt = { L2: 0, L3: 0, W2: 0, W3: 0 };
    b.prem.flat().forEach(p => p && cnt[p]++);
    $("previewInfo").innerHTML = `<b>${T(B.SHAPES.find(s => s.id === b.shape).vi)}</b> · ${T(B.SIZES.find(s => s.id === b.size).vi)}<br>
      ${T("Lưới")} ${b.W}×${b.H} · <b>${b.cells}</b> ${T("ô")}<br>${T("Túi chữ")}: <b>${bag}</b> ${T("quân")}<br>${T("Bối cảnh")}: <b>${T(th.vi)}</b>
      <div class="legend"><span style="background:#4aa6f0">${T("×2 chữ")} ${cnt.L2}</span><span style="background:#2164c9">${T("×3 chữ")} ${cnt.L3}</span>
      <span style="background:#ef6f86">${T("×2 từ")} ${cnt.W2}</span><span style="background:#d1303a">${T("×3 từ")} ${cnt.W3}</span></div>`;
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
  // Chơi nhiều máy: ON = { role: "chu"|"khach", me: ghế của máy này, code, ds, … }; chơi một máy thì ON = null.
  let ON = null;
  const cuaToi = p => ON ? G.players[ON.me] === p : isHuman(p);
  const humans = () => G.players.filter(isHuman).length;
  const pendAt = (r, c) => pending.find(x => x.r === r && x.c === c);

  // Chạy ở khung hình tới; tab đang ẩn thì trình duyệt ngừng vẽ nên có hẹn giờ dự phòng.
  function khungToi(f) { let xong = false; const g = () => { if (!xong) { xong = true; f(); } }; requestAnimationFrame(g); setTimeout(g, 250); }
  function startGame(state) {
    const v = ++van; huyKeo();
    G = state;
    pending = []; sel = null; swapMode = false; swapSel.clear(); cursor = null; busy = true; stopTimer();
    applyTheme(themeOf(G.cfg.theme));
    buildBoard();
    veChu();
    TRA.tai();
    show("scrGame");
    updateActions();
    khungToi(() => {
      if (v !== van) return;
      busy = false;
      drawMask($("miniMap"), G.board, themeOf(G.cfg.theme), false, true);
      fit();
      maiCa("bat_dau", "");
      if (G.over) results(); else beginTurn(true);
    });
  }
  // Nhật ký và tên bản đồ theo ngôn ngữ đang chọn.
  function veChu() {
    $("log").innerHTML = "";
    G.history.forEach(h => addLog(h));
    $("mapName").textContent = T(B.SHAPES.find(s => s.id === G.board.shape).vi);
    $("mapSub").textContent = T(B.SIZES.find(s => s.id === G.board.size).vi) + " · " + T(themeOf(G.cfg.theme).vi);
  }
  function doiNgonNgu() {
    P.en = !P.en; savePrefs(); LANG.dat(P.en);
    if (G && $("scrGame").classList.contains("on")) { veChu(); buildBoard(); fit(); drawTiles(); drawRack(); drawSide(); preview(); }
    else titleScreen();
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
    if (!G || ON) return;
    try { if (G.over) localStorage.removeItem("wf.save"); else localStorage.setItem("wf.save", JSON.stringify(G)); } catch (e) { }
  }

  // ---------- Bàn cờ ----------
  function buildBoard() {
    const b = G.board, el = $("board");
    el.style.setProperty("--W", b.W);
    el.innerHTML = ""; cellEls = [];
    const lab = { L2: ["×2", T("CHỮ")], L3: ["×3", T("CHỮ")], W2: ["×2", T("TỪ")], W3: ["×3", T("TỪ")] };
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
    // Chơi nhiều máy thì giá chữ luôn là của mình.
    const p = ON ? G.players[ON.me] : who || cur(), rack = $("rack");
    const hidden = !ON && (!isHuman(p) || !revealed);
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
    $("bagCount").textContent = T("{0} chữ", G.bag.length);
    $("rackCover").classList.toggle("hide", who || ON ? true : (revealed || !isHuman(p)));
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
    $("turnName").textContent = p.av + " " + ten(p);
    $("turnSub").textContent = T(cuaToi(p) ? "Lượt của bạn" : isHuman(p) ? "Đang chờ" : "Máy đang chơi") + " · " + T("Vòng {0}", G.round);
    const box = $("playersBox"); box.innerHTML = "";
    G.players.forEach((q, i) => {
      const d = document.createElement("div");
      const mat = ON && ON.vang && ON.vang[i];
      d.className = "prow" + (i === ti ? " now" : "") + (mat ? " off" : "");
      d.style.setProperty("--pc", q.color);
      const kind = mat ? T("mất mạng") : T(TYPES.find(t => t[0] === q.type)[1]);
      d.innerHTML = `<div class="av">${q.av}</div><div><div class="nm">${esc(ten(q))}</div><div class="sub">${kind} · ${T("{0} chữ", q.rack.length)}</div></div><div class="sc" data-i="${i}">${q.score}</div>`;
      box.appendChild(d);
    });
    const h = (ON ? G.players[ON.me] : p).hints;
    $("gHint").textContent = h < 0 ? T("GỢI Ý") : T("GỢI Ý ({0})", h);
    $("gHint").disabled = busy || !cuaToi(p) || h === 0;
    updateActions();
  }
  function updateActions() {
    if (!G) return;
    const p = cur(), human = cuaToi(p) && !busy && revealed;
    const an = pending.length ? R.analyze(G, pending) : null;
    // Từ chưa hợp lệ: nút chỉ mờ đi chứ vẫn bấm được, để doPlay báo lý do.
    $("aPlay").disabled = !human || swapMode;
    $("aPlay").classList.toggle("khoa", !an || !an.ok);
    $("aShuffle").disabled = !human; $("aRecall").disabled = !human || !pending.length;
    $("aSwap").disabled = !human || G.bag.length === 0 || (swapMode && !swapSel.size);
    $("aPass").disabled = !human;
    $("actions").classList.toggle("swapmode", swapMode);
    $("aSwap").textContent = swapMode ? T("ĐỔI {0} CHỮ", swapSel.size) : T("ĐỔI CHỮ");
    $("aPass").textContent = T(swapMode ? "HỦY" : passArm > Date.now() ? "CHẮC CHƯA?" : "BỎ LƯỢT");
  }
  function setHand(name, chips, mult, total, extra, cls) {
    const hn = $("handName");
    hn.textContent = name; hn.className = cls || "";
    $("chips").textContent = chips; $("mult").textContent = mult;
    $("handTotal").textContent = total; $("handExtra").innerHTML = extra || "";
  }
  function preview() {
    if (!pending.length) { setHand(T(swapMode ? "Chọn chữ muốn đổi" : "Đặt chữ lên bàn"), 0, 0, 0, ""); markBad([]); updateActions(); return; }
    const an = R.analyze(G, pending);
    if (!an.words.length) { setHand(an.error || "…", 0, 0, 0, "", "bad"); markBad(pending); updateActions(); return; }
    const m = an.main, extra = [];
    if (m.lenBonus) extra.push(T("từ dài +{0} nhân", m.lenBonus));
    if (an.words.length > 1) extra.push(T("+{0} từ phụ: {1}", an.words.length - 1, an.words.slice(1).map(w => w.text).join(", ")));
    if (an.bingo) extra.push(T("+{0} dùng hết chữ", an.bingo));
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
    if ($("lpCancel")) closeModal(); // hết lượt khi đang chọn chữ cho quân trắng
    pending = []; sel = null; swapMode = false; swapSel.clear(); cursor = null; passArm = 0;
    $("handBox").classList.remove("fire");
    const p = cur();
    revealed = !!ON || !(isHuman(p) && G.cfg.hide && humans() >= 2);
    $("coverText").innerHTML = `${p.av} ${esc(ten(p))}<br><small>${T("chạm để xem chữ")}</small>`;
    $("rackCover").style.setProperty("--pc", p.color);
    drawTiles(); drawRack(); drawSide(); preview();
    if (revealed && (!ON || resume)) dealAnim();
    if (!resume && (!ON || cuaToi(p))) FX.sfx("turn");
    stopTimer();
    if (ON) ON.tuLuc = Date.now();
    if (!isHuman(p)) { if (!ON || ON.role === "chu") runBot(); }
    else if (revealed) startTimer();
    if (ON) xuLyHang();
  }
  function startTimer() {
    stopTimer();
    if (!G.cfg.timer) { $("timerBar").classList.remove("on"); return; }
    timeLeft = G.cfg.timer; $("timerBar").classList.add("on");
    // Nhiều máy: chủ phòng tính giờ cho mọi người (cộng 2 giây bù đường truyền), máy khách chỉ hiện thanh giờ.
    const tre = ON && ON.role === "chu" && !cuaToi(cur()) ? -2 : 0;
    const bar = $("timerBar").firstElementChild;
    bar.style.width = "100%";
    timerId = setInterval(() => {
      if (busy || (!ON && !$("modal").classList.contains("hide"))) return;
      timeLeft -= 0.25;
      bar.style.width = Math.max(0, timeLeft / G.cfg.timer * 100) + "%";
      bar.style.background = timeLeft < 10 ? "#ff5a4e" : "#fff";
      if (timeLeft <= tre) {
        stopTimer();
        if (ON && ON.role === "khach") return;
        toast(T("Hết giờ! Mất lượt")); FX.sfx("err"); boLuot(true);
      }
    }, 250);
  }
  function stopTimer() { clearInterval(timerId); timerId = null; }

  const chep = st => JSON.parse(JSON.stringify(st));
  async function doPlay() {
    if (!G || busy || swapMode) return;
    if (!pending.length) { toast(T("Đặt chữ lên bàn trước đã nhé")); FX.sfx("err"); return; }
    const an = R.analyze(G, pending);
    if (!an.ok) { toast(an.error || T("Nước đi chưa hợp lệ")); FX.sfx("err"); FX.shake(4); if (cuaToi(cur())) maiCa("sai", ""); return; }
    if (ON && ON.role === "khach") return guiNuoc({ k: "play", tiles: pending.map(x => ({ id: x.id, r: x.r, c: x.c, ch: x.ch, blank: !!x.blank })) });
    return danh(pending.slice());
  }
  // Đánh một nước đã kiểm là hợp lệ (người, máy, hoặc khách gửi tới).
  function danh(placed) {
    const sau = chep(G);
    R.commitPlay(sau, placed, R.analyze(G, placed));
    phat("play", placed, sau);
    return dienNuoc(placed, sau);
  }
  // Hoạt ảnh một nước đi trên bàn hiện tại rồi chuyển sang trạng thái `sau`.
  async function dienNuoc(placed, sau) {
    const v = van, i = G.turn, cuaMinh = cuaToi(cur());
    busy = true; stopTimer(); updateActionsBusy();
    pending = placed; drawTiles(); drawRack();
    const an = R.analyze(G, placed);
    // Hiệu ứng lỗi thì bỏ qua, không được làm kẹt lượt chơi.
    try { if (ON && !cuaMinh) await sleep(250); if (v === van && an.ok) await scoreAnim(an); } catch (e) { console.error(e); }
    if (v !== van) return;
    G = sau; pending = [];
    save();
    try { await mungTu(an, G.players[i]); } catch (e) { console.error(e); }
    if (v !== van) return;
    await sleep(P.fast ? 850 : 1700);
    if (v !== van) return;
    busy = false;
    if (G.over) return results();
    beginTurn();
  }
  async function mungTu(an, p) {
    drawTiles(); $("board").style.setProperty("--pc", p.color);
    // Trong lúc ăn mừng vẫn hiện người vừa chơi; giá chữ mới bốc thêm (che lại nếu đang chơi chuyền máy).
    if (!ON && isHuman(p) && G.cfg.hide && humans() >= 2) revealed = false;
    drawRack(p); if (revealed && cuaToi(p)) dealAnim();
    drawSide(p); updateActionsBusy();
    celebrate(an, p);
    if (cuaToi(p)) { const w = an.main.text.toLowerCase(); maiCa("dung", window.VOCAB[w] ? w : ""); }
    addLog(G.history[G.history.length - 1]);
    await countScore(G.players.indexOf(p), p);
  }
  // Sau khi bỏ lượt hoặc đổi chữ: G đã ở trạng thái mới.
  function xongPhu(gio) {
    const h = G.history[G.history.length - 1], p = G.players[h.p];
    busy = false; pending = [];
    addLog(h);
    if (!gio) toast(h.type === "pass" ? T("{0} bỏ lượt", ten(p)) : T("{0} đổi {1} chữ", ten(p), h.n), true, 1400);
    save();
    if (G.over) return results();
    beginTurn();
  }
  function doPass() {
    if (!canAct()) return;
    if (passArm < Date.now()) { passArm = Date.now() + 2500; updateActions(); setTimeout(updateActions, 2600); return; }
    passArm = 0;
    if (ON && ON.role === "khach") return guiNuoc({ k: "pass" });
    boLuot();
  }
  function boLuot(gio) { pending = []; R.pass(G); phat("pass", null, G, gio); xongPhu(gio); }
  function doiChu(ids) {
    if (!R.canSwap(G, ids)) return false;
    FX.sfx("swap");
    R.swap(G, ids); swapMode = false; swapSel.clear();
    phat("swap", null, G); xongPhu();
    return true;
  }
  function doSwap() {
    if (!canAct()) return;
    if (!swapMode) {
      if (G.bag.length === 0) { toast(T("Túi đã hết chữ, không đổi được")); return; }
      pending = []; sel = null; cursor = null; swapMode = true; swapSel.clear();
      toast(T("Chạm vào chữ muốn đổi, rồi bấm ĐỔI"), true);
      drawTiles(); drawRack(); preview(); return;
    }
    if (!swapSel.size) return;
    if (swapSel.size > G.bag.length) { toast(T("Túi chỉ còn {0} chữ", G.bag.length)); return; }
    if (ON && ON.role === "khach") return guiNuoc({ k: "swap", ids: [...swapSel] });
    doiChu([...swapSel]);
  }

  // Máy chơi.
  async function runBot() {
    busy = true; updateActions();
    const p = cur(), v = van;
    $("turnSub").textContent = T("Đang nghĩ…");
    await sleep(P.fast ? 350 : 750);
    if (v !== van) return;
    let mv = null;
    // Người rớt mạng: máy vừa đánh hộ.
    try { mv = window.AI.choose(G, isHuman(p) ? Object.assign({}, p, { type: "bot2" }) : p); } catch (e) { console.error(e); }
    if (mv) {
      $("turnSub").textContent = T("Đặt chữ…");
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
      return danh(pending.slice());
    }
    if (doiChu(window.AI.swapChoice(p).slice(0, G.bag.length))) return;
    boLuot();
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
        FX.pop(px, py - 20, T("+{0} từ dài", w.lenBonus), "mul"); FX.sfx("mult", mult);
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
      FX.pop(bx, by, T("+{0} DÙNG HẾT CHỮ!", an.bingo), "gold"); FX.sfx("cheer", 3); FX.confetti(bx, by, 80);
      $("handTotal").textContent = total;
      await sleep(600 * f);
    }
    const m = an.main;
    setHand(m.text, m.chips, m.mult, an.total, an.words.length > 1 ? T("{0} từ", an.words.length) : "", "good");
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
    const m = an.main, v = TRA.tra(m.text);
    const ban = $("banner");
    ban.style.setProperty("--pc", p.color);
    ban.querySelector(".ban-tag").textContent = T(TIERS[tier][1]);
    ban.querySelector(".ban-word").textContent = m.text;
    ban.querySelector(".ban-mean").textContent = v ? nghiaCua(v) : "";
    ban.querySelector(".ban-score").innerHTML = `<b>${m.chips}</b> × <u>${m.mult}</u> = ${m.score}` + (an.total !== m.score ? " · " + T("cả lượt {0}", an.total) : "");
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
  const nghiaCua = v => (v.icon ? v.icon + " " : "") + v.vi;
  function addLog(h) {
    const p = G.players[h.p], d = document.createElement("div");
    d.style.setProperty("--pc", p.color);
    if (h.type === "play") {
      const main = h.words[0].text;
      d.className = "lg";
      d.innerHTML = `<div class="w">${main}<em>+${h.score}</em></div><div class="m">${p.av} ${esc(ten(p))}<span class="ng"></span></div>`;
      const ghi = () => {
        const v = TRA.tra(main);
        d.querySelector(".ng").textContent = (v ? " · " + nghiaCua(v) : "") + (h.words.length > 1 ? " · +" + h.words.slice(1).map(w => w.text).join(", ") : "");
      };
      ghi(); if (!TRA.xong()) TRA.khiXong(ghi);
      d.onclick = () => { FX.say(main); const v = TRA.tra(main); if (v) toast(main + " = " + v.vi, true, 2400); };
    } else {
      d.className = "lg minor";
      d.innerHTML = `<div class="m">${p.av} ${esc(ten(p))} ${h.type === "pass" ? T("bỏ lượt") : T("đổi {0} chữ", +h.n)}</div>`;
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
        if (!canAct()) return;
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
    let html = `<h2>${T("Quân ★ thay chữ nào?")}</h2><div class="letters">`;
    for (let i = 0; i < 26; i++) { const ch = String.fromCharCode(65 + i); html += `<button data-ch="${ch}">${ch}</button>`; }
    html += `</div><div class="mbtns"><button class="b grey" id="lpCancel">${T("Thôi")}</button></div>`;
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
  function canAct() { return G && !G.over && !busy && cuaToi(cur()) && revealed && $("modal").classList.contains("hide"); }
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
      else { const bl = rack.find(x => x.ch === "?"); if (bl) placeAtCursor(bl, ch); else { FX.sfx("err"); toast(T("Không có chữ {0} trong giá", ch)); } }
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
    $("handName").textContent = T("Đang tìm từ…"); $("handName").className = "";
    await sleep(60);
    if (v !== van) return;
    let h = null;
    try { h = window.AI.hint(G, p); } catch (e) { console.error(e); }
    if (!h) { busy = false; toast(T("Không tìm được từ nào. Thử đổi chữ nhé!")); preview(); drawSide(); if (ON) xuLyHang(); return; }
    if (p.hints > 0) p.hints--;
    if (ON && ON.role === "khach") ON.link.send({ t: "nuoc", k: "hint", m: G.moves });
    pending = []; swapMode = false; cursor = null;
    for (const t of h.tiles) {
      pending.push(t); drawTiles(); drawRack(); FX.sfx("place");
      await sleep(140);
      if (v !== van) return;
    }
    busy = false;
    preview(); drawSide();
    toast(T("Gợi ý: {0} ({1} điểm) — bấm CHƠI TỪ để đánh", h.word, h.score), true, 3000);
    save();
    if (ON) xuLyHang();
  }

  // ---------- Kết quả ----------
  function results() {
    stopTimer();
    pending = []; drawTiles(); drawSide(); updateActionsBusy();
    $("turnSub").textContent = T("Ván đã kết thúc");
    const order = G.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score);
    const top = order[0].p.score;
    if (humans()) maiCa(cuaToi(order[0].p) ? "thang" : "thua");
    const adj = G.result ? G.result.adj : [];
    let html = `<h2>${order[0].p.av} ${esc(T("{0} THẮNG!", ten(order[0].p)).replace(/^You WINS/, "You WIN"))}</h2><div class="res-list">`;
    order.forEach(({ p, i }, k) => {
      const a = adj[i] || 0;
      html += `<div class="res ${p.score === top ? "win" : ""}" style="--pc:${p.color}"><div class="rk">${k + 1}</div><div class="av">${p.av}</div>
        <div><div class="nm">${esc(ten(p))}</div><div class="sub">${T("{0} từ", p.words.length)}${p.best ? " · " + T("hay nhất: {0} ({1})", p.best.word, p.best.score) : ""}${a > 0 ? " · " + T("+{0} nhờ đặt hết chữ", a) : a < 0 ? " · " + T("{0} vì còn chữ trong giá", a) : ""}</div></div>
        <div class="sc">${p.score}</div></div>`;
    });
    html += `</div>`;
    const tu = [...new Set(G.history.flatMap(h => h.type === "play" ? h.words.map(w => w.text) : []))];
    if (tu.length) html += `<div class="ptitle green small">${T("NGHĨA CÁC TỪ TRONG VÁN")}</div><div class="ghi-nguon">${T("Chạm vào từ để nghe đọc")}</div><div class="nghia" id="rNghia">${T("Đang mở từ điển…")}</div><div class="ghi-nguon">${T("Từ điển Anh–Việt: Skypedia, dựa trên MinhQND Dictionary (CC BY-SA 4.0)")}</div>`;
    const khach = ON && ON.role === "khach";
    html += `<div class="mbtns">` + (khach ? `<div>${T("Chờ chủ phòng mở ván mới…")}</div>` : `<button class="b blue" id="rAgain">${T("CHƠI LẠI")}</button><button class="b orange" id="rSetup">${T("ĐỔI BẢN ĐỒ")}</button>`)
      + `<button class="b grey" id="rHome">${T(ON ? "RỜI PHÒNG" : "MÀN CHÍNH")}</button></div>`;
    save();
    modal(html);
    TRA.khiXong(() => { const el = $("rNghia"); if (el) bangNghia(el, tu); });
    if (!khach) {
      $("rAgain").onclick = () => { closeModal(); if (ON) moVanPhong(); else newGameFromPrefsSame(); };
      $("rSetup").onclick = () => { closeModal(); if (ON) vePhongCho(); else setupScreen(); };
    }
    $("rHome").onclick = () => { closeModal(); if (ON) roiPhong(); else titleScreen(); };
    FX.sfx("win"); FX.rain(220); FX.excite(3);
    setTimeout(() => FX.say("Congratulations"), 600);
  }
  // Bảng nghĩa tiếng Việt của mọi từ đã chơi.
  function bangNghia(el, tu) {
    el.innerHTML = "";
    tu.forEach(w => {
      const v = TRA.tra(w), b = document.createElement("button");
      if (!v) b.className = "thieu";
      b.innerHTML = `<b>${w}</b>${esc(v ? nghiaCua(v) : T("chưa có nghĩa trong từ điển"))}${v && v.goc ? `<small>${esc(T("từ gốc: {0}", v.goc.toUpperCase()) + (v.truoc ? " · " + v.truoc : ""))}</small>` : ""}`;
      b.onclick = () => FX.say(w);
      el.appendChild(b);
    });
  }
  function newGameFromPrefsSame() {
    const seats = G.players.map(p => ({ name: p.name, type: p.type, av: p.av, color: p.color }));
    const st = R.newGame(Object.assign({}, G.cfg), seats);
    startGame(st);
  }

  // ---------- Hộp thoại tùy chọn, luật chơi ----------
  function rulesHTML() {
    if (P.en) return `<h2>HOW TO PLAY</h2><div class="rules">
      <p>🎯 Each player has <b>7 letter tiles</b>. On your turn, build an <b>English word</b> in one row or column that joins the letters on the board.</p>
      <p>★ The first word must cross the <span class="k" style="background:#e2a221">★</span> square. Every new word, cross words too, must be in the dictionary.</p>
      <p>🔵 <b>Chips</b> = the sum of your tile values. <span class="k" style="background:#4aa6f0">×2 LTR</span> <span class="k" style="background:#2164c9">×3 LTR</span> squares multiply the tile on them.</p>
      <p>🔴 <b>Mult</b>: <span class="k" style="background:#ef6f86">×2 WORD</span> <span class="k" style="background:#d1303a">×3 WORD</span> squares multiply the whole word. With “long word bonus” on, 5 letters give +1 mult, 6 letters +2…</p>
      <p>💥 Word score = <b style="color:#7cc4ff">chips</b> × <b style="color:#ff8d84">mult</b>. Use all 7 tiles in one turn: <b>+50</b>.</p>
      <p>★ A blank tile can be any letter and scores nothing.</p>
      <p>🔁 You can <b>swap</b> tiles (this uses your turn) or <b>pass</b>. The game ends when the bag is empty and someone uses their last tile, or when nobody scores for 2 rounds. Tiles left in your rack cost points.</p>
      <p>📖 At the end you see the Vietnamese meaning of every word played.</p>
      <p>⌨️ On a computer: click an empty square and type; click again to change direction; Enter = play, Backspace = take back, Space = shuffle.</p>
    </div><div class="mbtns"><button class="b blue" id="mClose">GOT IT</button></div>`;
    return `<h2>LUẬT CHƠI</h2><div class="rules">
      <p>🎯 Mỗi người có <b>7 quân chữ</b>. Đến lượt, đặt chữ thành <b>từ tiếng Anh</b> trên một hàng ngang hoặc dọc, nối với chữ đã có trên bàn.</p>
      <p>★ Từ đầu tiên phải đi qua ô <span class="k" style="background:#e2a221">★</span>. Mọi từ mới tạo ra (kể cả từ phụ cắt ngang) đều phải có trong từ điển.</p>
      <p>🔵 <b>Điểm chữ</b> = tổng điểm các quân. Ô <span class="k" style="background:#4aa6f0">×2 CHỮ</span> <span class="k" style="background:#2164c9">×3 CHỮ</span> nhân điểm quân đặt lên.</p>
      <p>🔴 <b>Hệ số nhân</b>: ô <span class="k" style="background:#ef6f86">×2 TỪ</span> <span class="k" style="background:#d1303a">×3 TỪ</span> nhân cả từ. Bật “thưởng từ dài” thì từ 5 chữ +1 nhân, 6 chữ +2…</p>
      <p>💥 Điểm từ = <b style="color:#7cc4ff">điểm chữ</b> × <b style="color:#ff8d84">hệ số nhân</b>. Dùng hết 7 quân trong một lượt: <b>+50</b>.</p>
      <p>★ Quân trắng thay được mọi chữ, không có điểm.</p>
      <p>🔁 Có thể <b>đổi chữ</b> (mất lượt) hoặc <b>bỏ lượt</b>. Ván kết thúc khi túi hết chữ và có người đặt hết quân, hoặc cả bàn bỏ lượt 2 vòng liền. Chữ còn lại trong giá bị trừ điểm.</p>
      <p>📖 Cuối ván có bảng nghĩa tiếng Việt của mọi từ đã chơi.</p>
      <p>⌨️ Trên máy tính: bấm một ô trống rồi gõ chữ; bấm lại ô để đổi hướng; Enter = chơi, Backspace = nhấc chữ, Space = trộn.</p>
    </div><div class="mbtns"><button class="b blue" id="mClose">ĐÃ HIỂU</button></div>`;
  }
  function showRules(back) { modal(rulesHTML()); $("mClose").onclick = () => { closeModal(); if (back) back(); }; }
  function menu() {
    const t = (on) => T(on ? "BẬT" : "TẮT");
    modal(`<h2>${T("TÙY CHỌN")}</h2><div class="toggles">
      <button class="b ${P.sound ? "green" : "grey"}" id="mSound">${T("Âm thanh: {0}", t(P.sound))}</button>
      <button class="b ${P.music ? "green" : "grey"}" id="mMusic">${T("Nhạc nền: {0}", t(P.music))}</button>
      <button class="b ${P.speak ? "green" : "grey"}" id="mSpeak">${T("Đọc to từ: {0}", t(P.speak))}</button>
      <button class="b ${P.fast ? "green" : "grey"}" id="mFast">${T(P.fast ? "Hiệu ứng: NHANH" : "Hiệu ứng: THƯỜNG")}</button>
      <button class="b blue" id="mLang" style="grid-column:1/-1">${T("Giao diện: TIẾNG VIỆT")}</button>
    </div><div class="mbtns">
      <button class="b blue" id="mBack">${T("TIẾP TỤC CHƠI")}</button>
      <button class="b orange" id="mRules">${T("LUẬT CHƠI")}</button>
      ${ON ? `<button class="b red" id="mLeave">${T("RỜI PHÒNG")}</button>` : `<button class="b red" id="mHome">${T("VỀ MÀN CHÍNH")}</button>
      <button class="b grey" id="mQuit">${T("BỎ VÁN NÀY")}</button>`}
    </div>`);
    $("mLang").onclick = () => { doiNgonNgu(); menu(); };
    $("mSound").onclick = () => { P.sound = FX.sound = !P.sound; savePrefs(); menu(); };
    $("mMusic").onclick = () => { P.music = !P.music; FX.setMusic(P.music); savePrefs(); menu(); };
    $("mSpeak").onclick = () => { P.speak = FX.speak = !P.speak; savePrefs(); menu(); };
    $("mFast").onclick = () => { P.fast = !P.fast; savePrefs(); menu(); };
    $("mBack").onclick = closeModal;
    $("mRules").onclick = () => showRules(menu);
    if (ON) { $("mLeave").onclick = () => { closeModal(); roiPhong(); }; return; }
    $("mHome").onclick = () => { closeModal(); save(); stopTimer(); van++; G = null; titleScreen(); };
    $("mQuit").onclick = () => { try { localStorage.removeItem("wf.save"); } catch (e) { } closeModal(); stopTimer(); van++; G = null; titleScreen(); };
  }

  // ---------- Nút ----------
  $("tNew").onclick = () => { FX.sfx("click"); setupScreen(); };
  $("tCont").onclick = () => {
    FX.sfx("click");
    try { const st = JSON.parse(localStorage.getItem("wf.save")); if (st && st.board) return startGame(st); } catch (e) { }
    toast(T("Không mở được ván đã lưu")); $("tCont").classList.add("hide");
  };
  $("tRules").onclick = () => { FX.sfx("click"); showRules(); };
  $("tSound").onclick = () => { P.sound = FX.sound = !P.sound; P.music = P.sound; FX.setMusic(P.music); savePrefs(); titleScreen(); };
  $("tLang").onclick = () => { FX.sfx("click"); doiNgonNgu(); };
  $("tNet").onclick = () => { FX.sfx("click"); netScreen(); };
  $("sBack").onclick = () => { FX.sfx("click"); if (ON) roiPhong(); else titleScreen(); };
  $("sStart").onclick = () => { FX.sfx("total"); if (ON) moVanPhong(); else newGameFromPrefs(); };
  $("aPlay").onclick = doPlay;
  $("aPass").onclick = () => { if (swapMode) { swapMode = false; swapSel.clear(); drawRack(); preview(); return; } doPass(); };
  $("aSwap").onclick = doSwap;
  $("aShuffle").onclick = () => canAct() && shuffle();
  $("aRecall").onclick = () => { if (canAct()) { cursor = null; recall(); } };
  $("gHint").onclick = doHint;
  $("gMenu").onclick = () => { FX.sfx("click"); menu(); };
  $("rackCover").onclick = () => { revealed = true; FX.sfx("shuffle"); drawRack(); dealAnim(); drawSide(); startTimer(); };
  $("modal").addEventListener("pointerdown", e => { if (e.target.id === "modal" && $("lpCancel") === null && !$("rHome")) closeModal(); });

  // ---------- Chơi nhiều máy ----------
  // Chủ phòng giữ ván thật, kiểm mọi nước đi rồi phát cho các máy; mỗi khách chỉ nhận quân trong giá của mình.
  const PB = 1, MAU_TU = /^[A-Z]{2,30}$/;
  const tenSach = (n, i) => String(n || "").replace(/[<>&"\u0000-\u001f]/g, "").trim().slice(0, 12) || "Người chơi " + (i + 1);
  const avSach = a => AVATARS.includes(a) ? a : AVATARS[0];
  const nguyen = x => Number.isFinite(+x) ? Math.trunc(+x) : 0;
  const cfgPhong = () => ({ shape: P.shape, size: P.size, theme: P.theme, lenBonus: !!P.lenBonus, hints: P.hints, hide: false, timer: P.timer });
  const chon = (ds, x) => (ds.find(a => a[0] === x) || ds[0])[0];
  function cfgSach(c) {
    c = c || {};
    return { shape: (B.SHAPES.find(s => s.id === c.shape) || B.SHAPES[0]).id, size: (B.SIZES.find(s => s.id === c.size) || B.SIZES[3]).id, theme: themeOf(c.theme).id,
      lenBonus: !!c.lenBonus, hints: chon(HINTS, c.hints), hide: false, timer: chon(TIMERS, c.timer) };
  }

  let henDong = 0;
  function netScreen(loi) {
    $("nAv").textContent = avSach(P.av); $("nName").value = P.ten;
    netBao(loi || (NET.co() ? "" : T("Thiếu thư viện chơi mạng")));
    $("nHost").disabled = $("nJoin").disabled = !NET.co();
    show("scrNet");
  }
  const netBao = m => { $("nStatus").textContent = m || ""; };
  $("nAv").onclick = () => { P.av = AVATARS[(AVATARS.indexOf(P.av) + 1) % AVATARS.length]; $("nAv").textContent = P.av; FX.sfx("click"); savePrefs(); };
  $("nName").oninput = () => { P.ten = $("nName").value.trim(); savePrefs(); };
  $("nCode").oninput = () => { $("nCode").value = $("nCode").value.replace(/\D/g, ""); };
  $("nCode").addEventListener("keydown", e => { if (e.key === "Enter") $("nJoin").click(); });
  $("nBack").onclick = () => { FX.sfx("click"); NET.dong(); ON = null; titleScreen(); };
  const loiMang = () => T("Không kết nối được. Kiểm tra mạng rồi thử lại nhé.");

  function roiPhong(tin) {
    const o = ON; if (!o) return;
    if (o.role === "chu") NET.gui({ t: "dong" }); else if (o.link) o.link.send({ t: "roi" });
    clearInterval(o.canh); clearTimeout(o.hen);
    if (o.role === "khach") try { sessionStorage.removeItem("wf.phong"); localStorage.removeItem("wf.phong"); } catch (e) { }
    ON = null; van++; busy = false; stopTimer(); G = null; pending = [];
    $("noiLai").classList.add("hide");
    // Chờ tin báo rời phòng kịp gửi đi rồi mới đóng đường truyền.
    henDong = setTimeout(() => NET.dong(), 300);
    closeModal(); titleScreen();
    if (tin) toast(tin, false, 4000);
  }

  // ----- Chủ phòng -----
  $("nHost").onclick = () => {
    FX.sfx("click"); clearTimeout(henDong); netBao(T("Đang tạo phòng…")); $("nHost").disabled = $("nJoin").disabled = true;
    NET.host({
      open(code) {
        ON = { role: "chu", me: 0, code, choi: false, hang: [], ds: [{ type: "human", name: tenSach(P.ten, 0), av: avSach(P.av), on: true }, null, null, null] };
        ON.canh = setInterval(canhPhong, 1000);
        vePhongCho();
      },
      msg: chuNhan, drop: chuMat,
      err() { netScreen(loiMang()); }
    });
  };
  function vePhongCho() {
    ON.choi = false; ON.hang = []; van++; busy = false; stopTimer(); G = null;
    ON.ds = ON.ds.map(d => d && d.type === "human" && !d.on ? null : d);
    setupScreen(); baoPhong();
  }
  const dsGui = () => ON.ds.map(d => d && { type: d.type, name: d.name, av: d.av });
  function baoPhong() {
    if (!ON || ON.role !== "chu" || ON.choi) return;
    ON.ds.forEach((d, i) => { if (d && d.link) d.link.send({ t: "phong", me: i, ds: dsGui(), cfg: cfgPhong() }); });
  }
  function vePhong() {
    $("roomCode").innerHTML = `${T("Mã phòng")}<b>${ON.code}</b>`;
    const el = $("seats"); el.innerHTML = "";
    ON.ds.forEach((d, i) => {
      const row = document.createElement("div"), nguoi = d && d.type === "human";
      row.className = "seat" + (d ? "" : " off"); row.style.setProperty("--pc", COLORS[i]);
      const phu = i === ON.me ? T("bạn") : i === 0 ? T("chủ phòng") : "";
      row.innerHTML = `<div class="av">${d ? d.av : "…"}</div><div class="ten">${d ? esc(ten(d)) : T("Chờ người vào…")}${phu ? `<small>${phu}</small>` : ""}</div>`;
      if (ON.role === "chu" && i > 0) {
        if (nguoi) {
          const b = document.createElement("button"); b.className = "b sm grey"; b.textContent = T("Mời ra");
          b.onclick = () => { const l = d.link; ON.ds[i] = null; if (l) { l.send({ t: "khong", ly: "moira" }); setTimeout(() => NET.bo(l), 300); } doiPhong(); };
          row.appendChild(b);
        } else {
          const ds = [["", "Chờ người"], ["bot1", "Máy dễ"], ["bot2", "Máy vừa"], ["bot3", "Máy khó"]];
          row.appendChild(miniStep(ds, d ? ds.findIndex(x => x[0] === d.type) : 0, (idx, x) => {
            const ni = (idx + x + 4) % 4, ty = ds[ni][0];
            ON.ds[i] = ty ? { type: ty, name: BOT_NAMES[ty], av: { bot1: "🐢", bot2: "🦉", bot3: "🦊" }[ty], on: true } : null;
            doiPhong(); return ni;
          }));
        }
      }
      el.appendChild(row);
    });
    $("sStart").disabled = ON.ds.filter(Boolean).length < 2;
    $("sWait").textContent = T("Chờ chủ phòng bắt đầu…");
  }
  function doiPhong() { vePhong(); drawPreview(); baoPhong(); }

  function moVanPhong() {
    // Dồn ghế trống; ai mất mạng từ ván trước thì bỏ ra.
    const ds = ON.ds.filter(d => d && (d.type !== "human" || d.on));
    if (ds.length < 2) { toast(T("Cần ít nhất 2 người chơi")); if (!onScr("scrSetup")) vePhongCho(); return; }
    ON.ds = ds.concat(Array(4 - ds.length).fill(null)); ON.me = 0; ON.hang = []; ON.choi = true; ON.vang = ds.map(() => false);
    const st = R.newGame(cfgPhong(), ds.map((d, i) => ({ name: d.name, type: d.type, av: d.av, color: COLORS[i] })));
    ON.st = st;
    ds.forEach((d, i) => { if (d.link) d.link.send({ t: "van", st: banNhin(st, i), vang: ON.vang }); });
    startGame(st);
  }
  // Ván như ghế i được thấy: không có chữ trong túi và giá của người khác.
  function banNhin(st, i) {
    return { me: i, cfg: st.cfg, turn: st.turn, round: st.round, moves: st.moves, scoreless: st.scoreless, startTurn: st.startTurn, bag: st.bag.length,
      over: st.over, result: st.result || null, lastMove: st.lastMove, history: st.history,
      grid: st.grid.flatMap((row, r) => row.flatMap((x, c) => x ? [[r, c, x.ch, x.blank ? 1 : 0, x.owner, x.move]] : [])),
      players: st.players.map((p, k) => ({ name: p.name, type: p.type, av: p.av, score: p.score, hints: p.hints, words: p.words, best: p.best, n: p.rack.length, rack: k === i ? p.rack : null })) };
  }
  // Báo một nước vừa xong cho mọi khách; `sau` là ván sau nước đó.
  function phat(k, placed, sau, gio) {
    if (!ON || ON.role !== "chu") return;
    ON.st = sau;
    ON.ds.forEach((d, i) => { if (d && d.link) d.link.send({ t: "nuoc", k, placed, gio: !!gio, st: banNhin(sau, i) }); });
  }
  function baoVang() {
    ON.vang = ON.ds.filter(Boolean).map(d => d.type === "human" && !d.on);
    ON.ds.forEach(d => { if (d && d.link) d.link.send({ t: "vang", ds: ON.vang }); });
    if (G && !busy) drawSide();
  }
  function chuNhan(m, l) {
    if (!ON || ON.role !== "chu") return;
    const i = ON.ds.findIndex(d => d && d.link === l);
    if (m.t === "chao") { if (i < 0) chuChao(m, l); return; }
    if (i < 0) return;
    if (m.t === "roi") { ON.ds[i].roi = true; NET.bo(l); chuMat(l); return; }
    if (m.t === "nuoc") { if (ON.hang.length < 20) ON.hang.push({ i, m }); xuLyHang(); }
    if (m.t === "xin" && ON.choi) l.send({ t: "dongbo", st: banNhin(ON.st, i), vang: ON.vang });
  }
  function chuChao(m, l) {
    const tuChoi = ly => { l.send({ t: "khong", ly }); setTimeout(() => NET.bo(l), 500); };
    if (m.v !== PB) return tuChoi("phienban");
    let i = typeof m.the === "string" && m.the ? ON.ds.findIndex(d => d && d.the === m.the) : -1;
    // Thẻ nhớ trong localStorage có thể là của tab khác đang chơi: chỉ nhận lại ghế khi ghế đó đã vắng.
    if (i >= 0 && ON.ds[i].on && !m.chac && Date.now() - ON.ds[i].link.last < 6000) i = -1;
    if (i >= 0) {
      const d = ON.ds[i], cu = d.link, vang = !d.on;
      d.link = l; d.on = true; d.roi = false;
      if (cu && cu !== l) NET.bo(cu);
      l.send({ t: "nhan", the: d.the });
      if (ON.choi) { l.send({ t: "van", st: banNhin(ON.st, i), vang: ON.vang }); if (vang) toast(T("{0} đã nối lại", ten(d)), true); baoVang(); } else doiPhong();
      return;
    }
    if (ON.choi) return tuChoi("dangchoi");
    i = ON.ds.findIndex(d => !d);
    if (i < 0) return tuChoi("day");
    const the = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join("");
    ON.ds[i] = { type: "human", name: tenSach(m.name, i), av: avSach(m.av), on: true, link: l, the };
    l.send({ t: "nhan", the });
    FX.sfx("coin"); toast(T("{0} vào phòng", ten(ON.ds[i])), true);
    doiPhong();
  }
  function chuMat(l) {
    if (!ON || ON.role !== "chu") return;
    const i = ON.ds.findIndex(d => d && d.link === l); if (i < 0) return;
    const d = ON.ds[i]; d.link = null; d.on = false; d.matLuc = Date.now();
    toast(T(d.roi || !ON.choi ? "{0} rời phòng" : "{0} mất kết nối", ten(d)));
    if (!ON.choi) { ON.ds[i] = null; doiPhong(); } else baoVang();
  }
  // Mỗi giây: đến lượt người đã vắng thì chờ 25 giây (rời hẳn thì không chờ) rồi máy đánh hộ.
  function canhPhong() {
    if (!ON || !ON.choi || !G || G.over || busy) return;
    const d = ON.ds[G.turn]; if (!d || d.type !== "human" || d.on) return;
    if (d.roi || Date.now() - Math.max(d.matLuc, ON.tuLuc || 0) > 25000) { stopTimer(); runBot(); }
  }
  // Khách gửi nước đi: kiểm lại từ đầu, không tin dữ liệu gửi tới.
  function chuNuoc(i, m) {
    const lech = () => { const d = ON.ds[i]; if (d && d.link) d.link.send({ t: "dongbo", st: banNhin(G, i), vang: ON.vang, lech: 1 }); };
    if (G.turn !== i || m.m !== G.moves) { if (m.k !== "hint") lech(); return; }
    const p = G.players[i];
    if (m.k === "hint") { if (p.hints > 0) p.hints--; return; }
    if (m.k === "pass") { boLuot(); return; }
    if (m.k === "swap") { if (!Array.isArray(m.ids) || m.ids.length > R.RACK || !doiChu(m.ids.map(nguyen))) lech(); return; }
    if (m.k === "play" && Array.isArray(m.tiles) && m.tiles.length <= R.RACK) {
      const dung = new Set(), o = new Set(), placed = [];
      for (const x of m.tiles) {
        const t = x && p.rack.find(q => q.id === x.id), ch = x && String(x.ch), r = x && nguyen(x.r), c = x && nguyen(x.c);
        if (!t || dung.has(t.id) || o.has(r + "," + c) || !/^[A-Z]$/.test(ch) || (t.ch !== "?" && t.ch !== ch)) { lech(); return; }
        dung.add(t.id); o.add(r + "," + c); placed.push({ r, c, ch, blank: t.ch === "?", id: t.id });
      }
      if (R.analyze(G, placed).ok) { danh(placed); return; }
    }
    lech();
  }

  // ----- Khách -----
  const theCu = code => {
    for (const [kho, chac] of [[() => sessionStorage, true], [() => localStorage, false]])
      try { const x = JSON.parse(kho().getItem("wf.phong")); if (x && x.code === code) return { the: x.the, chac }; } catch (e) { }
    return { the: "", chac: false };
  };
  $("nJoin").onclick = () => {
    const code = $("nCode").value;
    if (!/^\d{6}$/.test(code)) { netBao(T("Mã phòng gồm 6 chữ số")); FX.sfx("err"); return; }
    FX.sfx("click"); clearTimeout(henDong); netBao(T("Đang vào phòng {0}…", code)); $("nHost").disabled = $("nJoin").disabled = true;
    ON = { role: "khach", me: -1, code, choi: false, hang: [], ds: [], vang: [] };
    noi(ON);
  };
  function noi(o) {
    const t = theCu(o.code);
    NET.join(o.code, {
      open(l) { o.link = l; l.send({ t: "chao", v: PB, name: P.ten, av: P.av, the: o.the || t.the, chac: !!o.the || t.chac }); },
      msg(m) { if (ON === o) khachNhan(m); },
      drop() { if (ON === o) mat(o); },
      err(loai) {
        if (ON !== o) return;
        if (o.the) { mat(o); return; }
        ON = null;
        netScreen(loai === "peer-unavailable" ? T("Không thấy phòng {0}. Kiểm tra lại mã nhé.", o.code) : loiMang());
      }
    });
  }
  // Mất đường truyền: thử nối lại tối đa 2 phút, ghế vẫn được giữ.
  function mat(o) {
    if (!o.the) { NET.dong(); ON = null; netScreen(loiMang()); return; }
    o.tu = o.tu || Date.now();
    if (Date.now() - o.tu > 120000) { roiPhong(T("Không nối lại được với phòng")); return; }
    $("noiLai").textContent = T("Mất kết nối, đang nối lại…"); $("noiLai").classList.remove("hide");
    clearTimeout(o.hen); o.hen = setTimeout(() => { if (ON === o) noi(o); }, 2500);
  }
  // Nhận ván từ chủ phòng: dựng lại từng trường, chỉ giữ giá trị hợp lệ.
  function docVan(x) {
    const cfg = cfgSach(x.cfg), ban = G && G.board.shape === cfg.shape && G.board.size === cfg.size ? G.board : B.build(cfg.shape, cfg.size);
    const grid = Array.from({ length: ban.H }, () => Array(ban.W).fill(null)), np = Math.min(4, x.players.length);
    const ghe = v => Math.max(0, Math.min(np - 1, nguyen(v))), tuSach = w => MAU_TU.test(w);
    (x.grid || []).forEach(([r, c, ch, bl, ow, mv]) => {
      r = nguyen(r); c = nguyen(c);
      if (ban.mask[r] && ban.mask[r][c] && /^[A-Z]$/.test(ch)) grid[r][c] = { ch, blank: !!bl, owner: ghe(ow), move: nguyen(mv) };
    });
    const players = x.players.slice(0, np).map((p, i) => ({
      name: tenSach(p.name, i), type: BOT_NAMES[p.type] ? p.type : "human", av: avSach(p.av), color: COLORS[i], score: nguyen(p.score), hints: nguyen(p.hints),
      words: (p.words || []).filter(tuSach), best: p.best && tuSach(p.best.word) ? { word: p.best.word, score: nguyen(p.best.score) } : null,
      rack: Array.isArray(p.rack) ? p.rack.slice(0, R.RACK).filter(t => t && /^[A-Z?]$/.test(t.ch)).map(t => ({ id: nguyen(t.id), ch: t.ch }))
        : Array.from({ length: Math.max(0, Math.min(R.RACK, nguyen(p.n))) }, () => ({ id: -1, ch: "?" }))
    }));
    // Giữ thứ tự chữ người chơi đã tự xếp trong giá.
    const me = ghe(x.me), truoc = G && G.players[me] ? G.players[me].rack.map(t => t.id) : [], vt = t => { const k = truoc.indexOf(t.id); return k < 0 ? 99 : k; };
    players[me].rack.sort((a, b) => vt(a) - vt(b));
    const history = (x.history || []).filter(h => h && ["play", "pass", "swap"].includes(h.type)).map(h => ({ p: ghe(h.p), type: h.type, score: nguyen(h.score), n: nguyen(h.n), bingo: nguyen(h.bingo),
      words: (h.words || []).filter(w => tuSach(w.text)).map(w => ({ text: w.text, score: nguyen(w.score) })) })).filter(h => h.type !== "play" || h.words.length);
    return { me, st: { v: 1, cfg, board: ban, grid, bag: Array(Math.max(0, Math.min(250, nguyen(x.bag)))).fill("?"), players, turn: ghe(x.turn), round: nguyen(x.round), moves: nguyen(x.moves),
      scoreless: nguyen(x.scoreless), startTurn: ghe(x.startTurn), history, over: !!x.over,
      result: x.result ? { outIdx: nguyen(x.result.outIdx), adj: players.map((_, i) => nguyen((x.result.adj || [])[i])) } : undefined,
      lastMove: (x.lastMove || []).map(a => [nguyen(a[0]), nguyen(a[1])]) } };
  }
  const vangSach = v => (Array.isArray(v) ? v : []).slice(0, 4).map(Boolean);
  function khachNhan(m) {
    const LY = { day: "Phòng đã đủ người", dangchoi: "Phòng đang chơi dở, chờ ván sau nhé", phienban: "Hai máy khác phiên bản, hãy cập nhật game", moira: "Chủ phòng đã mời bạn ra" };
    if (m.t === "khong") {
      const tin = T(LY[m.ly] || LY.day);
      if (ON.the) { roiPhong(tin); return; }
      NET.dong(); ON = null; netScreen(tin); return;
    }
    if (m.t === "dong") { roiPhong(T("Chủ phòng đã đóng phòng")); return; }
    if (m.t === "nhan") {
      ON.the = String(m.the); ON.tu = 0; $("noiLai").classList.add("hide");
      const x = JSON.stringify({ code: ON.code, the: ON.the });
      try { sessionStorage.setItem("wf.phong", x); localStorage.setItem("wf.phong", x); } catch (e) { }
      return;
    }
    if (!ON.the) return;
    if (m.t === "phong") {
      if (G) { van++; busy = false; stopTimer(); G = null; }
      ON.choi = false; ON.cho = false; ON.hang = []; ON.cfg = cfgSach(m.cfg); ON.me = nguyen(m.me);
      ON.ds = Array.from({ length: 4 }, (_, i) => { const d = (m.ds || [])[i]; return d ? { type: BOT_NAMES[d.type] ? d.type : "human", name: tenSach(d.name, i), av: avSach(d.av) } : null; });
      if (!onScr("scrSetup")) { closeModal(); FX.sfx("total"); }
      setupScreen(); return;
    }
    if (m.t === "vang") { ON.vang = vangSach(m.ds); if (G && !busy) drawSide(); return; }
    if (m.t === "van" || m.t === "dongbo") {
      const x = docVan(m.st); ON.me = x.me; ON.vang = vangSach(m.vang); ON.hang = []; ON.choi = true; ON.cho = false;
      closeModal();
      if (m.lech) toast(T("Nước đi không khớp, đã cập nhật lại bàn"));
      startGame(x.st); return;
    }
    if (m.t === "nuoc") { ON.hang.push(m); xuLyHang(); }
  }
  function guiNuoc(m) {
    const o = ON, luot = G.moves;
    busy = true; o.cho = true; stopTimer(); updateActions(); $("turnSub").textContent = T("Đang gửi…");
    o.link.send(Object.assign({ t: "nuoc", m: luot }, m));
    // Lâu không thấy chủ phòng trả lời: xin lại ván hiện tại.
    setTimeout(() => { if (ON === o && o.cho && G && G.moves === luot) o.link.send({ t: "xin" }); }, 6000);
  }
  function khachNuoc(m) {
    const x = docVan(m.st);
    if (x.st.moves <= G.moves) return;
    ON.cho = false; busy = false; ON.me = x.me;
    if (x.st.moves === G.moves + 1 && m.k === "play" && Array.isArray(m.placed)) {
      const placed = m.placed.slice(0, R.RACK).map(t => ({ r: nguyen(t.r), c: nguyen(t.c), ch: /^[A-Z]$/.test(t.ch) ? t.ch : "A", blank: !!t.blank, id: nguyen(t.id) }));
      if (placed.every(t => G.board.mask[t.r] && G.board.mask[t.r][t.c])) { dienNuoc(placed, x.st); return; }
    }
    if (x.st.moves !== G.moves + 1 || m.k === "play") { startGame(x.st); return; }
    if (m.k === "swap") FX.sfx("swap");
    if (m.gio) toast(T("Hết giờ! Mất lượt"));
    G = x.st; xongPhu(m.gio);
  }
  // Xử lý lần lượt các nước đã nhận khi bàn đang rảnh (không chen vào giữa hoạt ảnh).
  function xuLyHang() {
    while (ON && G && ON.choi && !G.over && ON.hang.length && (!busy || ON.cho)) {
      const x = ON.hang.shift();
      if (ON.role === "chu") chuNuoc(x.i, x.m); else khachNuoc(x);
    }
  }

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
    if (onScr("scrSetup")) { if (ON) roiPhong(); else titleScreen(); return true; }
    if (onScr("scrNet")) { $("nBack").click(); return true; }
    return false; // màn chính: thoát app
  };
  window.__pause = function () {
    if (!G || G.over || ON || !onScr("scrGame")) return;
    save();
    if (!busy && $("modal").classList.contains("hide")) menu();
  };

  // ---------- Khởi động ----------
  FX.init();
  LANG.dat(P.en);
  buildLogo();
  titleScreen();
  window.WF = { get G() { return G; }, get ON() { return ON; }, P, startGame, newGameFromPrefs, setupScreen, results };
})();
