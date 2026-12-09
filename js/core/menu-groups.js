/* =========================================
   menu-groups.js — подложки категорий
   Режим 1: карточкам data-group="Название"
   Режим 2: авто — заголовок (h2-h4 / .calc-group-title) + содержимое
            до следующего заголовка или границы оборачивается в .menu-group.
   Панель создаётся только если после заголовка есть контент;
   тулбар фильтров никогда не поглощается подложкой.
   ========================================= */
(function () {
  "use strict";

  var DEFAULT_ICONS = { "избранное": "⭐" };
  var TITLE_SEL = "h2, h3, h4, .calc-group-title, [data-group-title]";
  var BOUNDARY = "nav, .cheats-group, .menu-group, .calc-toolbar, .calc-filter-summary, " +
    ".calc-empty-state, .modal, form, footer, header, template, style, script, " +
    "div:has(> .toolbar-row), .toolbar-row";
  var CONTENT_SEL = ".list-grid, .submenu-link, .menu-card, .card, a[href], .calc-row, .calculators-list-compact";

  function norm(s) { return (s || "").trim().replace(/\s+/g, " "); }
  function isTitle(el) { return el.matches && el.matches(TITLE_SEL); }
  function isBoundary(el) { return el.matches && el.matches(BOUNDARY); }
  function isContent(el) { return el.matches && el.matches(CONTENT_SEL); }
  function variantFor(title, el) {
    return (el && el.getAttribute && el.getAttribute("data-group-variant")) || (/^избранн/i.test(title) ? "favorites" : "");
  }

  function makeGroup(title, icon, variant) {
    var box = document.createElement("section");
    box.className = "menu-group" + (variant ? " menu-group--" + variant : "");
    var h = document.createElement("h2");
    h.className = "menu-group-title";
    var ic = icon || DEFAULT_ICONS[title.toLowerCase()] || "";
    h.textContent = (ic ? ic + " " : "") + title;
    box.appendChild(h);
    return box;
  }

  function groupByAttr(root, kids) {
    var frag = document.createDocumentFragment();
    var current = null, currentKey = null;
    kids.forEach(function (el) {
      var key = el.hasAttribute("data-group") ? norm(el.getAttribute("data-group")) : "";
      if (!key) { current = null; currentKey = null; frag.appendChild(el); return; }
      if (!current || key !== currentKey) {
        current = makeGroup(key, el.getAttribute("data-group-icon"), variantFor(key, el));
        currentKey = key;
        frag.appendChild(current);
      }
      current.appendChild(el);
    });
    root.appendChild(frag);
  }

  function groupByRuns(root, kids) {
    var frag = document.createDocumentFragment();
    var current = null;

    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];

      if (isTitle(el)) {
        /* панель только если дальше есть контент до следующей границы */
        var hasContent = false;
        for (var j = i + 1; j < kids.length; j++) {
          if (isTitle(kids[j]) || isBoundary(kids[j])) break;
          if (isContent(kids[j])) { hasContent = true; break; }
        }
        if (!hasContent) { current = null; frag.appendChild(el); continue; }

        var title = norm(el.textContent);
        current = document.createElement("section");
        current.className = "menu-group";
        var v = variantFor(title, el);
        if (v) current.classList.add("menu-group--" + v);
        current.setAttribute("data-group-key", title);
        el.classList.add("menu-group-title");
        current.appendChild(el);
        current.hidden = el.hidden;
        frag.appendChild(current);
        continue;
      }

      if (isBoundary(el)) { current = null; frag.appendChild(el); continue; }
      if (current) current.appendChild(el);
      else frag.appendChild(el);
    }

    root.appendChild(frag);
  }

  function groupContainer(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.classList.contains("menu-group") || root.classList.contains("cheats-group")) return;
    if (root.matches && root.matches("div:has(> .toolbar-row)")) return;

    var kids = Array.prototype.slice.call(root.children);
    if (!kids.length) return;
    var hasGroup = kids.some(function (el) { return el.classList && el.classList.contains("menu-group"); });
    var hasTitle = kids.some(isTitle);
    if (hasGroup && !hasTitle) return;

    if (kids.some(function (el) { return el.hasAttribute("data-group"); })) groupByAttr(root, kids);
    else if (hasTitle) groupByRuns(root, kids);
  }

  function discover() {
    var parents = [];
    var titles = document.querySelectorAll(TITLE_SEL);
    Array.prototype.forEach.call(titles, function (t) {
      var p = t.parentElement;
      if (!p || parents.indexOf(p) > -1) return;
      if (p.classList.contains("menu-group") || p.classList.contains("cheats-group")) return;
      if (p.closest && p.closest(".menu-group, .cheats-group, .modal")) return;
      parents.push(p);
    });
    return parents;
  }

  function initAll(scope) {
    var base = scope && scope.querySelectorAll ? scope : document;
    var roots = Array.prototype.slice.call(base.querySelectorAll("[data-auto-groups]"));
    if (!roots.length) roots = discover();
    roots.forEach(groupContainer);
  }

  /* ===== Мягкая цветовая дифференциация подложек по теме раздела ===== */
  var TINTS = [
    { cls: "menu-group--favorites", re: /избранн/i },
    { cls: "menu-group--alert",    re: /информир|порядок действий|🚨/i },
    { cls: "menu-group--clinical", re: /клиник|протокол|лечени|🏥|🩺/i },
    { cls: "menu-group--docs",     re: /документ|коды|инструкц|📝/i }
  ];
  var EXPLICIT = /menu-group--(tools|refs|system|alert|clinical|docs)/;

  function themeGroups() {
    var groups = document.querySelectorAll(".menu-group, .cheats-group");
    Array.prototype.forEach.call(groups, function (g) {
      var t = g.querySelector(".menu-group-title");
      if (t) g.hidden = t.hidden;
      if (EXPLICIT.test(g.className)) return;
      var text = t ? t.textContent : "";
      for (var i = 0; i < TINTS.length; i++) {
        if (TINTS[i].re.test(text)) { g.classList.add(TINTS[i].cls); return; }
      }
    });
  }

  function boot() { initAll(); themeGroups(); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* Списки, отрисованные скриптами после загрузки */
  window.addEventListener("load", function () { setTimeout(boot, 0); setTimeout(boot, 300); setTimeout(boot, 900); });
  document.addEventListener("menu:contentready", function (e) { initAll(e.target); themeGroups(); });

  /* Скрыли/показали заголовок избранного — синхронизируем видимость подложки */
  if (window.MutationObserver) {
    var mo = new MutationObserver(function (muts) {
      Array.prototype.forEach.call(muts, function (m) {
        var el = m.target;
        if (el.classList && el.classList.contains("menu-group-title") &&
            el.parentElement && el.parentElement.classList.contains("menu-group")) {
          el.parentElement.hidden = el.hidden;
        }
      });
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["hidden"], subtree: true });
  }

  window.SMP = window.SMP || {};
  window.SMP.menuGroups = { init: initAll, group: groupContainer, refresh: boot };
})();