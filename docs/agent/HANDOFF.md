# HANDOFF

Обновлён: фаза 0 (разведка). Ветка `slop`, базовый коммит кода `674f028`.

## Сделано

- Проведена точечная разведка репозитория без чтения `reference/*.html` целиком.
- Создан `docs/agent/RECON.md`: инвентаризация файлов, маркеры сборки, карта
  подсистем с якорями и диапазонами, таблица `data-act`↔`case`, экспорт/импорт,
  `window.QF`/`__TAURI__` и фолбэки, mobile-специфика, отличия desktop/mobile,
  гипотезы и вопросы.
- Проверено: `.gitignore` уже содержит `dist/`. Reference/scripts/data/web не
  изменялись.

## Дальше

- Фаза 1: `docs/agent/INDEX.md`, `docs/agent/DOMAIN.md`, карточки
  `docs/agent/cards/*.md` (build-pipeline, registry-dicts, xml-export,
  xml-import, step-tree, block-editor, text-editor, tauri-bridge, mobile-ui,
  ui-core, project-storage), коммиты по группам.
- Фаза 2: `PROTOCOL.md`, обновление `AGENTS.md` (раздел НАВИГАЦИЯ),
  скиллы в `.opencode/skills/` (bugfix, feature, map-refresh, smoke, resume),
  `scripts/agent-check-anchors.sh`, коммит.
- Фаза 3: проверка якорей, лимитов, пустого diff reference, финальный HANDOFF
  и смоук (попросить пользователя).

## Ключевые якоря

- Зоны сборки: `reference/questforge-desktop.html:376/378/450/458`,
  `reference/questforge-mobile.html:379/641/711/719`, `</body>` 1609/1816.
- Скрипт desktop: 373–1608; mobile: 377–1814.
- Реестр: `const TAGS={}` desktop:379 / mobile:642; парсер
  `querySelectorAll("attr,attribute")` desktop:384 / mobile:645.
- Экспорт: `attrStr`/`nodeXML`/`questXML` desktop:658/666/677;
  mobile:916/924/935.
- Импорт: `parseQuestXML` desktop:738 / mobile:996.
- Валидатор: `validate` desktop:858 / mobile:1116.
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
  файл — `dist/index.html` после `prepare-web.sh`.
- `case"add-step"` есть в обоих файлах, но `data-act="add-step"` не найден.
- В рабочем дереве были незакоммиченные правки `AGENTS.md` и `reference/*.html`
  (по 1 строке) — не наши, сохранялись как есть.
