# DOMAIN — предметная область QuestForge (Cube Story 15)

Актуально на 2026-12-30 (ветка `slop`). Источники: `data/registry.yaml`,
`reference/src/shared/50-xml-core.js` (XML core), `reference/src/shared/50-validate.js` (валидатор),
`reference/src/desktop|mobile/50-xml-io.js` (импорт-обвязка) и `scripts/prepare-web.sh`.
Краткий фактологичный гайд: `docs/guide-quest-xml.md`.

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

Экспорт (`questXML`, `reference/src/shared/50-xml-core.js`):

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

## 3. Реестр тегов (`data/registry.yaml`)

Каждый тег задаёт `name`, `ru`, `cat`, `fam`, `kind`, опциональные
`text`, `condAttr`, `hasinside`, `desc`; внутри — `attributes[]` (`key/ru/type/required/default/placeholder/list/options`)
и `allowed[]`. Рантайм читает YAML через `qfYamlParse` (`reference/src/shared/29-qf-yaml.js`), а не XML DOMParser.

Категории (`CATS`, `reference/src/shared/31-registry-runtime.js`): `step`, `tpl`, `option`, `cond`,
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

## 5. Валидатор (`validate`, `reference/src/shared/50-validate.js`)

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

- В source-модулях `REGISTRY_YAML` — пустая заглушка между маркерами; рабочий
  реестр/словари подставляются в `dist/index.html` сборкой (`scripts/prepare-web.sh`).
- `dist/` генерируется и не коммитится (`.gitignore`).
