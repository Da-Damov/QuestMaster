# Карточка: проекты, состояние, undo/redo и сохранение

Актуально на 2026-12-26 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Хранение проектов в браузере и (при открытии папки проекта) на диске:
модель данных, демо-данные, загрузка/сохранение через `localStorage`,
отмена/повтор действий, сохранение в выбранную папку, синхронизация при
переихождении страницы.

## Входной якорь

- `reference/src/desktop/30-registry-data-state.js` — `const LS="questforge_v5";`

## Быстрый вход

```bash
grep -n 'const LS=\|function seed\|function load\|function snap\|function restore\|function commit\|function undo\|function redo\|function save\|function queueFolderSave\|function projectPaths' reference/src/desktop/30-registry-data-state.js reference/src/desktop/50-xml-io.js
sed -n '471,657p' reference/src/desktop/30-registry-data-state.js
sed -n '1596,1608p' reference/src/desktop/30-registry-data-state.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| desktop | модель `B/F/Q`, `LS`, состояние, `ui` | 516–523 |
| desktop | состояние/селекция, helpers | 471–530 |
| desktop | `seed` | 535–586 |
| desktop | `load` | 587 |
| desktop | `snap`, `restore`, `commit`, `undo/redo` | 588–592 |
| desktop | `save` (debounce 250 ms), `queueFolderSave` | 593–613 |
| desktop | `projectPaths`, `findTree/findBlk`, model lookup | 614–657 |
| desktop | `syncProjectFolder` | 615–637 |
| desktop | `beforeunload` | 1596–1599 |
| mobile | состояние | 732–792 |
| mobile | `seed` | 793–844 |
| mobile | `load`, `snap`, `restore`, `commit`, `undo/redo` | 845–852 |
| mobile | `save`, `queueFolderSave` | 853–873 |
| mobile | `projectPaths`, `syncProjectFolder` | 874–897 |
| mobile | `beforeunload` | 1803–1806 |

## Инварианты

- Ключ локального хранилища — `questforge_v5`; `load()` парсит JSON из
  `localStorage`, при ошибке возвращает `null`.
- Если данных нет, подгружаются демо-проекты (`seed`).
- `commit(fn)` делает снимок `snap()`, сохраняет undo, сбрасывает redo, вызывает
  `fn`, `pruneSel`, обновляет `modified`, сохраняет и перерисовывает. Стек
  undo ограничен 60 снимками (лишние сдвигаются).
- `undo()` возвращает снимок и тост «Отменено»; `redo()` — «Повторено».
- `save()` дебаунсирует запись в `localStorage` на 250 ms, затем для проекта
  с `p.dir` ставит в очередь `queueFolderSave`; без папки — «Сохранено».
- `queueFolderSave` последовательно вызывает `syncProjectFolder` (цепочка
  с генератором `folderSaveGen`), чтобы последнее изменение проекта не
  «перезаписало» паперу; неудачная запись даёт «Сохранено локально» и тост.
- `projectPaths` собирает директории проекта и пути XML (`folder/.../Quest.xml`);
  `syncProjectFolder` пишет обновлённые XML, создаёт директории, удаляет
  файлы, отсутствовавшие в модели (`stale`).
- При `beforeunload` состояние сразу пишется в `localStorage`, а если проект
  открыт в папке — синхронизируется с ней.
- Проект: `{id, name, tree, modified, dir?, diskFiles?}`; папка и квест имеют
  свои id; квест содержит `file`, `title`, `npc`, `daily`, `gate`, `steps`.
  Использованные плагины проекта: `p.plugins=[{name,version}]`
  (`ensureProjectPlugins`/`setProjectPlugin`); сами плагины хранятся отдельно
  в `localStorage["questforge_plugins_v1"]`.
- Настройки UI/вида (`uiDensity/uiFontScale/uiPreset/showSaveInd/showZoomControls/uiState`, панели/масштаб/шрифты и т.д.) живут в `S`/`ui`, нормализуются на загрузке (`normalizeSettings/normalizeUiState`) и применяются через `qfApplyUiRootAttrs()` (`shared/45-ui-settings.js`). Экспорт/импорт настроек — JSON `questforge-settings` v1.
- При удалении/переименовании id ссылок (`to`, `auto`, `complete/@quest`,
  `start/@quest`) обновляются через `renameQuestRefs`/`uniqStepId`/`cloneIds`.

## Входы, выходы, структуры

- `S.projects`, `S.pid`, `S.qid`, `S.theme`, undo/redo стек.
- `snap()` хранит `projects`, `pid`, `qid`; восстановление пересоздаёт `S` из
  JSON и вызывает `pruneSel`.
- `seed()` возвращает демо-проекты с папками/квестами и `theme:"dark"`.

## Связи

- Модель и lookup блоков: [step-tree.md](step-tree.md), [block-editor.md](block-editor.md).
- Мост папок и Tauri: [tauri-bridge.md](tauri-bridge.md).
- Импорт/сохранение XML: [xml-import.md](xml-import.md), [xml-export.md](xml-export.md).
- UI домашний экран/настройки: [ui-core.md](ui-core.md).
- Плагины (хранилище/refs): [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Изменить модель проекта/папки/квеста/блока | конструкторы `B/F/Q` и модели в обоих HTML |
| Изменить ключи localStorage | `const LS` в обоих HTML |
| Изменить лимит undo/redo | `commit`/`undo`/`redo` |
| Изменить debounce сохранения | `save` |
| Изменить запись XML в папку | `projectPaths`, `syncProjectFolder` |
| Изменить восстановление при обновлении | `seed`, `load`, `beforeunload` |

## Отличия desktop / mobile

- Код логики идентичен; mobile-строки сдвинуты на ~260 и имеют отступы.
- `pruneSel` в mobile дополнительно вызывает `closeSheet` при удалении
  выбранного блока.
- Тексты тостов/промптов в основном совпадают; мобильный UI использует
  шторку и `#mnav` вместо right-панели.

## Локальный смоук-чек

```bash
grep -n 'const LS=\|function commit\|function save\|function syncProjectFolder' reference/src/desktop/30-registry-data-state.js reference/src/desktop/50-xml-io.js | head -20
# в браузере:
# 1) создать проект/папку/квест, добавить блок;
# 2) Undo/Redo (стрелки в холст, кнопки или Ctrl+Z/Y) откатывает/повторяет действие;
# 3) нажать Сохранить — localStorage обновился; для проекта с папкой файлы XML появились в папке.
```
