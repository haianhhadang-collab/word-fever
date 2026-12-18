// Kết nối phòng chơi nhiều máy qua PeerJS (WebRTC). Chỉ lo đường truyền; luật và giao diện nằm ở ui.js.
(function () {
  "use strict";
  const NHIP = 3000, CHET = 14000, TIEN_TO = "wordfever-v1-";
  let peer = null, links = new Set(), cb = null, dem = null, lanCuoi = 0, vai = "";
  const ma = () => String(100000 + Math.floor(Math.random() * 900000));
  function bo(l, bao) {
    if (!links.has(l)) return;
    links.delete(l);
    try { l.conn.close(); } catch (e) { }
    if (bao && cb && cb.drop) cb.drop(l);
  }
  function gan(conn) {
    const l = { conn, last: Date.now(), send(m) { if (conn.open) try { conn.send(m); } catch (e) { } } };
    links.add(l);
    conn.on("data", d => {
      if (!links.has(l)) return;
      l.last = Date.now();
      if (d && typeof d === "object" && d.t && d.t !== "~") cb.msg(d, l);
    });
    conn.on("close", () => bo(l, true));
    conn.on("error", () => bo(l, true));
    return l;
  }
  function nhip() {
    const now = Date.now();
    // Máy vừa ngủ dậy (app ẩn, tab bị treo): cho đường truyền thêm thời gian, chưa coi là mất.
    if (now - lanCuoi > NHIP * 2.5) links.forEach(l => l.last = now);
    lanCuoi = now;
    links.forEach(l => { if (now - l.last > CHET) bo(l, true); else l.send({ t: "~" }); });
    if (vai === "chu" && peer && peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) { }
  }
  function dong() {
    clearInterval(dem); dem = null;
    const p = peer, ls = [...links]; peer = null; links = new Set(); cb = null; vai = "";
    ls.forEach(l => { try { l.conn.close(); } catch (e) { } });
    if (p) try { p.destroy(); } catch (e) { }
  }
  const batNhip = () => { lanCuoi = Date.now(); dem = setInterval(nhip, NHIP); };
  // cb: open(code), msg(data, link), drop(link), err(type)
  function host(c, lan) {
    dong(); cb = c; vai = "chu";
    const code = ma(), p = peer = new Peer(TIEN_TO + code, { debug: 0 });
    let mo = false;
    p.on("open", () => { if (peer === p && !mo) { mo = true; batNhip(); cb.open(code); } });
    p.on("connection", conn => { if (peer === p) gan(conn); else conn.close(); });
    p.on("error", e => {
      if (peer !== p) return;
      if (e.type === "unavailable-id" && !mo && (lan || 0) < 5) return host(c, (lan || 0) + 1);
      if (!mo) { const b = cb; dong(); b.err(e.type); }
    });
  }
  function join(code, c) {
    dong(); cb = c; vai = "khach";
    const p = peer = new Peer({ debug: 0 });
    const hong = t => { if (peer !== p) return; const b = cb; dong(); b.err(t); };
    const cho = setTimeout(() => hong("timeout"), 15000);
    p.on("open", () => {
      if (peer !== p || links.size) return;
      const conn = p.connect(TIEN_TO + code, { reliable: true }), l = gan(conn);
      conn.on("open", () => { if (peer !== p) return; clearTimeout(cho); l.last = Date.now(); batNhip(); cb.open(l); });
    });
    p.on("error", e => { if (!links.size || [...links].every(l => !l.conn.open)) { clearTimeout(cho); hong(e.type); } });
  }
  window.NET = { host, join, dong, bo: l => bo(l, false), co: () => typeof Peer === "function", gui: m => links.forEach(l => l.send(m)) };
})();
