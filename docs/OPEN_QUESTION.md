# Вопросы по QuestForge

Актуально на 2026-12-22 (ветка `slop`).

## Открытые

### Stage 4 follow-up — plugin core (2026-12-22)

- **Вынесено только безопасное подмножество plugin-core (parse/validate/index + expand/diag/validate helpers) в `reference/src/shared/35-plugin-core.js`. Идентичная no-DOM логика `syncPluginTags/rebuildPalette/paletteCats/savePluginStorage/loadPluginRegistry/loadPluginsFromEntries` и project-plugin state helpers всё ещё дублируется в `reference/src/desktop|mobile/40-plugins.js`.**
  Причина: эти функции перемежаются с маркером `QF-BUNDLED-PLUGINS`, state-глобалами и UI/импорт-обвязкой; вынос требует аккуратного разрезания без сдвига маркера.
  Рекомендация: следующим шагом вынести связный блок state+no-DOM helpers (сохранив `BUNDLED_PLUGINS`/маркеры в `40-plugins.js`), либо сначала перенести только константы/чистые функции вокруг storage/project-state отдельными микро-коммитами с проверкой сборки.

- **`removePlugin()` идентичен в desktop/mobile, но вызывает `renderAll()` (DOM/UI side-effect), поэтому оставлен в target.**
  Рекомендация: не выносить без явного разделения на pure-remove + UI refresh; текущая форма безопаснее.

- **Смешанный не-plugin блок в `40-plugins.js` (seed/fonts/settings/save/project tree/selection) имеет реальные target-различия.**
  Факт из diff-аудита: в mobile есть `syncCanvasSel()`/`pruneSel()`/`walkSkip()`, в desktop есть `topSelected()` и другой selection-модельный код; `seed/save/syncProjectFolder` различаются только отступами.
  Рекомендация: не объединять этот блок. Если когда-то выносить, то только после выделения реально общего поднабора (например `projectPaths/syncProjectFolder/save` после подтверждения идентичности) отдельным аудитом.

- **Ручной браузерный смоук UI плагинов после выноса не выполнялся (проверены сборки, anchors, git diff --check, наличие ключевых символов в dist).**
  Рекомендация: открыть desktop и mobile сборку, проверить ` Плагины` (открытие модалки), импорт/установку тестового плагина, вставку блока плагина в допустимый контейнер, валидацию и экспорт с разворачиванием `expand`.

### Stage 4 follow-up — validate core (2026-12-22)

- **`validate()` вынесен в `reference/src/shared/50-validate.js`; `cleanWrappedXMLText/cleanMixedXMLText/parseQuestXML/buildImportedProject` в `50-xml-io.js` выглядят одинаковыми, но не выносились в этой сессии.**
  Причина: задача ограничена diff-аудитом/выносом validate; остальные функции не аудировались на полную идентичность построчно.
  Рекомендация: следующим микро-шагом сделать точный diff-аудит этих четырёх функций и при подтверждённой идентичности вынести в shared `50-xml-io-core.js` (или аналог), оставив `finishImportProject/openImportInput/importProjectFromFolder` и render-блоки target-специфичными.

- **В задаче указан `docs/agent/cards/validator.md`, но фактическая карточка — `docs/agent/cards/xml-import.md`.**
  Рекомендация: не плодить дубль; считать `xml-import.md` канонической карточкой валидатора/импорта (уже обновлена). Если нужна discoverability — добавить короткую ссылку/alias только по отдельному решению.

- **Ручной браузерный смоук после выноса validate не выполнялся (проверены сборка, anchors, diff --check, наличие функции в обоих dist).**
  Рекомендация: открыть desktop/mobile сборку, загрузить/создать проект, внести ошибку (например пустой title/дубликат id шага), убедиться что валидатор показывает проблему, затем исправить и проверить экспорт.

### Stage 4 follow-up (2026-12-22)

- **Вынесены только text/model utils (`esc/escA/paintText/stripMarkers/textTokens*/clone`). `uid/_u/B/F/Q/LS` не вынесены.**
  Причина: `B/F/Q` вызывают `uid()`, а `uid/_u/qfKeyBuf` сейчас объявлены одной строкой в target-`30-registry-data-state.js`; чистый вынос требует маленького разделения строки без смены логики.
  Рекомендация: отдельным микро-коммитом разделить `qfKeyBuf` и `uid/_u`, вынести `uid/_u/clone/B/F/Q` в shared; перед этим подтвердить, что `cloneIds`/DOM-зависимые helper'ы не попадают в shared.

- **Браузерный смоук после выноса text utils не выполнялся (проверены только сборка/якоря/grep).**
  Рекомендация: открыть desktop/mobile сборку, проверить ввод текста с цветовыми маркерами, `toggle-syms`, вставку цвета/переноса и экспорт.

### Cleanup после Stage 3/4 (2026-12-22)

- **В рабочем дереве есть неотслеживаемые `docs/agent/plan-split-monolith/` и `docs/agent/plan-yaml-migration/`.**
  Рекомендация: не коммитить в cleanup-задаче. Если это служебные планы, которые нужно сохранить в репозитории — закоммитить отдельным осознанным коммитом; если они только локальные — добавить точечное правило в `.gitignore` или удалить локально.

- **Пункты 2 и 3 cleanup-задачи (untrack `dist/`, track `.opencode/skills`) уже были выполнены в истории `slop` до этой сессии.**
  Рекомендация: считать закрытыми. Историю не переписывать; повторные пустые коммиты не создавать.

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
