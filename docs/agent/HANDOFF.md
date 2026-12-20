# HANDOFF

Обновлён: 2026-12-20. Ветка `slop`, базовый коммит кода `665e47d`.

## Сделано

- Фаза 0: `docs/agent/RECON.md` — инвентаризация, маркеры сборки, карта
  подсистем, таблица `data-act`↔`case`, `window.QF`/`__TAURI__`, отличия
  desktop/mobile, вопросы.
- Фаза 1: навигационные доки `docs/agent/INDEX.md`, `DOMAIN.md`, карточки
  `build-pipeline`, `registry-dicts`, `xml-export`, `xml-import`,
  `step-tree`, `block-editor`, `text-editor`, `ui-core`,
  `tauri-bridge`, `mobile-ui`, `project-storage` (все ≤150 строк).
- Фаза 2: `docs/agent/PROTOCOL.md`; скиллы `.opencode/skills/*/SKILL.md`
  (bugfix, feature, map-refresh, smoke, resume); `scripts/agent-check-anchors.sh`;
  раздел «НАВИГАЦИЯ» в `AGENTS.md`.
- Фаза 3: проверка якорей/лимитов, `git diff --check` — OK.
  Reference/scripts/data/web не менялись; `dist/` не коммитился.
- CI (`.github/workflows/build-all-in-one.yml`): убраны npm/pnpm/yarn/bun
  (нет `package.json`), Linux deps для Tauri/AppImage, подготовка веб-ассетов
  (`scripts/prepare-web.sh`, для Android с `QF_TARGET=android`), debug keystore
  для Android при отсутствии секретов.
- Плагины, этап 1: `parsePluginManifest`/`validatePluginManifest`,
  `loadPluginsFromEntries`, `loadPluginRegistry`/`savePluginStorage`,
  `openPlugins`, `importPluginsFromFolder` в обоих `reference/*.html`;
  `web/bridge.js` — `pickPluginsFolder`/`readPluginsDir`.
  Проекты хранят `p.plugins` (`{name,version}`), установленные плагины —
  в `localStorage["questforge_plugins_v1"]`.
- Плагины, этап 2: блоки плагинов регистрируются в `TAGS` под тегом
  `@<плагин>/<блок>` (`syncPluginTags`, `rebuildPluginIndex` → `syncPluginTags`;
  `plug:{plugin,block,version,expand}`, `base`, `orphan`). `PALETTE` стала
  `let` и пересобирается (`rebuildPalette`); карточка помечена `.pcard.plug`.
  Размещение — по `base` из `PLUGIN_CAT_BASE` (`resolveTarget`,
  `pluginBaseTag`, drop/touch-проверки). `makePresetNode`/`insertPal`/drop
  пишут использование в `setProjectPlugin`. Инспектор показывает описание,
  поля и `<details>` разворачивания; `attrStr`/`nodeXML` пропускают блоки
  плагинов; `validate` даёт warn/error; удаление плагина помечает теги `orphan`.

- Плагины, этап 3: разворачивание блоков при экспорте —
  `pluginExpandNode` (подстановка `{ключ}` через `pluginEscXml`, отступы
  `pluginIndentFragment`, маркеры `<!-- QF: ... -->`), `pluginResolveBlock`,
  `pluginValidateNode`, диагностика `_pluginExportDiag`.
  `nodeXML(n,dep,diag)`/`questXML(q,diag)` принимают диагностику; `exportFiles`
  собирает по всем квестам; `openExport` показывает панель «Плагины при экспорте»;
  `export-zip`/`export-xml` при ошибках вызывают confirm «Ошибка экспорта плагинов»;
  `syncProjectFolder` пишет диагностику в `PLUGIN_DIAG`. `allowed` в `validate`
  учитывает `pluginBaseTag`.
- Плагины, этап 4: `pluginValidateNode` проверяет обязательные атрибуты (error),
  числа/select/ссылки на сущности (warn, по спискам при наличии).
  Подстановка в `expand` тоже проверяет ссылки (`pluginHasQuests`,
  `pluginKnownStepIds`, `pluginKnownQuestTitles`, `pluginKnownSpriteNames`).
  Сообщения содержат имя плагина и блока; select в инспекторе ограничен options.
- Плагины, этап 5: диалог «Плагины проекта» показывает установленные плагины,
  версию/автора, отметку использования в текущем проекте и кнопки
  «Добавить в проект»/«Убрать из проекта» (`plugin-proj-add/remove`,
  `projectUsesPlugin`/`countPluginUsage`). `p.plugins` хранит
  `{name,version,exportQuests}`. Диалог экспорта даёт выбор включать квесты
  плагинов; ZIP/`syncProjectFolder` кладут их в `_plugins/<имя-плагина>/...`
  (перезапись, устаревшие удаляются по `p.diskFiles`).
- Документация: добавлена карточка `docs/agent/cards/plugins.md`, обновлены
  `INDEX.md`/`HANDOFF.md` (актуализация под плагины).

## Дальше

- Типовые задачи: багфикс/фича по карточкам, обновление карты при изменении
  кода, ручной смоук. Для плагинов — см. `docs/agent/cards/plugins.md`.
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.

## Ключевые якоря

- Зоны сборки: `reference/questforge-desktop.html:376/378/450/458`,
  `reference/questforge-mobile.html:379/641/711/719`, `</body>` 1609/1816.
- Скрипт desktop: 373–1608; mobile: 377–1814.
- Реестр: `const TAGS={}` desktop:379 / mobile:642; парсер
  `querySelectorAll("attr,attribute")` desktop:384 / mobile:645.
- Плагины: `parsePluginManifest` desktop:659, `syncPluginTags` 687,
  `loadPluginRegistry` 703, `openPlugins` 767, `pluginExpandNode` 1014,
  `pluginValidateNode` 1054, `pluginQuestFilesForProject`/`exportFiles` 1714/1741;
  мост `pickPluginsFolder/readPluginsDir` `web/bridge.js:126/140`.
- Экспорт: `pluginExpandNode`/`nodeXML`/`questXML` desktop:1014/1104/1115;
  mobile:1272/1362/1373.
- Импорт: `parseQuestXML` desktop:738 / mobile:996.
- Валидатор: `validate` desktop:1296 / mobile:1554.
- Текст: `paintText` desktop:476 / mobile:737; `ui.syms` desktop:1305 /
  mobile:1572.
- Делегация: click desktop:1278–1369 / mobile:1546–1643.
- Мост: `web/bridge.js`; `window.QF` создаётся в `web/bridge.js:116`.

## Открытые вопросы

- `docs/guide-quest-xml.md` отсутствует — DOMAIN строится только по коду/реестру.
- В `data/dictionaries/` нет `colors_text.json`, `ui_ids.json`, `sprites.json`
  (ожидаются `prepare-web.sh`), `pets.json` не используется. Зона `data/` —
  не правилась.
- `reference/questforge-desktop.html` имеет пустой `REGISTRY_XML` и при прямом
  открытии в браузере падает в оверлей «Реестр тегов не загружен…»; рабочий
  файл — `dist/index.html` после `scripts/prepare-web.sh`.
- `case"add-step"` есть в обоих файлах, но `data-act="add-step"` не найден.
- В рабочем дереве были незакоммиченные правки `AGENTS.md` и `reference/*.html`
  (по 1 строке) — не наши, сохранялись как есть.
