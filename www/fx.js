// Hiệu ứng: nền xoáy màu (WebGL), vật trang trí trôi, pháo giấy, chữ bay, rung màn hình, âm thanh tự tổng hợp, nhạc nền, đọc to.
(function () {
  "use strict";
  const FX = {};

  // ---------- Nền xoáy ----------
  const bg = document.getElementById("bg");
  let gl = null, prog = null, uT, uR, uC0, uC1, uC2, uS, cols = [[0.05, 0.23, 0.18], [0.11, 0.42, 0.31], [0.04, 0.16, 0.13]], target = cols, swirl = 1, swirlTarget = 1;
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  function initGL() {
    try { gl = bg.getContext("webgl", { antialias: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
    if (!gl) { bg.style.background = "radial-gradient(circle,#1d6b4f,#0a2a22)"; return; }
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision mediump float;uniform float t;uniform vec2 res;uniform vec3 c0,c1,c2;uniform float sw;
      void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;float r=length(uv);float a=atan(uv.y,uv.x);
      a+=t*.035*sw+ (1.6+0.6*sin(t*.05))*r*sw;vec2 p=vec2(cos(a),sin(a))*r*3.2;
      for(int i=0;i<5;i++){float fi=float(i);p+=vec2(sin(p.y*1.25+t*.21+fi*1.7),cos(p.x*1.45-t*.17+fi*.9))*.42;}
      float f=sin(p.x+p.y)*.5+.5;float g=sin(p.x*.6-p.y*1.3+t*.11)*.5+.5;
      vec3 col=mix(c0,c1,smoothstep(.25,.85,f));col=mix(col,c2,smoothstep(.45,.95,g)*.75);
      float band=smoothstep(.47,.5,f)-smoothstep(.5,.53,f);col+=band*.06;
      col=floor(col*20.)/20.;col*=1.-smoothstep(.55,1.25,r)*.55;gl_FragColor=vec4(col,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uT = gl.getUniformLocation(prog, "t"); uR = gl.getUniformLocation(prog, "res"); uS = gl.getUniformLocation(prog, "sw");
    uC0 = gl.getUniformLocation(prog, "c0"); uC1 = gl.getUniformLocation(prog, "c1"); uC2 = gl.getUniformLocation(prog, "c2");
  }
  function sizeBg() {
    // Vẽ ở độ phân giải thấp rồi phóng to cho ra chất pixel.
    const k = 4;
    bg.width = Math.max(64, Math.ceil(innerWidth / k)); bg.height = Math.max(64, Math.ceil(innerHeight / k));
    if (gl) gl.viewport(0, 0, bg.width, bg.height);
  }
  const t0 = performance.now();
  function frameBg(now) {
    if (gl) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cols[i][j] += (target[i][j] - cols[i][j]) * 0.03;
      swirl += (swirlTarget - swirl) * 0.02;
      gl.uniform1f(uT, (now - t0) / 1000); gl.uniform2f(uR, bg.width, bg.height); gl.uniform1f(uS, swirl);
      gl.uniform3fv(uC0, cols[0]); gl.uniform3fv(uC1, cols[1]); gl.uniform3fv(uC2, cols[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frameBg);
  }
  FX.theme = function (th) {
    target = th.c.map(hex);
    if (!gl) bg.style.background = `radial-gradient(circle,${th.c[1]},${th.c[2]})`;
    setDeco(th.deco);
  };
  FX.excite = function (k) { swirlTarget = k; clearTimeout(FX._ex); FX._ex = setTimeout(() => swirlTarget = 1, 2200); };

  // ---------- Vật trang trí trôi trên nền ----------
  const decoEl = document.getElementById("deco");
  function setDeco(list) {
    decoEl.innerHTML = "";
    for (let i = 0; i < 14; i++) {
      const d = document.createElement("span");
      d.textContent = list[i % list.length];
      const dur = 22 + Math.random() * 26;
      d.style.cssText = `left:${Math.random() * 100}%;font-size:${18 + Math.random() * 26}px;animation-duration:${dur}s;animation-delay:${-Math.random() * dur}s;--dx:${(Math.random() * 2 - 1) * 120}px`;
      decoEl.appendChild(d);
    }
  }

  // ---------- Pháo giấy và tia sáng (canvas phủ trên cùng) ----------
  const cv = document.getElementById("fx"), cx = cv.getContext("2d");
  let parts = [], running = false;
  function sizeFx() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  function loop() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.life -= 1; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      const a = Math.min(1, p.life / 30);
      cx.save(); cx.globalAlpha = a; cx.translate(p.x, p.y); cx.rotate(p.rot);
      if (p.kind === "spark") { cx.fillStyle = p.col; cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); }
      else if (p.kind === "star") { cx.fillStyle = p.col; cx.font = `${p.s * 2}px sans-serif`; cx.textAlign = "center"; cx.fillText("✦", 0, p.s * 0.7); }
      else { cx.fillStyle = p.col; cx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9 * Math.abs(Math.cos(p.rot * 2))); }
      cx.restore();
    }
    if (parts.length) requestAnimationFrame(loop); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  const CONF = ["#ff5a4e", "#2e9cff", "#ffa52b", "#46c98a", "#ffe066", "#c77dff", "#ffffff"];
  FX.confetti = function (x, y, n, extra) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
      parts.push({ kind: Math.random() < 0.15 ? "star" : "paper", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, g: 0.22, drag: 0.985,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 4 + Math.random() * 5,
        col: (extra && Math.random() < 0.4) ? extra : CONF[(Math.random() * CONF.length) | 0], life: 90 + Math.random() * 70 });
    }
    kick();
  };
  FX.rain = function (n) {
    for (let i = 0; i < n; i++) parts.push({ kind: "paper", x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3,
      g: 0.04, drag: 0.995, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: 4 + Math.random() * 5, col: CONF[(Math.random() * CONF.length) | 0], life: 260 + Math.random() * 120 });
    kick();
  };
  FX.sparks = function (x, y, col, n) {
    for (let i = 0; i < (n || 10); i++) {
      const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 4;
      parts.push({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.05, drag: 0.94, rot: 0, vr: 0, s: 3 + Math.random() * 3, col, life: 26 + Math.random() * 18 });
    }
    kick();
  };

  // Chữ nổi lên (+3, ×2...) tại một điểm trên màn hình.
  FX.pop = function (x, y, text, cls) {
    const d = document.createElement("div");
    d.className = "pop " + (cls || "");
    d.textContent = text;
    d.style.left = x + "px"; d.style.top = y + "px";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  };
  FX.shake = function (k) {
    const app = document.getElementById("app");
    app.style.setProperty("--shk", Math.min(14, k) + "px");
    app.classList.remove("shake"); void app.offsetWidth; app.classList.add("shake");
  };

  // ---------- Âm thanh ----------
  let ac = null, master = null, musicGain = null;
  FX.sound = true; FX.music = true; FX.speak = true;
  function audio() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(f, dur, type, vol, when, slide) {
    const a = audio(); if (!a || !FX.sound) return;
    const t = a.currentTime + (when || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, when) {
    const a = audio(); if (!a || !FX.sound) return;
    const t = a.currentTime + (when || 0);
    const len = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = "bandpass"; f.frequency.value = freq || 2000; f.Q.value = 0.8; g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SFX = {
    pick: () => { noise(0.05, 0.25, 3200); tone(880, 0.05, "triangle", 0.06); },
    place: () => { noise(0.06, 0.35, 1400); tone(330, 0.07, "triangle", 0.08); },
    back: () => { noise(0.05, 0.2, 900); },
    tick: n => tone(392 * Math.pow(2, Math.min(n, 24) / 12), 0.09, "square", 0.07),
    mult: n => { tone(140 + n * 20, 0.22, "sawtooth", 0.1, 0, 70); noise(0.12, 0.3, 500); },
    total: () => { tone(523, 0.1, "square", 0.08); tone(784, 0.1, "square", 0.08, 0.07); tone(1046, 0.22, "square", 0.08, 0.14); },
    coin: () => { tone(1318, 0.07, "square", 0.06); tone(1760, 0.18, "square", 0.06, 0.06); },
    err: () => { tone(160, 0.12, "square", 0.1); tone(120, 0.2, "square", 0.1, 0.1); },
    shuffle: () => { for (let i = 0; i < 5; i++) noise(0.04, 0.18, 2500 + i * 300, i * 0.035); },
    swap: () => { noise(0.25, 0.2, 1200); tone(300, 0.2, "triangle", 0.06, 0.05, 600); },
    turn: () => { tone(660, 0.08, "triangle", 0.07); tone(990, 0.12, "triangle", 0.07, 0.08); },
    click: () => tone(600, 0.04, "square", 0.05),
    cheer: lv => {
      const base = [523, 659, 784, 1046, 1318];
      const n = 3 + Math.min(lv, 3);
      for (let i = 0; i < n; i++) tone(base[i % 5] * (i >= 5 ? 2 : 1), 0.16, "square", 0.07, i * 0.07);
      if (lv >= 2) tone(1568, 0.5, "triangle", 0.07, n * 0.07);
      if (lv >= 3) for (let i = 0; i < 6; i++) noise(0.08, 0.15, 4000, 0.4 + i * 0.06);
    },
    win: () => { const m = [523, 659, 784, 659, 784, 1046, 1318, 1568]; m.forEach((f, i) => tone(f, 0.2, "square", 0.08, i * 0.12)); }
  };
  FX.sfx = (name, a) => { try { SFX[name] && SFX[name](a); } catch (e) { } };

  // Nhạc nền nhẹ tự soạn: hợp âm êm, bass và giai điệu ngẫu hứng theo thang ngũ cung.
  let musicOn = false, nextBar = 0, bar = 0, timer = null;
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]];
  const PENTA = [0, 2, 4, 7, 9];
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function mnote(m, t, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = mf(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function schedule() {
    if (!musicOn || !ac) return;
    const beat = 60 / 88;
    while (nextBar < ac.currentTime + 1.2) {
      const ch = CH[bar % 4], t = nextBar;
      for (const n of ch) mnote(n, t, beat * 3.8, "triangle", 0.035);
      mnote(ch[0] - 12, t, beat * 1.6, "sine", 0.12); mnote(ch[0] - 12, t + beat * 2, beat * 1.6, "sine", 0.1);
      for (let i = 0; i < 4; i++) if (Math.random() < 0.55) {
        const deg = PENTA[(Math.random() * 5) | 0] + (Math.random() < 0.5 ? 12 : 0);
        mnote(69 + deg - 9 + 12, t + i * beat + (Math.random() < 0.3 ? beat / 2 : 0), beat * 0.9, "square", 0.018);
      }
      nextBar += beat * 4; bar++;
    }
  }
  FX.setMusic = function (on) {
    FX.music = on;
    const a = audio(); if (!a) return;
    if (on && !musicOn) {
      musicOn = true; nextBar = a.currentTime + 0.1;
      musicGain.gain.cancelScheduledValues(a.currentTime); musicGain.gain.setTargetAtTime(0.55, a.currentTime, 0.5);
      timer = setInterval(schedule, 250); schedule();
    } else if (!on && musicOn) {
      musicOn = false; clearInterval(timer);
      musicGain.gain.setTargetAtTime(0, a.currentTime, 0.2);
    }
  };
  FX.duck = function (ms) {
    if (!ac || !musicOn) return;
    musicGain.gain.setTargetAtTime(0.15, ac.currentTime, 0.05);
    setTimeout(() => musicOn && musicGain.gain.setTargetAtTime(0.55, ac.currentTime, 0.4), ms);
  };

  // ---------- Đọc to từ tiếng Anh ----------
  let voice = null;
  function pickVoice() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    voice = vs.find(v => /en-US/i.test(v.lang) && /female|aria|jenny|zira|samantha|google us/i.test(v.name)) || vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  FX.say = function (word) {
    if (!FX.speak) return;
    if (window.VoiceFile && VoiceFile.play(word, function () { FX.say(word); })) { FX.duck(1500); return; }
    // Trong APK: đọc bằng TextToSpeech của Android (WebView không có speechSynthesis)
    if (window.AndroidTTS && AndroidTTS.speak) { try { FX.duck(1500); AndroidTTS.speak(word.toLowerCase(), "en-US", 0.85); } catch (e) { } return; }
    if (!window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word.toLowerCase());
      u.lang = "en-US"; u.rate = 0.85; u.pitch = 1.05; if (voice) u.voice = voice;
      FX.duck(1500);
      speechSynthesis.speak(u);
    } catch (e) { }
  };

  FX.init = function () {
    initGL(); sizeBg(); sizeFx(); requestAnimationFrame(frameBg);
    addEventListener("resize", () => { sizeBg(); sizeFx(); });
    // Trình duyệt chỉ cho phát âm thanh sau lần chạm đầu.
    const unlock = () => { audio(); if (FX.music) FX.setMusic(true); removeEventListener("pointerdown", unlock); };
    addEventListener("pointerdown", unlock);
    // Rời app / ẩn tab: tắt tiếng, quay lại thì bật lại
    document.addEventListener("visibilitychange", () => {
      if (!ac) return;
      if (document.hidden) { ac.suspend(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { } }
      else ac.resume();
    });
  };
  window.FX = FX;
})();
