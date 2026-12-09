(function () {
  "use strict";

  function initTableRowHighlight() {
    var tables = document.querySelectorAll(".drug-content table");
    if (!tables.length) return;

    tables.forEach(function (table) {
      if (table.dataset.rowHighlightInit === "true") return;
      table.dataset.rowHighlightInit = "true";

      var tbody = table.querySelector("tbody");
      if (!tbody) return;

      var rows = Array.from(tbody.querySelectorAll("tr"));
      if (!rows.length) return;

      // === 1. Строим виртуальную сетку таблицы ===
      // visualRowMap[индекс_визуальной_строки] = Set ячеек (<td>/<th>)
      var visualRowMap = [];
      // occupied[индекс_визуальной_строки] = Set занятых колонок
      var occupied = [];

      rows.forEach(function (tr, trIndex) {
        if (!occupied[trIndex]) occupied[trIndex] = new Set();

        var colIndex = 0;
        var cells = Array.from(tr.children);

        cells.forEach(function (cell) {
          // Пропускаем колонки, уже занятые предыдущими rowspan
          while (occupied[trIndex] && occupied[trIndex].has(colIndex)) {
            colIndex++;
          }

          var rowspan = parseInt(cell.getAttribute("rowspan") || "1", 10);
          var colspan = parseInt(cell.getAttribute("colspan") || "1", 10);

          // Запоминаем, какие визуальные строки занимает эта ячейка
          cell.dataset.vStart = trIndex;
          cell.dataset.vEnd = trIndex + rowspan - 1;

          // Заполняем сетку
          for (var r = 0; r < rowspan; r++) {
            var visualRow = trIndex + r;
            if (!visualRowMap[visualRow]) visualRowMap[visualRow] = new Set();
            if (!occupied[visualRow]) occupied[visualRow] = new Set();

            for (var c = 0; c < colspan; c++) {
              var visualCol = colIndex + c;
              occupied[visualRow].add(visualCol);
              visualRowMap[visualRow].add(cell);
            }
          }

          colIndex += colspan;
        });
      });

      // === 2. Функции подсветки ===
      function clearHighlight() {
        var highlighted = table.querySelectorAll(".row-highlight");
        for (var i = 0; i < highlighted.length; i++) {
          highlighted[i].classList.remove("row-highlight");
        }
      }

      function highlightVisualRows(startRow, endRow) {
        clearHighlight();
        for (var i = startRow; i <= endRow; i++) {
          if (visualRowMap[i]) {
            visualRowMap[i].forEach(function (cell) {
              cell.classList.add("row-highlight");
            });
          }
        }
      }

      // === 3. Обработчики событий ===
      tbody.addEventListener("mouseover", function (e) {
        var cell = e.target.closest("td, th");
        if (!cell || !tbody.contains(cell)) return;

        var start = parseInt(cell.dataset.vStart || "0", 10);
        var end = parseInt(cell.dataset.vEnd || start, 10);

        highlightVisualRows(start, end);
      });

      tbody.addEventListener("mouseleave", function () {
        clearHighlight();
      });

      table.addEventListener("mouseleave", function () {
        clearHighlight();
      });
    });
  }

  function run() {
    initTableRowHighlight();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }

  // Наблюдатель за динамически подгружаемым контентом
  if (typeof MutationObserver !== "undefined") {
    var observer = new MutationObserver(function (mutations) {
      var needInit = false;
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (
            (node.matches && node.matches(".drug-content")) ||
            (node.querySelector && node.querySelector(".drug-content table"))
          ) {
            needInit = true;
          }
        });
      });
      if (needInit) setTimeout(initTableRowHighlight, 50);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }
})();