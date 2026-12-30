# Карточка: Tauri-мост и фолбэки

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Правила работы с нативной оболочкой Tauri: сохранение/импорт папок проекта,
скачивание файлов через нативный диалог, браузерные фолбэки, совместимость
стилей, запрет внешних ссылок, диагностика окружения.

## Входной якорь

- `web/bridge.js` — `const T = window.__TAURI__;`

## Быстрый вход

```bash
grep -n 'window.QF\|__TAURI__\|pickImportFolder\|saveProjectFolder\|pickPluginsFolder\|readPluginsDir\|nativeSave' web/bridge.js reference/src/desktop/50-xml-io.js web/bridge.js
sed -n '1,170p' web/bridge.js
sed -n '615,637p' reference/src/desktop/50-xml-io.js
sed -n '824,857p' reference/src/desktop/50-xml-io.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| `web/bridge.js` | чтение `window.__TAURI__`, `nativeSave` | 4–19 |
| `web/bridge.js` | перехват `HTMLAnchorElement.prototype.click` для blob+download | 21–32 |
| `web/bridge.js` | compat-стили `color-mix` и `clip-path calc` | 34–61 |
| `web/bridge.js` | `pickImportFolder`, `saveProjectFolder`, `window.QF` | 69–117 |
| `web/bridge.js` | внешние ссылки не уводят из приложения | 119–124 |
| desktop | `syncProjectFolder` | 615–637 |
| desktop | `importProjectFromFolder` | 824–857 |
| desktop | `openImportInput` fallback | 797–823 |
| mobile | `syncProjectFolder` | 875–897 |
| mobile | `importProjectFromFolder` | 1082–1115 |
| mobile | `openImportInput` fallback | 1055–1081 |
| `src-tauri/tauri.conf.json` | `withGlobalTauri`, `frontendDist`, dev/build команды | 1–40 |
| `src-tauri/capabilities/default.json` | разрешения dialog/fs | 1–21 |

## Инварианты

- Мост активен только при `window.__TAURI__`; в браузере `window.QF` не создаётся.
- `window.QF` создаётся только в Tauri (`web/bridge.js`) и экспортирует
  `{pickImportFolder, saveProjectFolder, pickPluginsFolder, readPluginsDir, saveSettingsFile}`.
- `pickImportFolder` открывает папку рекурсивно, собирает только `.xml`,
  возвращает `{name, entries, dir}`; `saveProjectFolder` пишет XML и
  папки, создаёт отсутствующие директории, удаляет устаревшие файлы.
- `pickPluginsFolder` / `readPluginsDir` читают папку плагинов (рекурсивно,
  `.json/.xml/.yaml/.yml`) и возвращают записи `{segments,text}` для импорта плагинов.
- `saveSettingsFile(name,text)` сохраняет JSON настроек через Tauri dialog+fs; без Tauri используется Blob+`a.download` в UI-слое.
- Импорт сначала пробует `window.QF.pickImportFolder()`, затем прямой
  `window.__TAURI__.dialog.open` + `fs.readDir/readTextFile`, затем
  браузерный `openImportInput` (`<input webkitdirectory>`).
- Сохранение проекта: сначала `window.QF.saveProjectFolder(p.dir, files, dirs,
  stale)`, затем встроенные действия `__TAURI__.fs.*`; без Tauri данные
  остаются в `localStorage`.
- Перехват `a.click` для blob+download: если Tauri недоступен/диалог не
  подсказал путь, выполняется fallback на обычный `HTMLAnchorElement.click`
  (Blob + `download`). Тип фильтра — ZIP или XML.
- Совместимость: если нет `color-mix` в `clip-path` — стилизация блоков
  заменяется; если нет `calc()` в `clip-path` — блоки получают скругление,
  а `clip-path` игнорируется. Это диагностическая фолбэка, не основной способ.
- Внешние ссылки `a[href^="http"]` не открываются в приложении; при наличии
  `T.shell.open` — открываются через shell, иначе `window.open`.

## Входы, выходы, структуры

- `T = window.__TAURI__`; используемые API: `T.dialog.open/save`,
  `T.fs.*`, `T.shell.open`.
- Фолбэки: браузерный `<input type=file webkitdirectory>`, Blob+`<a download>`,
  CSS-стили для `color-mix`/`clip-path calc`.
- Сохранение/импорт зависят от `projectPaths` (пути папок и XML) и от списка
  XML-файлов; `stale` — файлы на диске без XML в модели.

## Связи

- Сборка и мост подставляется: [build-pipeline.md](build-pipeline.md).
- Проекты, save, undo: [project-storage.md](project-storage.md).
- Импорт XML: [xml-import.md](xml-import.md).
- Скачивание файлов вне Tauri: [xml-export.md](xml-export.md).
- Плагины (импорт папки): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Новая нативная функция для папок/файлов | `web/bridge.js` (окружение `T`) + вызовы в обоих HTML |
| Изменить скачивание через диалог | `nativeSave` (`web/bridge.js:7–19`) |
| Изменить фолбэк drag-and-drop | `updateDrop` / `startTouchDrag` (в UI-карточках) |
| Изменить разрешения Tauri | `src-tauri/capabilities/default.json` |
| Изменить конфиг Tauri | `src-tauri/tauri.conf.json` |

## Отличия desktop / mobile

- API и порядок фолбэков одинаковы; код сдвинут на ~260 строк.
- Mobile дополнительно использует touch-dраг (`startTouchDrag`,
  `updateTouchDrop`) как альтернативу HTML5 DnD.
- На мобильных браузерах `<input webkitdirectory>` может быть недоступен;
  тогда нужен nativa-фолбэк через `window.QF`/`__TAURI__`.

## Локальный смоук-чек

```bash
grep -n 'pickImportFolder\|saveProjectFolder\|nativeSave' web/bridge.js
# в Tauri: выбрать папку проекта, изменить/добавить квест, перезагрузить;
# выбрать квест и экспортировать XML/ZIP — в диалоге должен появиться выбор файла.
# в браузере: import через webkitdirectory, save остаётся в localStorage.
```
