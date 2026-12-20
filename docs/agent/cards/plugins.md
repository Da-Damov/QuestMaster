# Карточка: плагины

Актуально на момент коммита `665e47d`. Назад: [INDEX](../INDEX.md).

## Назначение

Система плагинов QuestForge: установка плагинов из папки, хранение манифестов,
регистрация блоков плагинов в палитре/инспекторе/валидаторе и разворачивание
этих блоков в игровой XML при экспорте. Плагин не меняет формат игры — при
экспорте его блоки превращаются в обычный XML-фрагмент (`expand`).

## Входной якорь

- `reference/questforge-desktop.html` — `function parsePluginManifest(text,sourceName){`

## Быстрый вход

```bash
grep -n 'parsePluginManifest\|rebuildPluginIndex\|syncPluginTags\|rebuildPalette\|loadPluginRegistry\|savePluginStorage\|loadPluginsFromEntries\|openPlugins\|importPluginsFromFolder\|pluginExpandNode\|pluginValidateNode\|pluginBaseTag\|setProjectPlugin\|pickPluginsFolder\|readPluginsDir' reference/questforge-desktop.html web/bridge.js
```

## Границы и строки (desktop; mobile сдвинут)

| Что | Строки desktop |
|---|---:|
| `parsePluginManifest` / `validatePluginManifest` | ~659–670 |
| `rebuildPluginIndex`, `PLUGIN_CAT_BASE`, `pluginBaseTag`, `pluginFieldFor` | ~671–686 |
| `syncPluginTags`, `rebuildPalette` | ~687–699 |
| `savePluginStorage` / `loadPluginRegistry` | ~700–717 |
| `loadPluginsFromEntries`, `removePlugin`, refs проекта | ~718–775 |
| `openPlugins` / `pluginsHTML` (проект-контекст) | ~776–810 |
| чтение папки (Tauri/web), `importPluginsFromFolder` | ~810–900 |
| `pluginExpandNode` / `pluginValidateNode` / диагностика экспорта | ~1000–1120 |
| экспорт: `pluginQuestFilesForProject`, `exportFiles`, `openExport` | ~1720–1775 |
| вставка блока плагина в проект (`setProjectPlugin`) | ~1695, ~2055 |
| кейсы `plugins`, `plugin-import/del/reload/proj-add/proj-remove`, `export-plugin-toggle` | ~1815+ |
| загрузка при старте: `loadPluginRegistry()` | ~2075 |

## Инварианты

- Манифест: `manifest.json` или `plugin.json` в папке плагина. Обязательные
  поля: `name`, `version`, `blocks[]` (`name`, `expand`); опционально `author`,
  `description`, `quests[]`, атрибуты блока (`key`, `ru`, `type`, `required`,
  `default`, `options`).
- Установленные плагины хранятся в `localStorage["questforge_plugins_v1"]`
  (`PLUGIN_STORE_KEY`): манифест, questFiles, dir/source/folder, `global`.
  Проект хранит локальные refs `p.plugins=[{name,version,exportQuests}]`
  (`ensureProjectPlugins`, `setProjectPlugin`) и состояние глобальных:
  `p.disabledGlobalPlugins`, `p.enabledGlobalPlugins`, `p.globalSeen`.
- «Глобальные плагины» (`openPlugins`, кнопка в главном меню): импорт/удаление,
  переключение глобальности (`plugin-toggle-global`). Импорт из этого окна
  помечает плагин глобальным (`pluginImportTarget.mode="global"`).
- «Настройки проекта» (`openProjectSettings`): имя проекта, вкл/выкл глобальных
  плагинов для проекта (`isGlobalPluginActiveForProject`/`setGlobalPluginActiveForProject`),
  добавление/удаление/вкл локальных плагинов (`proj-lplug-*`, `plugin-import-local`).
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

- Вход: папка с манифестом и файлами квестов (браузерный picker / Tauri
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
| Формат/валидация манифеста | `parsePluginManifest`/`validatePluginManifest` |
| Категория/базовый тег блока | `PLUGIN_CAT_BASE`, `pluginBaseTag`, `syncPluginTags` |
| UI установки/удаления плагинов | `openPlugins`, `pluginsHTML`, кейсы `plugin-*` |
| Плагины в проекте (добавить/убрать/использование) | `addPluginToProject`, `removeProjectPlugin`, `projectUsesPlugin`, `countPluginUsage` |
| Разворачивание в XML | `pluginExpandNode`, `pluginEscXml`, `pluginIndentFragment` |
| Диагностика экспорта | `_pluginExportDiag`, `pluginExportDiagHTML`, `exportFiles` |
| Квесты плагинов в экспорте/ZIP/папке | `pluginQuestFilesForProject`, `exportFiles`, `openExport`, `syncProjectFolder` |
| Валидация значений плагинного блока | `pluginValidateNode`, `validate` |
| Хранение списка плагинов | `PLUGIN_STORE_KEY`, `loadPluginRegistry`, `savePluginStorage` |

## Отличия desktop / mobile

- Логика одинаковая в обоих `reference/*.html` (функции дублируются).
- Mobile использует те же модалки/кейсы; UI компактнее, но точки входа
  (`data-act="plugins"`, `plugin-import`) те же.
- Нативное чтение папки плагинов идёт через `window.QF.pickPluginsFolder` /
  `window.QF.readPluginsDir` (Tauri) с фолбэком на web picker.

## Локальный смоук-чек

1. Открыть `dist/index.html` после сборки.
2. `🧩 Плагины` → импортировать папку с `manifest.json` — плагин в списке.
3. В палитре появляется категория/блок плагина; вставка работает в допустимый контейнер.
4. В инспекторе видны описание/поля блока; обязательные поля валидируются.
5. Экспорт XML: блок плагина развёрнут в `expand`-фрагмент; ошибки дают диагностику/комментарий.
