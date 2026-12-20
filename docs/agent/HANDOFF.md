# HANDOFF

Обновлён: 2026-12-20. Ветка `slop`.

## Сделано (предыдущие этапы)

- Фаза 0–3: RECON/INDEX/DOMAIN/карточки/PROTOCOL/скиллы/проверка якорей.
- CI: `.github/workflows/build-all-in-one.yml` (без npm/pnpm/yarn/bun, Linux deps, prepare-web, debug keystore).
- Плагины этап 1–5: манифест/валидация, установка из папки, хранение `localStorage["questforge_plugins_v1"]`, блоки `@plugin/block` в TAGS/палитре/инспекторе, разворачивание `expand` при экспорте, диагностика, плагины проекта/экспорта, квесты плагинов в ZIP/синк папки.
- Документация по плагинам: `docs/agent/cards/plugins.md`, обновлены INDEX/HANDOFF.

## Сделано (эта сессия)

- Закрыты решения по 6 плагинным вопросам (зафиксированы в `docs/OPEN_QUESTION.md`, код не менялся для уже подтверждённых решений).
- Патч 1: `validate()` в обоих `reference/*.html` предупреждает о папке проекта, конфликтующей с зарезервированным именем экспорта плагинов `_plugins` (`pluginExportSubdir()`); экспорт/синк не блокируются.
- Патч 2: `validate()` предупреждает о плагине из `p.plugins`, который не установлен локально (квесты не попадут в экспорт/синхронизацию до установки).
- Патч 3: коллизии basename квестов плагинов по-прежнему разрешаются `_2/_3/...`, но теперь фиксируются (`renamedFrom`/collisions), показываются в панели диалога экспорта и ненавязчиво в toast при ZIP-экспорте; sync логирует в console.
- Q-DOC: создан `docs/guide-quest-xml.md` (фактологичный гайд по XML/экспорту).
- Q-DATA: добавлены `data/dictionaries/colors_text.json`, `ui_ids.json`, `sprites.json` (пустые валидные схемы); `scripts/prepare-web.sh` маппит `pets.json -> PETS` и корректно генерирует `SPRITES`/рецепты при пустых существующих словарях.
- Q-DESKTOP-REGISTRY: уточнён текст оверлея пустого реестра в обоих `reference/*.html` (исходник `reference/`, открывать `dist/index.html` после сборки / `cargo tauri dev`).
- Q-ADD-STEP: удалён мёртвый `case "add-step"` из обоих `reference/*.html`.
- `docs/OPEN_QUESTION.md` очищен: открытых вопросов из прежнего списка не осталось.

## Дальше

- Типовые задачи: багфикс/фича по карточкам, ручной смоук.
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками плагинов сверяться с `docs/agent/cards/plugins.md` и `docs/OPEN_QUESTION.md`.

## Ключевые якоря

- Зоны сборки: `reference/questforge-desktop.html:376/378/450/458`, `reference/questforge-mobile.html:379/641/711/719`, `</body>` 1609/1816.
- Скрипт desktop: 373–1608; mobile: 377–1814.
- Реестр: `const TAGS={}` desktop:379 / mobile:642; парсер `querySelectorAll("attr,attribute")` desktop:384 / mobile:645.
- Плагины: `parsePluginManifest` desktop:659, `syncPluginTags` 687, `loadPluginRegistry` 703, `openPlugins` 769, `pluginExpandNode` 1016, `pluginValidateNode` 1056, `pluginQuestFilesForProject`/`exportFiles` 1716/1746 (mobile сдвинут).
- Экспорт: `pluginExportSubdir/pluginQuestExportFiles` desktop:766/765; `nodeXML`/`questXML` desktop:1106/1117; mobile:1364/1375.
- Импорт: `parseQuestXML` desktop:738 / mobile:996.
- Валидатор: `validate` desktop:1296 / mobile:1554 (добавлены проверки `_plugins` и неустановленных плагинов).
- Текст: `paintText` desktop:476 / mobile:737; `ui.syms` desktop:1305 / mobile:1572.
- Делегация: click desktop:1280–1375 / mobile:1552–1655 (мёртвый `add-step` удалён).
- Мост: `web/bridge.js`; `window.QF` создаётся в `web/bridge.js:116`.

## Открытые вопросы

- См. `docs/OPEN_QUESTION.md` (на 2026-12-20 открытых пунктов из прежнего списка нет).
