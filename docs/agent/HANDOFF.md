# HANDOFF

Обновлён: 2027-01-01. Ветка `slop`.

## Текущее состояние

- Редактор квестов Cube Story 15: desktop + mobile, чистый JS/CSS/HTML, без внешних зависимостей.
- Source of truth: `reference/src/shared/` + `reference/src/desktop|mobile/`. Сборка: `bash scripts/prepare-web.sh` (desktop) / `QF_TARGET=android bash scripts/prepare-web.sh` (mobile); ассемблер `scripts/assemble.py`. Выход: `dist/index.html` + именованный web-артефакт; `dist/` не коммитится.
- Данные в source подставляются в зоны `QF-REGISTRY/DATA/BUNDLED-PLUGINS/BUNDLED-PROJECTS`: реестр — `data/plugins/builtin/System/registry.yaml` (fallback `data/registry.yaml`), словари — `data/dictionaries/*.yaml`, встроенные плагины — `data/plugins/*`, встроенные проекты — `data/projects/builtin/*`.
- Карточки `docs/agent/cards/*.md` — источник фактов по подсистемам; инварианты сборки/игры — в `AGENTS.md`.

## Свежие изменения

- 2027-01-01: этап 0 плана оптимизации выполнен: расширен стенд `docs/agent/plans/optimization/bench-snippet.js` (`commitAttr/commitText`, `inputTafront`, `dropFrame` (`updateDrop`/`updateTouchDrop`), `syncFolder` с моком `window.QF.saveProjectFolder`); сняты базовые метрики S/M/L для desktop и mobile, старт (первый/повторный), размеры артефактов; создана карточка `docs/agent/cards/performance.md`, статус этапа 0 отмечен в README плана. Код приложения не менялся. Файлы этапов 1–4 дополнены базовыми цифрами и приоритетами (этап 1 — renderTree/renderCanvas/commit, этап 2 — инкрементальная запись папки и квота, undo — только по памяти, этап 3 — `applyVisibleEdit`/layout и полный кадр DnD, этап 4 — шрифт/Cargo-профиль, старт уже в цели); исправлен устаревший якорь mobile `renderAll` (`60-ui1.js`, не `60-ui2.js`).
- 2027-01-01: план оптимизации разбит на этапы 0–4 в `docs/agent/plans/optimization/` (`README.md` — порядок, статусы, правила оркестратора; `stage-0-baseline.md`…`stage-4-weight-startup.md`; `bench-snippet.js` — черновой стенд замеров). Этап 0 создаёт карточку `cards/performance.md` с базовыми метриками и целями; этапы 1–4 отмечаются в README плана. Код приложения не менялся.
- 2027-01-01: mobile `#mnav` — единое анимированное оранжевое выделение активного раздела (`#mnavInd`, `syncNavIndicator` в `mobile/60-ui5.js`); плавный переход при тапе и commit свайпа, resize без анимации. Новые настройки `navIndAnim`/`navIndMs`/`navIndEase` (дефолты/клампы/сброс/импорт-экспорт) вынесены в визуальный редактор desktop и mobile (`uied-nav-ind-anim`, `uied-nav-ind-ms`, `uied-nav-ind-ease`).
- 2027-01-01: встроенные проекты вынесены из `seed()` в `data/projects/builtin/<имя>/` (папка-экспорт). Сборка вшивает их в зону `QF-BUNDLED-PROJECTS` (`BUNDLED_PROJECTS`, маркеры в target `40-plugins.js`); `seed()` создаёт их через `normalizeImportedProject` (`builtin:true`, бейдж «Встроенный» только как пометка) при пустом localStorage. `sanitizeProjectForExport`/`normalizeImportedProject` перенесены в `shared/39-plugin-shared.js`.
- 2026-12-30: механическое дробление `60-ui.js` на модули (собранный HTML совпадает): desktop `60-ui.js` + `60-ui1..5.js` (render/inspector → home+модалки+мутации → экспорт/импорт/сниппеты → UI editor → handlers/DnD → старт); mobile `60-ui.js` + `60-ui1..6.js` (render/inspector → home/tabs → модалки/мутации → экспорт/импорт → handlers/touch → tab-swipe/Android back → старт). В `scripts/prepare-web.sh` убраны мёртвые regex-фолбэки при отсутствии маркеров: отсутствие маркеров теперь явная ошибка.
- 2026-12-30: вынос общего 40 в shared (без изменения поведения): `shared/39-plugin-shared.js` (plugin UI/import/remove, шрифты, load/save/commit/undo/redo/syncProjectFolder/projectPaths, project/settings модалки, дерево/квест helpers, `cloneIds` и др.). В `desktop|mobile/40-plugins.js` остались: `QF-BUNDLED-PLUGINS` маркеры + mutable plugin globals (`PLUGIN_STORE_KEY/BUNDLED_PLUGINS/PLUGINS/PLUGIN_BLOCK_INDEX/PLUGIN_DIAG/PLUGIN_DIR`) и target-специфичные state/settings helpers (`defaultUiState/normalizeUiState/restoreUiState/syncUiState/resetAllSettings/normalizeSettings/openEditorSettingsChoice`; desktop: `resetUiEditorViewSettings/topSelected`; mobile: `openUiEditorMobile/syncCanvasSel/pruneSel/walkSkip`).

- 2026-12-30: экспорт проекта — в диалоге экспорта можно включить квесты любого установленного плагина в итоговый XML-пак (в т.ч. не подключённого к проекту); выбор сохраняется в `p.plugins[].exportQuests`. `export-include-plugins` теперь также управляет `bundledPlugins` в `.questforge/project.json` внутри ZIP.
- 2026-12-30: дедупликация 30/50 в shared: `shared/31-registry-runtime.js` (реестр/TAGS/CATS/TINT/палитра/SYS_STEPS/LS/focus+modal state), `shared/49-block-render.js` (`sum/sumText/label/importProjectFromFolder`), `desktop|mobile/32-editor-state.js` (target state). В `30-registry-data-state.js` — только QF-маркеры и пустые data-константы; в target `50-xml-io.js` — `finishImportProject/openImportInput/ctlHTML/blkHTML` (+ target-код).
- 2026-12-30: шрифт `JetBrainsMono NF` подключён в CSS из `reference/fonts/` через `./fonts/...` (копируется `prepare-web.sh` в `dist/fonts/`, data URI убран); добавлены `qf-sym.py`/`qf-slice.py`/`qf-build-check.sh`; добавлены рецепты фич `.opencode/skills/feature/recipes/`.
- 2027-01-01: именованные web-артефакты (`web-version.html`/`web-mobile.html`) снова самодостаточные: `prepare-web.sh` встраивает `JetBrainsMonoNerdFont-Regular.woff2` data URI только в них; `dist/index.html` для Tauri по-прежнему использует `./fonts/...` и `dist/fonts/`. Release публикует `dist/web-version.html`.
- Недавняя функциональность (уже в коде): плагины (YAML-манифесты, builtin/global, expand при экспорте), UI settings + визуальный редактор, swipe-навигация mobile, корзина/массовый выбор/стек подтверждений.

## Ключевые якоря

- Shared: `28-text-model-utils.js` (`esc`/`paintText`/`clone`/`uid`/`B`/`F`/`Q`), `29-qf-yaml.js` (`qfYamlParse`), `31-registry-runtime.js` (`TAGS`/палитра/`CATS`/`TINT`/`SYS_STEPS`/`LS`/focus+modal state), `35-plugin-core.js` (plugin core), `39-plugin-shared.js` (plugin UI/import/remove + seed/load/save/commit/syncProjectFolder + project/settings/tree helpers), `45-ui-settings.js` (UI settings), `49-block-render.js` (`sum`/`sumText`/`label`/`importProjectFromFolder`), `50-validate.js` (`validate`), `50-xml-core.js` (`attrStr`/`nodeXML`/`questXML`/import core/zip).
- Desktop/Mobile: `30-registry-data-state.js` (только QF-маркеры + пустые data-константы), `32-editor-state.js` (target state), `40-plugins.js` (BUNDLED_PLUGINS/BUNDLED_PROJECTS маркеры/globals + target UI-state/settings helpers; mobile также `openUiEditorMobile`/`syncCanvasSel`/`pruneSel`/`walkSkip`), `50-xml-io.js` (`finishImportProject`/`openImportInput`/`ctlHTML`/`blkHTML`), `60-ui*.js` (UI/рендер/модалки/экспорт/handlers; desktop до `60-ui5.js`, mobile до `60-ui6.js`), `99-tail.html`.
- Mobile-особенности: `#selbar/#sheet/#mnav`, touch-drag, безопасный visual-editor subset.
- Сборка/мост: `scripts/assemble.py`, `scripts/prepare-web.sh`, `web/bridge.js` (`window.QF`, `__TAURI__`, `saveSettingsFile`).

## Открытые вопросы / следующий шаг

- Открытых вопросов в `docs/OPEN_QUESTION.md` нет (файл удалён; ранее закрытые: дубли `removePlugin`/`cloneIds` и смешанный блок 40 вынесены в `shared/39-plugin-shared.js`).
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками: ручной смоук desktop+mobile (импорт/валидация/маркеры/плагины/настройки UI/экспорт).
