// Bù cho WebView cũ (Chrome < 84, điện thoại chưa cập nhật Android System WebView):
// flex "gap" chưa có tác dụng → gắn lề cho các con của khối flex có gap.
(function () {
  const d = document.createElement("div");
  d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden";
  d.appendChild(document.createElement("div")); d.appendChild(document.createElement("div"));
  document.documentElement.appendChild(d);
  const ok = d.scrollHeight === 1;
  d.remove();
  if (ok) return;
  document.documentElement.classList.add("no-fgap");
  function apply() {
    document.querySelectorAll("body *").forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.display !== "flex" && cs.display !== "inline-flex") return;
      const rg = parseFloat(cs.rowGap) || 0, cg = parseFloat(cs.columnGap) || 0;
      if (!rg && !cg) return;
      for (const c of el.children) {
        if (c.dataset.fg === "1") continue;
        const k = getComputedStyle(c);
        if (k.position === "absolute" || k.position === "fixed") continue;
        if (parseFloat(k.marginTop) || parseFloat(k.marginRight) || parseFloat(k.marginBottom) || parseFloat(k.marginLeft)) continue;
        c.style.margin = (rg / 2) + "px " + (cg / 2) + "px";
        c.dataset.fg = "1";
      }
    });
  }
  let q = 0;
  const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; apply(); }); };
  addEventListener("DOMContentLoaded", () => { apply(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); });
  addEventListener("resize", later);
  // đổi màn hình (bật/tắt lớp .on) không làm đổi cây DOM → quét lại sau mỗi lần chạm
  addEventListener("pointerup", () => setTimeout(later, 50));
})();
