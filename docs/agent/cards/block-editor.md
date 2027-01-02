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
python3 scripts/qf-sym.py reference/src/desktop/60-ui.js | rg 'fieldHTML|cpickerHTML|inspectorHTML|problemsHTML|xmlTabHTML|renderRight'
grep -n 'data-act="opt-mode"\|data-act="rew-mode"\|data-fkey\|data-qkey' reference/src/desktop/60-ui4.js | head -20
grep -n 'function inspectorHTML\|function fieldHTML' reference/src/mobile/60-ui.js | head -10
```

## Границы

| Файл | Что |
|---|---|
| desktop `60-ui.js` | `fieldHTML`, `cpickerHTML/setPick/refreshPicker`, `gateQuestSteps`, `inspectorHTML`, `problemsHTML/xmlTabHTML/renderRight` |
| desktop `60-ui4.js` | change/input handlers (`cphex`, `qkey`, `fkey`) и click-кейсы (`opt-mode`, `rew-mode`, `ins-color`, `ins-nl`, `b-*`, `sel-*`) |
| mobile `60-ui.js` | `fieldHTML/cpickerHTML/...`, `inspectorHTML/problemsHTML/xmlTabHTML` |
| mobile `60-ui4.js` | change/input handlers и click-кейсы (мобильные) |

## Инварианты

- `fieldHTML(f,n)` поддерживает типы реестра: `select` (опции через `|`,
  пустое значение — «— не указано —»), `sprite` (список из
  `SPRITES[atlas||"GUI"]`), `step` (системные + id шагов квеста), `number`
  (`step="1"`), `decimal` (`inputmode="decimal"`), остальные — `input` с
  `list`/placeholder. Поля помечены `data-fkey` и `data-fuid`.
  Для полей плагинов `select` строится из `options` манифеста.
- `data` у тега с предметным атрибутом (`collect/remove/place`) рендерит
  `qfDataAttrHTML` (shared `31-registry-runtime.js`) и по умолчанию ВЫКЛЮЧЕН:
  наличие атрибута в модели (`hasOwnProperty(n.attrs,"data")`, даже если `""`)
  определяет `enabled`. Если `enabled=false`, показывается только чекбокс
  «Расширенный режим» (`data-act="cdata-adv"`, без inline onclick) и никакого
  контрола/палитры/селекта/input `data`; у новых блоков из палитры `data` нет.
  Клик `cdata-adv` включает режим (`attrs.data="0"`, если ключа не было или
  значение пустое), выключает — `delete attrs.data`; коммит перерисовывает
  `right` (desktop) / `sheet` (mobile). При `enabled=true` чекбокс отмечен и
  показан контрол: при `S.manualData` — числовой input «data»; для
  предмета-спавнера (`qfIsSpawnerItem`: `spawner`/`спавнер` или `SPAWNERS`) —
  select мобов из `MOB_DATA` («Моб (data)»); иначе — сетка 64 цветов
  `QF_BLOCK_COLORS` по индексу `parseInt(data,10)&63` («Цвет блока (data)»),
  кнопки `cdata-pick` (пишет индекс в `data`) и `cdata-clear` (сбрасывает
  значение в `""`, оставляя ключ — чекбокс остаётся включённым, XML без `data`).
  Импортированный/существующий блок с `data="..."` показывает чекбокс
  включённым. Смена `item` на теге с `data` включает `right`/`sheet` в
  change-коммите для перерисовки поля.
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
- `image`: смена `atlas` сбрасывает `sprite` на первый из `SPRITES[v]` (или `""`).
- `qkey="title"` через change вызывает `renameQuestRefs(old, new)`;
  `file` проверяет `.xml`, запрещённые символы и дубликат имени в проекте;
  изменение `gate.*` очищает `gate` в `null`, если оба поля пусты.
- Все изменения атрибутов/квеста идут через `commit`; `fkey="__text"` сохраняет
  `data-raw` текста (см. [text-editor.md](text-editor.md)).
- `data-cphex`: HEX нормализуется до `#RRGGBB`; невалидный возвращает
  `ui.pick` и тост «Нужен HEX вида #FFAA00».

## Входы, выходы, структуры

- Вход: `TAGS[tag]`, `activeQuest()`, `sel`/`selIds`, справочники `NPC/ITEMS/RECIPES/SPRITES/SYS_STEPS/TPL_COND`.
- Выход: HTML инспектора; мутации `n.attrs[k]`, `q.title/file/npc/daily/gate`, `n.text` через `commit`.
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
| Добавить тип поля/виджет | `fieldHTML` + `inspectorHTML` в `60-ui.js` |
| Логика смены типа опции/награды | `opt-mode`, `rew-mode` в click-делегации (`60-ui4.js`) |
| Валидация/перезапись атрибутов | change-делегация `data-fkey` (`60-ui4.js`) |
| Свойства квеста | `inspectorHTML` (`60-ui.js`) + `data-qkey` в change (`60-ui4.js`) |
| Групповые действия desktop | `sel-dup`/`sel-del`/`sel-clear`, `duplicateSelected`/`deleteSelected` (`60-ui1.js`/`60-ui4.js`) |

## Отличия desktop / mobile

- Desktop: инспектор — вкладка правой панели (`ui.rtab="ins"`), есть ветка
  мультивыделения `selIds.size>1`.
- Mobile: инспектор рендерится в `#sheetBody` при `ui.sheet===true`; поля те же, компактнее; мультивыделения нет.
- В mobile выбор свойств идёт через `sheet-open`/`quest-props`; `openModal` закрывает шторку.

## Локальный смоук-чек

```bash
grep -n 'data-fkey\|data-qkey\|data-act="opt-mode"\|data-act="rew-mode"' reference/src/desktop/60-ui4.js reference/src/mobile/60-ui4.js | head -20
# в браузере: смена id шага обновляет ссылки; option/reward переключаются; title обновляет ссылки.
```
