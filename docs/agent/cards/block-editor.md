# Карточка: инспектор и редактор блоков

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Правая панель/шторка свойств: редактирование атрибутов выбранного блока,
свойств квеста (`title`, `file`, `npc`, `daily`, `gate`), переключателей
«Кнопка/Авто-опция» и режима награды, выбор значений из справочников,
управление порядком/дублированием/удалением выбранного блока.

## Входной якорь

- `reference/src/desktop/60-ui.js` — `function inspectorHTML(){`

## Быстрый вход

```bash
grep -n 'function fieldHTML\|function inspectorHTML\|data-act="opt-mode"\|data-act="rew-mode"\|data-fkey\|data-qkey' reference/src/desktop/60-ui.js reference/src/mobile/60-ui.js | head -30
sed -n '1049,1132p' reference/src/desktop/60-ui.js
sed -n '1370,1390p' reference/src/desktop/60-ui.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| desktop | `fieldHTML` | 1049–1058 |
| desktop | `cpickerHTML`, `setPick`, `refreshPicker` | 1059–1074 |
| desktop | `inspectorHTML` | 1075–1121 |
| desktop | `problemsHTML`, `xmlTabHTML`, `renderRight` | 1122–1132 |
| desktop | change: `cphex`, `qkey`, `fkey` | 1370–1390 |
| desktop | click-кейсы `opt-mode`, `rew-mode`, `ins-color`, `ins-nl`, `b-*`, `sel-*` | 1278–1369 |
| mobile | `fieldHTML`/`cpickerHTML` | 1318–1333 |
| mobile | `inspectorHTML`, `problemsHTML`, `xmlTabHTML` | 1344–1390 |
| mobile | change: `cphex`, `qkey`, `fkey` | 1644–1664 |

## Инварианты

- `fieldHTML(f,n)` поддерживает типы реестра: `select` (опции через `|`,
  пустое значение — «— не указано —»), `sprite` (список из
  `SPRITES[atlas||"GUI"]`), `step` (системные + id шагов квеста), `number`
  (`step="1"`), `decimal` (`inputmode="decimal"`), остальные — `input` с
  `list`/placeholder. Поля помечены `data-fkey` (имя атрибута) и `data-fuid`.
  Для полей плагинов `select` строится из `options` манифеста (ввод ограничен).
- Инспектор показывает: нет квеста → заглушку; несколько выбранных (desktop)
  → групповые действия `sel-dup`/`sel-del`/`sel-clear`; выбран квест → поля
  `data-qkey="title|file|npc|daily|gate.quest|gate.step"`; иначе — поля
  выбранного блока и кнопки `b-up`, `b-down`, `b-dup`, `b-del`.
- Для системного шага (`#start`, `#end`, `#end_dark_side`) поле id
  заблокировано, кнопка дубликата `disabled`. Для обычного шага изменение id
  проверяет пустоту, запрет новых системных id, дубликат и переписывает
  ссылки `option/@to` и `option/@auto` с старого id на новый.
- `opt-mode`: перевод в auto удаляет `to`/`text` и задаёт `auto=""`,
  `check="0.5"`; обратно — удаляет `auto`/`check`/`start`, ставит
  `to="#close"`, `text` по умолчанию `"Ок"`.
- `rew-mode`: меняет `attrs.mode`; при `exp` без значения ставит `exp="100"`.
  `attrStr` затем выводит только атрибуты выбранного режима.
- `image`: смена `atlas` сбрасывает `sprite` на первый из `SPRITES[v]`
  (если список пуст — `""`).
- `qkey="title"` через change сохраняет raw-текст и вызывает
  `renameQuestRefs(old, new)`; `file` проверяет `.xml`, запрещённые символы
  `\/:*?"<>|` и дубликат имени в проекте; изменение `gate.*` очищает `gate`
  в `null`, если оба поля пусты.
- Все изменения атрибутов/квеста идут через `commit(fn)` (undo/redo, save,
  renderAll); `fkey="__text"` сохраняет `data-raw` текста (см.
  [text-editor.md](text-editor.md)).
- `data-cphex`: HEX нормализуется до `#RRGGBB`; невалидный возвращает
  `ui.pick` и тост «Нужен HEX вида #FFAA00».

## Входы, выходы, структуры

- Вход: `TAGS[tag]` (описание, `attrs`, `text`), `activeQuest()`, `sel`/`selIds`,
  справочники `NPC`, `ITEMS`, `RECIPES`, `SPRITES`, `SYS_STEPS`,
  `TPL_COND`.
- Выход: HTML инспектора; мутации `n.attrs[k]`, `q.title/file/npc/daily/gate`,
  `n.text` через `commit`.
- `problemsHTML()` рендерит [`validate()`](xml-import.md); `xmlTabHTML()` рендерит
  `hlXML(questXML(q))`; `renderRight()` переключает вкладки desktop.

## Связи

- Текст/маркеры/палитра цвета: [text-editor.md](text-editor.md).
- Валидатор и импорт: [xml-import.md](xml-import.md).
- Экспорт: [xml-export.md](xml-export.md).
- Mobile-панель: [mobile-ui.md](mobile-ui.md).
- Плагины (поля/валидация): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить тип поля/виджет | `fieldHTML` + рендер в `inspectorHTML` |
| Логика смены типа опции/награды | `opt-mode`, `rew-mode` в click-делегации |
| Валидация/перезапись атрибутов | change-делегация `data-fkey` |
| Свойства квеста | `inspectorHTML` + `data-qkey` в change |
| Групповые действия desktop | `sel-dup`/`sel-del`/`sel-clear`, `duplicateSelected`/`deleteSelected` |

## Отличия desktop / mobile

- Desktop: инспектор — вкладка правой панели (`ui.rtab="ins"`), есть ветка
  мультивыделения `selIds.size>1` и кнопки группы.
- Mobile: инспектор рендерится в `#sheetBody` при `ui.sheet===true`; заголовок
  шторки — тип квеста/блока; поля те же, но компактнее; мультивыделения нет.
- В mobile `change`-обработчик тот же по смыслу; отличия — отступы и номера
  строк.
- В mobile выбор свойств идёт через кнопку selbar `sheet-open` / `quest-props`;
  модалки принудительно закрывают шторку (`openModal` → `closeSheet`).

## Локальный смоук-чек

```bash
grep -n 'data-fkey\|data-qkey\|data-act="opt-mode"\|data-act="rew-mode"' reference/src/desktop/60-ui.js reference/src/mobile/60-ui.js | head -20
# в браузере:
# 1) выбрать шаг → изменить id у обычного шага: ссылки to/auto обновились;
# 2) переключить опцию в авто и обратно — атрибуты to/text vs auto/check/start;
# 3) reward exp/item/recipe — меняется набор полей;
# 4) изменить title квеста — ссылки complete/start с тем же title обновились.
```
