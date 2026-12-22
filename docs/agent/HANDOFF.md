# HANDOFF

Обновлён: 2026-12-21. Ветка `slop`.

## Сделано (предыдущие этапы)

- Фаза 0–3: RECON/INDEX/DOMAIN/карточки/PROTOCOL/скиллы/проверка якорей.
- CI: `.github/workflows/build-all-in-one.yml` (без npm/pnpm/yarn/bun, Linux deps, prepare-web, debug keystore).
- Плагины этап 1–5: манифест/валидация, установка из папки, хранение `localStorage["questforge_plugins_v1"]`, блоки `@plugin/block` в TAGS/палитре/инспекторе, разворачивание `expand` при экспорте, диагностика, плагины проекта/экспорта, квесты плагинов в ZIP/синк папки.
- Плагины: глобальные/локальные, настройки проекта/программы, активация глобальных плагинов для проекта, экспорт/синк с учётом активных глобальных.
- Миграция YAML (коммиты `6a196eb`, `8e8cb76`, `c9a1626`): словари `data/dictionaries/*.yaml` (`rows: [...]`), реестр `data/registry.yaml` (монолитный, `attributes`), плагины — только `manifest.yaml`/`plugin.yaml`/`.yml`, `scripts/prepare-web.sh` читает YAML, рантайм парсит YAML через `qfYamlParse`.

## Сделано (эта сессия)

- Этап 5 плана YAML-миграции (`docs/agent/plan-yaml-migration/stage-5-bundled-plugins.md`): встроенные/bundled плагины.
- `reference/questforge-desktop.html` + `reference/questforge-mobile.html`: добавлена зона `QF-BUNDLED-PLUGINS-*` (`const BUNDLED_PLUGINS`), загрузка/слияние bundled-плагинов в `loadPluginRegistry()`, origin (`builtin`/`bundled-global`/`user`), запрет удаления/переключения глобальности и отключения builtin в проекте; UI показывает источник.
- `scripts/prepare-web.sh`: сканирует `data/plugins/builtin/*/` и `data/plugins/global/*/`, вшивает манифесты + quest-файлы в `BUNDLED_PLUGINS`.
- Созданы `data/plugins/builtin/.gitkeep`, `data/plugins/global/.gitkeep`, `data/plugins/README.md`.
- Обновлены доки: `docs/agent/cards/plugins.md`, `docs/agent/cards/build-pipeline.md`, `docs/agent/INDEX.md`, `docs/agent/HANDOFF.md`.

## Сделано (предыдущая сессия)

- Этап 4 плана YAML-миграции (`docs/agent/plan-yaml-migration/stage-4-docs-smoke.md`): синхронизированы контракты/доки с фактическим YAML-состоянием.
- `AGENTS.md`: словари в контракте переведены на `data/dictionaries/*.yaml`.
- Обновлены `docs/agent/INDEX.md`, `docs/agent/cards/build-pipeline.md`, `docs/agent/cards/registry-dicts.md`, `docs/agent/cards/plugins.md`, `docs/agent/cards/xml-export.md`, `.opencode/skills/bugfix/SKILL.md` (убраны stale `registry.xml`/`REGISTRY_XML`/`manifest.json`/`.json`-словари).
- Проверено: `bash scripts/prepare-web.sh`, `bash scripts/agent-check-anchors.sh`, `git diff --check`.

## Сделано (эта сессия, Stage 1 split-monolith)

- Выполнен этап 1 плана `docs/agent/plan-split-monolith/stage-1-assembler-and-split.md` (механическое разрезание, без рефакторинга логики).
- Добавлен `scripts/assemble.py`: детерминированная склейка `reference/src/<target>/*` (лексикографически) в монолитный HTML; проверки маркеров/`</script>`/`id="app"`/`</body></html>`.
- `reference/questforge-desktop.html` и `reference/questforge-mobile.html` разрезаны на `reference/src/desktop|mobile/` (00-head, 10-styles, 20-body, 30-registry-data-state, 40-plugins, 50-xml-io, 60-ui, 99-tail). Сборка побайтово идентична оригиналам.
- `scripts/prepare-web.sh` собирает source через ассемблер во временный файл, затем применяет прежние инъекции REGISTRY/DATA/BUNDLED-PLUGINS и `bridge.js`; `QF_TARGET=android` сохраняет mobile-режим.
- Старые монолитные `reference/questforge-*.html` удалены (source of truth — `reference/src/`).
- Якоря карточек `docs/agent/cards/*.md`, указывавшие на удалённые монолиты, переключены на новые source-файлы (минимально, чтобы `agent-check-anchors.sh` проходил; полное обновление доков — Stage 3).

## Сделано (эта сессия, Stage 2 split-monolith)

- Выполнен этап 2 плана `docs/agent/plan-split-monolith/stage-2-build-targets.md`.
- `scripts/prepare-web.sh`: явный выбор таргета (`QF_TARGET=desktop|mobile|android` или `--target ...`), по умолчанию desktop; обратная совместимость `QF_TARGET=android` сохранена.
- Именованные web-артефакты: desktop → `dist/index.html` + `dist/web-version.html`; mobile/android → `dist/index.html` + `dist/web-mobile.html` (копия после инъекций, без дублирования логики).
- `scripts/build-all.sh`, `src-tauri/tauri.conf.json`, `.github/workflows/build-all-in-one.yml` не требовали правок: уже используют `QF_TARGET=android` для Android и desktop по умолчанию; ссылок на удалённые `reference/questforge-*.html` нет.
- `README.md`: добавлены короткие команды сборки.

## Дальше

- Stage 3 плана split-monolith: документация/контракты/якоря (AGENTS.md, cards, INDEX, HANDOFF якоря) под новую модель source.
- Stage 4: общий shared-core desktop/mobile (рефакторинг, после Stage 1-3).
- Типовые задачи: багфикс/фича по карточкам, ручной смоук.
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками плагинов сверяться с `docs/agent/cards/plugins.md` и `docs/OPEN_QUESTION.md`.

## Ключевые якоря

- Зоны сборки desktop: `reference/questforge-desktop.html:412/414/636/644/723-725` (registry/data/bundled-plugins), mobile: `reference/questforge-mobile.html:422/424/644/652/728-730`, `</body>` 2529/2551.
- Реестр: `const REGISTRY_YAML` desktop:413 / mobile:423; `qfYamlParse` desktop:416 / mobile:426; `const TAGS={}` desktop:415 / mobile:425; `qfYamlParse(REGISTRY_YAML)` desktop:567 / mobile:577.
- Плагины: `BUNDLED_PLUGINS` desktop:724 / mobile:729, `parsePluginManifest` desktop:823, `syncPluginTags` 851, `loadPluginRegistry` 867, `openPlugins` 970, `pluginExpandNode` 1399, `pluginValidateNode` 1439 (mobile сдвинут).
- Экспорт: `nodeXML` desktop:1441, `questXML` 1452, `exportFiles` 2096.
- Импорт: `parseQuestXML` desktop:1513 (mobile сдвинут); DOMParser используется только для игрового quest XML.
- Валидатор: `validate` desktop:1633 (mobile сдвинут).
- Текст: `paintText` desktop:662 (mobile сдвинут).
- Мост: `web/bridge.js`; `window.QF` создаётся в `web/bridge.js:116`.

## Открытые вопросы

- См. `docs/OPEN_QUESTION.md` (на 2026-12-21 открытых пунктов нет). XML остаётся только для формата игрового квеста (импорт/экспорт) и не используется для реестра/словарей/манифестов плагинов.
