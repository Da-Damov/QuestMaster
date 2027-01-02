# Карточка: дерево шагов, палитра, мутации и DnD

Актуально на 2027-01-01 (ветка `slop`, этап 1 оптимизации). Назад: [INDEX](../INDEX.md).

## Назначение

Всё, что меняет структуру квеста и проекта: дерево проекта/квестов, палитра
блоков, добавление/удаление/дублирование/сдвиг, выбор цели вставки, перенос
блоков (HTML5 DnD на desktop, touch-drag и меню на mobile), уникальность
системных шагов.

## Входной якорь

- `reference/src/desktop/60-ui1.js` — `function insertPal(i){`

## Быстрый вход

```bash
python3 scripts/qf-sym.py reference/src/desktop/60-ui.js | rg 'resolveTarget|renderPalette|renderTree|renderCanvas'
python3 scripts/qf-sym.py reference/src/desktop/60-ui1.js | rg 'makePresetNode|insertPal|delBlk|dupBlk|shiftBlk|openMoveTree'
python3 scripts/qf-sym.py reference/src/desktop/60-ui4.js | rg 'payloadSteps|updateDrop|asStart|asStop'
grep -n 'dragstart\|dragover\|drop' reference/src/desktop/60-ui4.js | head -10
```

## Границы

| Файл | Что |
|---|---|
| desktop `60-ui.js` | `renderCanvas`, `renderTree`, `resolveTarget`, `SHAPES/shapeFor`, `renderPalette/filterPalette` |
| desktop `60-ui1.js` | `makePresetNode`, `insertPal`, `delBlk/deleteSelected`, `dupBlk/duplicateSelected`, `shiftBlk`, `openAddNode/openMoveTree` |
| desktop `60-ui4.js` | click/change/input/keydown/pointer handlers, `payloadSteps/updateDrop`, dragstart/dragover/drop, автоскролл |
| mobile `60-ui.js` | `renderCanvas/renderSelbar/renderTree`, `resolveTarget`, `SHAPES/shapeFor`, `renderPalette/filterPalette` |
| mobile `60-ui2.js` | `makePresetNode/insertPal/delBlk/dupBlk/shiftBlk/openMoveTree/openMoveBlk` |
| mobile `60-ui4.js` | обработчики, touch-drag (`tdCleanup/updateTouchDrop/startTouchDrag`), tree touch-drag |

## Инварианты

- Шаги (`STEP_TAGS`, `family:"step"`) живут только на верхнем уровне
  `q.steps`; остальные блоки — только внутри контейнера, чей `TAGS[...].allow`
  содержит тег.
- `resolveTarget(tag)`: для шага — перед `#end` (или после выделенного
  шага верхнего уровня); для блока — в конец выбранного контейнера или после
  него в родителе, если родитель разрешает тег. Для плагинных блоков проверка
  использует базовый тег (`pluginBaseTag`). Без подходящего контекста вставка
  недоступна.
- Системные id `#start`, `#end`, `#end_dark_side` уникальны: палитра/DnD
  проверяют `q.steps.some(s=>s.attrs.id===id)` и показывают/пишут
  «Шаг {id} уже есть в квесте»; дубликат системного шага отключён (`disabled`).
  Системные шаги можно добавлять, перетаскивать и ставить в любое место как
  обычные шаги.
- Обычные id шагов уникальны; `uniqStepId(q, base)` добавляет `_2`, `_3`…
  `makePresetNode` присваивает id шаблонам/новым шагам; `dupBlk` для шагов
  генерирует `..._copy` уникальным.
- Перемещение запрещает вложить контейнер в себя/потомка (`isDesc`), квест в
  квест, папку в себя; drop-проверка: `parentUid` должен существовать,
  `TAGS[parent.tag].allow.includes(tag)`.
- `commit(fn, opts?)` — единственный путь мутаций с undo/redo; после вставки
  палитры выделяется новый блок. Внутри того же `commit` после вставки
  условия (`kill/collect/remove/place/breakblock/craft/mount/consume/pet`)
  вызывается `qfAutoAddInfoForCond(q,node,parentUid)` (shared
  `39-plugin-shared.js`): при `S.autoInfo!==false` находит шаг-предок, проверяет
  `allow: info` (шаблоны без `info` пропускаются), создаёт/дополняет `info`
  в конце шага копией условия с новыми id; вложенность в существующий `info`
  и дубли по тегу+атрибутам пропускаются. Вызов есть в `insertPal` обоих
  таргетов и desktop drop палитры. Горячие правки (`data-fkey`/`__text`, сворачивание,
  режимы option/reward, цвет) передают регионы и не пересобирают весь проект:
  `{block:uid}` → `refreshBlock(uid)` (целевая `.blk` заменяется через outerHTML,
  фолбэк — полный `renderCanvas`), `{right}`/`{sheet}` — когда нужно перестроить
  инспектор (смена `mode`, `atlas`, вставка цвета/переноса). Смена `id` шага и
  title квеста требуют `{canvas}` (переписываются ссылки/подписи). Структурные
  add/del/dup/move/DnD и навигация вызывают commit без opts → полный `renderAll`.
- Клик `b-col` (сворачивание/разворачивание) тоже использует `refreshBlock(d.id)`
  вместо полного `renderCanvas`; состояние `ui.colB/expB` читается в `blkHTML`.
- `refreshBlock` живёт в target `50-xml-io.js` рядом с `blkHTML` и учитывает
  `flatTop` (первый ребёнок контейнера); делегированные обработчики и DnD на
  document/`#canvas` переживают замену outerHTML.
- Удаление блока/шага показывает тост с «Отменить» (`undo`), если применимо;
  удаление проекта — с восстановлением `lastDeleted`.
- Desktop: multi-select через Ctrl+клик и рамку ЛКМ (`marquee`, `selIds`);
  перетаскивание любого выбранного переносит всю группу (`topSelected`).
- Mobile: только одиночный `sel`; долгое удержание ~320 мс запускает
  touch-драг с ghost, автопрокруткой и той же проверкой допустимости; после
  drag `suppressClick` на 350 мс. Альтернатива — кнопка ⤴ (`openMoveBlk`).

## Входы, выходы, структуры

- Вход: `PALETTE[i]` (`{tag, ru, sys?, preset:{attrs, kids}}`), выбранный
  блок/контекст, координаты drop (desktop/touch).
- Выход: мутация `q.steps`/`children`/`proj().tree` через `commit`, обновление
  `sel`/`selIds`, перерисовка `renderAll`/`renderCanvas`/`renderTree`.
- `makePresetNode`: раскрывает `__cond` в тег условия из `TPL_COND` с
  дефолтами из справочников, `__rewards` — в `rewards` с `reward exp 50`.
- `payloadSteps`: проверяет, что перетаскиваемый payload (палитра/блок/группа)
  состоит из шагов — тогда цель вычисляется между шагами, включая
  `#end`/`#end_dark_side`.

## Связи

- Пресеты палитры и реестр: [registry-dicts.md](registry-dicts.md).
- Инспектор/свойства: [block-editor.md](block-editor.md).
- Модель/хранение/undo: [project-storage.md](project-storage.md).
- Мобильные шторка/selbar: [mobile-ui.md](mobile-ui.md).
- Плагины (базовый тег, вставка): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить/изменить пресет палитры | `buildPalette` (см. registry-dicts) |
| Логика выбора места вставки | `resolveTarget` в `60-ui.js` обоих таргетов |
| Вставка/удаление/дублирование/сдвиг | `insertPal/delBlk/dupBlk/shiftBlk` (`desktop/60-ui1.js`, `mobile/60-ui2.js`) |
| Desktop DnD и зоны drop | `updateDrop`, dragstart/drop (`desktop/60-ui4.js`), `blkHTML`/`refreshBlock` (`50-xml-io.js`) |
| Точечная перерисовка блока/шапки/строки | `refreshBlock` (`50-xml-io.js`), `refreshCanvasHead`/`refreshTreeQuestRow` (`60-ui.js`), `renderCommitRegions` (`60-ui1.js`) |
| Mobile touch-драг/меню переноса | `updateTouchDrop/startTouchDrag/openMoveBlk` (`mobile/60-ui4.js`, `mobile/60-ui2.js`) |
| Уникальность системных id | проверки в `insertPal`/drop/touchend + change id (`60-ui4.js`) |

## Отличия desktop / mobile

- Desktop: дерево + холст + правая панель; множественное выделение, рамка,
  HTML5 drag-and-drop (`draggable`, `dataTransfer`), клавиатура Delete.
- Mobile: одна активная вкладка `#mnav`, палитра на вкладке «Блоки», тап по
  блоку, `#selbar`, шторка свойств, touch-drag с удержанием; кнопки ⤴/↑/↓/⧉/✕
  в selbar; перенос блока доступен и через модальный список `openMoveBlk`.
- В mobile нет `add-step`-кнопки в разметке; case `add-step` существует в `60-ui4.js`, но `data-act="add-step"` в разметке не найден.

## Локальный смоук-чек

```bash
grep -n 'data-act="pal-ins"\|data-act="b-up"\|data-act="b-del"\|data-pal=' reference/src/desktop/60-ui4.js reference/src/mobile/60-ui4.js | head
# в браузере: вставить блок, перетащить шаг, повтор #start -> «уже есть в квесте», dup шага уникален, undo работает.
```

## DnD perf (этап 3)
- Desktop (`60-ui4.js`): `qfDragBuildCache/qfDragEnsureRects` кэшируют шаги/rect-ы на dragstart; `invalidateDragCache` на scroll/resize; `.drop-inside` снимается точечно. `dragover` коалесцится через rAF (`scheduleDragOver/flushDragOver`), `drop` делает синхронный `updateDrop` для актуального плана.
