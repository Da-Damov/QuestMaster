# Этап 1. Точечные перерисовки вместо renderAll()

Зависит от: этап 0 (базовые метрики в `cards/performance.md`). Статус: [ ] (отметить в [README.md](README.md)).
Цель: любая локальная правка перестаёт пересобирать весь проект (canvas + дерево + правая панель +
валидация + поиск). Это главный вклад в отзывчивость.

## Что известно на старте (проверять символы, не полагаться на номера строк)

- `shared/39-plugin-shared.js`: `commit(fn)` = `snap()` → `fn()` → `pruneSel()` → `save()` →
  `renderAll()`. Все мутации идут через него.
- `desktop/60-ui1.js` / `mobile/60-ui2.js`: `renderAll()` — `_valCache=null`, `_aqHas=false`,
  `qfApplyUiRootAttrs()`, переключение home/editor (+ `uied`), `renderHome` либо
  `renderCanvas()+renderTree()+renderRight()` (mobile: `renderTabContent`, `renderPalette`,
  шторка `#sheetBody`), `#dl-quest`, `syncUiEditorControls`.
- `desktop/60-ui.js` / `mobile/60-ui.js`: `renderCanvas` — весь `q.steps.map(s=>blkHTML(s))`;
  `renderTree` — всё дерево; `renderRight` (desktop) / `renderTabContent` (mobile) пересобирают
  активную вкладку, в т.ч. `xmlTabHTML()` (экспорт `questXML` + подсветка) и `problemsHTML()`
  (`validate()`); `renderPalette` строит HTML палитры.
- `desktop/50-xml-io.js` / `mobile/50-xml-io.js`: `blkHTML(n, flatTop)` и `ctlHTML(n)`.
- `shared/50-validate.js`: `validate()` — полный обход `allQuests(proj().tree)`, кэш `_valCache`.
- `shared/28-text-model-utils.js`: `paintText`, `stripMarkers`, `applyVisibleEdit` — вызываются
  при каждом рендере блока/текста.
- `desktop/60-ui4.js` (и mobile-аналоги): `change`-обработчик `data-qkey`/`data-fkey` вызывает
  `commit()` на каждую изменённую правку атрибута/текста; `input`-обработчик поиска
  (`hq`/`tq`/`pq`) вызывает `renderHome()`/`renderTree()`/`filterPalette()` на каждый символ;
  `.tafront` (инспектор текста) на `input` обновляет только подсветку, а `commit` идёт на `change`.
- `shared/31-registry-runtime.js`: `captureTextFocus/restoreTextFocus` — поиск активного `.tafront`.

## Задачи

1. Разведка и классификация (делегировать `explore`):
   - полный список вызовов `renderAll()` в `desktop` и `mobile` с классификацией: что реально
     изменилось (canvas / tree / right / home / shell) и какому региону нужен рендер;
   - список мест, где `commit()` вызывается на правках одного блока/квеста (горячие) и на
     структурных/проектных операциях (редкие, можно оставить полный рендер);
   - точки, где `renderCanvas`/`renderTree`/`renderRight` вызываются напрямую (навигация, выбор,
     сворачивание, переключение вкладок).
   Итог — таблица в отчёте субагента; оркестратор выбирает минимальный безопасный набор регионов.
2. Ввести регионы рендера (shared-хелпер + target-функции):
   - например `renderRegions({shell, home, canvas, tree, right, palette})` или набор функций
     `renderShell()`, `renderCanvas()`, `renderTree()`, `renderRight()` (в mobile — то, что
     реально есть: `renderTabContent`/`renderPalette`/`renderSheet`) и `renderAll()` как обёртка
     «всё сразу» для сохранения текущего поведения и обратной совместимости.
   - `commit(fn, opts)` получает описание нужных регионов; по умолчанию (если `opts` не задан) —
     полный рендер, как сейчас, чтобы ничего не сломать в редких ветках.
   - `renderShell` (видимость home/editor/uied, `#projLabel`, undo/redo кнопки, `#dl-quest`,
     `qfApplyUiRootAttrs`, бейджи) выделить из `renderAll`; в горячих путях вызывать только
     нужные части, не дёргать `qfApplyUiRootAttrs` и `#dl-quest` на каждую правку контента.
3. Точечное обновление блока (главный горячий путь):
   - добавить `refreshBlock(uid)` (по одному на таргет рядом с `blkHTML`/`renderCanvas`):
     найти старый DOM `[data-uid]`, собрать новый `blkHTML(node)` и заменить `outerHTML`;
     если узел не найден, изменилось число детей на границе (`empty`/`hasinside`), это step или
     операция затронула порядок/структуру — фолбэк на `renderCanvas()`.
   - использовать в `change`-обработчике для `data-fkey` (`__text`, обычные атрибуты, `id` шага
     после переписывания ссылок — безопаснее полный `renderCanvas`/`renderTree`, если меняется id),
     в переключателе сворачивания `b-col` (только нужный блок), при необходимости — в инспекторе.
   - учесть, что `blkHTML` зависит от `ui.colB/expB/selIds/ui.syms/SPRITES` и `TAGS` — при
     изменении этих настроек использовать полный рендер или явный сброс.
4. Квест/дерево:
   - правки `data-qkey` (`title`, `file`, `gate`, `music` и т.п.): обновлять дерево (или только
     строку квеста), шапку/crumb, активную вкладку инспектора/XML при необходимости, но не весь
     canvas;
   - переименование title по-прежнему вызывает `renameQuestRefs` — проверить, что обновление
     ссылок в других квестах не требует перерисовки canvas (ссылки видны в подписях блоков
     `option`/`condition`; если да — полный `renderCanvas` оставить).
5. Валидация и XML-вкладка:
   - `validate()` оставить синхронной чистой функцией с кэшем `_valCache` (её вызывают экспорт и
     диалоги); в UI-пути бейдж проблем обновлять отложенно (дебаунс ~150 мс или
     `requestIdleCallback` с фолбэком `setTimeout`), с отменой предыдущего таймера и сбросом
     `_valCache` на мутациях;
   - `problemsHTML()` строить при открытии/обновлении вкладки «Проблемы»;
   - `xmlTabHTML()` не пересобирать на каждый `commit`, если вкладка не активна; если активна —
     через rAF/короткий дебаунс, с немедленным обновлением при переключении на вкладку.
6. Поиск и ввод:
   - `hq`/`tq`: дебаунс ~80–120 мс (или rAF-коалесцинг) перед `renderHome()`/`renderTree()`;
     значение поля меняется сразу, очистка поля обновляет список без задержки;
   - `pq`: `filterPalette` уже точечный — не ломать; проверить, что ввод не вызывает `renderAll`;
   - `.tafront` (подсветка) в этом этапе не трогать, кроме случая если замеры показывают его
     вклад в общий бюджет — тогда см. этап 3.
7. Мемоизация чистых вычислений (только после подтверждения замером):
   - `paintText(s)` — LRU-кэш (например, Map до ~500 записей) с ключом, включающим `ui.syms`;
     при переключении `ui.syms` кэш сбрасывать или включать флаг в ключ; учитывать, что `paintText`
     зависит только от строки и `ui.syms`;
   - `label(n)`, `tagColor(tag)`, `shapeFor(d,color)` — при необходимости и только при заметной
     экономии (не усложнять без цифр);
   - `restoreTextFocus` — искать по `[data-tafront="…"]` (экранировать значение), а не перебором
     `$$(".tafront")`.
8. Mobile-паритет:
   - те же регионы/точечные обновления в `mobile/60-ui*.js`: `renderTabContent`, `renderSheet`,
     `renderPalette`, `#mnav`, `selbar`; убедиться, что тапы, шторка и свайп-вкладки не теряют
     выделение/фокус;
   - общие изменения — в `shared/`, target-специфичные — в своём target.
9. Замеры «после» по методике этапа 0 (S/M/L), сравнение с базой в `cards/performance.md`.
   Ожидаемые цели: правка атрибута/текста в M < 16 мс, поиск < 16 мс, `renderAll` L < 50 мс
   (если `renderAll` используется реже — отдельно отметить фактическое время горячих операций).

## Проверки и смоук

- `bash scripts/qf-build-check.sh`; `bash scripts/agent-check-anchors.sh`; `git diff --check`.
- Desktop: правка `__text` и атрибутов (select/number/text), смена id шага (дубликат id → тост,
  валидная перемена → ссылки `option/@to`), title/file/gate квеста, add/delete/move/dup блока,
  сворачивание/разворачивание, выбор блока, undo/redo, вкладки «Палитра/Инспектор/XML/Проблемы»,
  счётчик проблем, поиск в дереве и на главной, переключение настроек/UI-редактора.
- Mobile: те же правки через тап/шторку/меню вкладок, тач-драг, свайп вкладок; `selbar` не пропадает.
- Экспорт: XML/ZIP до и после правки совпадает по формату (побайтово для неизменённого проекта),
  вкладка XML показывает актуальный текст после правки.

## Документация и завершение

- Обновить `cards/project-storage.md` (новый контракт `commit(fn, opts)`/регионы),
  `cards/step-tree.md` (точечное обновление/DnD), `cards/text-editor.md` (кэш `paintText`,
  поиск `restoreTextFocus`), `cards/ui-core.md` (регионы/валидация/поиск), при mobile-изменениях —
  `cards/mobile-ui.md`.
- `cards/performance.md` — цифры «после»; `HANDOFF.md` — краткая запись; README плана — `[x]`.
- Коммиты по группам (например: `perf: регионы рендера`, `perf: точечное обновление блоков и
  поиска`, `docs(perf): ...`), push в `slop`. Отчёт по формату `AGENTS.md`.
