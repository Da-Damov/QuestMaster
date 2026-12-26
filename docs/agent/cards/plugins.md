# Карточка: плагины

Актуально на 2026-12-26 (ветка `slop`, после YAML-миграции/Stage 4). Назад: [INDEX](../INDEX.md).

## Назначение

Система плагинов QuestForge: установка плагинов из папки, хранение манифестов,
регистрация блоков плагинов в палитре/инспекторе/валидаторе и разворачивание
этих блоков в игровой XML при экспорте. Плагин не меняет формат игры — при
экспорте его блоки превращаются в обычный XML-фрагмент (`expand`).

Источники плагинов: пользовательские (импорт из папки, localStorage),
встроенные `data/plugins/builtin/` (системные) и предустановленные
`data/plugins/global/` (bundled-global) — последние два вшиваются в билд.

## Входной якорь

- `reference/src/shared/35-plugin-core.js` — `function parsePluginManifest(text,sourceName){`
- `reference/src/desktop/40-plugins.js` — `const PLUGIN_STORE_KEY="questforge_plugins_v1";`

## Быстрый вход

```bash
grep -n 'parsePluginManifest\|pluginExpandNode\|syncPluginTags\|loadPluginRegistry\|loadPluginsFromEntries\|ensureProjectPlugins' reference/src/shared/35-plugin-core.js
grep -n 'BUNDLED_PLUGINS\|QF-BUNDLED-PLUGINS\|openPlugins\|PLUGIN_STORE_KEY\|finishPluginImport\|removePlugin' reference/src/desktop/40-plugins.js
```

## Границы и строки (desktop; mobile сдвинут)

| Что | Где |
|---|---|
| parse/validate/index/diag/expand + plugin-tag helpers | `reference/src/shared/35-plugin-core.js` |
| константы плагинов, `syncPluginTags/rebuildPalette/paletteCats` | `reference/src/shared/35-plugin-core.js` |
| `savePluginStorage/loadPluginRegistry/loadPluginsFromEntries` | `reference/src/shared/35-plugin-core.js` |
| project-plugin state helpers (`ensureProjectPlugins`/`projectPlugin*`/usage) | `reference/src/shared/35-plugin-core.js` |
| `BUNDLED_PLUGINS` (зона `QF-BUNDLED-PLUGINS-*`) + mutable globals | `reference/src/desktop/40-plugins.js` (верх файла) |
| UI/bridge: `openPlugins`/`pluginsHTML`/import/reload/removePlugin | `reference/src/desktop/40-plugins.js` |

## Инварианты

- Манифест: только YAML-файл `manifest.yaml`, `manifest.yml`, `plugin.yaml` или `plugin.yml` в папке плагина. JSON-манифесты не поддерживаются.
- Парсинг манифеста: `qfYamlParse(...)` (тот же YAML-парсер, что и для реестра).
- Обязательные поля: `name`, `version`, `blocks[]` (`name`, `expand`); опционально `author`,
  `description`, `quests[]`, атрибуты блока (`key`, `ru`, `type`, `required`,
  `default`, `options`).
- Источники/origin: `builtin` (системный, из `data/plugins/builtin/`), `bundled-global`
  (предустановленный глобальный, из `data/plugins/global/`), `user` (импорт из папки).
  Builtin/global-bundled вшиваются в `const BUNDLED_PLUGINS` между маркерами
  `QF-BUNDLED-PLUGINS-BEGIN/END` скриптом `scripts/prepare-web.sh`.
- `builtin`: всегда активен, нельзя удалить/отключить в проекте/переключить глобальность;
  считается установленным всегда.
- `bundled-global`: виден как глобальный, можно включать/выключать для проекта;
  удаление/переключение глобальности в UI запрещены (поставляется с билдом).
- Пользовательские плагины хранятся в `localStorage["questforge_plugins_v1"]`
  (`PLUGIN_STORE_KEY`): манифест, questFiles, dir/source/folder, `global`.
  Bundled-плагины в localStorage не сохраняются и при загрузке имеют приоритет.
- Конфликты имён: `builtin` побеждает; bundled-плагин побеждает над пользовательской копией
  с тем же именем (импорт/локальная копия пропускается с диагностикой).
- Проект хранит локальные refs `p.plugins=[{name,version,exportQuests}]`
  (`ensureProjectPlugins`, `setProjectPlugin`) и состояние глобальных:
  `p.disabledGlobalPlugins`, `p.enabledGlobalPlugins`, `p.globalSeen`.
- «Глобальные плагины» (`openPlugins`, кнопка в главном меню): импорт/удаление
  только для пользовательских плагинов, переключение глобальности (`plugin-toggle-global`)
  только для пользовательских. Импорт из этого окна помечает плагин глобальным
  (`pluginImportTarget.mode="global"`).
- «Настройки проекта» (`openProjectSettings`): имя проекта, вкл/выкл глобальных
  плагинов для проекта (`isGlobalPluginActiveForProject`/`setGlobalPluginActiveForProject`),
  добавление/удаление/вкл локальных плагинов (`proj-lplug-*`, `plugin-import-local`).
  Builtin-плагины отображаются как всегда активные (чекбокс disabled).
- Блоки плагинов регистрируются в `TAGS` как `@<плагин>/<блок>` с
  `plug:{plugin,block,version,expand}`, `base` (из `PLUGIN_CAT_BASE`) и
  `attrs` (из манифеста). `rebuildPluginIndex()` → `syncPluginTags()` →
  `rebuildPalette()`; палитра/категории пересобираются.
- Размещение плагинного блока определяется его базовым тегом:
  `pluginBaseTag(tag)` используется в `resolveTarget`, DnD/touch-проверках и
  валидаторе вложенности (`allowed`).
- Экспорт не пишет плагинный тег в XML игры: `nodeXML` для `TAGS[tag].plug`
  вызывает `pluginExpandNode`, который подставляет `{ключ}` в `expand`
  (`pluginEscXml`). Ошибки/незаполненные required дают `<!-- QF: ... -->`
  и диагностику; при ошибках экспорта показывается confirm «Скачать с пометками».
- Экспорт проекта (ZIP/папка): `exportFiles()` добавляет квесты активных
  (локальных/глобальных) плагинов в `_plugins/<имя-плагина>/...` (если
  `exportQuests!==false`). Диалог экспорта даёт переключатель (`export-plugin-toggle`).
  `syncProjectFolder` пишет те же файлы и удаляет устаревшие по `p.diskFiles`.
- Удаление плагина помечает его теги `orphan` (узлы в проекте остаются и
  рисуются), палитра обновляется. Валидация учитывает отсутствие плагина/expand.

## Входы, выходы, структуры

- Вход: папка с YAML-манифестом и файлами квестов (браузерный picker / Tauri
  `pickPluginsFolder` + `readPluginsDir`/`readTextFile`).
- Выход: `PLUGINS[]`, `PLUGIN_BLOCK_INDEX`, записи в `TAGS`/`PALETTE`,
  `p.plugins` в проекте, диагностика `PLUGIN_DIAG`/`_pluginExportDiag`.
- Типы полей манифеста: text/number/decimal/select + ссылки на сущности
  (mob/npc/item/recipe/color/ui/step/quest/sprite) — ограничивают ввод и
  проверяются валидатором/экспортом.

## Связи

- Реестр/палитра/TAGS: [registry-dicts.md](registry-dicts.md).
- Вставка/дроп блоков: [step-tree.md](step-tree.md).
- Инспектор полей: [block-editor.md](block-editor.md).
- Экспорт/диагностика: [xml-export.md](xml-export.md).
- Мост папок плагинов: [tauri-bridge.md](tauri-bridge.md).
- Хранение проекта: [project-storage.md](project-storage.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Формат/валидация манифеста | `parsePluginManifest`/`validatePluginManifest` (`shared/35-plugin-core.js`) |
| Поддерживаемые имена манифеста | `PLUGIN_MANIFEST_NAMES` (`shared/35-plugin-core.js`) |
| Категория/базовый тег блока | `PLUGIN_CAT_BASE`, `pluginBaseTag`, `syncPluginTags` (`shared/35-plugin-core.js`) |
| Регистрация/загрузка/хранилище плагинов | `loadPluginRegistry`, `savePluginStorage`, `loadPluginsFromEntries` (`shared/35-plugin-core.js`) |
| UI установки/удаления плагинов | `openPlugins`, `pluginsHTML`, кейсы `plugin-*`, `removePlugin` (`desktop|mobile/40-plugins.js`) |
| Плагины в проекте (добавить/убрать/использование) | `setProjectPlugin`, `projectUsesPlugin`, `countPluginUsage` (`shared/35-plugin-core.js`) |
| Разворачивание в XML | `pluginExpandNode`, `pluginEscXml`, `pluginIndentFragment` (`shared/35-plugin-core.js`) |
| Диагностика экспорта | `pluginExport*` (`shared/35-plugin-core.js`), `_pluginExportDiag`/`exportFiles` (`50-xml-io.js`) |
| Квесты плагинов в экспорте/ZIP/папке | `pluginQuestFilesForProject`, `exportFiles`, `openExport`, `syncProjectFolder` |
| Валидация значений плагинного блока | `pluginValidateNode` (`shared/35-plugin-core.js`), `validate` (`shared/50-validate.js`) |
| Маркер bundled-плагинов / mutable globals | `BUNDLED_PLUGINS`/`PLUGIN_STORE_KEY`/`PLUGINS` в `desktop|mobile/40-plugins.js` (не двигать маркеры) |

## Отличия desktop / mobile

- Desktop: менеджер открывается модалкой (`openPlugins`/`openModal`), обновляет
  `#modal-body` при native-reload.
- Mobile: та же логика, но `openPlugins` рендерит в шторку (`openSheet`),
  обновляет `#sheet-body`; есть `pluginToggleBtn()`/compact-бейджи. Импорт и
  Tauri-фолбэки такие же.
