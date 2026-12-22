# Этап 4 — Доки, контракты, финальный смоук

## Цель

Привести документацию/якоря в соответствие с фактическим состоянием после этапов 1–3, проверить сборку и зафиксировать итог.

## Затрагиваемые файлы (по факту)

- `AGENTS.md` (если не обновлён на этапах 1-2)
- `docs/agent/INDEX.md`
- `docs/agent/HANDOFF.md`
- `docs/agent/cards/build-pipeline.md`
- `docs/agent/cards/registry-dicts.md`
- `docs/agent/cards/plugins.md`
- `docs/agent/cards/project-storage.md` (только если затронуто)
- `docs/OPEN_QUESTION.md` (если появились новые вопросы/решения)
- `.opencode/skills/*` (только если плейбук ссылается на старый формат)

Не трогать: код/данные, если этапы 1-3 уже завершены корректно (кроме мелкой правки опечатки, найденной при смоуке).

## Что должно быть правдой после миграции

- В `data/dictionaries/` только `.yaml` (без `.json` словарей).
- Реестр: `data/registry.yaml` (монолитный), без `data/registry.xml`.
- В реестре используется `attributes` (не `attr`).
- Манифесты плагинов: только `manifest.yaml`/`plugin.yaml`/`.yml`.
- `scripts/prepare-web.sh` читает YAML для словарей и реестра.
- В `reference/*.html` реестр парсится из YAML (не DOMParser XML), а DOMParser остаётся для импорта игрового XML квеста.
- В `reference/*.html` манифест плагина парсится как YAML.

## Шаги

1. **Проверить AGENTS.md.**
   - №1: `data/registry.xml` → `data/registry.yaml`; маркеры QF-REGISTRY по-прежнему генерируются сборкой.
   - №8: словари `.yaml` в табличном формате.
   - Не ослаблять прочие контракты.

2. **Обновить карточки.**
   - `cards/build-pipeline.md`: prepare-web.sh читает yaml.
   - `cards/registry-dicts.md`: `registry.yaml`, `attributes`, новый парсинг, grep-команды.
   - `cards/plugins.md`: `manifest.yaml/plugin.yaml`, YAML-парсинг, убрать упоминания JSON-манифеста.

3. **Обновить INDEX/HANDOFF.**
   - Якоря/команды grep, если имена констант поменялись (`REGISTRY_XML` → `REGISTRY_YAML` и т.п.).
   - HANDOFF: кратко зафиксировать выполненную миграцию и что XML остаётся только для игрового quest XML.

4. **Проверить skills.**
   - `.opencode/skills/*/SKILL.md` — обновить только если там зашиты старые имена (`registry.xml`, `manifest.json`).

5. **Финальный смоук.**

## Проверки

```bash
bash scripts/prepare-web.sh
bash scripts/agent-check-anchors.sh
git diff --check
git diff --stat
```

Ручной смоук (`dist/index.html`):
- открыть/создать проект;
- добавить блоки из реестра;
- проверить инспектор атрибутов;
- импорт XML квеста;
- экспорт XML/ZIP;
- импорт плагина с `manifest.yaml`;
- экспорт с разворачиванием плагина.

## Формат коммита

`docs: finalize yaml migration notes`
