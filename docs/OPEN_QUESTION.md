# Вопросы по QuestForge

Актуально на 2026-12-30 (ветка `slop`).

## Открытые

- **`removePlugin()` дублируется в `reference/src/desktop/40-plugins.js` и `reference/src/mobile/40-plugins.js`.** Логика почти одинакова, но функция вызывает UI. Не выносить без явного разделения на pure-remove + UI refresh.
- **Смешанный не-plugin блок в `40-plugins.js` (seed/fonts/settings/save/project tree/selection) имеет target-различия.** Mobile использует `syncCanvasSel()`/`pruneSel()`/`walkSkip()`, desktop — `topSelected()` и др. Выносить только реально общий поднабор после точечного diff-аудита, отдельными микро-коммитами.
- **`cloneIds()` дублируется в desktop/mobile `40-plugins.js`.** Канон совпадает; выносить в shared только после diff-аудита и без изменения логики.
