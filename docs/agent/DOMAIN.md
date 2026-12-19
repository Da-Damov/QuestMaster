# DOMAIN — предметная область QuestForge (Cube Story 15)

Актуально на момент коммита `0e4e5e0`. Источники: `data/registry.xml`,
`reference/questforge-desktop.html` (экспорт/импорт/валидатор),
`reference/questforge-mobile.html` (те же правила) и `scripts/prepare-web.sh`.
Отдельного `docs/guide-quest-xml.md` в репозитории **не обнаружено**.

## 1. Что редактирует QuestForge

Редактор собирает XML-файлы квестов для игры Cube Story 15 и раскладывает их
по папкам проекта. Внутренняя модель (`docs/agent/cards/project-storage.md`):

- проект: `{id, name, tree, modified, dir?, diskFiles?}`;
- папка: `{id, type:"folder", name, children}`;
- квест: `{id, type:"quest", file, title, npc, daily, gate, steps}`;
- блок: `{id, tag, attrs, children, text}` — `id` внутренний, не равен `attrs.id`.

`file` — имя XML-файла (должно оканчиваться на `.xml`), `title` — заголовок
квеста, `npc` — системное имя NPC, `daily` — флаг `<daily/>`, `gate` — условие
`<complete>`.

## 2. XML-формат квеста

Экспорт (`questXML`, desktop:677 / mobile:935):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<quest npc="Wizard" title="Название">
  <complete quest="Другой квест" step="его_шаг"/>
  <daily/>
  <step id="#start">
    ...
  </step>
</quest>
```

- Атрибуты `npc` и `title` обязательны в шапке экспорта; пустые значения
  экранируются `escA`.
- `<complete .../>` выводится только при непустом `gate` (`quest` и/или `step`).
- `<daily/>` выводится при `daily:true`.
- Далее шаги квеста. `questXML` разделяет шаги **одной пустой строкой**
  (`join("\n\n")`).
- В `nodeXML` дочерние блоки первого уровня внутри `<step>` тоже разделяются
  одной пустой строкой (`sep = dep===1 && tag==="step" ? "\n\n" : "\n"`).
  Вложенность уровня 2+ (`option`, `reward`, `info`, ...) идёт без пустых строк.
- Не-текстовые теги без детей выводятся самозакрывающимися (`<daily/>`,
  `<spawn .../>`). Текстовые теги (`text="true"`) выводят текст; для
  `intro/desc/finish` без детей и с текстом возможна однострочная запись.

## 3. Реестр тегов (`data/registry.xml`)

Каждый `<tag>` задаёт `name`, `ru`, `category`, `family`, `kind`,
опциональные `hasinside`, `text`, `condition`; внутри — `<description>`,
`<attr key ru type required default placeholder list options>` и
`<allowed>`. Парсер в HTML читает и `<attr>`, и `<attribute>`
(`querySelectorAll("attr,attribute")`).

Категории (`CATS`, desktop:401 / mobile:664): `step`, `tpl`, `option`, `cond`,
`act`, `text`, `journal`, `reward`, `fx`. Семейства (`fam`): `step`, `node`,
`cond`, `param`.

### Шаги и шаблоны

- `step` — страница квеста, `kind:"c"`, `allowed`: `intro desc label item recipe
  row image option info rewards fade condition`.
- Шаблонные шаги (`family:"step"`, `condition`): `killstep` (`kill`),
  `collectstep` (`collect`), `removestep` (`remove`), `craftstep` (`craft`),
  `consumestep` (`consume`). Валидатор требует в шаблоне только «своё»
  условие (кроме `complete`), **одну** кнопку и запрещает авто-опции.
- Системные id шагов: `#start`, `#end`, `#end_dark_side`; служебные переходы
  `SYS_STEPS = ["#close", "#undef", "#start", "#end", "#end_dark_side"]`.
  Повтор системного id запрещён; id обычных шагов уникальны в пределах квеста,
  при переименовании ссылки `to`/`auto` переписываются.

### Опции, условия, действия, тексты

- `option`: кнопка (`to` + `text`) или авто-опция (`auto` + `check`, опц.
  `start`). `to` и `auto` взаимоисключающие. Кнопок в шаге ≤ 4; авто-опции без
  лимита (в игре идут ниже кнопок).
- `delay` — парный тег к `start` авто-опции; `delay/@sec` должен совпадать с
  `start`.
- Условия (`family:"cond"`): `kill`, `death`, `collect`, `remove`, `place`,
  `breakblock`, `craft`, `mount`, `consume`, `pet`, `speak`, `complete`,
  `existmobs` (+ `inverse`), `click`, `window`, `useteleporter`, `look`, `walk`,
  `jump`, `condition` (ветка по управлению; без `type` — сенсор).
- Действия/награды: `spawn`, `clearmobs`, `spawnmobs`, `start`, `attention`,
  `teleport`, `reward`, `journal`, `notify` (только внутри `option`).
- Текстовые/журнальные/наградные: `intro`, `desc`, `finish`, `label`, `item`,
  `recipe`, `row`, `image`, `info`, `journal`, `replace`, `append`, `rewards`.
  `replace`/`append` разрешены внутри `intro/desc/finish` и содержат `info`;
  `info` — цели, label, иконки; `row` внутри `info` ломает вывод (валидатор
  даёт error).
- Эффекты/HUD (`family:"fx"/"param"`): `fade` → `color`; `lerp` → `from`/`to`,
  в каждом обязательны `rotation`, `scale`, `position`; `scale`, `position`,
  `rotation`, `color`, `persist`; `label`/`image` допускают `scale position
  rotation color persist lerp`.
- `condition` (UI-ветка) содержит `option label intro desc`.

## 4. Специальные правила сериализации (`attrStr`)

Атрибуты перебираются в порядке реестра; пустые/неопределённые пропускаются.

- `option`: если есть `auto` — не выводятся `to`,`text`; иначе не выводятся
  `auto`,`check`,`start`.
- `complete`: при непустом `count` не выводятся `quest`,`step`.
- `reward`: `mode` не выводится; для `exp` — только `exp`, для `item` —
  `item`/`count`, для `recipe` — `recipe`/`type`.
- `color`: при заданном `name` не выводятся `r`,`g`,`b`,`a`.

## 5. Валидатор (`validate`, desktop:858–917 / mobile:1116–1176)

Кэш `_valCache`; результат — массив `{sev,msg,q,file,uid}` (`error`/`warn`).
Правила:

- Ошибки: пустой `title`; файл не `.xml`; дубликат имени файла в проекте; нет
  `#start`; нет `#end` и нет `#end_dark_side`; дубликаты id шагов; неизвестный
  тег; незаполненный обязательный атрибут; недопустимый ребёнок по `allowed`
  (кроме условия шаблона); >4 кнопок в шаге; шаблон: чужая cond, авто-опция,
  >1 кнопки; `row` в `info`; `option` с `to` и `auto` одновременно; не указан
  переход; переход на несуществующий шаг; запятая в `check`; `count` ≤ 0 или
  не число для count-условий; `complete` с `count` и `quest/step` сразу;
  `lerp` без `from`/`to` или без `rotation/scale/position`.
- Предупреждения: `gate.quest` не найден среди title; шаг без текста и без
  первой авто-опции `#close`; кнопка «Назад» из `#end` при наличии `kill`;
  >3 `spawn` одного моба в шаге; `existmobs+inverse` выше опции с `kill`;
  `daily`: `complete/@count` в опциях должны идти по убыванию; цель в `info`
  не совпадает ни с одной авто-опцией; `speak`/`consume` в `info`; `delay` не
  совпадает со `start` или `start` без `delay`; `remove` в авто-опции;
  самоперезапуск шага в авто-опции без `delay`.

## 6. Маркеры цвета в тексте

- В текстах блоков (и `title` квеста) используются `[RRGGBB]…[-]`; вложенные
  маркеры поддерживаются стопкой (см. `paintText`, `visibleUnits`).
- По умолчанию (`ui.syms === false`) маркеры не показываются и не занимают
  место: цвет применяется к тексту, редактирование идёт по видимому тексту
  (`stripMarkers`, `applyVisibleEdit`, `wrapVisibleColor`).
- Галочка «Служебные символы» (`data-act="toggle-syms"`, `ui.syms`) показывает
  маркеры служебно и переключает редактирование на сырой текст.
- Вставлять цвет/перенос помогают кнопки `ins-color`, `ins-nl`; выбор цвета —
  HEX-палитра (`cpickerHTML`, `setPick`, `cpMove`).

## 7. Импорт и проекты

- Импорт принимает папку/набор `.xml`: `parseQuestXML` (DOMParser, проверка
  `parsererror`, корень `quest`), `buildImportedProject` (сортировка путей,
  только `.xml`), `finishImportProject` (добавляет проект, сбрасывает undo).
- `cleanWrappedXMLText` / `cleanMixedXMLText` убирают общий отступ
  многострочного текста.
- Если проект открыт из папки, изменения сохраняются в `localStorage` и
  синхронизируются в неё (`syncProjectFolder` → `web/bridge.js` или
  `__TAURI__`; в браузере остаётся локальное сохранение).

## 8. Проверенные ограничения и вопросы

- Справочники `colors_text.json`, `ui_ids.json`, `sprites.json` ожидаются
  `prepare-web.sh`, но в `data/dictionaries/` отсутствуют; `pets.json` есть, но
  не маппится. Зона `data/` не изменялась.
- В `reference/questforge-desktop.html` пустой `REGISTRY_XML`; рабочий
  desktop-файл получается через `scripts/prepare-web.sh` (`dist/index.html`).
  В `dist/` уже есть сгенерированные файлы (в `.gitignore`).
