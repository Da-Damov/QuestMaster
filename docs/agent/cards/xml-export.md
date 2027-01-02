# Карточка: экспорт XML и ZIP

Актуально на 2026-12-30 (ветка `slop`, Stage 4 shared-core). Назад: [INDEX](../INDEX.md).

## Назначение

Сериализация внутренней модели проекта в XML-файлы квестов (интерфейс к игре),
подсветка XML во вкладке, копирование одного квеста и скачивание XML/ZIP.

## Входной якорь

- `reference/src/shared/50-xml-core.js` — `function attrStr(n){`

## Быстрый вход

```bash
grep -n 'function attrStr\|function nodeXML\|function questXML\|function hlXML\|function xmlOfTag\|function zipStore\|function download' reference/src/shared/50-xml-core.js
python3 scripts/qf-sym.py reference/src/desktop/60-ui.js | rg 'xmlTabHTML'
python3 scripts/qf-sym.py reference/src/desktop/60-ui2.js | rg 'exportFiles|openExport'
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/shared/50-xml-core.js` | `attrStr`, `nodeXML`, `questXML`, `hlXML`, `xmlOfTag`, CRC32/`zipStore`/`download`/`safeName` (общее) |
| `reference/src/shared/49-block-render.js` | `sum`/`sumText`/`label` (сводки блоков), `importProjectFromFolder` |
| `reference/src/desktop/50-xml-io.js` | `finishImportProject`/`openImportInput`/`ctlHTML`/`blkHTML` (desktop-специфичный хвост) |
| `reference/src/mobile/50-xml-io.js` | `finishImportProject`/`openImportInput`/`ctlHTML`/`blkHTML` (mobile-специфичный хвост) |
| `reference/src/desktop/60-ui.js` / `reference/src/mobile/60-ui.js` | `xmlTabHTML` |
| `reference/src/desktop/60-ui2.js` / `reference/src/mobile/60-ui3.js` | `exportFiles`, `openExport`, экспорт/импорт JSON/ZIP |

## Инварианты

- Формат XML — контракт с игрой; менять его без прямого требования нельзя.
- `attrStr` идёт по `TAGS[n.tag].attrs` в порядке реестра, пропускает
  `undefined`/`""`, экранирует значения `escA`:
  - `option`: при наличии `auto` — без `to`/`text`; без `auto` — без
    `auto`/`check`/`start`;
  - `complete`: при непустом `count` — без `quest`/`step`;
  - `reward`: `mode` не пишется; `exp` → только `exp`, `item` →
    `item`/`count`, `recipe` → `recipe`/`type`;
  - `color`: при имени цвета — без `r`/`g`/`b`/`a`.
- `questXML`: шапка `<?xml ...?>`, `<quest npc title>`, опциональные
  `<complete>` (если `gate.quest`/`gate.step`) и `<daily/>`, затем пустая строка
  и шаги; шаги разделяются **одной пустой строкой** (`join("\n\n")`).
- `nodeXML`: у обычного `<step>` дочерние блоки первого уровня разделяются
  пустой строкой (`\n\n`); вложенные уровни 2+ — без пустых строк. У шаблонных
  шагов (`TAGS[tag].condAttr` / `TPL_COND`: `killstep/collectstep/removestep/
  craftstep/consumestep`) дети первого уровня группируются в секции:
  «Текстовые блоки» (`intro/desc/finish/label/item/recipe/row/...`),
  «Теги-условия» (`family=cond`), «Награды» (`rewards`) и «Кнопка» (`option`);
  между секциями — одна пустая строка, внутри секции — обычный перенос строки.
  Текстовые теги (`text="true"`) пишут текст, не-текстовые без детей —
  самозакрывающиеся. `attrStr` пропускает пустые значения, поэтому `data=""`
  (сброшенный `cdata-clear`) в XML не попадает.
- ZIP (`zipStore`) повторяет структуру папок 1:1; имя архива — `safeName(name)+".zip"`.
- Окно экспорта даёт три режима: только JSON (`export-project-json`), только XML в ZIP (`export-xml-zip`, без `.questforge/project.json`) и JSON+XML в ZIP (`export-zip`).
- В окне экспорта можно включить/выключить квесты каждого установленного плагина (`_plugins/<имя>/...`) в итоговый XML-пак; не подключённые плагины тоже показываются (выключены по умолчанию), включение сохраняет выбор в проекте (`p.plugins[].exportQuests`). Чекбокс «Включать плагины в JSON проекта» управляет `bundledPlugins` и в отдельном JSON, и в `.questforge/project.json` внутри ZIP.
- `exportDstPath`: ПК — `Документы/Cube Story/Quests`, Android —
  `Android/data/com.mindblocks.blocks/files/Quests`.

## Связи

- Модель/хранение: [project-storage.md](project-storage.md).
- Разбор XML: [xml-import.md](xml-import.md).
- Семантика тегов: [DOMAIN.md](../DOMAIN.md).
- Скачивание в Tauri/браузере: [tauri-bridge.md](tauri-bridge.md).
- Плагины (expand/диагностика): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Порядок/набор атрибутов в XML | `data/registry.yaml` (порядок `attributes`) или `attrStr` в `shared/50-xml-core.js` |
| Спец-правило атрибута (option/complete/reward/color) | `attrStr` в `shared/50-xml-core.js` |
| Пустые строки/отступы XML | `nodeXML`/`questXML` в `shared/50-xml-core.js` |
| Формат имени/пути экспорта | `safeName` в `shared/50-xml-core.js`; `exportFiles`/`exportDstPath` в `60-ui.js` |
| Текст/кнопки окна экспорта | `openExport` в `reference/src/*/60-ui.js` (`export-project-json`, `export-xml-zip`, `export-zip`) |
| Состав ZIP (JSON + XML / только XML) | `exportFiles({includeJSON:false})`, `exportProjectZip` в `reference/src/*/60-ui.js` |

## Отличия desktop / mobile

- XML/ZIP core общий (`reference/src/shared/50-xml-core.js`).
- Desktop: `openExport` широкая модалка; mobile — компактная, XML/экспорт доступны через `#mnav`/шторку.

## Плагины при экспорте

- `nodeXML` при `TAGS[n.tag].plug`/`n.plugin` вызывает `pluginExpandNode` (определён в `40-plugins.js`).
- Неизвестные плейсхолдеры → warning, пустая строка; нет плагина/блока/`expand` → error-комментарий.
- Диагностика: `_pluginExportDiag`; `exportFiles()` собирает по квестам; `openExport` показывает `pluginExportDiagHTML`.
- `export-zip`/`export-xml` при ошибках показывают confirm «Скачать с пометками».

## Риски

- Изменение `questXML/nodeXML/attrStr` ломает совместимость с игрой (контракт AGENTS.md п.7).
- `syncCanvasSel()` в export — desktop-специфика; не добавлять в mobile.
