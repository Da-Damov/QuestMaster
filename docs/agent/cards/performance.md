# Карточка: производительность и базовые метрики

Актуально на 2027-01-01 (ветка `slop`). Назад: [INDEX](../INDEX.md).
План оптимизации: [plans/optimization/README.md](../plans/optimization/README.md).

## Назначение

База «до»/«после» для этапов 1–4 плана оптимизации: горячие пути, размеры артефактов, цели.

## Входной якорь

- `reference/src/shared/39-plugin-shared.js` — `function commit(fn,opts){`
- `reference/src/desktop/60-ui1.js` — `function renderAll(){`

## Методика

- Стенд: `docs/agent/plans/optimization/bench-snippet.js` (`commit` с `save()` no-op, `syncFolder` — мок `window.QF.saveProjectFolder`).
- Окружение: Linux x86_64, Chromium 159 headless (`--no-sandbox --disable-gpu`), 3 прогона, медиана.
- Сценарии: **S** — встроенный (2 квеста, 92 блока); **M** — 50 квестов, активный 21 блок; **L** — 200 квестов, активный 105 блоков.
- Старт: временная копия `dist/index.html` с `performance.now()` вокруг `renderAll` + `MutationObserver`; первый запуск — свежий профиль, повторный — `reload()`.

## Базовые метрики «до» (мс, медиана)

Desktop:

| Операция | S | M | L |
|---|---:|---:|---:|
| `renderAll` | 37.4 | 27.4 | 75.1 |
| `renderCanvas` | 21.4 | 5.3 | 22.1 |
| `renderTree` | 1.6 | 9.3 | 37.7 |
| `validate` (без кэша) | 0.1 | 0.3 | 1.0 |
| `snap` / `stringifyS` | 0.0 / 0.0 | 0.1 / 0.1 | 0.5 / 0.5 |
| `questXML` / `xmlTabHTML` | 0.2 / 0.4 | 0.0 / 0.1 | 0.1 / 0.3 |
| `paintTextLong` | 0.2 | 0.2 | 0.2 |
| `treeSearch` (2×`renderTree`) | 1.9 | 11.1 | 61.8 |
| `renderRightPal` / `renderRightXml` | 9.0 / 11.8 | 8.1 / 3.3 | 9.3 / 14.1 |
| `commitAttr` / `commitText` | 35.3 / 31.3 | 26.8 / 27.3 | 74.3 / 73.1 |
| `inputTafront` (7,5 тыс. симв.) | 6.3 | 5.6 | 4.8 |
| `dropFrame` (`updateDrop`) | 0.1 | 0.0 | 0.1 |
| `syncFolder` (мок) / файлы | 1.3 / 3 | 2.2 / 51 | 8.6 / 201 |

Mobile (android-сборка, Chromium-эмуляция): `renderAll` 11.2/4.2/12.2, `renderTree` 0.3/1.0/3.9, `commitAttr/commitText` 11.4/10.4 / 3.9/3.7 / 12.2/12.7, `inputTafront` 5.6/4.4/4.2, `dropFrame` 0.0–0.1, `syncFolder` 1.5/2.0/8.5 мс (3/51/201 файлов).

Старт (мс, медиана): первый запуск 126.3 desktop / 119.3 mobile; повторный 42.8 / 37.4.

## Размеры (байт)

| Артефакт | До (этап 0) | После этапа 4 |
|---|---:|---:|
| `dist/index.html` (desktop, Tauri) | 372 724 | 385 825 |
| Шрифты в `dist/fonts/` (woff2) | 1 046 148 (1 файл) | 604 528 (2 файла: base 81 836 + icons 522 692) |
| `dist/web-version.html` | 1 767 568 | 1 191 842 |
| `dist/web-mobile.html` | 1 775 518 | 1 198 487 |
| `src-tauri/target/release/app` (Linux) | 13 125 080 | 7 208 264 (−45%, пересборка 2027-01-02 с `[profile.release]`) |

`reference/fonts/JetBrainsMonoNerdFont-Regular.woff2` (1 046 148, официальный Nerd Font, OFL) сохранён как source для `scripts/subset-font.py`; в `dist/fonts/` не копируется.

## Цели и статус

| Цель | Baseline | После этапа 1 | После этапа 3 | После этапа 4 |
|---|---|---|---|---|
| `renderAll` L < 50 мс | 75.1 мс | 73.0 d / 17.5 m; полный рендер только редким операциям | без изменений | без изменений |
| Правка атрибута/текста M < 16 мс | 26.8 / 27.3 | 0.2 / 0.2 (M), 0.4 / 0.5 (L) | 0.2 / 0.1 (M), 0.6 / 0.6 (L) | без изменений |
| Ввод в поиск < 16 мс | M 11.1, L 61.8 | обработчик 0.0–0.1 мс (debounce 90 мс) | без изменений | без изменений |
| Ввод `.tafront` (7,5 тыс.) < 4 мс | 4.8–6.3 d / 4.2–5.6 m | не менялось | 2.0–3.1 d / 0.8–2.7 m | без изменений |
| Кадр DnD < 8 мс | 0.0–0.1 мс (логика) | ок | `dropFrameFull` 0.0–0.1 мс | без изменений |
| Старт повт. < 500, первый < 1000 мс | 42.8 / 126.3 | ок | без изменений | ок (не оптимизировался, уже в цели) |
| Вес: шрифт ≤ 300 КБ, бинарник −30% | 1 046 КБ / 13.1 МБ | этап 4 | этап 4 | шрифт 605 КБ (−42%, цель 300 КБ не достигнута); бинарник 7.21 МБ (−45%, цель достигнута) |

## Этап 1 — точечные перерисовки (2027-01-01)

`commit(fn,opts)` → `renderCommitRegions`; `{block}` точечно, `qfScheduleIdle` (140 мс) для бейджа/XML/Проблем, поиск `hq/tq` debounce 90 мс. Scoped (desktop/mobile, мс, M/L): `commitAttrScoped` 0.2/0.3 / 0.4/0.5, `commitTextScoped` 0.2/0.2 / 0.5/0.4, `treeSearchEvent` 0.0/0.0. На старом коде те же пути были 24.6–68.2 мс.

## Этап 2 — undo/сохранение/папка (2027-01-01)

`save()` debounce 250 мс + idle-запись; `qfFlushSave()` синхронный; ошибка квоты — toast + «Не сохранено». `syncProjectFolder` (мок, L 201 файл): без изменений 0 FS-вызовов/7.6 мс (было 201/8.6), 1 блок = 1 файл `quest.xml`, удаление квеста = `project.json`+stale. Undo: 60 снапов L = 10.31 МБ (CPU 0.5 мс) — типизированный undo не внедрялся.

## Этап 3 — DOM/ввод/DnD (2027-01-01)

`applyVisibleEdit` fast-path без маркеров; подсветка `.tafront` через rAF (`qfScheduleTaPaint/qfFlushTaPaint`), flush на `focusout`. DnD desktop/mobile: кэш rect-ов, rAF-коалесцинг, синхронный flush перед drop/touchend. Итог: `inputTafront` 3.1/2.0/2.2 мс (d) и 2.7/2.2/0.8 (m); `dropFrameFull` 0.0–0.1 мс.

## Этап 4 — вес и запуск (2027-01-01)

Шрифт: `scripts/subset-font.py` (fonttools/brotli, dev-only) режет официальный `JetBrainsMonoNerdFont-Regular.woff2` на `JetBrainsMonoNF-base.woff2` (non-PUA, 1616 glyphs) и `JetBrainsMonoNF-icons.woff2` (BMP PUA U+E000-F8FF, 3714 glyphs); SMP MDI PUA (U+F0001-U+F1AF0, 6896 glyphs) отброшен (не используется в source/data). Оба `@font-face` с `unicode-range` в `desktop|mobile/10-styles.css`; `prepare-web.sh` копирует только подключаемые шрифты и встраивает data URI для всех `./fonts/*.woff2` URL в именованные web-артефакты. Вес: 604 528 Б (−42%) вместо 1 046 148 Б; web self-contained −575/−577 КБ. Цель ≤300 КБ не достигнута: полный BMP PUA нужен для совместимости Nerd-глифов (Codicons/FA/Devicons/Octicons/Powerline/Seti/Weather и др.); агрессивный сабсет (только 18 используемых PUA) давал 84 КБ, но ломал произвольные PUA в тексте/плагинах.

Cargo release: в `src-tauri/Cargo.toml` добавлен `[profile.release]` (`opt-level="s"`, `lto="thin"`, `codegen-units=1`, `strip=true`, `panic="abort"`). Release пересобран после установки `webkit2gtk-4.1`: `app` 13 125 080 → 7 208 264 Б (−45.1%). `tauri-plugin-log` оставлен в deps (init уже только под `debug_assertions`; условная компиляция потребует feature-gating без измеримого эффекта здесь).

Старт: этап 0 уже в цели (повторный 42.8/37.4 мс, первый 126.3/119.3 мс; первый `renderAll` 17.7–23.8 мс). Профилированного регресса нет; `qfYamlParse`/datalists/шрифты не оптимизировались (не усложняли).

## Наблюдения

- PUA-иконки есть на первом экране (хедер/табы), поэтому icons-шрифт всё равно запрашивается при старте; выигрыш unicode-range — в корректном разбиении и меньшем суммарном весе, не в отложенной загрузке.
- Для web-артефактов base64 overhead сохраняется; основной выигрыш дал сабсет (−442 КБ raw).
- Бинарник Tauri пересобран локально (2027-01-02, webkit2gtk-4.1 2.54.6): 13 125 080 → 7 208 264 Б (−45%). Сравнение не идеально контролируемое (другая дата/окружение), но основной эффект даёт `[profile.release]`.

## Связи

- План: [plans/optimization/README.md](../plans/optimization/README.md); горячие пути: [project-storage.md](project-storage.md), [ui-core.md](ui-core.md), [text-editor.md](text-editor.md), [step-tree.md](step-tree.md), [mobile-ui.md](mobile-ui.md), [build-pipeline.md](build-pipeline.md).
