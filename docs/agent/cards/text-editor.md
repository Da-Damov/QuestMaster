# Карточка: редактор текста и цветовые маркеры

Актуально на 2027-01-01 (ветка `slop`, этап 1 оптимизации). Назад: [INDEX](../INDEX.md).

## Назначение

Редактирование текстовых полей (`title` квеста и текстовых блоков `intro`,
`desc`, `finish`, `label`, `notify`, ...) с живым превью цвета, скрытием
служебных маркеров `[RRGGBB]`/`[-]` и HEX-палитрой.

## Входной якорь

- `reference/src/shared/28-text-model-utils.js` — `function paintText(s){`

## Быстрый вход

```bash
grep -n 'function paintText\|const stripMarkers\|function textTokens\|function wrapVisibleColor' reference/src/shared/28-text-model-utils.js
grep -n 'captureTextFocus\|restoreTextFocus\|lastTa' reference/src/shared/31-registry-runtime.js
grep -n 'ui.syms' reference/src/desktop/32-editor-state.js reference/src/mobile/32-editor-state.js
grep -n 'toggle-syms\|ins-color\|ins-nl' reference/src/desktop/60-ui.js reference/src/desktop/60-ui4.js | head -20
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/shared/28-text-model-utils.js` | `paintText`/`stripMarkers`/`textTokens`/`wrapVisibleColor`, `esc/escA`, `clone` |
| `reference/src/shared/31-registry-runtime.js` | `captureTextFocus`/`restoreTextFocus`, `lastTa`, focusin-слушатель |
| `reference/src/desktop/32-editor-state.js` / `reference/src/mobile/32-editor-state.js` | `ui.syms` (и прочие UI-флаги) |
| `reference/src/desktop/60-ui.js` / `reference/src/mobile/60-ui.js` | поля текста/палитра в инспекторе |
| `reference/src/desktop/60-ui4.js` / `reference/src/mobile/60-ui4.js` | `toggle-syms`/`ins-color`/`ins-nl`, input/change handlers |

## Инварианты

- В модели хранится **raw-текст с маркерами**; экспорт (`nodeXML`) пишет его
  как есть (экранируя XML). Нельзя сохранять только видимый текст.
- По умолчанию `ui.syms === false`: `[RRGGBB]` и `[-]` не отображаются и не
  занимают место; цвет применяется к тексту в `paintText` и в превью `.taback`.
- `stripMarkers(raw)` убирает цветовые маркеры (и служебный токен `\\n`
  превращает в перенос), `paintText(raw)` строит HTML с цветами и при
  `ui.syms` показывает маркеры как `.tsym`.
- При `ui.syms === false` textarea содержит видимый текст; ввод обрабатывается
  `applyVisibleEdit(raw, stripMarkers(raw), textarea.value)` и переносит
  правку в raw, сохраняя маркеры. При `ui.syms === true` textarea содержит
  raw-текст, и `dataset.raw = value` обновляется напрямую.
- Вставка цвета (`ins-color`): при скрытых маркерах — `wrapVisibleColor(raw,
  s, e, hex)`; при видимых — вставка `[HEX]…[-]` по позициям textarea.
  Вставка переноса (`ins-nl`) — `replaceVisible` / raw-вставка.
- HEX-палитра (`cpickerHTML`, `setPick`, `refreshPicker`, `cpMove`): `ui.pick`
  и `ui.hsv`; ввод HEX в `data-cphex` валидируется (`#RRGGBB`). Пресеты —
  `PRESET_HEX` (в `shared/31-registry-runtime.js`).
- Правки идут через `commit`; для `title` вызывается `renameQuestRefs`.
- `captureTextFocus`/`restoreTextFocus` + `lastTa` сохраняют фокус, выделение
  и прокрутку textarea при перерисовке (`renderRight`/`renderAll`/`renderSheet`).
  `restoreTextFocus` ищет поле через `qfTafrontEl(key)` — атрибутный селектор
  `.tafront[data-tafront=…]` с экранированием, без перебора всех `.tafront`.
- После обычного `change` текста/атрибута инспектор не пересобирается (commit с
  `{block}`), поэтому фокус в поле не сбрасывается; полная перерисовка правой
  панели/шторки нужна только для `__text` через тулбар (`ins-color`/`ins-nl`),
  смены `mode`/`atlas` и т.п. (`{right}`/`{sheet}`).
- Не менять геометрию/переменные CSS при правках UI (см. `AGENTS.md`, п. 9).

## Входы, выходы, структуры

- Вход: raw-строка `n.text` / `q.title`, `ui.syms`, `ui.pick`, события
  `click`/`input`/`change`/`scroll`/`focusin`.
- Выход: обновлённый raw-текст в `n.text` или `q.title`; DOM-превью
  `.taback` через `paintText`; textarea `.tafront` с `data-tafront`, `data-raw`.
- Токены: `textTokens` → `{tokens, visLen, vis}`; маркеры цвета нормализуются
  в верхний регистр; `stackAt`/`stackDiff`/`visibleUnits` работают со стеком вложенных цветов.

## Связи

- Инспектор/поля/кнопки: [block-editor.md](block-editor.md).
- Экспорт raw-текста: [xml-export.md](xml-export.md).
- CSS-тема и делегация: [ui-core.md](ui-core.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Вид/разбор маркеров | `paintText`, `stripMarkers`, `textTokens` (`shared/28-text-model-utils.js`) |
| Вставка цвета/переноса | `ins-color`, `ins-nl`, `wrapVisibleColor` (`60-ui.js` + shared utils) |
| Скрытие/показ служебных символов | `ui.syms` (`32-editor-state.js`), `toggle-syms` (`60-ui.js`), `paintText` |
| Палитра/HEX-ввод | `cpickerHTML`, `setPick`, `refreshPicker`, `cpMove` (`60-ui.js`); `PRESET_HEX` (`shared/31-registry-runtime.js`) |
| Потеря фокуса при перерисовке | `captureTextFocus`, `restoreTextFocus` (`shared/31-registry-runtime.js`) |

## Отличия desktop / mobile

- Desktop перерисовывает правую панель (`renderRight`), mobile — шторку
  (`#sheetBody` в `renderAll`); оба сохраняют фокус через `captureTextFocus`.
- В mobile нет hover; палитра цвета и кнопки вставляются тапом из шторки.
- В mobile `ins-color`/`ins-nl` доступны в шторке свойств; после перерисовки шторка остаётся открытой.

## Локальный смоук-чек

```bash
grep -n 'ui.syms' reference/src/desktop/32-editor-state.js
grep -n 'ins-color\|ins-nl\|toggle-syms' reference/src/desktop/60-ui4.js | head -10
# в браузере: вставить цвет, скрыть/показать служебные символы, проверить фокус и экспорт XML.
```

## Производительность (этап 3)
- `applyVisibleEdit`: fast-path без маркеров (`raw===oldVis`) — слайс строки вместо токенизации.
- Подсветка `.tafront`: `qfScheduleTaPaint/qfFlushTaPaint` (shared `28-text-model-utils.js`) коалесцят `back.innerHTML=paintText(...)` через rAF; raw/каретка синхронны, flush на `focusout`.
