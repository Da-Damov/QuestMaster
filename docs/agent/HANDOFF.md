# HANDOFF

Обновлён: фаза 3. Ветка `slop`, базовый коммит кода `674f028`.

## Сделано

- Фаза 0: `docs/agent/RECON.md` — инвентаризация, маркеры сборки, карта
  подсистем, таблица `data-act`↔`case`, `window.QF`/`__TAURI__`, отличия
  desktop/mobile, вопросы.
- Фаза 1, группа 1: `docs/agent/INDEX.md` (51 строка), `docs/agent/DOMAIN.md`
  (161 строка), карточки `build-pipeline`, `registry-dicts`, `xml-export`,
  `xml-import` (все ≤150 строк).
- Фаза 1, группа 2: карточки `step-tree`, `block-editor`, `text-editor`, `ui-core`
  (все ≤150 строк).
- Фаза 1, группа 3: карточки `tauri-bridge`, `mobile-ui`, `project-storage`
  (все ≤150 строк).
- Фаза 2 подготовка: `docs/agent/PROTOCOL.md`; скиллы `.opencode/skills/*/SKILL.md`
  (bugfix, feature, map-refresh, smoke, resume); `scripts/agent-check-anchors.sh`;
  раздел «НАВИГАЦИЯ» в `AGENTS.md`.
- Фаза 3: `bash scripts/agent-check-anchors.sh` — OK; лимиты выполнены
  (INDEX 51/100, DOMAIN 161/200, карточки ≤150, AGENTS 65/250);
  `git diff --check` — OK; `git diff -- reference/` содержит только
  предсуществующие правки (2 строки по файлу).
- Reference/scripts/data/web не изменялись; `dist/` не коммитился.
- CI (`.github/workflows/build-all-in-one.yml`): шаги npm/pnpm/yarn/bun
  удалены (в проекте нет `package.json` — только глобальный Tauri CLI);
  Linux: добавлены `libgtk-3-dev`, `patchelf`, `libfuse2` (AppImage);
  добавлен шаг «Подготовка веб-ассетов» (`bash scripts/prepare-web.sh`),
  для Android с `QF_TARGET=android`;
  Android: при отсутствии секретов `ANDROID_KEYSTORE_BASE64` генерируется
  debug keystore через `keytool`; проверка build-tools.
- Плагины, этап 1: `parsePluginManifest`/`validatePluginManifest`,
  `loadPluginsFromEntries`, `loadPluginRegistry`/`savePluginStorage`,
  `openPlugins`, `importPluginsFromFolder` в обоих `reference/*.html`;
  `web/bridge.js` — `pickPluginsFolder`/`readPluginsDir`.
  Проекты хранят `p.plugins` (`{name,version}`), установленные плагины —
  в `localStorage["questforge_plugins_v1"]`.
- Плагины, этап 2: блоки плагинов регистрируются в `TAGS` под тегом
  `@<плагин>/<блок>` (`syncPluginTags`, `rebuildPluginIndex` → `syncPluginTags`;
  `plug:{plugin,block,version,expand}`, `base`, `orphan`). `PALETTE` стала
  `let` и пересобирается (`rebuildPalette`); `paletteCats` даёт категории
  с блоками; карточка помечена `.pcard.plug`/`🧩 плагин`.
  Размещение — по `base` из `PLUGIN_CAT_BASE` (`resolveTarget`,
  `pluginBaseTag`, drop/touch-проверки). `makePresetNode` создаёт узел
  `{tag, plugin, pblock, pver, attrs:<дефолты>}`; `insertPal`/drop пишут
  использование в `setProjectPlugin`. Инспектор показывает описание, поля и
  `<details>` с фрагментом разворачивания; `attrStr`/`nodeXML` пропускают
  блоки плагинов (экспорт — этап 3), `validate` даёт warn/error, реестр
  (`openRegistry`) скрывает плагинные теги. Удаление плагина помечает его
  теги `orphan` (узлы продолжают рисоваться, палитра обновляется).

- Плагины, этап 3: разворачивание блоков при экспорте —
  `pluginExpandNode` (подстановка `{ключ}` через `pluginEscXml`, отступы
  `pluginIndentFragment`, маркеры `<!-- QF: ... -->` при незаполненных
  обязательных атрибутах и ошибках), `pluginResolveBlock`,
  `pluginValidateNode`, `pluginExportDiagHTML`/`pluginExportErrorText`/
  `pluginLogExportDiag`, `_pluginExportDiag`. `nodeXML(n,dep,diag)` и
  `questXML(q,diag)` принимают массив диагностики; `exportFiles` собирает
  его по всем квестам; `openExport` показывает панель «Плагины при экспорте»;
  `export-zip`/`export-xml` при ошибках (`expand` нет и т.п.) вызывают
  `openConfirm` «Ошибка экспорта плагинов»; `syncProjectFolder` пишет
  диагностику в `PLUGIN_DIAG`. Валидатор: error на незаполненный обязательный
  атрибут (этап 4), error на отсутствие `expand`/плагина, warn на неизвестные
  плейсхолдеры; `validatePluginManifest` предупреждает о неизвестных
  плейсхолдерах. Проверка `allowed` в `validate` учитывает базовый тег
  плагинного блока (`pluginBaseTag`), поэтому вставка в контейнеры не даёт
  ложную ошибку.
- Плагины, этап 4: валидатор для блоков плагинов —
  `pluginValidateNode` проверяет обязательные атрибуты манифеста (error),
  значения числовых/дробных полей и значения select по `options` манифеста
  (warn), а также значения ссылок на сущности (mob/npc/item/recipe/color/
  ui/step/quest/sprite) по спискам программ (`pluginEntityRefBad`,
  только когда списки загружены). В `pluginExpandNode` для подстанованных
  плейсхолдеров проверяется значение сущности (`pluginHasQuests`,
  `pluginKnownStepIds`, `pluginKnownQuestTitles`, `pluginKnownSpriteNames`).
  Все сообщения для блоков плагинов содержат имя плагина и имя блока.
  Ввод для атрибутов select ограничен вариантами манифеста (select в
  инспекторе). Оба `reference/*.html`.

## Дальше

- Навигационная документация построена.
- Типовые следующие задачи: багфикс/фича по карточкам, обновление карты
  при изменении кода, ручной смоук.

## Ключевые якоря

- Зоны сборки: `reference/questforge-desktop.html:376/378/450/458`,
  `reference/questforge-mobile.html:379/641/711/719`, `</body>` 1609/1816.
- Скрипт desktop: 373–1608; mobile: 377–1814.
- Реестр: `const TAGS={}` desktop:379 / mobile:642; парсер
  `querySelectorAll("attr,attribute")` desktop:384 / mobile:645.
- Экспорт: `pluginExpandNode`/`nodeXML`/`questXML` desktop:994/1051/1062;
  mobile:1252/1309/1320.
- Импорт: `parseQuestXML` desktop:738 / mobile:996.
- Валидатор: `validate` desktop:1243 / mobile:1501.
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
