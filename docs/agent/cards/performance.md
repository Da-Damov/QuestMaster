# Карточка: производительность и базовые метрики

Актуально на 2027-01-01 (ветка `slop`). Назад: [INDEX](../INDEX.md).
План оптимизации: [plans/optimization/README.md](../plans/optimization/README.md).

## Назначение

База «до» для этапов 1–4 плана оптимизации: воспроизводимые замеры горячих путей,
цели и размеры артефактов. Здесь же фиксируются цифры «после» каждого этапа.

## Входной якорь

- `reference/src/shared/39-plugin-shared.js` — `function commit(fn,opts){`
- `reference/src/desktop/60-ui1.js` — `function renderAll(){`
- `reference/src/mobile/60-ui1.js` — `function renderAll(){`

## Методика

- Стенд: `docs/agent/plans/optimization/bench-snippet.js` (без сохранения состояния;
  для `commit` — `save()` no-op, undo/redo/поля восстанавливаются; `syncFolder` — мок
  `window.QF.saveProjectFolder` с восстановлением `localStorage`).
- Окружение: Linux x86_64 (CachyOS, kernel 7.4.0), Chromium 159.0.8154.112,
  `--headless=new --no-sandbox --disable-gpu --window-size=1400,900`, реальные таймеры
  (CDP `Runtime.evaluate` с `awaitPromise`, без `--virtual-time-budget`); 3 прогона,
  медиана; разброс медиан обычно ≤15% (мелкие <0.2 мс шумят).
- Сценарии (0.1 = 1 мс): **S** — встроенный проект (2 квеста, 92 блока); **M** — 50 квестов,
  активный 21 блок; **L** — 200 квестов, активный 105 блоков. `treeSearch` — полный цикл
  «ввёл строку → `renderTree()` → очистил → `renderTree()`» (два рендера дерева).
- Сборки: desktop `bash scripts/prepare-web.sh`, mobile `QF_TARGET=android bash scripts/prepare-web.sh`
  (в mobile нет `renderRight`, рендерится активная вкладка/шторка; mobile-сборка
  замерена в Chromium, не в WebKitGTK — цифры ориентировочные, сравнивать «до/после» одинаково).
- Старт: временная копия `dist/index.html` с меткой `performance.now()` в обёртке `renderAll`
  и `MutationObserver` на появлении карточек `#projGrid/#projList`; первый запуск — свежий
  профиль (сид встроенных проектов), повторный — `location.reload()` в том же профиле.
- `syncFolder`: `syncProjectFolder` в L с мок-функцией вместо записи на диск (число файлов
  и чистое JS-время).

## Базовые метрики «до» (мс, медиана)

Desktop (`dist/index.html`):

| Операция | S | M | L |
|---|---:|---:|---:|
| `renderAll` | 37.4 | 27.4 | 75.1 |
| `renderCanvas` | 21.4 | 5.3 | 22.1 |
| `renderTree` | 1.6 | 9.3 | 37.7 |
| `validate` (без кэша) | 0.1 | 0.3 | 1.0 |
| `snap` | 0.0 | 0.1 | 0.5 |
| `stringifyS` | 0.0 | 0.1 | 0.5 |
| `questXML` | 0.2 | 0.0 | 0.1 |
| `xmlTabHTML` | 0.4 | 0.1 | 0.3 |
| `paintTextLong` | 0.2 | 0.2 | 0.2 |
| `treeSearch` (2×`renderTree`) | 1.9 | 11.1 | 61.8 |
| `renderRightPal` | 9.0 | 8.1 | 9.3 |
| `renderRightXml` | 11.8 | 3.3 | 14.1 |
| `commitAttr` (правка атрибута) | 35.3 | 26.8 | 74.3 |
| `commitText` (правка текста) | 31.3 | 27.3 | 73.1 |
| `inputTafront` (7,5 тыс. симв., маркеры) | 6.3 | 5.6 | 4.8 |
| `dropFrame` (`updateDrop`) | 0.1 | 0.0 | 0.1 |
| `syncFolder` (мок записи) | 1.3 | 2.2 | 8.6 |
| файлов / папок в `syncFolder` | 3 / 5 | 51 / 1 | 201 / 1 |

Mobile (android-сборка):

| Операция | S | M | L |
|---|---:|---:|---:|
| `renderAll` | 11.2 | 4.2 | 12.2 |
| `renderCanvas` | 10.6 | 2.6 | 9.9 |
| `renderTree` | 0.3 | 1.0 | 3.9 |
| `validate` (без кэша) | 0.1 | 0.2 | 0.7 |
| `snap` / `stringifyS` | 0.0 / 0.0 | 0.1 / 0.1 | 0.5 / 0.5 |
| `questXML` / `xmlTabHTML` | 0.3 / 0.6 | 0.0 / 0.1 | 0.1 / 0.3 |
| `paintTextLong` | 0.2 | 0.2 | 0.2 |
| `treeSearch` (2×`renderTree`) | 0.3 | 1.2 | 6.4 |
| `commitAttr` / `commitText` | 11.4 / 10.4 | 3.9 / 3.7 | 12.2 / 12.7 |
| `inputTafront` (7,5 тыс. симв., маркеры) | 5.6 | 4.4 | 4.2 |
| `dropFrame` (`updateTouchDrop`) | 0.1 | 0.0 | 0.1 |
| `syncFolder` / файлы | 1.5 / 3 | 2.0 / 51 | 8.5 / 201 |

Старт до появления карточек (мс, медиана 3 прогонов):

| Цель | Desktop | Mobile |
|---|---:|---:|
| Первый запуск (сид встроенных проектов) | 126.3 | 119.3 |
| Повторный запуск (localStorage) | 42.8 | 37.4 |

Размеры (байт, сборка 2027-01-01):

| Артефакт | Размер |
|---|---:|
| `dist/index.html` (desktop, Tauri) | 372 724 |
| `dist/fonts/JetBrainsMonoNerdFont-Regular.woff2` | 1 046 148 |
| `dist/web-version.html` (self-contained font) | 1 767 568 |
| `dist/web-mobile.html` (self-contained font) | 1 775 518 |
| `src-tauri/target/release/app` (Linux) | 13 125 080 |

## Цели плана и статус базы

| Цель | Baseline | После этапа 1 |
|---|---|---|
| `renderAll` L < 50 мс | 75.1 мс (renderTree 37.7 + renderCanvas 22.1) | 73.0 desktop / 17.5 mobile; полный рендер оставлен только редким операциям (см. ниже) |
| Правка атрибута/текста в M < 16 мс | `commitAttr` 26.8 / `commitText` 27.3 мс | scoped: 0.2 / 0.2 мс (M), 0.4 / 0.5 (L); цель выполнена |
| Ввод в поиск < 16 мс | M 11.1 мс (5.5/нажатие), L 61.8 мс (~31/нажатие) | обработчик input 0.0–0.1 мс (дебаунс 90 мс); отложенный renderTree прежней цены, но не на каждый символ |
| Ввод в `.tafront` (7,5 тыс. симв.) < 4 мс/событие | 4.8–6.3 мс desktop, 4.2–5.6 mobile | не менялось (этап 3) |
| Кадр DnD < 8 мс | 0.0–0.1 мс на вызов `updateDrop` | выполнено (замер только логики) |
| Старт повторный < 500 мс, первый < 1000 мс | 42.8 / 126.3 мс | выполнено |
| Вес: шрифт ≤ 300 КБ, бинарник −30% | шрифт 1 046 КБ, бинарник 13.1 МБ | этап 4 |

## Этап 1: точечные перерисовки — «после» (2027-01-01)

Стенд расширен метриками `commitAttrScoped/commitTextScoped` (commit с `{block}` —
те же opts, что у горячих change-обработчиков), `treeSearchEvent` (один input в
`#treeQ`), `refreshBlock`. Медиана 3 прогонов после правок (desktop / mobile, мс):

| Метрика | S d/m | M d/m | L d/m |
|---|---|---|---|
| `commitAttrScoped` | 0.2 / 0.2 | 0.2 / 0.3 | 0.4 / 0.5 |
| `commitTextScoped` | 0.2 / 0.1 | 0.2 / 0.2 | 0.5 / 0.4 |
| `treeSearchEvent` (1 input) | 0.1 / 0.1 | 0.0 / 0.0 | 0.0 / 0.0 |
| `refreshBlock` | 0.1 / 0.1 | 0.1 / 0.1 | 0.1 / 0.1 |

Новые метрики на старом коде (opts игнорировались, commit делал полный render):
M `commitAttrScoped` 24.6/4.5, `commitTextScoped` 25.2/3.4; L 67.2/12.8 и 68.2/16.0;
`treeSearchEvent` M 2.1/0.4, L 23.9/2.0. Bare `commitAttr/commitText` не изменились:
commit без opts — полный рендер для редких структурных операций; `renderAll` L
~73.0 desktop / 17.5 mobile (шум базы), но с правок атрибутов/текста и поиска снят.

Механика: `commit(fn,opts)` → target `renderCommitRegions(o)`; `{block}` →
`refreshBlock` (замена `.blk[data-uid]`, фолбэк `renderCanvas`), `{head}` →
`refreshCanvasHead`, `{treeRow}` → `refreshTreeQuestRow`, `{right}`/`{sheet}` →
инспектор, `{canvas}` — смена id шага/title. `qfScheduleIdle` (140 мс) обновляет
бейдж и открытую вкладку XML/Проблем; `hq/tq` — дебаунс 90 мс, очистка сразу.
`paintText` не мемоизировался (0.2 мс на длинную строку, выигрыш не подтверждён).

## Наблюдения для этапов 2–4

- `snap`/`stringifyS` ≤0.5 мс даже в L; основной стоимостью был DOM-рендер, что
  подтвердил этап 1 (scoped-правка ≤0.5 мс).
- `syncProjectFolder` в L формирует 201 файл (8–9 мс без диска; реальная запись
  всех файлов в папку дороже) — цель этапа 2 «запись только изменённого».
- `inputTafront` на 7,5 тыс. символов — 4–8 мс на input (этап 3); разбор:
  `applyVisibleEdit` ~1.8 мс, `paintText` ~0.2, `innerHTML` ~0.4, остальное —
  чтение `scrollTop`/layout.
- Шрифт (1 МБ woff2) и base64 в web-артефактах — главный вес web; release-бинарник
  13.1 МБ без `[profile.release]` (этап 4).

## Связи

- План и статусы: [plans/optimization/README.md](../plans/optimization/README.md); горячие пути: [project-storage.md](project-storage.md), [ui-core.md](ui-core.md), [text-editor.md](text-editor.md), [build-pipeline.md](build-pipeline.md).
