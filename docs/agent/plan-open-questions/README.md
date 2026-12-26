# План закрытия открытых вопросов (2026-12-26)

Цель: закрыть 3 открытых пункта из `docs/OPEN_QUESTION.md` рекомендованным способом, без регрессий desktop/mobile.

## Ограничения (обязательно)

- Работать в ветке `slop` (не `main`), коммит + push после каждого этапа.
- Source of truth: `reference/src/shared/` + `reference/src/desktop|mobile/`; `dist/` не коммитить.
- Не менять зоны `QF-REGISTRY/DATA/BUNDLED-PLUGINS`, формат XML/валидатора, контракт `window.QF`.
- Любую общую правку проверять на desktop и mobile (`bash scripts/prepare-web.sh` и `QF_TARGET=android bash scripts/prepare-web.sh`).
- Перед коммитом: `bash scripts/agent-check-anchors.sh` и `git diff --check`.

## Порядок (рекомендованный)

1. **01-remove-plugin.md** — вынести `removePlugin()` безопасно (pure core + UI-обвязка). Низкий объём, даёт быстрый выигрыш.
2. **02-shared-40-plugins.md** — точечно вынести реально общий поднабор из смешанного блока `40-plugins.js` (микро-коммиты, только после diff-аудита).
3. **03-manual-smoke.md** — ручной смоук desktop/mobile и фиксация результата в docs.

Почему такой порядок: сначала маленький контролируемый рефактор (разогрев/проверка процесса), потом рискованный точечный рефактор, затем финальный ручной смоук уже на итоговом состоянии.

## Definition of Done

- Пункты 1–3 из `docs/OPEN_QUESTION.md` закрыты или обновлены с фактическим статусом/доказательствами.
- `docs/agent/HANDOFF.md` и `docs/OPEN_QUESTION.md` обновлены.
- Есть коммиты по этапам в `slop`, сборки desktop/mobile проходят, смоук-протокол пройден.