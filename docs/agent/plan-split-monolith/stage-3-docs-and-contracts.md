# Stage 3 — Документация, контракты, якоря

Выполнять после успешного Stage 2.

## Цель

Сделать новую структуру source/сборки каноничной в документации и контрактах агента; обновить якоря, чтобы `agent-check-anchors.sh` проходил.

## Зависимости

- Stage 1–2 завершены, структура `reference/src/` и команды сборки стабильны.

## Что обновить

### 1. `AGENTS.md` (обязательно)

Переписать только те пункты, которые перестали быть правдой. Сохранить смысл контрактов.

Минимум:
- Описание проекта: не «два single-file приложения в reference/*.html», а «source-модули в `reference/src/desktop|mobile`, сборка собирает монолитный HTML в `dist/`».
- Указать, что `reference/questforge-*.html` больше не source of truth (если они удалены).
- Контракт маркеров: оставить; уточнить, что маркеры находятся в source JS-модулях и должны попадать в собранный HTML.
- Контракт `</body>`: применяется к собранному HTML; ассемблер/prepare-web.sh отвечает за это.
- Правило «правку вноси в ОБА файла»: заменить на «в оба таргета (`reference/src/desktop` и `reference/src/mobile`)», с оговоркой «если задача явно не говорит иное». После Stage 4 добавить исключение для shared-кода.
- Раздел «ДОПОЛНЕНИЯ»: обновить упоминания `reference/questforge-*.html`, `dist/index.html`, команды сборки (`bash scripts/prepare-web.sh`, `QF_TARGET=android ...`), web-version артефакт.
- Не раздувать AGENTS.md сверх лимита (≤ 250 строк по PROTOCOL).

### 2. `docs/agent/HANDOFF.md`

- Добавить запись о завершённых этапах split-monolith.
- Обновить «Ключевые якоря» на новые пути/файлы.
- Указать новый порядок сборки/проверки.

### 3. `docs/agent/INDEX.md`

- Обновить описание подсистем build-pipeline и ссылки на новые пути.
- Обновить границы ответственности (где теперь source, где assembler).

### 4. Карточки (`docs/agent/cards/*.md`)

Обновить якоря и пути, минимум:
- `cards/build-pipeline.md` — assembler, prepare-web.sh, новые source пути, артефакты.
- `cards/registry-dicts.md` — если якоря указывали на `reference/questforge-*.html`, перевести на конкретный source JS-модуль.
- `cards/plugins.md` — якоря на plugin-модуль.
- `cards/xml-export.md`, `cards/validator.md`, `cards/text-markers.md`, `cards/model-state.md`, `cards/mobile-ui.md` — обновить только реально изменившиеся якоря/пути.

Не переписывать карточки целиком без необходимости. Сохранять лимит ≤ 150 строк.

### 5. `scripts/agent-check-anchors.sh`

- Проверить, что он находит карточки и проверяет якоря в новых файлах.
- Если скрипт жёстко завязан на старые пути — обновить минимально.
- Добавить проверку наличия 3 маркерных зон в source (desktop+mobile) — рекомендуется.

### 6. Скиллы/протокол

- `.opencode/skills/*` — обновить упоминания старых путей, если есть.
- `docs/agent/PROTOCOL.md` — обновить только если правила коммитов/проверок изменились.

## Процесс

1. Перед правками перечитать `AGENTS.md`, `INDEX.md`, `HANDOFF.md`, затронутые карточки.
2. Обновить якоря по фактическим `grep -n` в новых source-файлах.
3. Проверить лимиты из PROTOCOL (INDEX ≤ 100, DOMAIN ≤ 200, карточка ≤ 150, AGENTS ≤ 250).
4. Обновить HANDOFF последним.

## Проверки

```bash
bash scripts/agent-check-anchors.sh
git diff --check
bash scripts/prepare-web.sh
```

## Коммит

`docs(agent): update contracts and anchors for split source layout`

## Критерий готовности

- В документах нет ссылок на `reference/questforge-desktop.html`/`reference/questforge-mobile.html` как на source of truth (кроме исторических упоминаний в старых plan-файлах, где не требуется).
- AGENTS.md отражает реальную структуру и не превышает лимит.
- `agent-check-anchors.sh` проходит.
- HANDOFF описывает текущее состояние и следующую стадию (Stage 4).
