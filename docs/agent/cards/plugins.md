# Карточка: плагины

Актуально на 2026-12-30 (ветка `slop`, после выноса общего plugin/shared-блока). Назад: [INDEX](../INDEX.md).

## Назначение

Система плагинов QuestForge: установка плагинов из папки, хранение манифестов,
регистрация блоков плагинов в палитре/инспекторе/валидаторе и разворачивание
этих блоков в игровой XML при экспорте. Плагин не меняет формат игры — при
экспорте его блоки превращаются в обычный XML-фрагмент (`expand`).

Источники: пользовательские (импорт, localStorage), builtin (`data/plugins/builtin/`)
и bundled-global (`data/plugins/global/`) — вшиваются в билд.

## Входной якорь

- `reference/src/shared/35-plugin-core.js` — `function parsePluginManifest(text,sourceName){`
- `reference/src/shared/39-plugin-shared.js` — `function openPlugins(){`

## Быстрый вход

```bash
grep -n 'parsePluginManifest\|pluginExpandNode\|syncPluginTags\|loadPluginRegistry\|ensureProjectPlugins' reference/src/shared/35-plugin-core.js
grep -n 'function openPlugins\|function removePlugin\|function finishPluginImport\|function importPluginsFromFolder' reference/src/shared/39-plugin-shared.js
grep -n 'BUNDLED_PLUGINS\|QF-BUNDLED-PLUGINS\|PLUGIN_STORE_KEY' reference/src/desktop/40-plugins.js reference/src/mobile/40-plugins.js
```

## Границы

| Что | Где |
|---|---|
| parse/validate/index/diag/expand + plugin-tag helpers | `reference/src/shared/35-plugin-core.js` |
| storage/project-plugin helpers (`loadPluginsFromEntries`/`ensureProjectPlugins`/`projectPlugin*`/usage) | `reference/src/shared/35-plugin-core.js` |
| UI/bridge общего плагин-потока: `openPlugins`/`pluginsHTML`/import/reload/`removePlugin`/`finishPluginImport` | `reference/src/shared/39-plugin-shared.js` |
| `BUNDLED_PLUGINS` (зона `QF-BUNDLED-PLUGINS-*`) + mutable globals (`PLUGIN_STORE_KEY/PLUGINS/PLUGIN_BLOCK_INDEX/PLUGIN_DIAG/PLUGIN_DIR`) | `reference/src/desktop/40-plugins.js`, `reference/src/mobile/40-plugins.js` (верх файла, target-специфично) |
| Визуальный редактор mobile (`openUiEditorMobile`) / target UI-state helpers | `reference/src/mobile/40-plugins.js` / `reference/src/desktop/40-plugins.js` |

## Инварианты

- Манифест: только YAML (`manifest.yaml/.yml`, `plugin.yaml/.yml`). Парсинг — `qfYamlParse(...)`.
- Обязательные поля: `name`, `version`, `blocks[]` (`name`, `expand`); опционально `author`,
  `description`, `quests[]`, атрибуты блока (`key/ru/type/required/default/options`).
- Источники/origin: `builtin` (`data/plugins/builtin/`), `bundled-global` (`data/plugins/global/`), `user`.
  Builtin/global-bundled вшиваются в `BUNDLED_PLUGINS` между маркерами `QF-BUNDLED-PLUGINS-BEGIN/END` (`prepare-web.sh`).
- `builtin`: всегда активен, нельзя удалить/отключить/переключить глобальность. `bundled-global`: нельзя удалить/переключить глобальность, можно вкл/выкл для проекта.
- Пользовательские плагины хранятся в `localStorage["questforge_plugins_v1"]` (`PLUGIN_STORE_KEY`): манифест, questFiles, dir/source/folder, `global`. Bundled в localStorage не сохраняются.
- Конфликты имён: `builtin` побеждает; bundled побеждает над пользовательской копией с тем же именем.
- Проект хранит refs `p.plugins=[{name,version,exportQuests}]` (`ensureProjectPlugins`/`setProjectPlugin`) и состояние глобальных (`p.disabledGlobalPlugins/enabledGlobalPlugins/globalSeen`).
- Блоки плагинов регистрируются в `TAGS` как `@<плагин>/<блок>` с `plug/base/attrs`.
  `rebuildPluginIndex()` → `syncPluginTags()` → `rebuildPalette()`.
- Размещение плагинного блока определяется базовым тегом (`pluginBaseTag`) в `resolveTarget`, DnD/touch и валидаторе.
- Экспорт не пишет плагинный тег в XML игры: `nodeXML` для `TAGS[tag].plug` вызывает `pluginExpandNode`.
  Ошибки/незаполненные required дают `<!-- QF: ... -->` и диагностику.
- Экспорт проекта (ZIP/папка): `exportFiles()` добавляет квесты плагинов в `_plugins/<имя-плагина>/...` при `exportQuests!==false` (для подключённых/активных/используемых плагинов — по умолчанию; в окне экспорта можно вручную включить и не подключённый установленный плагин). `syncProjectFolder` пишет те же файлы и удаляет stale.
- Удаление плагина помечает его теги `orphan`; узлы в проекте остаются и рисуются.

## Входы, выходы, структуры

- Вход: папка с YAML-манифестом и файлами квестов (браузерный picker / Tauri `pickPluginsFolder` + `readPluginsDir`/`readTextFile`).
- Выход: `PLUGINS[]`, `PLUGIN_BLOCK_INDEX`, записи в `TAGS`/`PALETTE`, `p.plugins` в проекте, диагностика `PLUGIN_DIAG`/`_pluginExportDiag`.

## Связи

- Реестр/палитра/TAGS: [registry-dicts.md](registry-dicts.md).
- Вставка/дроп: [step-tree.md](step-tree.md). Инспектор: [block-editor.md](block-editor.md).
- Экспорт/диагностика: [xml-export.md](xml-export.md). Мост папок: [tauri-bridge.md](tauri-bridge.md).
- Хранение проекта: [project-storage.md](project-storage.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Формат/валидация манифеста | `parsePluginManifest`/`validatePluginManifest` (`shared/35-plugin-core.js`) |
| Регистрация/загрузка/хранилище плагинов | `loadPluginRegistry`, `savePluginStorage`, `loadPluginsFromEntries` (`shared/35-plugin-core.js`) |
| UI установки/удаления плагинов | `openPlugins`, `pluginsHTML`, `removePlugin`, `finishPluginImport` (`shared/39-plugin-shared.js`) |
| Плагины в проекте (refs/usage) | `setProjectPlugin`, `projectUsesPlugin`, `countPluginUsage` (`shared/35-plugin-core.js`); настройки проекта — `openProjectSettings` (`shared/39-plugin-shared.js`) |
| Разворачивание в XML | `pluginExpandNode` (`shared/35-plugin-core.js`) |
| Диагностика экспорта | `pluginExport*` (`shared/35-plugin-core.js`), `_pluginExportDiag` (`shared/39-plugin-shared.js`), `exportFiles` (`60-ui.js`) |
| Квесты плагинов в экспорте/ZIP/папке | `pluginQuestFilesForProject` (`shared/35-plugin-core.js`), `exportFiles` (`60-ui.js`), `syncProjectFolder` (`shared/39-plugin-shared.js`) |
| Маркер bundled-плагинов / mutable globals | `BUNDLED_PLUGINS`/`PLUGIN_STORE_KEY`/`PLUGINS` в `desktop|mobile/40-plugins.js` (не двигать маркеры) |

## Отличия desktop / mobile

- Общая логика плагинов/импорта/удаления — в `shared/39-plugin-shared.js`.
- Desktop 40: bundled-маркеры/globals + `defaultUiState`/settings helpers/`openEditorSettingsChoice`/`topSelected`.
- Mobile 40: bundled-маркеры/globals + `defaultUiState`/settings helpers/`openEditorSettingsChoice`/`openUiEditorMobile`/`syncCanvasSel`/`pruneSel`/`walkSkip`.
- `openPlugins` рендерит модалку/шторку через UI-слой, но сама функция общая (shared).
