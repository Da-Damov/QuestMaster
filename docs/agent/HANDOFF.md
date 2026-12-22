# HANDOFF

Обновлён: 2026-12-22. Ветка `slop`.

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

## Сделано (эта сессия, Stage 4 follow-up — plugin core)

- Diff-аудит `reference/src/desktop/40-plugins.js` vs `reference/src/mobile/40-plugins.js` (оба 778 строк, общий diff большой из-за отступов): после нормализации реальных семантических различий только 3 (не plugin-core) — `syncCanvasSel()`/`pruneSel()`/`walkSkip()` есть только в mobile, `topSelected()` есть только в desktop (selection/model-специфика). Остальная логика плагинов идентична.
- Вынесено в `reference/src/shared/35-plugin-core.js` (канон = desktop, без изменений логики/текстов): manifest/validate/parse/index helpers (`pluginOrigin*`/`pluginDiag`/`normalizePluginAttrType`/`parsePluginAttr`/`validatePluginManifest`/`parsePluginManifest`/entry/index/findBlock) и expand/diag/validate helpers (`pluginExportCollisionText`/`pluginEscXml`/`pluginXmlComment`/`pluginResolveBlock`/`pluginIndentFragment`/`pluginExpandNode`/`pluginKnown*`/`pluginEntityRefBad`/`pluginValidateNode`/`pluginExport*`).
- Не выносилось (осталось в target `40-plugins.js`): маркер/зона `QF-BUNDLED-PLUGINS` и `BUNDLED_PLUGINS`, state-константы/глобалы (`PLUGINS/PLUGIN_BLOCK_INDEX/PLUGIN_DIAG/PLUGIN_STORE_KEY/...`), DOM/UI (`openPlugins`/`pluginsHTML`/`finishPluginImport`/`openPluginImportInput`), `removePlugin` (вызывает `renderAll`), storage/sync-tag/palette/load-логика, смешанный app-state блок (seed/fonts/settings/save/project tree/selection helpers) с target-различиями.
- Обновлены якоря: `docs/agent/cards/plugins.md`, `docs/agent/INDEX.md`, `docs/agent/HANDOFF.md`, `docs/agent/cards/build-pipeline.md`.

## Дальше

- Доделать Stage 4 (по плану): вынести оставшиеся безопасные общие блоки (plugin-core/независимые части) после сверки на идентичность; `validate` уже вынесен в shared. Не трогать расходящийся UI (`60-ui.js`, render/selbar/touch). Каждый вынос — отдельный коммит + сборка + смоук.
- Типовые задачи: багфикс/фича по карточкам, ручной смоук.
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками плагинов сверяться с `docs/agent/cards/plugins.md`.

## Ключевые якоря

- Shared: `reference/src/shared/28-text-model-utils.js` (`esc`/`paintText`/`stripMarkers`/text tokens/`clone`), `reference/src/shared/29-qf-yaml.js` (`qfYamlParse`), `reference/src/shared/35-plugin-core.js` (plugin manifest/parse/expand/validate/diag core, без DOM), `reference/src/shared/50-xml-core.js` (`attrStr`/`nodeXML`/`questXML`/`hlXML`/`xmlOfTag`/zip + `clean*/parseQuestXML/buildImportedProject`), `reference/src/shared/50-validate.js` (`validate`, общее ядро).
- Source desktop: `reference/src/desktop/30-registry-data-state.js` (registry 3–5, data ~227–235), `reference/src/desktop/40-plugins.js` (bundled 3–5), `reference/src/desktop/50-xml-io.js` (import-обвязка: finish/input/folder), `reference/src/desktop/99-tail.html` (`</body>` строка 2).
- Source mobile: `reference/src/mobile/30-registry-data-state.js` (2–4, data ~224–232), `reference/src/mobile/40-plugins.js` (3–5), `reference/src/mobile/50-xml-io.js` (import-обвязка: finish/input/folder), `reference/src/mobile/99-tail.html` (`</body>` строка 2).
- Реестр: `const REGISTRY_YAML` desktop:4 / mobile:3; `const TAGS={}` desktop:6 / mobile:5.
- Плагины: `BUNDLED_PLUGINS` desktop/mobile `40-plugins.js:4`; `parsePluginManifest` desktop `40-plugins.js:103`.
- UI: делегация/инспектор/палитра в `reference/src/*/60-ui.js`; мобильный `renderSelbar` в `reference/src/mobile/60-ui.js`.
- Сборка: `scripts/assemble.py` (merge shared+target), `scripts/prepare-web.sh` (`# ── реестр ──`).
- Мост: `web/bridge.js` (`const T = window.__TAURI__`).

## Открытые вопросы

- См. `docs/OPEN_QUESTION.md` (актуальные пункты на 2026-12-22). XML остаётся только для формата игрового квеста (импорт/экспорт) и не используется для реестра/словарей/манифестов плагинов.
