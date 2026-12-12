(function () {
  var root = document.documentElement;
  var btn = document.getElementById("theme-btn");
  function effective() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function label() { if (btn) btn.textContent = effective() === "dark" ? "Light" : "Dark"; }
  if (btn) {
    btn.addEventListener("click", function () {
      var next = effective() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("pc-theme", next); } catch (e) {}
      label();
    });
    label();
  }

  var q = document.getElementById("q");
  var grid = document.getElementById("grid");
  if (q && grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var none = document.getElementById("no-match");
    var count = document.getElementById("count-label");
    q.addEventListener("input", function () {
      var term = q.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var hit = !term || c.getAttribute("data-search").indexOf(term) >= 0;
        c.hidden = !hit;
        if (hit) shown++;
      });
      if (none) none.hidden = shown !== 0;
      if (count) count.textContent = term ? shown + (shown === 1 ? " result" : " results") : "All posts";
    });
  }
})();
