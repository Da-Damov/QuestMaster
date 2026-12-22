# Вопросы по QuestForge

Актуально на 2026-12-22 (ветка `slop`).

## Открытые

### Stage 4 follow-up (после выноса shared plugin/xml/core helpers)

- **`removePlugin()` остаётся в target (`desktop|mobile/40-plugins.js`), хотя логика удаления одинакова.**
  Причина: функция вызывает `renderAll()` (DOM/UI side-effect).
  Рекомендация: не выносить без явного разделения на pure-remove + UI refresh.

- **Смешанный не-plugin блок в `40-plugins.js` (seed/fonts/settings/save/project tree/selection) имеет реальные target-различия.**
  Факт: mobile использует `syncCanvasSel()/pruneSel()/walkSkip()` и свою selection-модель; desktop — `topSelected()` и др.
  Рекомендация: не объединять механически. Выносить только после точечного diff-аудита реально общего поднабора отдельными микро-коммитами.

- **Полный интерактивный браузерный смоук после выносов (text utils / validate / xml import / plugin core) не выполнялся.**
  Автоматически проверено: `bash scripts/prepare-web.sh` (desktop), `QF_TARGET=android bash scripts/prepare-web.sh` (mobile), `bash scripts/agent-check-anchors.sh`, `git diff --check`, `node --check` собранных скриптов (desktop/mobile), headless Chromium загрузка `dist/index.html` (desktop/mobile) без overlay пустого реестра.
  Рекомендация: быстрый ручной смоук в браузере (desktop+mobile): импорт XML, ошибка/исправление в валидаторе, цветовые маркеры/`\\n`/«Служебные символы», плагины (открыть, импорт, вставка блока, экспорт с expand).

## Закрыто (2026-12-22)

- **Plugin-core helpers вынесены в `reference/src/shared/35-plugin-core.js`.** В shared перенесены pure-константы, `pluginTagName/Info/Base/FieldFor/DefaultAttrs`, `syncPluginTags/rebuildPalette/paletteCats`, `savePluginStorage/loadPluginRegistry/loadPluginsFromEntries`, project-plugin state helpers (`ensureProjectPlugins*`/`projectPlugin*`/usage/`pluginQuestExportFiles`/`pluginExportSubdir`). В target `40-plugins.js` остались маркер `QF-BUNDLED-PLUGINS`, mutable globals, DOM/UI и смешанный app-state блок.
- **XML import core вынесен в `reference/src/shared/50-xml-core.js`.** Перенесены `cleanWrappedXMLText`, `cleanMixedXMLText`, `parseQuestXML`, `buildImportedProject` (идентичные). В target `50-xml-io.js` оставлены `finishImportProject/openImportInput/importProjectFromFolder`.
- **`validate()` уже в `reference/src/shared/50-validate.js`** (shared ядро для desktop/mobile).
- **Text/model utils и базовые конструкторы вынесены в `reference/src/shared/28-text-model-utils.js`.** В shared: `esc/escA/paintText/stripMarkers/textTokens*/visible/wrap/clone` и `uid/_u/B/F/Q`. В `30-registry-data-state.js` остался `qfKeyBuf` и остальной state.
- **`validator.md` не создавался как дубль.** Каноническая карточка — `docs/agent/cards/xml-import.md`; в ней добавлена пометка-алиас.
- **Docs-планы разбиения/YAML-миграции закоммичены в репозиторий** (`docs/agent/plan-split-monolith/`, `docs/agent/plan-yaml-migration/`).
- **`dist/` не трекается, `.opencode/skills` трекаются** (подтверждено ранее в истории `slop`).

## Закрыто (2026-12-20)

### Плагины — решения

- **step/tpl в манифесте плагина = обычные node-блоки, не реальные шаги квеста.** `kind:"s"`, базовый тег через `PLUGIN_CAT_BASE`/`pluginBaseTag` (обычно `spawn`), без уникального id шага, без участия в `#start/#end/#end_dark_side` и без `to/auto`-семантики шага. Реальные шаги плагин поставляет только готовыми `.xml` в `manifest.quests`. Основание: `PLUGIN_CAT_BASE`/`syncPluginTags`/`pluginBaseTag` (`reference/questforge-desktop.html` ~679/687/684, mobile синхронно).
- **«Используемый плагин» для экспорта = `p.plugins` И фактическое использование в дереве (`countPluginUsage`).** Не сужать до `p.plugins` ради обратной совместимости со старыми проектами. Основание: `pluginQuestFilesForProject`/`exportPluginChoices` (`reference/questforge-desktop.html` ~1714/1726).
- **`syncProjectFolder` включает квесты плагинов по `projectPluginExportEnabled` (default true), без `includeAll`.** Подтверждённое желаемое поведение: рабочая папка самодостаточна, ZIP и папка совпадают. Основание: `reference/questforge-desktop.html` ~761/948+.
- **Конфликт имени `_plugins` в проекте.** Зарезервированное имя экспорта плагинов (`pluginExportSubdir()`). Валидатор выдаёт предупреждение, если в дереве проекта есть папка с именем/путём, конфликтующим с `_plugins`; экспорт/синк не блокируются. Реализовано в `validate()` в обоих `reference/*.html`.
- **Плагин подключён к проекту, но не установлен локально.** Валидатор выдаёт предупреждение (без блокировки экспорта): квесты плагина не будут добавлены в экспорт/синхронизацию, пока плагин не установлен. UI экспорта по-прежнему показывает «не установлен»/disabled. Реализовано в `validate()` в обоих `reference/*.html`.
- **Коллизии basename квестов плагинов.** Разрешение коллизий суффиксом `_2/_3/...` сохранено. `pluginQuestExportFiles()` помечает переименования (`renamedFrom`), `pluginQuestFilesForProject()` собирает коллизии, экспорт показывает информационную панель в диалоге экспорта и ненавязчивый toast/console.info; синхронизация логирует в console. Реализовано в обоих `reference/*.html`.

### Документация / данные

- **`docs/guide-quest-xml.md` отсутствовал.** Создан минимальный фактологичный гайд (`docs/guide-quest-xml.md`) по структуре XML, шагам, форматированию экспорта и источникам истины.
- **Отсутствовали `colors_text.json`, `ui_ids.json`, `sprites.json`; `pets.json` не был подключён.** Созданы недостающие словари с корректной табличной схемой и пустыми `rows` (без выдуманных игровых ID). В `scripts/prepare-web.sh` добавлен маппинг `pets.json -> PETS` (pairs) и исправлена генерация `SPRITES`/рецептов для существующих пустых словарей (`is not None`). HTML data-зоны не правились вручную.
- **`reference/questforge-desktop.html` содержит пустой `REGISTRY_XML` и при прямом открытии падает в оверлей.** Это ожидаемое поведение source-файла (реестр подставляется сборкой). Сообщение оверлея в обоих `reference/*.html` уточнено: это исходник `reference/`, нужно открыть `dist/index.html` после `bash scripts/prepare-web.sh` (или `cargo tauri dev`).

### Прочее

- **`case "add-step"` был мёртвым (без `data-act`).** Удалён из обоих `reference/*.html`; добавление шагов остаётся через палитру/существующие сценарии.
