# Карточка: мобильный UI — selbar, шторка, навигация, тач-жесты

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Мобильная компоновка: нижняя навигация `#mnav`, панели проекте/холст/блоки/XML/проверка,
выделение блоков по тапу, нижняя панель выделенных действий (`#selbar`),
шторка свойств (`#sheet`), замена HTML5 drag-and-drop на долгое удержание
и перетаскивание с ghost.

## Входной якорь

- `reference/src/mobile/60-ui.js` — `function renderSelbar(){`

## Быстрый вход

```bash
grep -n 'id="selbar"\|id="sheet"\|id="mnav"\|function renderSelbar\|function renderAll\|function openMoveBlk\|function startTouchDrag\|touchstart' reference/src/mobile/60-ui.js
sed -n '13,28p' reference/src/mobile/60-ui.js
sed -n '210,238p' reference/src/mobile/60-ui.js
sed -n '1300,1378p' reference/src/mobile/60-ui.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| mobile | разметка: `#stage`, панели, `#selbar`, `#mnav`, `#sheet` | 293–376 |
| mobile | `#selbar` | 56 (`20-body.html`) |
| mobile | `#sheet` | 77+ (`20-body.html`) |
| mobile | `#mnav` (Проект, Холст, Блоки, XML, Проверка) | 68+ (`20-body.html`) |
| mobile | `renderSelbar` | 13–28 |
| mobile | `renderAll`: переключение панелей, `#sheet`, бейдж валидатора | 210–236 |
| mobile | `closeSheet`, `goTab` (закрывает шторку) | 237–238 |
| mobile | `openMoveBlk`: модальный список допустимых мест для блока | 449–455 |
| mobile | touch-слушатели и таймер 320 ms | 1184–1378 |
| mobile | canvas click — выбор блока; нет hover-подсветки | 1300–1340 |

## Инварианты

- Мобильный выбор: тап по `.blk` — `sel={type:"block",id}`; тап по пустому
  месту — снятие выделения; множественного выделения нет.
- `#selbar` скрыт, если нет `sel` или блок не найден. Для блока показывает:
  тип (`<Шаг>`/`<Опция>` и т.п.), `⚙ Свойства`, `↑`, `↓`, `⤴`,
  `⧉`, `✕`. Для квеста — `⚙ Свойства`. Кнопка `⧉` для системного шага
  отключена; `✕`/`↑`/`↓`/`⤴` работают только для выбранного блока.
- `⚙ Свойства` (`sheet-open`) или `quest-props` открывает шторку; закрытие —
  `sheet-close` или scrim. `goTab` и `openModal` закрывают шторку.
- Шторка содержит `inspectorHTML()` (см. [block-editor.md](block-editor.md));
  при открытой шторке сохраняется/восстанавливается фокус текста.
- Навигация `#mnav` + `mtab`: слоты `tree`, `canvas`, `blocks`, `xml`, `check`.
  `goTab(t)` переключает панель и закрывает шторку.
- Свайпы разделов: `touchstart/move/end` на `#stage` (`tabSwipe`/`tabFx`)
  переключают соседнюю видимую вкладку `#mnav` при `S.swipeTabs` и
  горизонтальном свайпе не короче `S.swipeTabsPx` (20–200 px, дефолт 60);
  игнорируются модалки/шторка/вертикальный жест/активный touch-drag,
  клик после свайпа подавляется (`suppressClick`, 350 ms). При
  `S.swipeAnim` переход анимируется (`S.swipeAnimType`: slide/parallax/fade/zoom,
  `S.swipeAnimMs` 80–800 мс); `S.swipeFollow` временно показывает целевую
  `.tabpane` с имеющимся DOM и ведёт её за пальцем, затем доводка/возврат
  через WAAPI с очисткой inline-стилей. Тяжёлый `renderTabContent` цели
  (`check`/`canvas`) не вызывается синхронно на старте жеста: он откладывается
  до старта settle-анимации (двойной `requestAnimationFrame`/fallback 120 мс)
  и выполняется один раз; `endTabFx` при commit переключает панели без
  полного `renderAll()`. В `focus` пресете `check` исключён из свайп-порядка.
  При выключенной анимации — мгновенный `goTab`. Настройки — визуальный
  редактор (mobile и desktop), секция «Навигация».
- Тач-драг: `touchstart` на `.blk` фиксирует начало; если движение >10 px без
  активного drag — отменяет; через ~320 ms (`tdTimer`) срабатывает
  `startTouchDrag`: создаётся ghost-клон, исходник получает `dragging`,
  включается автопрокрутка (`asTick`). `touchmove` обновляет ghost и
  вычисляет цель через `updateTouchDrop`. `touchend` с активным drag и
  валидным планом — `commit` перемещения; `touchcancel`/нет плана — отмена.
- После активного drag `suppressClick=true` на 350 ms, чтобы тап не сработал.
- Мобильная замена drop для шагов — между шагами квеста; для контейнеров —
  внутри/после блоков; блок нельзя вкладить в себя/потомка.
- Нет hover-подсветки блоков; выбор и перетаскивание только через тач/кнопки.
- Нет клавиатурных шорткатов редактирования; только Esc, Enter в промптах,
  `iddqd`.
- Android Back (`handleAndroidBack`): при открытой модалке — `cancelModalLayer`
  для верхнего слоя или `requestModalClose`; guard выхода без сохранения
  (`#psName`, переименования проекта/папки/квеста) возвращает фокус в поле,
  а отмена подтверждения корзины оставляет корзину открытой.
- Caret папок в дереве — 22px (desktop 20px). Диалог настроек
  «Программы/Проекта» центрирован (`justify-content:center;padding-left:30px`).

## Входы, выходы, структуры

- `ui` (вид, `sheet`, `mtab`, `pcat`, `pq`, `hq`, `tsort`, `zoom` и др.) и `sel`.
- DOM: `#selbar`, `#sheet`, `#sheetBody`, `#mnav`, паутины `#paneTree`,
  `#paneCanvas`, `#paneBlocks`, `#paneXml`, `#paneCheck`.
- Вход touch-событий: `touchstart`, `touchmove`, `touchend`, `touchcancel`.

## Связи

- Выбор блока и редактирование: [block-editor.md](block-editor.md),
  [text-editor.md](text-editor.md).
- Перемещение блоков: [step-tree.md](step-tree.md).
- Общая делегация и модалки: [ui-core.md](ui-core.md).
- Внешний вид и цвет-схема: [ui-core.md](ui-core.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Новая нижняя кнопка навигации | `data-act="mtab" data-tab="..."` в `#mnav` + `case"mtab"` |
| Новая кнопка в selbar | шаблон `renderSelbar` + соответствующий `case` |
| Новая точка входа шторки | `#sheet`/`renderAll`/`openModal` |
| Новый тач-жест | `startTouchDrag`, `updateTouchDrop`, слушатели в 1714–1802 |
| Мобильная компоновка | разметка `<body>` и CSS |

## Отличия desktop / mobile

- Desktop: рамка ЛКМ/Ctrl+клик, marquee, HTML5 dragstart/dragover/drop, hover,
  панель right-переключений (`rtab`), клавиатурные шорткаты.
- Mobile: только один блок (`sel`), тап, долгое удержание, ghost и
  `openMoveBlk` как альтернатива, `#mnav` вместо right-панели, `#selbar`,
  шторка вместо right-инспектора.
- Тексты/структуры логики одинаковы; отступы и номера строк смещены.

## Локальный смоук-чек

```bash
grep -n 'data-act="mtab"\|data-act="sheet-open"\|data-act="blk-move"' reference/src/mobile/60-ui.js | head -20
# в браузере на mobile/эмуляторе (dist/index.html):
# 1) открыть квест, тап по блоку — виден #selbar с ⤴/↑/↓;
# 2) тап «⚙ Свойства» — шторка с инспектором; закрытие/переход вкладки закрывает шторку;
# 3) удержать блок ~0,4 сек и перетащить к другой позиции — блок переместился;
# 4) в мобильном браузере без нативного input.webkitdirectory проверить импорт папки.
```
