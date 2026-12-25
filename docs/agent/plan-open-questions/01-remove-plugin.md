# 01 — Вынести `removePlugin()` (рекомендованный способ)

## Цель

Убрать дублирование логики удаления плагина между `reference/src/desktop/40-plugins.js` и `reference/src/mobile/40-plugins.js`, не меняя поведение UI.

## Рекомендованное решение

Разделить на 2 слоя:
- **shared (pure/core):** функция удаления/очистки данных плагина без DOM.
- **target (UI):** выбор подтверждения/источника (`window.confirm`/`openConfirm`), вызов core, затем `renderAll()`/toast.

## Шаги

1. **Diff-аудит (без правок логики).**
   - Сравнить `removePlugin` в desktop/mobile.
   - Зафиксировать различия: только UI-подтверждение и тексты/обёртки, или есть смысловые.
   - Команда: `diff -u <(sed -n '...p' reference/src/desktop/40-plugins.js) <(sed -n '...p' reference/src/mobile/40-plugins.js)` (или эквивалент вручную).

2. **Вынести pure-часть в `reference/src/shared/35-plugin-core.js`.**
   - Добавить функцию вроде `removePluginFromState(name)` (имя можно выбрать по стилю файла), которая:
     - проверяет, что плагин существует и не `builtin/bundled-global`;
     - удаляет из `PLUGINS`;
     - чистит `p.plugins`/связанные refs в проектах через существующие helpers (`ensureProjectPlugins`/`projectPlugin*` где уместно);
     - вызывает `rebuildPluginIndex()`, `savePluginStorage()`;
     - возвращает структурный результат (`{ok, reason, removedName}`) или бросает/возвращает флаг в текущем стиле проекта.
   - Не вызывать `renderAll()`, не трогать DOM.

3. **Оставить тонкие target-обёртки.**
   - В `desktop/mobile/40-plugins.js` оставить `removePlugin(name)` как UI-обвязку:
     - проверка аргументов/поиск плагина для текста подтверждения;
     - подтверждение (`confirm`/`openConfirm` в текущем стиле target);
     - вызов shared core;
     - `renderAll(); toast(...)` как раньше.
   - Поведение/тексты не менять без причины.

4. **Проверка.**
   - `bash scripts/prepare-web.sh`
   - `QF_TARGET=android bash scripts/prepare-web.sh`
   - `bash scripts/agent-check-anchors.sh && git diff --check`
   - Ручной смоук: импортировать пользовательский плагин, удалить его, убедиться что builtin/global-bundled не удаляются, UI обновился, проектные refs не сломаны.

5. **Коммит + push.**
   - Коммит: `refactor: extract plugin removal core` (или близкий по смыслу).
   - Push в `slop`.

## Риски / как избежать

- **Риск:** удалить bundled/builtin плагин. → Явная проверка origin в core.
- **Риск:** UI не обновится. → `renderAll()` остаётся в target-обёртке.
- **Риск:** расхождение поведения desktop/mobile confirm. → оставить подтверждение в target.