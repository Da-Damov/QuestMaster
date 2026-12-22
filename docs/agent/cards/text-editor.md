# Карточка: редактор текста и цветовые маркеры

Актуально на момент коммита `0e4e5e0`. Назад: [INDEX](../INDEX.md).

## Назначение

Редактирование текстовых полей (`title` квеста и текстовых блоков `intro`,
`desc`, `finish`, `label`, `notify`, ...) с живым превью цвета, скрытием
служебных маркеров `[RRGGBB]`/`[-]` и HEX-палитрой.

## Входной якорь

- `reference/src/desktop/30-registry-data-state.js` — `function paintText(s){`

## Быстрый вход

```bash
grep -n 'function paintText\|const stripMarkers\|function textTokens\|function wrapVisibleColor\|ui\.syms\|toggle-syms\|ins-color\|ins-nl' reference/src/desktop/30-registry-data-state.js reference/src/desktop/60-ui.js
sed -n '476,515p' reference/src/desktop/30-registry-data-state.js
sed -n '1085,1116p' reference/src/desktop/30-registry-data-state.js
sed -n '1305,1337p' reference/src/desktop/30-registry-data-state.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| desktop | `paintText`, `stripMarkers` | 476–483 |
| desktop | `textTokens`, `tokensRaw`, `stackAt`, `stackDiff`, `insertTokenIdx`, `replaceVisible`, `applyVisibleEdit` | 484–500 |
| desktop | `visibleUnits`, `serializeUnits`, `wrapVisibleColor` | 501–515 |
| desktop | поля текста/палитра цвета в инспекторе | 1059–1091, 1110–1116 |
| desktop | click: `toggle-syms`, `ins-color`, `ins-nl` | 1305, 1330–1337 |
| desktop | input/scroll/focus-восстановление | 1391–1402, 527–537 |
| mobile | `paintText`, `stripMarkers` | 737–744 |
| mobile | `textTokens` … `wrapVisibleColor` | 745–775 |
| mobile | поля текста в инспекторе, `toggle-syms` | 1344–1379, 1572 |
| mobile | click: `ins-color`, `ins-nl`; input | 1604–1611, 1665–1673 |

## Инварианты

- В модели хранится **raw-текст с маркерами**; экспорт (`nodeXML`) пишет его
  как есть (экранируя XML). Нельзя сохранять только видимый текст.
- По умолчанию `ui.syms === false` (инициализация `ui`): `[RRGGBB]` и `[-]`
  не отображаются и не занимают место; цвет применяется к тексту в
  `paintText` и в превью `.taback`.
- `stripMarkers(raw)` убирает цветовые маркеры (и служебный токен `\\n`
  превращает в перенос), `paintText(raw)` строит HTML с цветами и при
  `ui.syms` показывает маркеры как `.tsym`.
- При `ui.syms === false` textarea содержит видимый текст; ввод обрабатывается
  `applyVisibleEdit(raw, stripMarkers(raw), textarea.value)` и переносит
  правку в raw, сохраняя маркеры. При `ui.syms === true` textarea содержит
  raw-текст, и `dataset.raw = value` обновляется напрямую.
- Вставка цвета (`ins-color`): при скрытых маркерах — `wrapVisibleColor(raw,
  s, e, hex)` (выделение окрашивается; без выделения вставляется слово
  «текст» с цветом); при видимых — вставка `[HEX]…[-]` по позициям textarea.
  Вставка переноса (`ins-nl`) — `replaceVisible` / raw-вставка.
- HEX-палитра (`cpickerHTML`, `setPick`, `refreshPicker`, `cpMove`): `ui.pick`
  и `ui.hsv`; ввод HEX в `data-cphex` валидируется (`#RRGGBB`), неверный
  возвращает прежний цвет и тост «Нужен HEX вида #FFAA00». Пресеты —
  `PRESET_HEX`; клик `cp-pre` выбирает цвет.
- Правки идут через `commit`; для `title` вызывается `renameQuestRefs`, чтобы
  обновить ссылки `<complete>/<start>` на переименованный квест.
- `captureTextFocus`/`restoreTextFocus` + `lastTa` сохраняют фокус, выделение
  и прокрутку textarea при перерисовке (`renderRight`/`renderAll`).
- Не менять геометрию/переменные CSS при правках UI (см. `AGENTS.md`, п. 9).

## Входы, выходы, структуры

- Вход: raw-строка `n.text` / `q.title`, `ui.syms`, `ui.pick`, события
  `click`/`input`/`change`/`scroll`/`focusin`.
- Выход: обновлённый raw-текст в `n.text` или `q.title`; DOM-превью
  `.taback` через `paintText`; textarea `.tafront` с `data-tafront`,
  `data-raw`.
- Токены: `textTokens` → `{tokens, visLen, vis}`; маркеры цвета
  нормализуются в верхний регистр; `stackAt`/`stackDiff`/`visibleUnits`
  работают со стеком вложенных цветов.

## Связи

- Инспектор/поля/кнопки: [block-editor.md](block-editor.md).
- Экспорт raw-текста: [xml-export.md](xml-export.md).
- CSS-тема и делегация: [ui-core.md](ui-core.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Вид/разбор маркеров | `paintText`, `stripMarkers`, `textTokens` |
| Вставка цвета/переноса | `ins-color`, `ins-nl`, `wrapVisibleColor` |
| Скрытие/показ служебных символов | `ui.syms`, `toggle-syms`, `paintText` |
| Палитра/HEX-ввод | `cpickerHTML`, `setPick`, `refreshPicker`, `cpMove` |
| Потеря фокуса при перерисовке | `captureTextFocus`, `restoreTextFocus` |

## Отличия desktop / mobile

- Функции работы с текстом идентичны, mobile-строки сдвинуты на ~260.
- Desktop перерисовывает правую панель (`renderRight`), mobile — шторку
  (`#sheetBody` в `renderAll`); оба сохраняют фокус через `captureTextFocus`.
- В mobile нет hover; палитра цвета и кнопки вставляются тапом из шторки; поле
  ввода использует `font-size:15px` и `inputmode="decimal"` у числовых полей.
- В mobile `ins-color`/`ins-nl` также доступны в шторке свойств; после
  перерисовки шторка остаётся открытой.

## Локальный смоук-чек

```bash
grep -n 'ui\.syms\|ins-color\|ins-nl\|toggle-syms' reference/src/desktop/30-registry-data-state.js reference/src/desktop/60-ui.js | head -20
# в браузере:
# 1) ввести текст, выделить слово, выбрать цвет в палитре, нажать «Вставить [цвет]…[-]»;
# 2) превью окрашено, маркеры скрыты, курсор/выделение не потеряны;
# 3) включить «Служебные символы» — видны [RRGGBB]/[-], текст редактируется как raw;
# 4) выключить — маркеры снова скрыты, экспорт XML сохраняет маркеры.
```
