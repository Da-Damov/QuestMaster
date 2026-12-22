# Карточка: импорт XML и валидатор

Актуально на момент коммита `0e4e5e0`. Назад: [INDEX](../INDEX.md).

## Назначение

Импорт папки с XML-квестами в проект, разбор XML в модель редактора и проверка
проекта/квестов (`validate`) с выдачей списка ошибок и предупреждений.

## Входной якорь

- `reference/src/desktop/50-xml-io.js` — `function parseQuestXML(text,file){`

## Быстрый вход

```bash
grep -n 'function cleanWrappedXMLText\|function cleanMixedXMLText\|function parseQuestXML\|function buildImportedProject\|function finishImportProject\|function openImportInput\|function importProjectFromFolder\|function validate' reference/src/desktop/50-xml-io.js reference/src/mobile/50-xml-io.js
sed -n '738,917p' reference/src/desktop/50-xml-io.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| `reference/src/desktop/50-xml-io.js` | `cleanWrappedXMLText`, `cleanMixedXMLText` | 718–737 |
| `reference/src/desktop/50-xml-io.js` | `parseQuestXML` | 738–767 |
| `reference/src/desktop/50-xml-io.js` | `buildImportedProject`, `finishImportProject` | 768–796 |
| `reference/src/desktop/50-xml-io.js` | `openImportInput` | 797–823 |
| `reference/src/desktop/50-xml-io.js` | `importProjectFromFolder` | 824–857 |
| `reference/src/desktop/50-xml-io.js` | `validate` | 858–917 |
| `reference/src/mobile/50-xml-io.js` | импорт (clean/parse/build/finish/input/folder) | 976–1115 |
| `reference/src/mobile/50-xml-io.js` | `validate` | 1116–1176 |

## Инварианты

- `parseQuestXML`: `DOMParser` → при `parsererror`, отсутствии корня или
  `localName !== "quest"` возвращает `null`.
- Корень: `title` (фолбэк — имя файла без `.xml`), `npc` (фолбэк `"Wizard"`);
  дети `daily` → `daily=true`, `complete` → `gate={quest,step}` (если хотя бы
  одно значение непустое), остальные дети → шаги (`steps`).
- Текст берётся только у тегов с `text="true"`: без дочерних элементов —
  `cleanWrappedXMLText`, со смешанными узлами — `cleanMixedXMLText` (удаление
  общего отступа и пустых краёв). Неизвестные теги не отбрасываются парсером —
  их ловит `validate`.
- `buildImportedProject`: берёт только `.xml` (регистронезависимо), сортирует
  по пути (`localeCompare(...,"ru")`), создаёт папки по сегментам; битые XML
  пропускает со счётчиком `skipped`.
- `finishImportProject`: пустой список → тост «В выбранной папке нет XML-квестов»;
  нет валидных → «Не удалось прочитать XML-квесты в папке»; при успехе
  добавляет проект, ставит `pid`/`qid`, сбрасывает `undoStack`/`redoStack`,
  открывает редактор, сохраняет и показывает тост с числом квестов и пропусков.
- `projectPaths`: папки — `dirs`, квесты — `{path: folder/.../file, node}`.
- Валидатор кэшируется в `_valCache`; `renderAll` сбрасывает кэш. Ошибки/предупреждения
  и их точные тексты — см. [DOMAIN.md](../DOMAIN.md), раздел 5.
- Правила валидатора — интерфейс к игре; не менять тексты/условия без прямого
  требования.

## Входы, выходы, структуры

- `importProjectFromFolder` порядок источников:
  1. `window.QF.pickImportFolder()` (мост Tauri);
  2. напрямую `window.__TAURI__.dialog.open` + `fs.readDir/readTextFile`;
  3. браузерный `<input type="file" webkitdirectory>` (`openImportInput`).
- `Q(file,title,npc,steps,{daily,gate})` → узел квеста; шаги — `B(tag, attrs,
  children, text)`.
- `validate()` → `[{sev,msg,q,file,uid}]`; `sev` — `"error"` или `"warn"`.

## Связи

- Модель и undo: [project-storage.md](project-storage.md).
- Мост/фолбэки: [tauri-bridge.md](tauri-bridge.md).
- XML-формат: [xml-export.md](xml-export.md), [DOMAIN.md](../DOMAIN.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Разбор атрибутов/шапки квеста | `parseQuestXML` в обоих HTML |
| Правила импорта папок/сортировки | `buildImportedProject` |
| Выбор источника папки | `importProjectFromFolder`, `web/bridge.js`, `openImportInput` |
| Новое правило проверки | `validate` в обоих HTML (сначала сверить с `DOMAIN.md`) |
| Отображение/переход к проблеме | `problemsHTML`, `prob-goto` |

## Отличия desktop / mobile

- Код импорта/валидатора тот же; mobile-строки сдвинуты и имеют отступы.
- В mobile импорт открывается с домашнего экрана/шторки; в desktop — с
  домашнего экрана (`proj-import`); оба используют `webkitdirectory` как
  последний фолбэк (на мобильных браузерах может быть недоступен).
- В desktop после импорта открывается редактор с тремя панелями; в mobile —
  вкладка холста (`ui.mtab="canvas"`).

## Локальный смоук-чек

1. Создать тестовую папку с двумя `.xml` квестами (валидным и битым).
2. Импортировать её в браузере: создаётся проект, структура папок сохраняется,
   битый файл пропускается, тост показывает количество и пропуски.
3. Вкладка «Проверка» показывает ошибки/предупреждения; клик по проблеме
   открывает нужный квест/блок.
4. Проверить, что после правки и `renderAll` список проблем обновляется.
