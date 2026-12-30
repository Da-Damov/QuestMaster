# HANDOFF

Обновлён: 2026-12-30. Ветка `slop`.

## Текущее состояние

- Редактор квестов Cube Story 15: desktop + mobile, чистый JS/CSS/HTML, без внешних зависимостей.
- Source of truth: `reference/src/shared/` + `reference/src/desktop|mobile/`. Сборка: `bash scripts/prepare-web.sh` (desktop) / `QF_TARGET=android bash scripts/prepare-web.sh` (mobile); ассемблер `scripts/assemble.py`. Выход: `dist/index.html` + именованный web-артефакт; `dist/` не коммитится.
- Данные в source подставляются в зоны `QF-REGISTRY/DATA/BUNDLED-PLUGINS`: реестр — `data/plugins/builtin/System/registry.yaml` (fallback `data/registry.yaml`), словари — `data/dictionaries/*.yaml`, встроенные плагины — `data/plugins/*`.
- Карточки `docs/agent/cards/*.md` — источник фактов по подсистемам; инварианты сборки/игры — в `AGENTS.md`.

## Свежие изменения

- 2026-12-30: шрифт `JetBrainsMono NF` вынесен из `10-styles.css` desktop/mobile в `./fonts/JetBrainsMonoNerdFont-Regular.woff2` (копируется `prepare-web.sh` в `dist/fonts/`); data URI убран.
- 2026-12-30: добавлены агентские инструменты `scripts/qf-sym.py` (символы/диапазоны), `scripts/qf-slice.py` (срез символа), `scripts/qf-build-check.sh` (сборка desktop+mobile + якоря + headless-загрузка); описаны в `AGENTS.md`/`INDEX.md`/`PROTOCOL.md`/`RECON.md`/`cards/build-pipeline.md`/скиллах.
- Недавняя функциональность (уже в коде): плагины (YAML-манифесты, builtin/global, expand при экспорте), UI settings + визуальный редактор, swipe-навигация mobile, корзина/массовый выбор/стек подтверждений, фиксы экспорта/плагинов/подтверждений.

## Ключевые якоря

- Shared: `reference/src/shared/28-text-model-utils.js` (`esc`/`paintText`/`stripMarkers`/text tokens/`clone`/`uid`/`B`/`F`/`Q`), `29-qf-yaml.js` (`qfYamlParse`), `35-plugin-core.js` (plugin parse/expand/validate/diag + storage/project-plugin helpers), `45-ui-settings.js` (UI settings keys/apply/preset/export-import), `50-validate.js` (`validate`), `50-xml-core.js` (`attrStr`/`nodeXML`/`questXML`/`hlXML`/zip + import core).
- Desktop/Mobile: `30-registry-data-state.js` (state/registry/data zones), `40-plugins.js` (bundled marker + UI/state mix), `50-xml-io.js` (импорт-обвязка/сохранение/экспорт), `60-ui.js` (UI/делегация/модалки/визуальный редактор), `99-tail.html`.
- Mobile-особенности: `#selbar/#sheet/#mnav`, touch-drag, безопасный visual-editor subset.
- Сборка/мост: `scripts/assemble.py`, `scripts/prepare-web.sh`, `web/bridge.js` (`window.QF`, `__TAURI__`, `saveSettingsFile`).

## Открытые вопросы / следующий шаг

- Открытые вопросы: `docs/OPEN_QUESTION.md`.
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками: ручной смоук desktop+mobile (импорт/валидация/маркеры/плагины/настройки UI/экспорт).
