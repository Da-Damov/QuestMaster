# Рецепт: новое поле / поведение блока в инспекторе или XML

## Когда читать
Нужно добавить/изменить поле блока, отображение в инспекторе, логику атрибутов или форму в XML.

## Контракт (важно)
- Формат экспорта (`attrStr/nodeXML/questXML`), структура тегов и тексты валидатора — интерфейс к игре; не менять без прямого требования.
- Зоны `/*QF-REGISTRY-BEGIN/END*/`, `/*QF-DATA-BEGIN/END*/` и bundled-маркеры в source — не править вручную. Реестр/словари лежат в `data/registry.yaml` и `data/dictionaries/*.yaml`; менять их только при явном согласовании задачи (иначе остановиться и описать нужное изменение в data/prepare-web.sh).

## Где править
- Инспектор/поля/рендер: `reference/src/desktop/60-ui.js` и `reference/src/mobile/60-ui.js`
  (`fieldHTML`, `cpickerHTML/setPick/refreshPicker`, `inspectorHTML`, `renderRight`).
- Обработчики change/click: `reference/src/desktop/60-ui4.js` и `reference/src/mobile/60-ui4.js` (`data-fkey`, `data-qkey`, `opt-mode`, `rew-mode`).
- Рендер блока на холсте/сводка: `reference/src/desktop/50-xml-io.js`, `reference/src/mobile/50-xml-io.js` (`blkHTML`, `ctlHTML`) и shared `reference/src/shared/49-block-render.js` (`sum/sumText/label`).
- XML/экранирование: `reference/src/shared/50-xml-core.js` (`attrStr`, `nodeXML`, `questXML`, `hlXML`).
- Валидация: `reference/src/shared/50-validate.js` (`validate` и тексты ошибок) — трогать только если задача прямо требует.
- Модель/мутации: `reference/src/shared/39-plugin-shared.js` (`commit/save/undo`, `renameQuestRefs`, `uniqStepId`).

## Шаги
1. Найди существующее поле/тег: `python3 scripts/qf-sym.py reference/src/desktop/60-ui.js | rg 'fieldHTML|inspectorHTML|renderRight'`, затем `qf-slice` нужную функцию.
2. Для нового атрибута сначала пойми источник схемы: `TAGS` строится из `data/registry.yaml` (`reference/src/shared/31-registry-runtime.js`). Если нужен новый тег/атрибут/список — не редактируй QF-зоны; подготовь изменение в data + mapping по контракту AGENTS.md п.8 и согласуй.
3. Реализуй UI: `fieldHTML` (тип/список) и/или ветку в `inspectorHTML`; обработка ввода в change/click (`data-fkey`/`data-act`) через `commit(...)`.
4. Если меняется представление блока — обнови `blkHTML/sum/label` (desktop+mobile при необходимости).
5. Если меняется сериализация — правь `attrStr/nodeXML` минимально и только по требованию; сохрани порядок/условия/экранирование.

## Проверки
- `bash scripts/qf-build-check.sh`.
- Смоук: выбрать блок, поменять поле, проверить инспектор, вкладку XML, экспортированный файл; undo/redo.
- Проверить desktop и mobile (инспектор/шторка).
- Если затронут валидатор — прогнать кейсы с ошибками и убедиться, что тексты не сломаны случайно.

## Ловушки
- Правка только desktop `60-ui.js` ломает mobile (или наоборот).
- Менять `REGISTRY_YAML`/data внутри QF-зон нельзя — это перезапишется сборкой.
- Для спец-тегов (`option/complete/reward/color`) есть особая логика в `attrStr`; не ломать.
