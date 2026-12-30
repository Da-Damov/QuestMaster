---
name: Обновление карты
description: Используй, когда изменились строки, якоря или содержание подсистем в коде.
---

1. Обнови `../../../docs/agent/RECON.md`, `../../../docs/agent/INDEX.md`,
   `../../../docs/agent/DOMAIN.md` и все `docs/agent/cards/*.md`.
   Символы JS проверяй через `python3 scripts/qf-sym.py` (диапазоны строк) и `scripts/qf-slice.py`.
2. Перепроверь каждую строку/якорь через `grep -n`/`sed -n`; не оставляй
   устаревшие номера строк без проверки.
3. Сохрани факты «не обнаружено» и вопросы в `RECON.md`.
4. Обнови `../../../docs/agent/HANDOFF.md`.
5. Прогон `bash ../../../scripts/agent-check-anchors.sh` (или `bash scripts/qf-build-check.sh`) и закоммить группу.
