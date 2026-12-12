/* Navegación de la presentación: flechas / D-pad, Enter/OK, deslizar, botones y #número en la URL. */
(function () {
  "use strict";
  var slides = [].slice.call(document.querySelectorAll(".slide"));
  var N = slides.length, cur = -1;
  var prev = document.getElementById("prev"), next = document.getElementById("next");
  var count = document.getElementById("count"), bar = document.getElementById("bar"), stitle = document.getElementById("stitle");
  var fsBtn = document.getElementById("fs");

  function fromHash() {
    var m = /^#(\d+)$/.exec(location.hash || "");
    var n = m ? parseInt(m[1], 10) : 1;
    return Math.min(Math.max(n, 1), N) - 1;
  }
  function go(i, opts) {
    i = Math.min(Math.max(i, 0), N - 1);
    if (i === cur) return;
    slides.forEach(function (s, k) {
      var on = k === i;
      s.classList.toggle("is-active", on);
      s.classList.toggle("is-before", k < i);
      s.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) s.removeAttribute("inert"); else s.setAttribute("inert", "");
    });
    cur = i;
    slides[i].scrollTop = 0;
    count.textContent = (i + 1) + " / " + N;
    bar.style.width = ((i + 1) / N * 100) + "%";
    stitle.textContent = slides[i].getAttribute("data-title") || "";
    document.title = (slides[i].getAttribute("data-title") || "") + " · Smart Car 4WD";
    prev.disabled = i === 0;
    next.disabled = i === N - 1;
    // si el foco quedó en un botón deshabilitado, pasarlo al otro
    if (document.activeElement === prev && prev.disabled) next.focus();
    if (document.activeElement === next && next.disabled) prev.focus();
    if (!(opts && opts.noHash)) {
      var h = "#" + (i + 1);
      if (location.hash !== h) {
        try { history.replaceState(null, "", h); } catch (e) { location.hash = h; }
      }
    }
  }
  function step(d) { go(cur + d); }

  prev.addEventListener("click", function () { step(-1); });
  next.addEventListener("click", function () { step(1); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, a = document.activeElement;
    var interactive = a && a !== document.body && /^(A|BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(a.tagName);
    if (k === "ArrowRight" || k === "PageDown" || k === "MediaTrackNext" || k === "MediaFastForward") { e.preventDefault(); step(1); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "MediaTrackPrevious" || k === "MediaRewind") { e.preventDefault(); step(-1); }
    else if (k === "Home") { e.preventDefault(); go(0); }
    else if (k === "End") { e.preventDefault(); go(N - 1); }
    else if ((k === "Enter" || e.keyCode === 23) && !interactive) { e.preventDefault(); step(1); }
    else if (k === " " && !interactive) { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    else if ((k === "f" || k === "F") && !interactive) { toggleFs(); }
  });

  // deslizar en pantallas táctiles
  var sx = null, sy = null, st = 0;
  var area = document.getElementById("slides");
  area.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  area.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 800) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  // pantalla completa
  var root = document.documentElement;
  var canFs = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  if (!canFs) fsBtn.hidden = true;
  function toggleFs() {
    if (!canFs) return;
    var on = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (on) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch (e) {}
  }
  fsBtn.addEventListener("click", toggleFs);

  window.addEventListener("hashchange", function () { go(fromHash(), { noHash: true }); });
  go(fromHash(), { noHash: !/^#\d+$/.test(location.hash) });
})();
