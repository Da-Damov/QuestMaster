# RECON — разведка QuestForge

Актуально на 2026-12-30 (ветка `slop`). Короткая карта репозитория; детали — в `INDEX.md` и карточках.

## Структура (source of truth)

- `reference/src/shared/` — общий JS: `28-text-model-utils.js`, `29-qf-yaml.js`, `31-registry-runtime.js`, `35-plugin-core.js`, `39-plugin-shared.js`, `45-ui-settings.js`, `49-block-render.js`, `50-validate.js`, `50-xml-core.js`.
- `reference/src/desktop/` и `reference/src/mobile/` — target-части: `00-head.html`, `10-styles.css`, `20-body.html`, `30-registry-data-state.js`, `32-editor-state.js`, `40-plugins.js`, `50-xml-io.js`, `60-ui*.js` (механически дроблённый UI: desktop до `60-ui5.js`, mobile до `60-ui6.js`), `99-tail.html`.
- Старые монолиты `reference/questforge-*.html` удалены.

## Данные и сборка

- `data/registry.yaml` — реестр тегов/атрибутов (источник для зоны `QF-REGISTRY-*`).
- `data/dictionaries/*.yaml` — словари (`rows: [...]`), маппинг в `scripts/prepare-web.sh` → константы в зоне `QF-DATA-*`.
- `data/plugins/builtin/*` и `data/plugins/global/*` — встроенные плагины (манифест YAML + quest-файлы) → зона `QF-BUNDLED-PLUGINS-*`.
- `scripts/assemble.py` — детерминированная склейка shared + target → монолитный HTML.
- `scripts/prepare-web.sh` — выбор target (`desktop` по умолчанию, `mobile|android`), ассемблинг, инъекции зон, `web/bridge.js` перед `</body>`, копирование `reference/fonts/` → `dist/fonts/` и встраивание шрифта data URI в именованный web-артефакт.
- `scripts/qf-sym.py`, `scripts/qf-slice.py`, `scripts/qf_symbols.py` — поиск top-level JS-символов и печать их диапазонов строк без чтения файла целиком.
- `scripts/qf-build-check.sh` — быстрая проверка: сборка desktop+mobile, якоря, `git diff --check`, headless-загрузка `dist/index.html`.
- Выход: `dist/index.html` + именованный web-артефакт (`dist/web-version.html` или `dist/web-mobile.html`); `dist/` не коммитится.

## Приложение и мост

- `web/bridge.js` — Tauri-мост (`window.QF` при `window.__TAURI__`): import/save папки проекта, папка плагинов, нативное сохранение файла/настроек, compat-стили.
- `src-tauri/` — Tauri 2 оболочка (`frontendDist: ../dist`, `withGlobalTauri: true`).
- `scripts/build-all.sh` — сборка Tauri-бандлов; CI — `.github/workflows/build-all-in-one.yml`.

## Ключевые подсистемы (где искать)

| Подсистема | Основные файлы |
|---|---|
| Реестр/словари/runtime-состояние | `shared/29-qf-yaml.js`, `shared/31-registry-runtime.js`, `*/30-registry-data-state.js` (маркеры/данные), `*/32-editor-state.js`, `data/registry.yaml`, `data/dictionaries/` |
| Плагины / project-shared | `shared/35-plugin-core.js`, `shared/39-plugin-shared.js` (plugin UI/import + seed/load/save/sync/tree/settings helpers), `*/40-plugins.js` (BUNDLED markers/globals + target UI-state), `data/plugins/` |
| XML/валидация/импорт/рендер | `shared/50-xml-core.js`, `shared/50-validate.js`, `shared/49-block-render.js`, `*/50-xml-io.js` |
| UI/делегация/инспектор/дерево | `*/60-ui*.js`, `*/20-body.html`, `*/10-styles.css` |
| Настройки UI/визуальный редактор | `shared/45-ui-settings.js`, `shared/39-plugin-shared.js`, `*/40-plugins.js`, `*/60-ui*.js` |
| Текст/маркеры | `shared/28-text-model-utils.js` |

## Проверки

```bash
bash scripts/qf-build-check.sh
bash scripts/agent-check-anchors.sh
git diff --check
bash scripts/prepare-web.sh
QF_TARGET=android bash scripts/prepare-web.sh
```

Смоук (браузер): открыть `dist/index.html`, создать/открыть проект, добавить блок, проверить вкладку XML, экспортировать XML/ZIP. Для мобильного — те же шаги + тапы/selbar/шторка.
