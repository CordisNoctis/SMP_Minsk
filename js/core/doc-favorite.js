/* =========================================
   doc-favorite.js — кнопка «Избранное» в
   шапке документа. Синхронизирована с
   звёздочкой в списке нормативной базы
   (ключи: smp-norm-favorites, smp-norm-usage).
   ========================================= */
(function () {
  "use strict";

  var FAV_KEY = "smp-norm-favorites";
  var USAGE_KEY = "smp-norm-usage";

  function loadFavorites() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (e) { return []; }
  }
  function saveFavorites(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function recordUsage(id) {
    var usage = {};
    try { usage = JSON.parse(localStorage.getItem(USAGE_KEY)) || {}; } catch (e) {}
    usage[id] = Date.now();
    try { localStorage.setItem(USAGE_KEY, JSON.stringify(usage)); } catch (e) {}
  }

  function getPageId() {
    var params = new URLSearchParams(window.location.search);
    var file = params.get("file") || "";
    return file.replace(/\.html$/i, "");
  }

  function updateButton(btn, isFav) {
    btn.classList.toggle("active", isFav);
    btn.setAttribute("aria-pressed", isFav ? "true" : "false");
    btn.setAttribute("aria-label", isFav ? "Убрать из избранного" : "Добавить в избранное");
    btn.title = isFav ? "Убрать из избранного" : "Добавить в избранное";
  }

  function init() {
    var btn = document.getElementById("docFavBtn");
    if (!btn) return;

    var pageId = getPageId();
    if (!pageId) {
      btn.hidden = true;
      return;
    }

    // Записываем использование при открытии документа
    // (нужно для сортировки «Недавние» в списке)
    recordUsage(pageId);

    var favorites = loadFavorites();
    var isFav = favorites.indexOf(pageId) !== -1;
    updateButton(btn, isFav);

    btn.addEventListener("click", function () {
      var favs = loadFavorites();
      var idx = favs.indexOf(pageId);
      if (idx !== -1) {
        favs.splice(idx, 1);
        isFav = false;
      } else {
        favs.push(pageId);
        isFav = true;
      }
      saveFavorites(favs);
      updateButton(btn, isFav);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();