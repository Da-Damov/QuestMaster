# HANDOFF

Обновлён: 2026-12-25. Ветка `slop`.

## Сделано (предыдущие этапы)

- Фаза 0–3: RECON/INDEX/DOMAIN/карточки/PROTOCOL/скиллы/проверка якорей.
- CI: `.github/workflows/build-all-in-one.yml` (без npm/pnpm/yarn/bun, Linux deps, prepare-web, debug keystore).
- Плагины этап 1–5: манифест/валидация, установка из папки, хранение `localStorage["questforge_plugins_v1"]`, блоки `@plugin/block` в TAGS/палитре/инспекторе, разворачивание `expand` при экспорте, диагностика, плагины проекта/экспорта, квесты плагинов в ZIP/синк папки.
- Плагины: глобальные/локальные, настройки проекта/программы, активация глобальных плагинов для проекта, экспорт/синк с учётом активных глобальных.
- Миграция YAML (коммиты `6a196eb`, `8e8cb76`, `c9a1626`): словари `data/dictionaries/*.yaml` (`rows: [...]`), реестр `data/registry.yaml` (монолитный, `attributes`), плагины — только `manifest.yaml`/`plugin.yaml`/`.yml`, `scripts/prepare-web.sh` читает YAML, рантайм парсит YAML через `qfYamlParse`.

## Сделано (Stage 1 split-monolith)

- Добавлен `scripts/assemble.py`: детерминированная склейка `reference/src/<target>/*` → монолитный HTML; проверки маркеров/`</script>`/`id="app"`/`</body></html>`.
- `reference/questforge-desktop.html` и `reference/questforge-mobile.html` разрезаны на `reference/src/desktop|mobile/` (00-head, 10-styles, 20-body, 30-registry-data-state, 40-plugins, 50-xml-io, 60-ui, 99-tail). Сборка побайтово идентична оригиналам.
- `scripts/prepare-web.sh` собирает source через ассемблер во временный файл, затем применяет прежние инъекции REGISTRY/DATA/BUNDLED-PLUGINS и `bridge.js`.
- Старые монолитные `reference/questforge-*.html` удалены (source of truth — `reference/src/`).

## Сделано (Stage 2 split-monolith)

- `scripts/prepare-web.sh`: явный выбор таргета (`QF_TARGET=desktop|mobile|android` или `--target ...`), по умолчанию desktop; `android` = alias mobile.
- Именованные web-артефакты: desktop → `dist/index.html` + `dist/web-version.html`; mobile/android → `dist/index.html` + `dist/web-mobile.html`.
- `scripts/build-all.sh`, `src-tauri/tauri.conf.json`, `.github/workflows/build-all-in-one.yml` не менялись (уже совместимы).
- `README.md`: короткие команды сборки.

## Сделано (Stage 3 split-monolith)

- `AGENTS.md` переписан под модель source+assemble+dist (контракты сохранены, пути/термины обновлены; лимит ≤ 250).
- Обновлены `docs/agent/INDEX.md`, `docs/agent/DOMAIN.md`, `docs/agent/PROTOCOL.md`, карточки `docs/agent/cards/*.md` (пути на `reference/src/<target>/*.js|css|html`, build-pipeline описывает assembler/targets).
- `.opencode/skills/feature/SKILL.md` обновлён под `reference/src/desktop|mobile/`.
- `scripts/agent-check-anchors.sh`: добавлена проверка наличия 3 маркерных зон и хвоста `</body>/</html>` в source desktop+mobile.

## Сделано (эта сессия, Stage 4 shared-core — частично)

- `scripts/assemble.py`: поддержка `reference/src/shared/*` (merge с target по basename, конфликт = ошибка).
- Вынесено в shared (идентичная логика): `reference/src/shared/29-qf-yaml.js` (`qfYamlParse`), `reference/src/shared/50-xml-core.js` (`attrStr/nodeXML/questXML/hlXML/xmlOfTag`, CRC32/zip/download/safeName). Из target `30/50` дубли удалены.
- `AGENTS.md` обновлён: source of truth включает shared; правило 6 — общее в shared, UI-специфика в target, любая правка shared проверяется на desktop+mobile.
- Карточки обновлены под shared-якоря: `build-pipeline.md`, `xml-export.md`, `registry-dicts.md`.
- Проверки: `bash scripts/agent-check-anchors.sh`, `git diff --check`, `bash scripts/prepare-web.sh`, `QF_TARGET=android bash scripts/prepare-web.sh` — OK.

## Сделано (эта сессия, Stage 4 follow-up — text/model utils)

- Diff-аудит desktop/mobile `30-registry-data-state.js`: text/model utils (`esc/escA/paintText/stripMarkers/textTokens/tokensRaw/stackAt/stackDiff/insertTokenIdx/replaceVisible/applyVisibleEdit/visibleUnits/serializeUnits/wrapVisibleColor/clone`) логически идентичны; у блока paintText..wrapVisibleColor в mobile были отличия только в отступах.
- Вынесено в `reference/src/shared/28-text-model-utils.js` (канон = desktop-форматирование, логика без изменений). Дубли удалены из `reference/src/desktop/30-registry-data-state.js` и `reference/src/mobile/30-registry-data-state.js`.
- Не выносилось: `uid/_u/qfKeyBuf`, `B/F/Q/LS`, `captureTextFocus/restoreTextFocus` (зависит от DOM/`lastTa`/`$$`), состояние/селекторы/UI (`sel/selIds/ui` и т.п.) — target-специфично или связано с состоянием/DOM.
- Обновлены якоря: `docs/agent/cards/text-editor.md`, `docs/agent/INDEX.md`, `docs/agent/cards/build-pipeline.md`.

## Сделано (эта сессия, Stage 4 follow-up — validate core)

- Diff-аудит `reference/src/desktop/50-xml-io.js` vs `reference/src/mobile/50-xml-io.js`: `validate()` + `_valCache` логически идентичны (различия только в отступах/форматировании); DOM/target-специфичного кода внутри нет. Зависимости (`proj/allQuests/walkBlk/TAGS/SYS_STEPS/COND/TPL_COND/plugin*`) — общие глобалы, доступны к моменту загрузки 50-модуля.
- Чистое ядро вынесено в `reference/src/shared/50-validate.js` (канон = читаемое форматирование mobile, логика/тексты без изменений). Дубли удалены из desktop/mobile `50-xml-io.js`.
- Остальной код `50-xml-io.js` (import/parse/render blocks) не выносился: есть target-специфичные различия (UI/селекторы/обвязка, `renderSelbar/closeSheet` vs `clearSel`, drag/ctrl в desktop render и т.д.).
- Обновлены якоря: `docs/agent/cards/xml-import.md`, `docs/agent/INDEX.md`, `docs/agent/HANDOFF.md`.

## Сделано (эта сессия, Stage 4 follow-up — закрытие хвостов)

- Закоммичены/запушены в `slop` docs-планы: `docs/agent/plan-split-monolith/`, `docs/agent/plan-yaml-migration/`.
- Вынесено в `reference/src/shared/50-xml-core.js`: `cleanWrappedXMLText`, `cleanMixedXMLText`, `parseQuestXML`, `buildImportedProject` (идентичные desktop/mobile). В target `50-xml-io.js` оставлены `finishImportProject/openImportInput/importProjectFromFolder` (target-обвязка).
- Вынесено в `reference/src/shared/35-plugin-core.js`: pure-константы плагинов, `pluginTagName/Info/Base/FieldFor/DefaultAttrs`, `syncPluginTags/rebuildPalette/paletteCats`, `savePluginStorage/loadPluginRegistry/loadPluginsFromEntries`, project-plugin state helpers (`ensureProjectPlugins*`/`projectPlugin*`/usage/`pluginQuestExportFiles`/`pluginExportSubdir`).
- Не выносилось (осталось в target `40-plugins.js`): маркер/зона `QF-BUNDLED-PLUGINS` и `BUNDLED_PLUGINS`, mutable globals (`PLUGIN_STORE_KEY/PLUGINS/PLUGIN_BLOCK_INDEX/PLUGIN_DIAG/PLUGIN_DIR`), DOM/UI (`openPlugins`/`pluginsHTML`/import/reload/`removePlugin`), смешанный app-state блок (seed/fonts/settings/save/project tree/selection) с target-различиями.
- Вынесено в `reference/src/shared/28-text-model-utils.js`: `uid/_u/B/F/Q` (общие конструкторы модели). В `30-registry-data-state.js` оставлен `qfKeyBuf` и остальной state.
- Обновлены якоря/карточки: `docs/agent/cards/xml-import.md`, `docs/agent/cards/plugins.md`, `docs/agent/INDEX.md`, `docs/agent/HANDOFF.md`.

## Сделано (эта сессия, чистка поясняющих надписей)

- desktop+mobile `40-plugins.js`: убраны `.regnote` в плагинах/реестре, `.plgdesc`, вводные подсказки в модалках настроек/проекта/нового проекта, лишние `.fhint` (чекбоксы, корзина, сниппеты, «Можно подключить», «Всегда активен», «Что настроить?» и т.п.); состояния (`Плагины не установлены.`, `[... нет]`) сохранены.
- desktop+mobile `60-ui.js`: убраны `<p>` в `emptyBig`, `.ctxhint`/`.legend` и tooltip `.pcard`, `.insp-desc` во всех ветках инспектора, подсказки про цвет/id/отсутствие атрибутов/блок плагина (`Фрагмент разворачивания` оставлен), вводные абзацы и `.regnote` в модалках, подсказки в сниппет-модалке; экспорт/импорт/валидатор/подтверждения не тронуты.
- desktop+mobile `50-xml-io.js`: пустой контейнер без текста.
- desktop+mobile `10-styles.css`: удалены ставшие неиспользуемыми `.ctxhint/.legend/.insp-desc/.plgdesc` (`.fhint`/`.regnote` оставлены для состояний/данных).
- Проверки: `bash scripts/prepare-web.sh`, `QF_TARGET=android bash scripts/prepare-web.sh`, `bash scripts/agent-check-anchors.sh`, `git diff --check`; смоук desktop+mobile (создание проекта, добавление блока, XML-вкладка, экспорт, модалки без старых подсказок, консоль без ошибок) — OK.

## Сделано (эта сессия, фиксы багов аудита)

- desktop `10-styles.css`: убраны переполнения ниже 1120px (`min-width:0`, `minmax(0,1fr)`, адаптивные колонки на 920/720px, скрытие `#saveInd` и сжатие `#projLabel` на узких окнах) — на 640–1120px `scrollWidth == innerWidth`.
- mobile `10-styles.css`: `.homeToolsRow` с `flex-wrap`, селект `flex:1 1 auto;min-width:0`, кнопка на всю ширину — без переполнения на 320–390px.
- desktop+mobile `40-plugins.js`: несуществующая `--muted` заменена на `--dim`; слайдер `dragHoldMs` `max="2000"` согласован с `normalizeSettings`/clamp.
- desktop+mobile `60-ui.js`: удалены дублирующие ветки `settings-draghold`/`settings-trash-days` в change-обработчике (остались в input); boot читает `load()` один раз.
- Проверки: сборка desktop+mobile, `agent-check-anchors.sh`, `git diff --check`, смоук и layout-диагностика 640–1120px (desktop) / 320–390px (mobile) — OK.

## Дальше

- При желании: вынести `cloneIds`/другие чистые model-helpers только после diff-аудита; не трогать смешанный app-state блок в `40-plugins.js`.
- Ручной браузерный смоук (desktop/mobile): импорт XML, валидация, текстовые маркеры, плагины (открытие/импорт/вставка/экспорт).
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.

## Ключевые якоря

- Shared: `reference/src/shared/28-text-model-utils.js` (`esc`/`paintText`/`stripMarkers`/text tokens/`clone`/`uid`/`B`/`F`/`Q`), `reference/src/shared/29-qf-yaml.js` (`qfYamlParse`), `reference/src/shared/35-plugin-core.js` (plugin parse/expand/validate/diag + sync/load/storage + project-plugin state helpers, без DOM/UI), `reference/src/shared/50-xml-core.js` (`attrStr`/`nodeXML`/`questXML`/`hlXML`/`xmlOfTag`/zip + `clean*/parseQuestXML/buildImportedProject`), `reference/src/shared/50-validate.js` (`validate`, общее ядро).
- Source desktop: `reference/src/desktop/30-registry-data-state.js` (registry 3–5, data ~227–235), `reference/src/desktop/40-plugins.js` (bundled 3–5), `reference/src/desktop/50-xml-io.js` (import-обвязка: finish/input/folder), `reference/src/desktop/99-tail.html` (`</body>` строка 2).
- Source mobile: `reference/src/mobile/30-registry-data-state.js` (2–4, data ~224–232), `reference/src/mobile/40-plugins.js` (3–5), `reference/src/mobile/50-xml-io.js` (import-обвязка: finish/input/folder), `reference/src/mobile/99-tail.html` (`</body>` строка 2).
- Реестр: `const REGISTRY_YAML` desktop:4 / mobile:3; `const TAGS={}` desktop:6 / mobile:5.
- Плагины: `BUNDLED_PLUGINS` desktop/mobile `40-plugins.js:4`; `parsePluginManifest` desktop `40-plugins.js:103`.
- UI: делегация/инспектор/палитра в `reference/src/*/60-ui.js`; мобильный `renderSelbar` в `reference/src/mobile/60-ui.js`.
- Сборка: `scripts/assemble.py` (merge shared+target), `scripts/prepare-web.sh` (`# ── реестр ──`).
- Мост: `web/bridge.js` (`const T = window.__TAURI__`).

## Открытые вопросы

- См. `docs/OPEN_QUESTION.md` (актуальные пункты на 2026-12-22). XML остаётся только для формата игрового квеста (импорт/экспорт) и не используется для реестра/словарей/манифестов плагинов.

## Сделано (эта сессия, визуальный редактор интерфейса)

- Desktop: Program Settings → «Интерфейс» → кнопка «Визуальный редактор» (`data-act="uied-open"`) открывает полноэкранный редактор вида (`#uiEdPage`) с живым превью реального `#app` (DOM переносится в `#uiEdPreviewHost` и возвращается обратно при выходе). Кнопка «Параметры» (`uied-toggle-params`) сворачивает верхнюю панель; «Сбросить вид» (`uied-reset`) сбрасывает только вид (ширины/масштаб холста/шрифт/плитки/плотность/preset/XML/индикатор/кнопки масштаба), не трогая project-management toggles; «Готово» (`uied-done`) возвращает в редактор.
- Настройки вида сохранены в `S` (персистентно, export/import JSON): `uiPanelLeft/Right`, `uiCanvasScale`, `uiFontPct` (синхронизирован с `uiFontScale`), `uiTileBd/Pad/Gap`, `uiCanvasW`, плюс существующие `uiDensity/uiPreset/showXmlTab/showSaveInd/showZoomControls/showSideTreeButtons/sideTreeRename/sideTreeAdd/showMoveButtons/sideTreeDelete/showBottomTreeButtons`. `qfApplyUiRootAttrs()` применяет root CSS vars/attrs (`--ui-panel-left/right`, `--canvas-scale`, `--ui-fs`, `--ui-tile-*`, `--ui-canvas-w`, `data-ui-xml/side/bottom`).
- Runtime: `#main` — 5 колонок с drag-split (`#splitL/#splitR`, `data-act="uied-split"`), `#canvas` использует `--canvas-scale`+`--ui-fs`+`--ui-canvas-w`; плитки используют `--ui-tile-bd/pad/gap` (дефолты эквивалентны прежним). Toolbar zoom (`ui.zoom`) отделён от canvas scale (`S.uiCanvasScale`).
- Program Settings (desktop/mobile): из интерфейсной секции удалены дубли (preset/density/font-scale/show XML/save/zoom/side-tree/bottom/reset-view); добавлена кнопка «Визуальный редактор». Mobile: безопасный поднабор в модалке (без ширин панелей/сплитов), live-apply.
- Shared: `45-ui-settings.js` расширен новыми ключами/валидацией/`qfUiFontPct`/`qfSyncUiFontFromPct`; `qfMarkUiCustom()` обновляет и visual-editor preset select. `normalizeSettings()`/`resetAllSettings()` в обоих таргетах нормализуют новые поля; добавлен `defaultUiState()` (исправляет отсутствовавший helper).

## Сделано (эта сессия, UI customization — безопасная кастомизация вида)

- Новый shared-модуль `reference/src/shared/45-ui-settings.js`: `QF_UI_*_KEYS`, `qfApplyUiRootAttrs`, `qfSetUiPreset`, `qfMarkUiCustom`, `qfSettingsSnapshot`, `qfExportSettingsJSON` (через `window.QF.saveSettingsFile` при наличии, иначе blob-download), `qfSettingsPatchFromImport` (валидация/whitelist/типы/диапазоны), `qfImportSettingsFromText`, `qfOpenImportSettingsInput`.
- desktop+mobile `40-plugins.js`: `normalizeUiState/restoreUiState/syncUiState/persistUiState`, новые поля настроек (`uiDensity/uiFontScale/uiPreset/showSaveInd/showZoomControls/uiState`) с дефолтами как раньше; `save()` вызывает `syncUiState()`; в «Настройки» добавлен раздел «Интерфейс» (профиль, плотность, размер UI-шрифта, показ XML/индикатора сохранения/кнопок масштаба, сброс вида, экспорт/импорт настроек JSON) без дублирования XML-чекбокса.
- desktop+mobile `60-ui.js`: `qfApplyUiRootAttrs()` в `renderAll()`, восстановление `uiState` на boot, сохранение при `beforeunload`; обработчики `settings-ui-preset/density/font-scale/show-saveind/show-zoomctl/reset-view/export/import`; `rtab/mtab/zoom/fold` и show-xml переключают preset в `custom`/сохраняют `uiState` где нужно.
- desktop+mobile `10-styles.css`: правила по `data-ui-*` (`density=compact`, `font-scale=small|large`, `preset=focus` скрывает только вторичную крошку `#ctools .crumb`, `save-ind/zoom-ctl` toggles). Без изменений CSS-переменных и `clip-path` геометрии блоков.
- `web/bridge.js`: добавлен `window.QF.saveSettingsFile(name,text)` (Tauri dialog+fs) для нативного экспорта JSON настроек; браузерный fallback — blob download.
- Mobile: `proj-open` не форсирует `mtab=canvas`, чтобы восстановленная вкладка сохранялась после перезагрузки/открытия проекта (кламп невалидных вкладок остаётся в `renderAll()`).
- Проверки: `bash scripts/prepare-web.sh`, `QF_TARGET=android bash scripts/prepare-web.sh`, `bash scripts/agent-check-anchors.sh`, `git diff --check`. CDP smoke desktop+mobile: настройка/применение/сброс, сохранение после reload, экспорт/импорт JSON, битый/неподдерживаемый импорт с toast без мутации состояния, добавление блока + XML + экспорт XML, консоль чистая.
