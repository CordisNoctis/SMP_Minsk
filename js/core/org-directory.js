/* =========================================
   org-directory.js — список организаций (подстанции, стационары).
   Конфигурация: window.SMP.orgDirectoryConfig на странице.
   ========================================= */
(function () {
  "use strict";

  var cfg = window.SMP.orgDirectoryConfig;
  if (!cfg) return;

  document.documentElement.classList.add("nsort-page", "cheats-page");

  var nav = document.getElementById("orgNav");
  var main = document.querySelector("main.page");
  if (!nav || !main) return;

  var state = { search: "", sort: "default" };
  var searchTimeout = null;
  var els = {};

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function loadFav() { try { return JSON.parse(localStorage.getItem(cfg.favKey)) || []; } catch (e) { return []; } }
  function saveFav(l) { try { localStorage.setItem(cfg.favKey, JSON.stringify(l)); } catch (e) {} }
  function loadUsage() { try { return JSON.parse(localStorage.getItem(cfg.usageKey)) || {}; } catch (e) { return {}; } }
  function recordUsage(id) { var u = loadUsage(); u[id] = Date.now(); try { localStorage.setItem(cfg.usageKey, JSON.stringify(u)); } catch (e) {} }
  function items() { return (cfg.data && cfg.data()) || []; }

  function sortArr(arr) {
    var a = arr.slice();
    if (state.sort === "alpha-asc") a.sort(function (x, y) { return x.name.localeCompare(y.name, "ru"); });
    else if (state.sort === "alpha-desc") a.sort(function (x, y) { return y.name.localeCompare(x.name, "ru"); });
    else if (state.sort === "recent") {
      var u = loadUsage();
      a.sort(function (x, y) { return (u[y.id] || 0) - (u[x.id] || 0); });
    }
    return a;
  }

  function cardHtml(it, fav) {
    return '<a class="submenu-link large" href="location.html?list=' + cfg.listKey + '&id=' + encodeURIComponent(it.id) + '" data-page="' + esc(it.id) + '">' +
      '<div class="submenu-main">' + esc(it.name) + '</div>' +
      '<div class="submenu-sub">' + esc(it.address) + '</div>' +
      '<button type="button" class="calc-fav-btn' + (fav ? " active" : "") + '" data-fav="' + esc(it.id) + '"' +
      ' aria-label="' + (fav ? "Убрать из избранного" : "Добавить в избранное") + '"' +
      ' title="' + (fav ? "Убрать из избранного" : "Добавить в избранное") + '">' + (fav ? "★" : "☆") + '</button>' +
      '</a>';
  }

  function titleHtml(t) { return '<div class="calc-group-title">' + esc(t) + '</div>'; }

  function render() {
    var list = items();
    var q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter(function (it) {
        return ((it.name || "") + " " + (it.address || "") + " " + (it.district || it.group || "") + " " + (it.phones || []).join(" ")).toLowerCase().indexOf(q) !== -1;
      });
    }

    var favs = loadFav();
    var favItems = sortArr(list.filter(function (it) { return favs.indexOf(it.id) !== -1; }));
    var rest = sortArr(list.filter(function (it) { return favs.indexOf(it.id) === -1; }));

    var html = "";
    if (favItems.length) {
      html += titleHtml("⭐ Избранные") + '<div class="list-grid">';
      favItems.forEach(function (it) { html += cardHtml(it, true); });
      html += "</div>";
    }

    /* Сортировка по приоритету: вышестоящая организация в начале списка */
    rest.sort(function (a, b) { return (a.sortOrder || 99) - (b.sortOrder || 99); });

    var groups = [];
    rest.forEach(function (it) {
      var gr = cfg.groupOf ? cfg.groupOf(it) : "Прочее";
      var label = (typeof gr === "object" ? gr.label : gr) || "Прочее";
      var emoji = (typeof gr === "object" && gr.emoji) || cfg.groupEmoji || "📍";
      var g = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].label === label) { g = groups[i]; break; }
      if (!g) { g = { label: label, emoji: emoji, items: [] }; groups.push(g); }
      g.items.push(it);
    });
    groups.forEach(function (g) {
      html += titleHtml((g.emoji || cfg.groupEmoji || "📍") + " " + g.label) + '<div class="list-grid">';
      g.items.forEach(function (it) { html += cardHtml(it, false); });
      html += "</div>";
    });

    if (items().length === 0) {
      nav.innerHTML = '<div class="calc-empty-card">Раздел готовится к заполнению</div>';
      els.empty.hidden = true;
      document.dispatchEvent(new CustomEvent("menu:contentready"));
      return;
    }

    nav.innerHTML = html;
    els.empty.hidden = list.length !== 0;
    document.dispatchEvent(new CustomEvent("menu:contentready"));
  }

  function updateSortUI() {
    els.sortBar.querySelectorAll(".calc-sort-chip").forEach(function (c) {
      var mode = c.getAttribute("data-sort");
      if (mode === "alpha") {
        c.classList.toggle("active", state.sort === "alpha-asc" || state.sort === "alpha-desc");
        c.textContent = state.sort === "alpha-desc" ? "Я–А" : "А–Я";
      } else if (mode === "recent") {
        c.classList.toggle("active", state.sort === "recent");
      }
    });
  }

  function buildUI() {
    var toolbar = document.createElement("div");
    toolbar.className = "calc-toolbar card";
    toolbar.innerHTML =
      '<div class="toolbar-row">' +
        '<div class="toolbar-search">' +
          '<svg class="toolbar-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>' +
          '</svg>' +
          '<input type="text" id="orgSearchInput" class="toolbar-search-input" placeholder="' + esc(cfg.searchPlaceholder || "Поиск...") + '" aria-label="Поиск">' +
          '<button type="button" class="toolbar-search-clear" id="orgSearchClearBtn" hidden aria-label="Очистить">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="toolbar-row toolbar-sort-row" id="orgSortBar">' +
        '<span class="calc-sort-label">Сортировка:</span>' +
        '<button type="button" class="calc-sort-chip" data-sort="alpha" title="А–Я → Я–А → сброс">А–Я</button>' +
        '<button type="button" class="calc-sort-chip" data-sort="recent" title="Недавно открытые">Недавние</button>' +
      '</div>';
    main.insertBefore(toolbar, nav);

    var empty = document.createElement("div");
    empty.className = "calc-empty-state";
    empty.id = "orgEmptyState";
    empty.hidden = true;
    empty.innerHTML =
      '<div class="calc-empty-icon">🔍</div>' +
      '<div class="calc-empty-title">Ничего не найдено</div>' +
      '<div class="calc-empty-desc">Попробуйте изменить запрос</div>';
    main.insertBefore(empty, nav.nextSibling);

    els.search = toolbar.querySelector("#orgSearchInput");
    els.searchClear = toolbar.querySelector("#orgSearchClearBtn");
    els.sortBar = toolbar.querySelector("#orgSortBar");
    els.empty = empty;

    els.search.addEventListener("input", function () {
      var v = this.value;
      els.searchClear.hidden = v === "";
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(function () { state.search = v; render(); }, 150);
    });
    els.searchClear.addEventListener("click", function () {
      els.search.value = ""; state.search = ""; els.searchClear.hidden = true; render(); els.search.focus();
    });
    els.sortBar.addEventListener("click", function (e) {
      var chip = e.target.closest(".calc-sort-chip");
      if (!chip) return;
      var mode = chip.getAttribute("data-sort");
      if (mode === "alpha") state.sort = state.sort === "default" ? "alpha-asc" : state.sort === "alpha-asc" ? "alpha-desc" : "default";
      else if (mode === "recent") state.sort = state.sort === "recent" ? "default" : "recent";
      updateSortUI(); render();
    });

    nav.addEventListener("click", function (e) {
      var favBtn = e.target.closest(".calc-fav-btn");
      if (favBtn) {
        e.preventDefault(); e.stopPropagation();
        var id = favBtn.getAttribute("data-fav");
        var favs = loadFav();
        var idx = favs.indexOf(id);
        if (idx !== -1) favs.splice(idx, 1); else favs.push(id);
        saveFav(favs);
        render();
        return;
      }
      var card = e.target.closest("a.submenu-link");
      if (card) recordUsage(card.getAttribute("data-page"));
    });
  }

  function init() { buildUI(); updateSortUI(); render(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();