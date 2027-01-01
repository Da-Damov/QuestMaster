# Карточка: мобильный UI — selbar, шторка, навигация, тач-жесты

Актуально на 2027-01-01 (ветка `slop`, этап 1 оптимизации). Назад: [INDEX](../INDEX.md).

## Назначение

Мобильная компоновка: нижняя навигация `#mnav`, панели проект/холст/блоки/XML/проверка,
выделение блоков по тапу, нижняя панель действий (`#selbar`),
шторка свойств (`#sheet`), touch-drag вместо HTML5 DnD.

## Входной якорь

- `reference/src/mobile/60-ui.js` — `function renderSelbar(){`

## Быстрый вход

```bash
python3 scripts/qf-sym.py reference/src/mobile/60-ui.js | rg 'renderSelbar|renderCanvas|renderTree|renderPalette|inspectorHTML'
python3 scripts/qf-sym.py reference/src/mobile/60-ui1.js | rg 'renderHome|renderAll|closeSheet|goTab'
python3 scripts/qf-sym.py reference/src/mobile/60-ui4.js | rg 'updateTouchDrop|startTouchDrag|tdCleanup'
grep -n 'data-act="sheet-open"\|data-act="blk-move"' reference/src/mobile/60-ui.js reference/src/mobile/60-ui4.js | head -10
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/mobile/20-body.html` | разметка `#stage`, панели, `#selbar`, `#mnav`, `#sheet` |
| mobile `60-ui.js` | `renderCanvas/renderSelbar/renderTree/renderPalette/inspectorHTML/problemsHTML/xmlTabHTML` |
| mobile `60-ui1.js` | `renderHome/renderTabContent/renderAll/renderSheet/renderCommitRegions/renderIdleUpdates`, `closeSheet/goTab` |
| mobile `60-ui2.js` | модалки/trash/prompt/toast, `makePresetNode/insertPal/delBlk/dupBlk/shiftBlk/openMoveTree/openMoveBlk` |
| mobile `60-ui4.js` | click/change/input/scroll/keydown handlers, touch-drag (`updateTouchDrop/startTouchDrag`), tree touch-drag |
| mobile `60-ui5.js` | tab swipe animation, `handleAndroidBack`, `openGoHomeConfirm` |
| `reference/src/mobile/10-styles.css` | стили `#selbar`, `#sheet`, `#mnav`, touch/compact |

## Инварианты

- `renderSelbar()`: пусто при `!sel` или `sel.type==="quest"`; для блока показывает
  контекст (`Шаг`/имя тега), кнопки `sheet-open`, `b-up`, `b-down`, `b-dup` (не для
  системного шага), `blk-move` (если `S.showBlockMoveButton`) и `b-del`.
- `renderAll()` показывает активную панель по `ui.mtab`; шторку перерисовывает
  выделенная `renderSheet()` (заголовок + `inspectorHTML()` + фокус/прокрутка),
  `renderSelbar()` вызывается в конце `renderCanvas()`; бейдж `#probBadge` — через
  `renderProbBadges()`.
- После `commit(fn,opts)` работает mobile-версия `renderCommitRegions(o)`:
  `{block}` → `refreshBlock`, `{head}` → `refreshCanvasHead`, `{treeRow}` →
  `refreshTreeQuestRow`, `{sheet}` → `renderSheet`; без `opts` — полный `renderAll`.
  Поиск `hq/tq` дебаунсится (`qfDebounce`, 90 мс), очистка — сразу; `b-col`
  обновляет один блок.
- `goTab(name)` ставит `ui.mtab` и вызывает `closeSheet()` перед `renderAll()`.
- Оранжевое выделение активного раздела — единый `#mnavInd`; `showTabPanes`/`syncNavIndicator` позиционируют его по кнопке и анимируют переход (`S.navIndAnim`, `S.navIndMs`, `S.navIndEase`, сброс/импорт в визуальном редакторе).
- Тап по `.blk` (canvas) не делает полный рендер: `sel={type:"block",id}` +
  `syncCanvasSel()` + `renderSelbar()`; шторку открывает `sheet-open`. Тап по
  `.hat` (`quest-props`) выбирает квест и открывает шторку.
- Долгое удержание (~320 мс, движение <8 px) запускает `startTouchDrag`; `touchmove` двигает ghost и вызывает `updateTouchDrop`; drop проверяет `canNest`/`isDesc` и делает `commit`.
- `suppressClick` блокирует синтетический click ~350 мс после touch-drag.
- `blk-move-pick` переносит блок в контейнер-приёмник (`commit` + `renderAll` + toast).
- `openModal` закрывает шторку (`closeSheet()`); при открытом canvas шторка показывается только если `ui.sheet===true`.

## Связи

- Мутации/модель: [step-tree.md](step-tree.md), [project-storage.md](project-storage.md).
- Инспектор: [block-editor.md](block-editor.md).
- Делегация/тосты/модалки: [ui-core.md](ui-core.md).
- Мост импорта/совместимость: [tauri-bridge.md](tauri-bridge.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Кнопки/поведение selbar | `renderSelbar` (`mobile/60-ui.js`) + click-кейсы (`mobile/60-ui4.js`) |
| Переключение вкладок | `goTab`/`renderAll` (`mobile/60-ui1.js`), `data-act="mtab"` |
| Анимация выделения разделов (`#mnavInd`) | `syncNavIndicator` (`mobile/60-ui5.js`), `showTabPanes` (`mobile/60-ui1.js`), CSS `#mnavInd` (`mobile/10-styles.css`) |
| Настройки анимации выделения | `mobile/40-plugins.js` (`openUiEditorMobile`), `desktop/20-body.html`/`60-ui3.js`, обработчики `uied-nav-ind-*` в `60-ui4.js` обоих таргетов, `shared/45-ui-settings.js` |
| Шторка свойств | `ui.sheet`, `closeSheet`, `renderSheet()` (в `renderAll` и точечно через `{sheet}`) |
| Touch-drag блоков | `startTouchDrag/updateTouchDrop/tdCleanup` (`mobile/60-ui4.js`) |
| Меню «Переместить в…» | `openMoveBlk/openMoveTree` (`mobile/60-ui2.js`), `blk-move-pick` (`60-ui4.js`) |

## Отличия desktop / mobile

- Desktop: рамка/Ctrl+клик, marquee, HTML5 DnD, hover, правая панель, клавиатурные шорткаты.
- Mobile: одиночный `sel`, тап, долгое удержание/ghost, `openMoveBlk`, `#mnav`, `#selbar`, шторка.

## Локальный смоук-чек

```bash
grep -n 'data-act="sheet-open"\|data-act="blk-move"\|data-act="mtab"' reference/src/mobile/60-ui.js reference/src/mobile/60-ui4.js | head -10
# в браузере/mobile: тап по блоку -> selbar; «Свойства» -> шторка; long-press drag работает.
```

## Touch DnD perf (этап 3)
- `60-ui4.js`: `qfTouchDragBuildCache/qfTouchDragEnsureRects` кэшируют шаги/rect-ы; `invalidateTouchDragCache` на scroll/resize; `.drop-inside` точечно. `touchmove` двигает ghost синхронно, но `updateTouchDrop` коалесцится через rAF (`scheduleTouchDragMove/flushTouchDragMove`); перед `touchend` план пересчитывается синхронно.
