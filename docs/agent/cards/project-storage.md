# Карточка: проекты, состояние, undo/redo и сохранение

Актуально на 2027-01-01 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Хранение проектов в браузере и (при открытии папки проекта) на диске:
модель данных, встроенные проекты (`data/projects/builtin/`), загрузка/сохранение через `localStorage`,
отмена/повтор действий, сохранение в выбранную папку, синхронизация.

## Входной якорь

- `reference/src/shared/31-registry-runtime.js` — `const LS="questforge_v5";`
- `reference/src/shared/39-plugin-shared.js` — `function load(){`

## Быстрый вход

```bash
grep -n 'const LS=\|modalStack\|modalGuard\|trashSel' reference/src/shared/31-registry-runtime.js
grep -n 'function load\|function snap\|function commit\|function save\|function qfFlushSave\|function syncProjectFolder\|function seed\|function cloneIds\|qfScheduleIdle\|refreshDlQuest\|qfUndoInit\|qfUndoFlush\|qfUndoSettingChanged' reference/src/shared/39-plugin-shared.js
grep -n 'function renderCommitRegions\|function refreshBlock\|function refreshTreeQuestRow\|function refreshCanvasHead' reference/src/desktop/60-ui*.js reference/src/mobile/60-ui*.js
grep -n 'setSel\|clearSel\|syncCanvasSel\|pruneSel\|const ui=' reference/src/desktop/32-editor-state.js reference/src/mobile/32-editor-state.js
grep -n 'defaultUiState\|normalizeUiState\|resetAllSettings\|normalizeSettings' reference/src/desktop/40-plugins.js reference/src/mobile/40-plugins.js
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/shared/31-registry-runtime.js` | `LS`, `modalStack/modalGuard/trashSel`, `captureTextFocus/restoreTextFocus` |
| `reference/src/desktop/32-editor-state.js` | `ALL_CATS`, `S/sel/selIds/dragCtx/...`, `ui(rtab)`, `setSel/clearSel/syncCanvasSel/pruneSel` |
| `reference/src/mobile/32-editor-state.js` | `S/touchDrag/tdTimer`, `ui(mtab/sheet)` |
| `reference/src/shared/39-plugin-shared.js` | `sanitizeProjectForExport/normalizeImportedProject/bundledProjectsSeed/seed`, `load/snap/restore/commit/undo/redo`, `LS_UNDO`+`qfUndoInit/qfUndoFlush/qfUndoMarkDirty` (персистентность undo), `save/_qfWriteLocal/qfFlushSave/queueFolderSave`, `projectPaths/syncProjectFolder` (инкрементальная запись), шрифты, `openProjectSettings/openSettings/openNewProjectModal`, дерево/квест helpers, `cloneIds` |
| `reference/src/desktop/40-plugins.js` | `defaultUiState/normalizeUiState/restoreUiState/syncUiState`, `resetAllSettings/normalizeSettings`, `openEditorSettingsChoice`, `topSelected`, bundled globals |
| `reference/src/mobile/40-plugins.js` | то же (mobile-варианты) + `openUiEditorMobile`, `syncCanvasSel/pruneSel/walkSkip` |
| `reference/src/desktop/60-ui1.js` / `reference/src/mobile/60-ui2.js` | корзина/удаление проектов, модалки, `requestModalClose` |
| `reference/src/desktop/60-ui4.js` / `reference/src/mobile/60-ui5.js` | `beforeunload`/`pagehide` (+ `visibilitychange` на mobile) — flush local + folder sync |

## Инварианты

- Ключ localStorage — `questforge_v5` (`LS`); `load()` принимает `projects: []`; при ошибке `null`.
- Нет фантомного «Мой проект»: пустой `S.projects` валиден; `afterProjectRemoved` оставляет `pid/qid=null`.
- Корзина: `trashPurge()` по `S.trashDays`; массовый выбор `trashSel` (`trashKey = deletedAt|project.id`); подтверждения через `openLayerConfirm`/стек модалок (отмена снимает только слой).
- `commit(fn, opts?)`: снимок `snap()`, undo (лимит 60), сброс redo, `fn()`, `pruneSel()`, `modified`, `save()`, `qfSyncUndoBtns()`. Без `opts` — полный `renderAll()` (редкие структурные/проектные операции, undo/redo). С `opts` — target `renderCommitRegions(o)` точечно обновляет регионы (`block`/`canvas`/`head`/`tree`/`treeRow`/`dlQuest`/`right`/`sheet`/`badges`), затем `qfScheduleIdle()` (140 мс: бейдж проблем + открытая XML/Проблемы). Перед `fn` сбрасываются `_aqHas` и `_valCache`. Контракт регионов — этап 1 плана оптимизации.
- Undo/redo персистентность (по умолчанию включена): стеки сохраняются в `localStorage` под ключом `questforge_undo_v1` (`LS_UNDO`) в построчном формате `qfundo1` (`undo`, `redo` — JSON-снимки без двойного экранирования) при debounce-записи `_qfWriteLocal → qfUndoFlush`; `commit/undo/redo` и сброс стеков (смена/создание/импорт проекта) помечают undo dirty. Старт вызывает `qfUndoInit(!!loaded)` (`desktop/60-ui5.js`, `mobile/60-ui6.js`) — история переживает выход и падение. Бюджет `QF_UNDO_PERSIST_MAX=1000000` символов: обрезка с конца (сначала redo, затем undo); при `QuotaExceededError` старый ключ удаляется, бюджет уменьшается вдвое; при переполнении из-за undo `_qfWriteLocal` удаляет `LS_UNDO`, повторяет запись `S` и вызывает `qfUndoOnQuotaFailure()`. Настройка `S.clearUndoOnExit` (чекбокс `settings-clear-undo-on-exit` в `openSettings`, default `false`, входит в export/import/reset): при включении `LS_UNDO` удаляется сразу и история не пишется; на `beforeunload`/`pagehide` стеки и ключ очищаются (shared-слушатели; `visibilitychange` историю не очищает). Desktop preview UI-редактора не затирает сохранённую историю (`_qfWriteLocal` в preview не пишет undo, `exitUiEditorPreviewState` помечает dirty).
- `save()` ставит индикатор «Сохранение…», дебаунс 250 мс → запись localStorage в idle (`requestIdleCallback`, fallback timeout 500/0 мс) через `_qfWriteLocal()`; при `p.dir` после записи планирует `queueFolderSave` (debounce 500 мс, коалесинг по `folderSaveGen`) → `syncProjectFolder`. Ошибка квоты localStorage не глотается: один toast «Не удалось сохранить локально…» до успешной записи и индикатор «Не сохранено».
- `persistSNow()`/`persistUiState()` — синхронная запись localStorage (quota-aware), отменяют pending idle-write, но не pending folder-debounce. `qfFlushSave(skipFolder)` — синхронный flush (отменяет debounce/idle, пишет localStorage, при успехе ставит folder-save или «Сохранено»).
- `projectPaths` собирает XML-пути проекта; `syncProjectFolder` пишет только изменённые файлы и удаляет stale (кэш в `p._diskCache`, non-enumerable; `project.json` сравнивается по манифесту метаданных/структуры/плагинов без step-контента и без `exportedAt`, а записывается полным snapshot), пропускает FS-вызов при пустом diff. Запись через `window.QF.saveProjectFolder` или `__TAURI__`; дублирующей записи localStorage в конце нет.
- При `beforeunload`/`pagehide` (desktop+mobile) и `visibilitychange→hidden` (mobile) состояние синхронно пишется в localStorage (`qfFlushSave(true)`) и при `p.dir` выполняется best-effort `syncProjectFolder`; при `S.clearUndoOnExit` на `beforeunload`/`pagehide` дополнительно очищаются `undoStack/redoStack` и `LS_UNDO`.
- Проект: `{id,name,tree,modified,dir?,diskFiles?,plugins?,builtin?}`; квест: `file,title,npc,daily,gate,steps`.
- Встроенные проекты: папка-экспорт `data/projects/builtin/<имя>/.questforge/project.json` → сборка вшивает `BUNDLED_PROJECTS` (маркеры в target `40-plugins.js`); `seed()` берёт их через `normalizeImportedProject`, выдаёт новые id и ставит `builtin:true`. Создаются только при первом запуске (пустой localStorage), далее обычные редактируемые/удаляемые; `builtin` не экспортируется (`sanitizeProjectForExport`) и снимается при дублировании; на карточке — бейдж «Встроенный» (`renderHome`).
- Настройки UI/вида в `S`/`ui`, нормализуются `normalizeSettings/normalizeUiState` (target 40) и применяются `qfApplyUiRootAttrs()` (`shared/45-ui-settings.js`).
- Переименования/удаления id обновляют ссылки через `renameQuestRefs`/`uniqStepId`/`cloneIds`.

## Связи

- Модель/lookup: [step-tree.md](step-tree.md), [block-editor.md](block-editor.md).
- Мост: [tauri-bridge.md](tauri-bridge.md). Импорт/экспорт: [xml-import.md](xml-import.md), [xml-export.md](xml-export.md).
- UI/настройки: [ui-core.md](ui-core.md). Плагины: [plugins.md](plugins.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Модель проекта/квеста/блока | `shared/28-text-model-utils.js` (`B/F/Q/clone/uid`), `shared/39-plugin-shared.js` |
| Ключ localStorage | `const LS` в `shared/31-registry-runtime.js` |
| undo/redo/commit/save | `shared/39-plugin-shared.js` |
| Запись XML в папку | `projectPaths`, `syncProjectFolder` в `shared/39-plugin-shared.js` |
| Нормализация настроек/UI-state | `normalizeSettings/resetAllSettings/normalizeUiState` в `desktop|mobile/40-plugins.js` |
| Выбор/очистка выделения | `setSel/clearSel/syncCanvasSel/pruneSel` в `desktop/32-editor-state.js`; mobile — `syncCanvasSel/pruneSel` в `mobile/40-plugins.js` |
| Добавить встроенный проект | папка-экспорт в `data/projects/builtin/<имя>/` (`.questforge/project.json` + XML); сборка — `scripts/prepare-web.sh` |

## Отличия desktop / mobile

- Desktop: мультивыделение (`selIds/dragCtx/marquee/hovEl`) и `setSel/clearSel/syncCanvasSel/pruneSel` в `32-editor-state.js`; `topSelected/resetUiEditorViewSettings` в `desktop/40-plugins.js`.
- Mobile: `touchDrag/tdTimer`, `ui.mtab/sheet` в `32-editor-state.js`; `syncCanvasSel/pruneSel/walkSkip` и `openUiEditorMobile` в `mobile/40-plugins.js`.
- Общая логика seed/load/save/sync/дерева/настроек-проекта — в `shared/39-plugin-shared.js`; target 40 держит state-форму и target-специфичные хелперы.

## Локальный смоук-чек

```bash
grep -n 'function load\|function commit\|function save\|function syncProjectFolder' reference/src/shared/39-plugin-shared.js | head -10
# в браузере: создать проект/квест/блок; удалить последний проект -> home; корзина/undo/redo работают.
```
