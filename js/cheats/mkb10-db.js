(function () {
  "use strict";

  window.SMP = window.SMP || {};

  var cache = null;

  function load() {
    if (cache) return Promise.resolve(cache);
    return fetch("../data/mkb10.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        // Восстанавливаем byCode и childrenMap из плоского records/children
        var byCode = {};
        data.records.forEach(function (r) { byCode[r.code] = r; });

        var childrenMap = {};
        Object.keys(data.children).forEach(function (k) {
          childrenMap[k] = data.children[k].map(function (code) { return byCode[code]; });
        });

        var roots = data.roots.map(function (code) { return byCode[code]; });

        cache = { records: data.records, byCode: byCode, childrenMap: childrenMap, roots: roots, search: data.search };
        return cache;
      });
  }

  function buildBreadcrumbs(byCode, code) {
    var crumbs = [];
    var current = byCode[code];
    var seen = {};
    while (current) {
      if (seen[current.code]) break;
      seen[current.code] = true;
      crumbs.unshift({ code: current.code, name: current.name });
      if (!current.parentCode || !byCode[current.parentCode]) break;
      current = byCode[current.parentCode];
    }
    return crumbs;
  }

  window.SMP.mkb10DB = {
    list: load,

    getRoots: function () {
      return load().then(function (data) { return data.roots; });
    },

    getChildren: function (parentCode) {
      return load().then(function (data) {
        return data.childrenMap[parentCode] || [];
      });
    },

    get: function (code) {
      return load().then(function (data) {
        var record = data.byCode[code];
        if (!record) return null;
        return {
          code: record.code,
          name: record.name,
          level: record.level,
          breadcrumbs: buildBreadcrumbs(data.byCode, code)
        };
      });
    },

    search: function (query, limit) {
      limit = limit || 200;
      return load().then(function (data) {
        var q = (query || "").trim().toLowerCase();
        if (!q) return [];
        var results = [];
        for (var i = 0; i < data.search.length; i++) {
          var s = data.search[i];
          if (s.hay.indexOf(q) !== -1) {
            results.push(data.byCode[s.code]);
            if (results.length >= limit) break;
          }
        }
        return results;
      });
    },

    totalCount: function () {
      return load().then(function (data) { return data.records.length; });
    }
  };
})();