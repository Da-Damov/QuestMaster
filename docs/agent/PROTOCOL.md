# PROTOCOL — протокол сессий

Актуально на 2026-12-30 (ветка `slop`).

## Общие правила

1. Начинать с `AGENTS.md` → `docs/agent/HANDOFF.md` → `docs/agent/INDEX.md`.
2. Карточка фиксирует только факты, подтверждённые `grep -n`/`sed -n`; если факт не найден — писать «не обнаружено» и зафиксировать как открытый вопрос (в `docs/OPEN_QUESTION.md`, если файл ведётся).
3. Якорь карточки — строка вида `` - `file` — `anchor` ``; она должна быть уникальна в файле.
4. Перед коммитом обновлять `docs/agent/HANDOFF.md` (что сделано/что дальше).
5. Коммиты по группам: `docs(agent): ...`, `feat: ...`, `fix: ...`; не коммитить `dist/`.
6. Пушить только в `slop` (не `main`).

## Проверки перед коммитом

```bash
bash scripts/qf-build-check.sh
bash scripts/agent-check-anchors.sh
git diff --check
git status --short
```

Поиск по коду без чтения файлов целиком:
`python3 scripts/qf-sym.py <файл|каталог>` — список top-level символов с диапазонами строк;
`python3 scripts/qf-slice.py <файл> <символ>` — печать только нужного блока.

`scripts/agent-check-anchors.sh` проверяет:
- лимиты: `INDEX.md` ≤ 100, `DOMAIN.md` ≤ 200, каждая карточка ≤ 150, `AGENTS.md` ≤ 250;
- якоря карточек (`docs/agent/cards/*.md`);
- наличие 3 маркерных зон `QF-*` и хвоста `</body>/</html>` в source desktop+mobile.

## Плейбуки (OpenCode V2)

Скиллы: `.opencode/skills/<skill-id>/SKILL.md`.

Формат:

```markdown
---
name: <Имя>
description: <Когда использовать>
---

<рабочий процесс>
```

Доступные: `bugfix`, `feature`, `map-refresh`, `smoke`, `resume` (а также `avalonia`, `find-skills`, `html-css-to-avalonia`, `opencode`, `report` — общие).
