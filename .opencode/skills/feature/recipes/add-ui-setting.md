# Рецепт: новая настройка UI

## Когда читать
Нужна новая настройка вида/поведения (переключатель, число, пресет) в настройках программы или визуальном редакторе.

## Контракт
- Настройки должны работать в desktop и mobile (или явно безопасный mobile-поднабор). Никаких hover/keyboard-only путей на mobile.
- Сохранять совместимость `localStorage` (`questforge_v5`), импорт/экспорт настроек, reset.

## Где править
- Ключи/применение/импорт-экспорт/клампы: `reference/src/shared/45-ui-settings.js`
  (`QF_PROGRAM_SETTING_KEYS`/`QF_BOOL_SETTING_KEYS`, `qfApplyUiRootAttrs`, `qfSettingsPatchFromImport`, `qfExportSettingsJSON`/import helpers).
- Дефолты/нормализация/reset/ui-state:
  - shared persist/load: `reference/src/shared/39-plugin-shared.js` (`seed`, `load`, `persistSNow`, `persistUiState`, `restoreUiState` usage, `openSettings`).
  - target state: `reference/src/desktop/40-plugins.js` и `reference/src/mobile/40-plugins.js` (`defaultUiState`, `normalizeUiState`, `resetAllSettings`, `normalizeSettings`, `openEditorSettingsChoice`).
- UI контролы:
  - desktop: `openSettings` в `shared/39-plugin-shared.js`; визуальный редактор `openUiEditor/syncUiEditorControls/applyUiEditorState` в `reference/src/desktop/60-ui3.js`; обработчики `data-act="uied-*"` в `reference/src/desktop/60-ui4.js`; разметка `reference/src/desktop/20-body.html` (`#uiEdPage`, сплиты/панели) при необходимости.
  - mobile: безопасный поднабор `openUiEditorMobile` в `reference/src/mobile/40-plugins.js`; обработчики `data-act="uied-*"`/settings в `reference/src/mobile/60-ui4.js`.
- CSS vars/атрибуты: `reference/src/shared/10-styles.css`, `reference/src/desktop/10-styles.css`, `reference/src/mobile/10-styles.css`.

## Шаги
1. Найди похожую настройку: `python3 scripts/qf-sym.py reference/src/shared/45-ui-settings.js` и `rg -n 'uiDensity|showXmlTab|swipeTabs|font' reference/src/shared/45-ui-settings.js reference/src/shared/39-plugin-shared.js reference/src/desktop/40-plugins.js`.
2. Добавь дефолт в `seed/defaultUiState`, нормализацию/кламп, применение в `qfApplyUiRootAttrs()` (data-attr/CSS var) или место чтения.
3. Включи ключ в export/import (`QF_PROGRAM_SETTING_KEYS`/bool list/`qfSettingsPatchFromImport`) и в reset (`resetAllSettings`, `settings-reset-view`/`uied-reset` где применимо).
4. Добавь контрол (`data-act`/`data-*`) в `openSettings` и/или визуальный редактор desktop+mobile; обработай action в обоих `60-ui.js`/target handlers.
5. Проверь, что `persistUiState/save` вызываются, а `renderAll()`/применение не ломает текущий экран.

## Проверки
- `bash scripts/qf-build-check.sh`.
- Смоук: изменить значение → применяется сразу; перезагрузка сохраняет; Reset View/Reset All сбрасывает; экспорт/импорт JSON переносит значение.
- Проверить desktop и mobile оба таргета; на mobile нет зависимостей от hover/клавиатуры.

## Ловушки
- Добавили только UI, но забыли normalize/import/export/reset — настройка «ломается» после reload/import.
- Mobile reset в `60-ui.js` и desktop/mobile editor сбрасывают поля вручную — держи списки синхронными.
- Не меняй `QF-*`/data-маркеры.
