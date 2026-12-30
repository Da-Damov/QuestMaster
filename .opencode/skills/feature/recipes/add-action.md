# Рецепт: новое действие / кнопка / пункт меню

## Когда читать
Нужна кнопка, пункт меню, переключатель или другой контрол с `data-act`.

## Контракт (обязательно)
- Только `data-act="имя"` + `case "имя":` в единственном `document` click-обработчике. Без inline `onclick`.
- Мобильный UI: нет hover/клавиатуры, всё по тапу; учитывать `#selbar` (нижняя панель выбранного блока) и `#sheet` (шторка свойств). `openModal` закрывает шторку.
- Внешний вид — существующие CSS vars/clip-path; без внешних ресурсов.

## Где править (проверь символом перед правкой)
- Разметка/шаблон: `reference/src/desktop/20-body.html`, `reference/src/mobile/20-body.html` или JS-шаблоны в `reference/src/*/60-ui*.js` (напр. `renderPalette` в `60-ui.js`, `renderAll/openAddNode`/модалки в `60-ui1.js`/`60-ui2.js`).
- Делегация click: `reference/src/desktop/60-ui4.js` → `document.addEventListener("click"` + `switch(act){...}`; mobile аналог в `reference/src/mobile/60-ui4.js`.
- Стили: `reference/src/desktop/10-styles.css`, `reference/src/mobile/10-styles.css` (общая геометрия/vars также в shared CSS-модулях при необходимости).
- Если действие доступно в обеих версиях — добавить case/разметку симметрично desktop+mobile.

## Шаги
1. Найди существующий похожий action: `grep -n 'data-act="имя"\|case"имя"' reference/src/desktop/60-ui4.js reference/src/mobile/60-ui4.js`.
2. Посмотри контекст: `python3 scripts/qf-sym.py reference/src/desktop/60-ui1.js | rg 'renderAll|openAddNode|openModal'` (или `60-ui.js` для `renderPalette`) затем `python3 scripts/qf-slice.py <файл> <symbol>`.
3. Добавь `data-act` в шаблон/HTML. Для кнопки в списке/карточке передай нужные `data-*` (id/name/tab/...).
4. Добавь `case` в desktop и mobile click-switch. Держи поведение одинаковым, но учитывай mobile-особенности: `closeSheet()`, `goTab()`, `suppressClick` после touch-drag, отсутствие клавиш.
5. Для состояния UI используй `ui`/`S`, изменения данных — через `commit(()=>{...})` где нужен undo/сохранение/перерисовка.

## Проверки
- `bash scripts/qf-build-check.sh` (или минимум сборка обоих таргетов при узкой правке).
- `git diff --check`.
- Смоук desktop: кнопка видна, клик работает, консоль без ошибок.
- Смоук mobile: тап работает (не только hover), selbar/шторка не конфликтуют, модалка закрывает шторку.

## Частые ловушки
- Добавили `data-act` только в одном таргете/только в шаблоне без case.
- Нужен `e.stopPropagation()`/guard как у tree-actions (`node-rename/del/move/new-quest`) — проверь соседние кейсы.
- Не используйте `onclick`; не добавляйте внешние иконки/ресурсы.
