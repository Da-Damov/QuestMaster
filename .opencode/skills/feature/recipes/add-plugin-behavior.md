# Рецепт: доработка поведения плагинов

## Когда читать
Нужно изменить парсинг/валидацию манифеста, регистрацию блоков, импорт/удаление, project-plugin настройки или экспорт/expand плагинов.

## Контракт
- Не трогать маркеры `/*QF-BUNDLED-PLUGINS-BEGIN*/`/`END` в `reference/src/desktop/40-plugins.js` и `reference/src/mobile/40-plugins.js` (содержимое генерит `prepare-web.sh`).
- Плагинный блок в игре не появляется как новый тег: при экспорте он разворачивается через `expand` (`nodeXML` → `pluginExpandNode`).
- Поведение проверять на desktop и mobile.

## Где править
- Core (общая логика): `reference/src/shared/35-plugin-core.js`
  - manifest/attr: `parsePluginManifest`, `validatePluginManifest`, `parsePluginAttr`.
  - индекс/теги/палитра: `rebuildPluginIndex`, `syncPluginTags`, `rebuildPalette`, `pluginTagName/Base/Field`.
  - expand/валидация/диагностика: `pluginExpandNode`, `pluginValidateNode`, `pluginExport*`.
  - storage/project refs: `loadPluginRegistry/savePluginStorage/loadPluginsFromEntries`, `ensureProjectPlugins`, `setProjectPlugin/removeProjectPlugin`, global/local enable helpers.
- Shared UI/flow: `reference/src/shared/39-plugin-shared.js`
  (`openPlugins`, `pluginsHTML`, `finishPluginImport`, `openPluginImportInput/importPluginsFromFolder`, `reloadPluginsFromNative`, `removePlugin`, project settings integration).
- Target-специфика: `reference/src/desktop/40-plugins.js`, `reference/src/mobile/40-plugins.js`
  (mutable globals `PLUGIN_STORE_KEY/PLUGINS/PLUGIN_BLOCK_INDEX/PLUGIN_DIAG/PLUGIN_DIR`, `BUNDLED_PLUGINS` marker zone; mobile также UI helpers вроде `openUiEditorMobile` — не путать с plugin core).

## Шаги
1. Найди точку входа: `python3 scripts/qf-sym.py reference/src/shared/35-plugin-core.js | rg 'parsePluginManifest|syncPluginTags|pluginExpandNode|loadPluginRegistry'`.
2. Для UI/импорта: `python3 scripts/qf-sym.py reference/src/shared/39-plugin-shared.js | rg 'openPlugins|finishPluginImport|removePlugin|importPluginsFromFolder'`.
3. Читай только нужную функцию: `python3 scripts/qf-slice.py <file> <symbol>`.
4. Правь core в shared; target файлы трогай только для target-специфичного состояния/UI. Не двигай bundled-маркеры.
5. Если меняется форма манифеста/валидации — обнови диагностику (`pluginDiag`/export diag), но не ломай существующие плагины без причины.

## Проверки
- `bash scripts/qf-build-check.sh` (минимум якоря/сборка при таком изменении).
- `git diff --check`.
- Смоук desktop+mobile: открыть «Плагины», импортировать/перезагрузить, добавить блок плагина, экспорт XML (expand), удалить/отключить плагин, проверить ошибки диагностики.

## Ловушки
- Пользовательские плагины живут в localStorage (`questforge_plugins_v1`), builtin/global-bundled — из `BUNDLED_PLUGINS`; конфликты имён: builtin > bundled > user.
- После изменений в тегах/индексе нужен `syncPluginTags()/rebuildPalette()/renderAll()` в нужном месте.
- Не редактируй `data/plugins/`/bundled содержимое в рамках этого рецепта без согласования (контракт).
