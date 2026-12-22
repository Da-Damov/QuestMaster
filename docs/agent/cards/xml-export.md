# Карточка: экспорт XML и ZIP

Актуально на момент коммита `0e4e5e0`. Назад: [INDEX](../INDEX.md).

## Назначение

Сериализация внутренней модели проекта в XML-файлы квестов (интерфейс к игре),
подсветка XML во вкладке, копирование одного квеста и скачивание XML/ZIP.

## Входной якорь

- `reference/src/desktop/50-xml-io.js` — `function attrStr(n){`

## Быстрый вход

```bash
grep -n 'function attrStr\|function nodeXML\|function questXML\|function hlXML\|function xmlOfTag\|function zipStore\|function exportFiles\|function openExport' reference/src/desktop/50-xml-io.js reference/src/mobile/50-xml-io.js
sed -n '658,717p' reference/src/desktop/50-xml-io.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| `reference/src/desktop/50-xml-io.js` | `attrStr` | 658–665 |
| `reference/src/desktop/50-xml-io.js` | `nodeXML`, `questXML` | 666–682 |
| `reference/src/desktop/50-xml-io.js` | `hlXML`, `xmlOfTag` | 683–703 |
| `reference/src/desktop/50-xml-io.js` | CRC32, `zipStore`, `download`, `safeName` | 703–716 |
| `reference/src/mobile/50-xml-io.js` | `attrStr`, `nodeXML`, `questXML` | 916–940 |
| `reference/src/mobile/50-xml-io.js` | `hlXML`, `xmlOfTag`, ZIP/download | 941–975 |
| `reference/src/mobile/50-xml-io.js` | `xmlTabHTML`, `exportFiles`, `openExport` | 1389–1390, 1535–1545 |
| desktop / mobile | `xmlTabHTML` / `exportFiles` | 1124–1125 / 1267–1277 |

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
- `nodeXML`: `sep = dep===1 && tag==="step" ? "\n\n" : "\n"` — дочерние блоки
  первого уровня внутри `<step>` разделяются пустой строкой; вложенные уровни
  2+ — без пустых строк. Текстовые теги (`text="true"`) пишут текст,
  не-текстовые без детей — самозакрывающиеся.
- `escA`/`esc` экранируют XML/HTML; текст `intro/desc/finish` имеет особую
  однострочную форму только без детей.
- ZIP (`zipStore`) повторяет структуру папок 1:1 (папки — записи с `/` и
  пустыми данными); имя архива — `safeName(name)+".zip"`.
- `exportDstPath`: ПК — `Документы/Cube Story/Quests`, Android —
  `Android/data/com.mindblocks.blocks/files/Quests`.

## Входы, выходы, структуры

- Вход: `proj()` (дерево папок/квестов), `questXML(q)` → строка XML.
- Выход: `Blob` (`application/xml` / `application/zip`) через `download()`
  (в Tauri перехватывается мостом, см. [tauri-bridge.md](tauri-bridge.md)).
- `exportFiles()` обходит дерево и возвращает `{path, data}`; `openExport()`
  показывает модалку со списком XML, выбором ПК/Android и ZIP.
- `hlXML` — HTML-подсветка тегов/атрибутов/комментариев/текста для вкладки XML;
  `xmlOfTag` формирует запись тега для просмотрщика реестра (`<attribute>`).

## Связи

- Модель и хранение: [project-storage.md](project-storage.md).
- Разбор XML: [xml-import.md](xml-import.md).
- Семантика тегов и правил: [DOMAIN.md](../DOMAIN.md).
- Скачивание в Tauri/браузере: [tauri-bridge.md](tauri-bridge.md).
- Плагины (expand/диагностика): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Порядок/набор атрибутов в XML | `data/registry.yaml` (порядок `attributes`) или `attrStr` |
| Спец-правило атрибута (option/complete/reward/color) | `attrStr` в обоих HTML |
| Пустые строки/отступы XML | `nodeXML`/`questXML` в обоих HTML |
| Формат имени/пути экспорта | `safeName`, `exportDstPath`, `exportFiles` |
| Текст/кнопки окна экспорта | `openExport` в обоих HTML |

## Отличия desktop / mobile

- Логика `attrStr/nodeXML/questXML/zipStore` идентична, различаются номера
  строк и форматирование исходника.
- Desktop: `openExport` открывает широкую модалку; mobile — ту же модалку в
  компактной разметке, XML-вкладка и кнопки доступны через `#mnav`/selbar.
- В mobile `copy-xml`/`export-xml` вызываются из панели XML/шторки; в desktop
  также из вкладки XML и инспектора.

## Плагины при экспорте (этап 3)

- `nodeXML(n,dep,diag)` при `TAGS[n.tag].plug` (или наличии `n.plugin` при
  отсутствующем теге) вызывает `pluginExpandNode(n,dep,diag)`.
- `pluginExpandNode` берёт блок из `findPluginBlock(plugin,pblock)`, форматирует
  многострочный `expand` через `pluginIndentFragment`, заменяет `{ключ}` на
  значение из `n.attrs` (или `default`, иначе `""`) через `pluginEscXml`
  (`& < > " '`). Неизвестные плейсхолдеры → warning, пустая строка.
- Не заполнен `required`-атрибут → error в `pluginValidateNode`
  (валидатор), а в экспорте — warning перед фрагментом комментарий
  `<!-- QF: ... -->`, значение `""`. Нет плагина/блока/`expand` →
  error в диагностике и комментарий `<!-- QF: ОШИБКА: ... -->` на месте блока.
- Значения числовых/дробных атрибутов должны быть числами, значения
  select — из `options` манифеста; нарушения → warn. Значения ссылок на
  сущности (mob/npc/item/recipe/color/ui/step/quest/sprite) проверяются
  по спискам программ (`pluginEntityRefBad`), в т.ч. для значений,
  подставляемых в `expand`.
- Диагностика: `_pluginExportDiag`; `questXML(q,diag)` пишет в переданный
  массив (без аргумента — сбрасывает глобальный), `exportFiles()` собирает по
  всем квестам, `openExport` показывает `pluginExportDiagHTML`.
- `export-zip`/`export-xml` при `pluginExportErrorText` показывают
  `openConfirm("Ошибка экспорта плагинов", ...)` с кнопкой «Скачать с
  пометками»; `syncProjectFolder` логирует диагностику в `PLUGIN_DIAG`.
- `validatePluginManifest` предупреждает о плейсхолдерах, не совпадающих с
  атрибутами блока.
- `validate` проверяет `allowed` контейнера по `pluginBaseTag(c.tag)` для
  блоков плагинов (как при вставке/дропе), не показывая ложную ошибку.

## Локальный смоук-чек

1. Открыть `dist/index.html`, создать/открыть квест с шагами.
2. Вкладка XML показывает правку; проверить, что между шагами ровно одна
   пустая строка, а внутри `option`/`reward`/`info` пустых строк нет.
3. Нажать `⇩ XML квеста` и `ZIP`: в браузере скачиваются файлы, в Tauri —
   нативный диалог сохранения (или фолбэк).
4. Проверить в XML: `option` не содержит одновременно `to` и `auto`, `reward`
   без `mode`, `color` без `r/g/b/a` при заданном `name`.
