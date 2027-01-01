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
grep -n 'window.QF\|__TAURI__\|pickImportFolder\|saveProjectFolder\|pickPluginsFolder\|readPluginsDir\|nativeSave' web/bridge.js
grep -n 'function importProjectFromFolder' reference/src/shared/49-block-render.js
grep -n 'function syncProjectFolder' reference/src/shared/39-plugin-shared.js
sed -n '1,170p' web/bridge.js
```

## Границы

| Файл | Что |
|---|---|
| `web/bridge.js` | `__TAURI__`, `nativeSave`, перехват blob-download, compat-стили, `window.QF` (`pickImportFolder/saveProjectFolder/pickPluginsFolder/readPluginsDir/saveSettingsFile`) |
| `reference/src/shared/49-block-render.js` | `importProjectFromFolder` (общий: `window.QF` → `__TAURI__` → `openImportInput`) |
| `reference/src/desktop/50-xml-io.js` / `reference/src/mobile/50-xml-io.js` | `openImportInput` (браузерный fallback) |
| `reference/src/shared/39-plugin-shared.js` | `syncProjectFolder` (запись проекта в папку) |
| `src-tauri/tauri.conf.json` | `withGlobalTauri`, `frontendDist`, dev/build команды |
| `src-tauri/Cargo.toml` | зависимости Tauri/плагинов; `[profile.release]` (size: `opt-level=s`, `lto=thin`, `codegen-units=1`, `strip=true`, `panic=abort`) |
| `src-tauri/capabilities/default.json` | разрешения dialog/fs |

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
| Изменить размер/профиль release | `src-tauri/Cargo.toml` (`[profile.release]`) |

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
