# План оптимизации QuestForge

Ветка: `slop`. Составлен: 2027-01-01. Источник фактов — код на 2027-01-01; номера строк могут
сдвигаться, ищите символы через `scripts/qf-sym.py` / `scripts/qf-slice.py`.

Цель: ускорить отзывчивость редактора на больших проектах и уменьшить вес/запуск, не меняя стек,
формат XML и визуал. Главный выигрыш ожидается от этапов 1–2.

## Этапы

Выполнять по порядку; каждый этап можно запускать в отдельной сессии-оркестраторе.
Отмечайте `[x]` после завершения этапа (коммит + push в `slop`).

| Этап | Файл | Зависит от | Ожидаемый эффект | Статус |
|---|---|---|---|---|
| 0. Замеры и цели | [stage-0-baseline.md](stage-0-baseline.md) | — | база «до», воспроизводимые метрики, карточка `performance` | [x] |
| 1. Точечные перерисовки | [stage-1-scoped-render.md](stage-1-scoped-render.md) | 0 | правка блока/поиск/валидация перестают перебирать весь проект | [ ] |
| 2. Undo, сохранение, папка | [stage-2-undo-save-folder.md](stage-2-undo-save-folder.md) | 0, 1 | меньше `JSON.stringify`/`JSON.parse`, запись только изменённого, защита от потери данных | [ ] |
| 3. DOM, ввод, DnD | [stage-3-dom-input-dnd.md](stage-3-dom-input-dnd.md) | 1 | быстрый ввод текста и перетаскивание, меньше layout thrash | [ ] |
| 4. Вес и запуск | [stage-4-weight-startup.md](stage-4-weight-startup.md) | 0 | меньше шрифт/бинарник, быстрый старт (если нужен по замерам) | [ ] |

Этап 4 не зависит от 1–3 и может идти параллельно, если этап 0 уже завершён.
Этапы 1–3 трогают одни и те же `shared/`-файлы — выполнять последовательно, не параллелить правки.

## Запуск этапа в новой сессии

Промпт оркестратору:

> Прочитай `AGENTS.md`, `docs/agent/HANDOFF.md`, `docs/agent/INDEX.md`,
> `docs/agent/plans/optimization/README.md` и `docs/agent/plans/optimization/stage-N-<имя>.md`.
> Выполни этап N целиком по этому файлу: разведка, делегирование субагентам, правки, замеры
> «до/после», проверки, обновление документации, коммиты и push в ветку `slop`.
> Обнови статус этапа в README плана и отчитайся в формате `AGENTS.md`.

## Роль оркестратора и делегирование

- Оркестратор планирует, держит контекст, принимает решения, делает финальные правки и проверки.
- Субагентам (`explore` — поиск по коду/таблица вызовов; `general` — независимые подзадачи,
  рутина, проверки) отдавать всё, что можно распараллелить и что не конфликтует по файлам.
- Перед делегированием формулируй субагенту: файлы/символы, ожидаемый результат (таблица, список
  вызовов, патч-план), запрет на правку `dist/` и `data/`-зон.
- Не запускай параллельно субагентов, правящих одни и те же файлы. Общие изменения в `shared/`
  проверяются на обоих таргетах (`desktop` + `mobile`).
- Итоговые правки горячих путей и разбор конфликтов — на оркестраторе.

## Жёсткие ограничения (из `AGENTS.md`)

1. Зоны `/*QF-REGISTRY-BEGIN*/…END`, `QF-DATA`, `QF-BUNDLED-PLUGINS`, `QF-BUNDLED-PROJECTS` не трогать.
   Реестр/словари/плагины/встроенные проекты — только в `data/` и `scripts/prepare-web.sh`.
2. `</body>` — последний значимый тег; не ломать `99-tail.html` и ассемблер.
3. Никаких внешних ресурсов/CDN/сетевых запросов; шрифты — только из `reference/fonts/`.
4. Новые кнопки/контролы — через `data-act` + case в единичном document-обработчике click.
5. Возможности ОС — только через `window.QF`/`__TAURI__` с браузерным фолбэком.
6. Общее поведение — в `reference/src/shared/`; target-специфичное — в своём target.
   Mobile без hover/клавиатуры, учитывать `selbar`/шторку.
7. Формат экспорта (`questXML/nodeXML/attrStr`), структура тегов и тексты валидатора — интерфейс
   с игрой, не менять. Замеры и рефакторинг не должны менять байты экспортируемого XML.
8. Стиль: CSS-переменные и clip-path-геометрия не трогаются; строки UI — по-русски в текущем тоне.
9. `dist/` не коммитить. Сборка: `bash scripts/prepare-web.sh` (desktop),
   `QF_TARGET=android bash scripts/prepare-web.sh` (mobile).
10. После каждого этапа — коммиты и push только в `slop` (не `main`).
11. Обновлять документацию (`docs/agent/*`, карточки, `HANDOFF`), если изменения её затрагивают.
12. Новые якоря в карточках — только уникальные строки, проверяемые `scripts/agent-check-anchors.sh`.

## Общие факты о горячих путях (на 2027-01-01)

- `shared/39-plugin-shared.js`: `commit(fn)` — `snap()` (`JSON.stringify` всех проектов) → `undoStack`
  (лимит 60) → `fn()` → `pruneSel()` → `save()` → `renderAll()`. `save()` — дебаунс 250 мс →
  `JSON.stringify(S)` в `localStorage` (`LS="questforge_v5"`) и при `p.dir` `queueFolderSave` →
  `syncProjectFolder(p)` (экспортирует ВСЕ квесты/файлы плагинов и перезаписывает все файлы).
- `desktop/60-ui1.js` / `mobile/60-ui1.js`: `renderAll()` — `_valCache=null`, `_aqHas=false`,
  `qfApplyUiRootAttrs()`, переключение home/editor/uied, `renderHome` или
  `renderCanvas()+renderTree()+renderRight()`, обновление `#dl-quest`, `syncUiEditorControls`.
- `desktop/60-ui.js` / `mobile/60-ui.js`: `renderCanvas` (весь `q.steps.map(s=>blkHTML(s))`),
  `renderTree` (всё дерево), `renderPalette`, `renderRight` (активная вкладка, включая
  `xmlTabHTML()` → `questXML` + подсветка и `problemsHTML()` → `validate()`), `xmlTabHTML`.
- `desktop/50-xml-io.js` / `mobile/50-xml-io.js`: `blkHTML(n, flatTop)` — рекурсивный HTML блока,
  `ctlHTML`; `renderRight` перехватывает/восстанавливает фокус `.tafront`.
- `shared/50-validate.js`: `validate()` с кэшем `_valCache`, полный обход `allQuests(proj().tree)`.
- `shared/28-text-model-utils.js`: `paintText` (регулярка маркеров), `stripMarkers`, `applyVisibleEdit`.
- `shared/31-registry-runtime.js`: `LS`, `captureTextFocus/restoreTextFocus` (поиск по всем `.tafront`).
- `desktop/60-ui4.js`: `change`-обработчик (`data-qkey`, `data-fkey`; `commit()` на изменение),
  `input`-обработчик (`data-tafront` → `back.innerHTML=paintText(raw)`; поиск `hq/tq` → полный
  `renderHome`/`renderTree`), `updateDrop`/`dragstart/dragover/drop`; mobile-аналоги в `mobile/60-ui4-5.js`.
- Сборка/вес: `dist/index.html` ~372 КБ, шрифт `reference/fonts/JetBrainsMonoNerdFont-Regular.woff2`
  ~1 МБ (в web-артефактах ещё base64), `dist/web-version.html` ~1,7 МБ; release-бинарник Tauri
  Linux ~13 МБ, в `src-tauri/Cargo.toml` нет `[profile.release]`.

## Определение готовности этапа (DoD)

1. Замеры «до» (из этапа 0) и «после» по той же методике; цифры записаны в
   `docs/agent/cards/performance.md` (или обновлены там).
2. Функциональность не изменилась: ручной смоук desktop и mobile (проект открывается, блок
   добавляется/правится/перетаскивается, XML-вкладка обновляется, экспорт XML/ZIP отдаёт файл,
   undo/redo, поиск, настройки/плагины по затронутым местам).
3. `bash scripts/qf-build-check.sh` — успешно; `bash scripts/agent-check-anchors.sh` — успешно;
   `git diff --check` — чисто; `dist/` не в коммите.
4. Документация: обновлены затронутые карточки `docs/agent/cards/*.md`, `docs/agent/HANDOFF.md`,
   при необходимости `INDEX.md` (лимиты: карточка ≤150 строк, `INDEX.md` ≤100, `DOMAIN.md` ≤200,
   `AGENTS.md` ≤250); статус этапа в этом README отмечен `[x]`.
5. Коммиты по группам (`perf: ...`, `docs(perf): ...`), push в `slop`.
6. Итоговый отчёт по формату `AGENTS.md` (что изменено, что не трогалось, коммиты, найденные баги,
   незакрытые вопросы с рекомендацией).

## Если этап не дал выигрыша

Зафиксировать цифры в карточке `performance` и в отчёте, откатить бесполезные/рискованные правки
(или оставить только подтверждённые замером), отметить этап выполненным с пометкой «без эффекта»
и предложить следующему этапу скорректировать приоритеты.
