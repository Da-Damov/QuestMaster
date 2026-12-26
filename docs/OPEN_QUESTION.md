# Вопросы по QuestForge

Актуально на 2026-12-26 (ветка `slop`).

## Открытые

План закрытия (рекомендованный): `docs/agent/plan-open-questions/README.md`.

- **`removePlugin()` остаётся в target (`desktop|mobile/40-plugins.js`)**, хотя логика удаления почти одинакова. Причина: функция вызывает UI (`renderAll()`/обновление состояния). Рекомендация: не выносить без явного разделения на pure-remove + UI refresh.
- **Смешанный не-plugin блок в `40-plugins.js` (seed/fonts/settings/save/project tree/selection) имеет target-различия.** Mobile использует `syncCanvasSel()/pruneSel()/walkSkip()` и свою selection-модель; desktop — `topSelected()` и др. Рекомендация: выносить только реально общий поднабор после точечного diff-аудита, отдельными микро-коммитами.
- **`cloneIds`/другие чистые model-helpers пока не вынесены.** Рекомендация: выносить только после diff-аудита (канон форматирования, без изменения логики).
- **Полный ручной браузерный смоук после последних UI/плагинных правок периодически нужен.** Авто-проверки есть (сборка desktop/mobile, `agent-check-anchors.sh`, `git diff --check`, выборочный headless smoke). Рекомендация: перед релизными изменениями пройти ручной смоук desktop+mobile: импорт XML, валидация, текстовые маркеры/`\\n`/«Служебные символы», плагины (открыть/импорт/вставка/экспорт), настройки UI/визуальный редактор.

## Закрыто (ранее)

- Stage 4 shared-core: вынесены `shared/28-text-model-utils.js`, `shared/29-qf-yaml.js`, `shared/35-plugin-core.js`, `shared/45-ui-settings.js`, `shared/50-validate.js`, `shared/50-xml-core.js`; target-обвязка оставлена в `40-plugins.js`/`50-xml-io.js`.
- `BUNDLED_PLUGINS` встроены в source-зону `QF-BUNDLED-PLUGINS`; манифесты плагинов — только YAML.
- `docs/guide-quest-xml.md` создан; словари/маппинги приведены к YAML-схеме.
- Старые монолиты `reference/questforge-*.html` удалены; source of truth — `reference/src/`.
- Исторические планы разбиения/YAML-миграции лежат в `docs/agent/plan-split-monolith/` и `docs/agent/plan-yaml-migration/`.
