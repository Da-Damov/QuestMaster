# Карточка: дерево шагов, палитра, мутации и DnD

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Всё, что меняет структуру квеста и проекта: дерево проекта/квестов, палитра
блоков, добавление/удаление/дублирование/сдвиг, выбор цели вставки, перенос
блоков (HTML5 DnD на desktop, touch-drag и меню на mobile), уникальность
системных шагов.

## Входной якорь

- `reference/src/desktop/60-ui.js` — `function insertPal(i){`

## Быстрый вход

```bash
grep -n 'SYS_STEPS\|function resolveTarget\|function makePresetNode\|function insertPal\|function delBlk\|function dupBlk\|function shiftBlk\|dragstart\|touchstart' reference/src/desktop/60-ui.js reference/src/mobile/60-ui.js
sed -n '1017,1048p' reference/src/desktop/60-ui.js
sed -n '1220,1266p' reference/src/desktop/60-ui.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| desktop | `resolveTarget`, `SHAPES`, `shapeFor`, `renderPalette` | 1017–1045 |
| desktop | `makePresetNode`, `insertPal`, `delBlk`, `deleteSelected`, `dupBlk`, `duplicateSelected` | 1220–1260 |
| desktop | `shiftBlk`, `openMoveTree` | 1261–1266 |
| desktop | `renderTree`, `renderCanvas` | 988–1016 |
| desktop | палитра/цель drop: `payloadSteps`, `updateDrop`, `as*` | 1489–1539 |
| desktop | `dragstart`/`dragend`/`dragover`/`drop` | 1542–1595 |
| mobile | `renderPalette`, `resolveTarget`, `SHAPES` | 1287–1314 |
| mobile | `makePresetNode`, `insertPal`, `delBlk`, `dupBlk`, `shiftBlk`, `openMoveTree`, `openMoveBlk` | 1493–1534 |
| mobile | `renderSelbar`, `renderTree`, `renderCanvas` | 1244–1286 |
| mobile | touch-драг: `tdCleanup`, `updateTouchDrop`, `startTouchDrag`, слушатели | 1714–1802 |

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
- `commit(fn)` — единственный путь мутаций с undo/redo и перерисовкой; после
  вставки палитры выделяется новый блок.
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
| Логика выбора места вставки | `resolveTarget` в обоих HTML |
| Вставка/удаление/дублирование/сдвиг | `insertPal`, `delBlk`, `dupBlk`, `shiftBlk` |
| Desktop DnD и зоны drop | `updateDrop`, `drop`, `blkHTML` (`data-drop`) |
| Mobile touch-драг/меню переноса | `updateTouchDrop`, `openMoveBlk`, `blk-move-pick` |
| Уникальность системных id | проверки в `insertPal`, `drop`/touchend, `change` id |

## Отличия desktop / mobile

- Desktop: дерево + холст + правая панель; множественное выделение, рамка,
  HTML5 drag-and-drop (`draggable`, `dataTransfer`), клавиатура Delete.
- Mobile: одна активная вкладка `#mnav`, палитра на вкладке «Блоки», тап по
  блоку, `#selbar`, шторка свойств, touch-drag с удержанием; кнопки ⤴/↑/↓/⧉/✕
  в selbar; перенос блока доступен и через модальный список `openMoveBlk`.
- В mobile нет `add-step`-кнопки в разметке; в обоих файлах case
  `add-step` существует, но `data-act="add-step"` не найден (см. RECON).

## Локальный смоук-чек

```bash
# статически:
grep -n 'data-act="pal-ins"\|data-act="b-up"\|data-act="b-del"\|data-pal=' reference/src/desktop/60-ui.js reference/src/mobile/60-ui.js | head
# в браузере (dist/index.html):
# 1) открыть квест, выбрать шаг/контейнер, вставить блок из палитры;
# 2) перетащить шаг между шагами (desktop) / удержать и перетащить (mobile);
# 3) попробовать вставить #start повторно — должно быть «уже есть в квесте»;
# 4) дубликат обычного шага получает уникальный id; удаление отменяется Undo.
```
