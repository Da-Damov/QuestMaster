# HANDOFF

Обновлён: 2026-12-20. Ветка `slop`.

## Сделано (предыдущие этапы)

- Фаза 0–3: RECON/INDEX/DOMAIN/карточки/PROTOCOL/скиллы/проверка якорей.
- CI: `.github/workflows/build-all-in-one.yml` (без npm/pnpm/yarn/bun, Linux deps, prepare-web, debug keystore).
- Плагины этап 1–5: манифест/валидация, установка из папки, хранение `localStorage["questforge_plugins_v1"]`, блоки `@plugin/block` в TAGS/палитре/инспекторе, разворачивание `expand` при экспорте, диагностика, плагины проекта/экспорта, квесты плагинов в ZIP/синк папки.
- Документация по плагинам: `docs/agent/cards/plugins.md`, обновлены INDEX/HANDOFF.

## Сделано (эта сессия)

- Плагины разделены на глобальные и локальные (модель одна, разница в области применения): `pl.global` в реестре `questforge_plugins_v1`; проект хранит `p.plugins` (локальные refs), `p.disabledGlobalPlugins`, `p.enabledGlobalPlugins`, `p.globalSeen`.
- Кнопка «Плагины» в главном меню открывает настройки глобальных плагинов: импорт/удаление, переключение «глобальный/не глобальный» (`plugin-toggle-global`).
- Кнопка переименования проекта на карточке заменена на «Настройки проекта» (`openProjectSettings`): имя, включение/выключение глобальных плагинов для проекта, добавление/удаление/включение локальных плагинов.
- В редакторе кнопка настроек открывает выбор «Программы / Проекта» (`openEditorSettingsChoice`); «Программы» ведёт в старые настройки.
- Новый глобальный плагин не активируется у старых проектов по умолчанию (нет в `globalSeen/enabledGlobalPlugins`), у новых активен (снимок `globalSeen` при создании).
- Экспорт/выбор квестов плагинов учитывает активные глобальные плагины (`pluginQuestFilesForProject`/`exportPluginChoices`). Изменены оба `reference/*.html`.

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
