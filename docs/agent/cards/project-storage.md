# Карточка: проекты, состояние, undo/redo и сохранение

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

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
| desktop | `LS`, состояние, `ui`, `modalStack`/`modalGuard`/`trashSel` | 102–106 (`30-registry-data-state.js`) |
| desktop | `seed` | 136+ (`40-plugins.js`) |
| desktop | `load` | 554 (`40-plugins.js`) |
| desktop | `snap`, `restore`, `commit`, `undo/redo` | 555–559 (`40-plugins.js`) |
| desktop | `save` (debounce 250 ms), `queueFolderSave` | 560–592 (`40-plugins.js`) |
| desktop | `projectPaths`, `syncProjectFolder` | 593+ (`40-plugins.js`) |
| desktop | `resetAllSettings`/`normalizeSettings`, `openProjectSettings` guard | 277–360 / 393–427 (`40-plugins.js`) |
| desktop | корзина/удаление проектов (`trashKey`…`openTrash`) | 211–317 (`60-ui.js`) |
| desktop | `beforeunload` | 1463 (`60-ui.js`) |
| mobile | `LS`, состояние, `ui`, `modalStack`/`modalGuard`/`trashSel` | 99–104 (`30-registry-data-state.js`) |
| mobile | `seed` | 136+ (`40-plugins.js`) |
| mobile | `load` | 579 (`40-plugins.js`) |
| mobile | `snap`, `restore`, `commit`, `undo/redo` | 580–586 (`40-plugins.js`) |
| mobile | `save`, `queueFolderSave` | 587–608 (`40-plugins.js`) |
| mobile | `projectPaths`, `syncProjectFolder` | 609+ (`40-plugins.js`) |
| mobile | `resetAllSettings`/`normalizeSettings`, `openProjectSettings` guard | 257–340 / 373–406 (`40-plugins.js`) |
| mobile | корзина/удаление проектов | 240–348 (`60-ui.js`) |
| mobile | `beforeunload` | 1376 (`60-ui.js`) |

## Инварианты

- Ключ локального хранилища — `questforge_v5`; `load()` парсит JSON из
  `localStorage`, принимает `projects: []` (`Array.isArray(d.projects)`), при ошибке возвращает `null`.
- Если данных нет, подгружаются демо-проекты (`seed`). Фантомного проекта «Мой проект» нет:
  пустой `S.projects` — валидное состояние. `afterProjectRemoved` при удалении/перемещении
  в корзину последнего проекта оставляет `S.projects=[]`, `S.pid=null`, `S.qid=null`;
  `renderAll()` (`view!=="home"&&!proj()`) переводит в home.
- Корзина: `trashPurge()` чистит записи старше `S.trashDays`; карточка в 3 ряда —
  чекбокс/название/кол-во квестов, «Восстановить»/«Удалить», дата/«Осталось N дн.».
  Массовый выбор — `trashSel` (ключ `trashKey = deletedAt|project.id`), «Выбрать все»,
  «Удалить выбранные (N)»; `trash-restore`/`trash-del`/`trash-del-selected`/`trash-empty`.
  Подтверждения открываются слоем поверх корзины (`openLayerConfirm`/стек модалок):
  отмена/`layer-cancel` снимает только слой, корзина остаётся открытой; при
  `confirmDelete===false` удаление без подтверждения.
- Настройки подтверждений: `confirmRenameProject`, `confirmRenameFolder`,
  `confirmRenameQuest`, `confirmResetView` (по умолчанию `true`) входят в
  `QF_PROGRAM_SETTING_KEYS`/`QF_BOOL_SETTING_KEYS` (`shared/45-ui-settings.js`),
  сбрасываются/нормализуются в `resetAllSettings`/`normalizeSettings` обоих таргетов и
  имеют чекбоксы в разделе «Предупреждения» (`settings-confirm-*`).
  `#psName` в настройках проекта и промпты переименования проекта/папки/квеста ставят
  `modalGuard`; `requestModalClose` спрашивает «Выйти без сохранения?», отмена/X/Esc/
  фон/Android Back возвращают фокус к полю ввода. «Сбросить вид» (`uied-reset`,
  `settings-reset-view`) спрашивает подтверждение через `confirmResetView` по настройке.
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

- `S.projects` (может быть пустым), `S.pid` (`null` без проекта), `S.qid`, `S.theme`,
  `S.projectTrash`, undo/redo стек.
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
grep -n 'const LS=\|function load\|function commit\|function save\|function syncProjectFolder' reference/src/desktop/30-registry-data-state.js reference/src/desktop/40-plugins.js | head -20
# в браузере:
# 1) создать проект/папку/квест, добавить блок;
# 2) удалить/переместить в корзину последний проект — открывается home, без «Мой проект»;
# 3) корзина: 3 ряда, «Выбрать все», отмена подтверждения не закрывает корзину;
# 4) отмена переименования проекта/папки/квеста возвращает фокус в поле;
# 5) Undo/Redo (стрелки в холст, кнопки или Ctrl+Z/Y) откатывает/повторяет действие.
```
