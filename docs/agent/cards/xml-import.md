# Карточка: импорт XML и валидатор

Актуально на 2026-12-30 (ветка `slop`, после дедупликации 30/50 в shared). Назад: [INDEX](../INDEX.md).

> Алиас: отдельной карточки `validator.md` нет; валидатор описан здесь.

## Назначение

Импорт папки с XML-квестами в проект, разбор XML в модель редактора и проверка
проекта/квестов (`validate`) с выдачей списка ошибок и предупреждений.

## Входной якорь

- `reference/src/shared/50-xml-core.js` — `function parseQuestXML(text,file){`
- `reference/src/shared/50-validate.js` — `function validate(){`

## Быстрый вход

```bash
grep -n 'function cleanWrappedXMLText\|function cleanMixedXMLText\|function parseQuestXML\|function buildImportedProject' reference/src/shared/50-xml-core.js
grep -n 'function importProjectFromFolder' reference/src/shared/49-block-render.js
grep -n 'function finishImportProject\|function openImportInput' reference/src/desktop/50-xml-io.js reference/src/mobile/50-xml-io.js
grep -n 'function validate\|_valCache' reference/src/shared/50-validate.js
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/shared/50-xml-core.js` | `cleanWrappedXMLText`, `cleanMixedXMLText`, `parseQuestXML`, `buildImportedProject` |
| `reference/src/shared/49-block-render.js` | `importProjectFromFolder` (общая обвязка выбора папки: `window.QF` → `__TAURI__` → `openImportInput`) |
| `reference/src/desktop/50-xml-io.js` | `finishImportProject`, `openImportInput`, `ctlHTML`, `blkHTML` (desktop-обвязка) |
| `reference/src/mobile/50-xml-io.js` | `finishImportProject`, `openImportInput`, `ctlHTML`, `blkHTML` (mobile-обвязка) |
| `reference/src/shared/50-validate.js` | `_valCache`, `validate` (общее ядро) |

## Инварианты

- `parseQuestXML`: `DOMParser` → при `parsererror`, отсутствии корня или
  `localName !== "quest"` возвращает `null`.
- Корень: `title` (фолбэк — имя файла без `.xml`), `npc` (фолбэк `"Wizard"`);
  дети `daily` → `daily=true`, `complete` → `gate={quest,step}` (если хотя бы
  одно значение непустое), остальные дети → шаги (`steps`).
- Текст берётся только у тегов с `text="true"`: без дочерних элементов —
  `cleanWrappedXMLText`, со смешанными узлами — `cleanMixedXMLText`.
  Неизвестные теги не отбрасываются парсером — их ловит `validate`.
- `buildImportedProject`: берёт только `.xml` (регистронезависимо), сортирует
  по пути (`localeCompare(...,"ru")`), создаёт папки по сегментам; битые XML
  пропускает со счётчиком `skipped`.
- `finishImportProject`: пустой список → «В выбранной папке нет XML-квестов»;
  нет валидных → «Не удалось прочитать XML-квесты в папке»; при успехе
  добавляет проект, ставит `pid`/`qid`, сбрасывает `undoStack`/`redoStack`,
  открывает редактор, сохраняет и показывает тост.
- `projectPaths`: папки — `dirs`, квесты — `{path: folder/.../file, node}`.
- Валидатор кэшируется в `_valCache`; `renderAll` сбрасывает кэш. Ошибки/предупреждения
  и их точные тексты — см. [DOMAIN.md](../DOMAIN.md), раздел 5.
- Правила валидатора — интерфейс к игре; не менять тексты/условия без прямого требования.

## Входы, выходы, структуры

- `importProjectFromFolder` (shared) порядок источников:
  1. `window.QF.pickImportFolder()` (мост Tauri);
  2. напрямую `window.__TAURI__.dialog.open` + `fs.readDir/readTextFile`;
  3. браузерный `<input type="file" webkitdirectory>` (`openImportInput`, target-специфичный).
- `Q(file,title,npc,steps,{daily,gate})` → узел квеста; шаги — `B(tag, attrs, children, text)`.
- `validate()` → `[{sev,msg,q,file,uid}]`; `sev` — `"error"` или `"warn"`.
- `problemsHTML()` выводит имя XML-файла в `<small>` и в той же строке через
  ` · шаг <id>` — id шага, к которому относится проблема (для вложенного блока
  берётся ближайший шаг-родитель через `qfStepIdForBlock` из shared
  `39-plugin-shared.js`; у проблем уровня квеста без `uid` — только файл).

## Связи

- Модель и undo: [project-storage.md](project-storage.md).
- Мост/фолбэки: [tauri-bridge.md](tauri-bridge.md).
- XML-формат: [xml-export.md](xml-export.md), [DOMAIN.md](../DOMAIN.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Разбор атрибутов/шапки квеста | `parseQuestXML` в `reference/src/shared/50-xml-core.js` |
| Правила импорта папок/сортировки | `buildImportedProject` в `reference/src/shared/50-xml-core.js` |
| Выбор источника папки (QF/Tauri/fallback) | `importProjectFromFolder` в `reference/src/shared/49-block-render.js`, `web/bridge.js` |
| UI после импорта / input fallback | `finishImportProject`/`openImportInput` в `reference/src/desktop|mobile/50-xml-io.js` |
| Новое правило проверки | `reference/src/shared/50-validate.js` (`validate`; сначала сверить с `DOMAIN.md`) |
| Отображение/переход к проблеме | `problemsHTML`, `prob-goto` |

## Отличия desktop / mobile

- Ядро импорта (`clean*/parseQuestXML/buildImportedProject`) и валидатор (`validate`) общие (shared).
- `importProjectFromFolder` общий (shared/49) и вызывает target-специфичный `finishImportProject`/`openImportInput`.
- `finishImportProject`/`openImportInput` отличаются по target-обвязке: desktop сбрасывает `clearSel()` и открывает редактор; mobile сбрасывает `sel/ui.mtab/closeSheet()` и открывает вкладку дерева (`ui.mtab="tree"`). В desktop `openImportInput` ищет input через `$("#qfImportDir")`, в mobile — через `document.getElementById`.

## Локальный смоук-чек

1. Создать тестовую папку с двумя `.xml` квестами (валидным и битым).
2. Импортировать её в браузере: создаётся проект, структура папок сохраняется,
   битый файл пропускается, тост показывает количество и пропуски.
3. Вкладка «Проверка» показывает ошибки/предупреждения; клик по проблеме
   открывает нужный квест/блок.
4. Проверить, что после правки и `renderAll` список проблем обновляется.
