# Карточка: UI-ядро, делегация и модалки

Актуально на 2026-12-26 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Общая оболочка интерфейса: тема/`color-scheme`, CSS-переменные и геометрия
блоков, единственный обработчик кликов по `data-act`, модалки/промпты/тосты,
главный экран проектов, общий `renderAll`, клавиатурные шорткаты desktop,
внешний вид нативных контролов.

## Входной якорь

- `reference/src/desktop/60-ui.js` — `document.addEventListener("click",e=>{`

## Быстрый вход

```bash
grep -n 'document.addEventListener("click"\|function openModal\|function toast\|function renderAll\|color-scheme\|\.btn{\|clip-path' reference/src/desktop/60-ui.js reference/src/desktop/10-styles.css
sed -n '7,42p' reference/src/desktop/60-ui.js
sed -n '1278,1369p' reference/src/desktop/60-ui.js
sed -n '1171,1204p' reference/src/desktop/60-ui.js
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| desktop | `<style>` (переменные, тема, `.btn`, clip-path) | 7–302 (root 8–19, `.btn` 37, clip-path 150/158) |
| mobile | `<style>` (root 8–19, `.btn` 37, `.tree-foot .btn` 96, clip-path 138/146) | 7–291 |
| desktop | разметка `#modalRoot` / `#toasts` | 369–370 |
| desktop | click-делегация `data-act` | 1278–1369 |
| desktop | change / input / scroll / keydown / pointer | 1370–1429 |
| desktop | выбор/рамка/drop-слушатели | 1431–1595 |
| desktop | `renderHome`, `renderAll` | 1135–1170 |
| desktop | `openModal`…`openQuestRename`, `toast`, `GUIDE` | 1171–1204 |
| mobile | click / change / input / scroll / keydown / pointer | 1546–1697 |
| mobile | `renderHome` / `renderAll` | 1394–1419 / 1420–1441 |
| mobile | `closeSheet`/`goTab`, `openModal` … `openQuestRename`, `toast` | 1442–1477 |
| mobile | canvas-click / touch-слушатели | 1699–1802 |

## Инварианты

- **Новые кнопки/пункты меню/контролы** подключать только через
  `data-act="имя"` + `case "имя":` в единственном `document`-обработчике
  `click`; инлайн `onclick` не использовать. Делегация ищет
  `e.target.closest("[data-act]")` и читает `el.dataset`.
- `renderAll`: сбрасывает `_valCache`/`_aqHas`, выставляет
  `document.documentElement.dataset.theme = S.theme`, прячет/показывает
  `#home`/`#app`, обновляет бейджи валидатора, datalist `dl-quest` и вызывает
  рендер текущего представления (desktop — `renderTree/renderCanvas/renderRight`;
  mobile — активную вкладку `ui.mtab` и при необходимости шторку).
- Тема: `S.theme` (`dark` по умолчанию в `seed`, переключается `theme`).
  В `:root` `color-scheme: dark`, в `[data-theme="light"]` —
  `color-scheme: light`; для `select/option/optgroup` заданы явные цвета.
  Нативные `<select>`/`<option>` следуют теме через `color-scheme`.
- `.btn` не растягивается (`flex:none`); `.tree-foot .btn` —
  `flex:0 1 auto`, компактные кнопки «＋» в футере дерева не получают `flex:1`
  (в mobile также `.tree-foot .btn{flex:0 1 auto}`).
- CSS-переменные и clip-path-геометрия блоков не меняются без прямого
  требования (`AGENTS.md`, п. 9). Для старых WebView мост добавляет
  compat-стили при отсутствии `color-mix`/`clip-path calc`
  (`web/bridge.js:34–61`).
- Никаких внешних ресурсов/CDN/`fetch`; один инлайновый `<script>`;
  `bridge.js` внедряется сборкой перед `</body>`.
- `openModal(html, wide)`: scrim с `data-act="modal-close"`, `.dialog`,
  кнопка `✕`; фокус на `#modalInput`; в mobile `openModal` дополнительно
  закрывает шторку (`closeSheet`). `closeModal` очищает `confirmFn`,
  `promptFn`, `renameQ`.
- Поясняющие блоки/подсказки в интерфейсе убраны (палитра без `.ctxhint`/`.legend`/tooltip,
  инспектор без `.insp-desc`/`.fhint`, модалки без вводных абзацев и `.regnote`-пояснений);
  `.fhint`/`.regnote` остаются только для коротких состояний и служебных данных.
  Новые поясняющие тексты не добавлять.
- `openPrompt`/`openConfirm` сохраняют колбэк в `promptFn`/`confirmFn`;
  клики `prompt-ok`/`confirm-ok`/`modal-close` вызывают его.
  `openQuestRename` заполняет `#ri-title`/`#ri-file`, действия — `qrename-ok`.
- `toast(msg, act?, fn?)`: длительность 4200 мс, не более 3 одновременно;
  кнопка действия имеет `data-act="toast-act"`, `data-t="<id>"`, колбэк в
  `el._fn`.
- Desktop-шорткаты (`keydown`): Esc (закрыть модалку/снять выделение),
  Ctrl/Cmd+Z, Shift+Z/Ctrl+Y, Ctrl/Cmd+S (сохранить локально), Delete
  (удалить выбранные блоки), Enter в промптах/полях. Easter egg `iddqd`
  открывает реестр. В mobile шорткатов редактирования нет — только Esc/Enter
  и `iddqd`.

## Входы, выходы, структуры

- Вход: события DOM (`click`, `change`, `input`, `scroll`, `keydown`,
  `pointer*`, `touch*`, `drag*`), `ui`, `S`, `view`, `sel`/`selIds`.
- Выход: мутации через `commit`, обновление DOM/классов, модалки/тосты,
  переключение вкладок (`ui.rtab` desktop / `ui.mtab` mobile).
- `theme`: переключает `S.theme`, вызывает `save()` и `renderAll()`.
- Home: `renderHome()` рисует карточки проектов (`proj-open`, `proj-new`,
  `proj-new-choice`, `proj-import`, `proj-rename`, `proj-dup`, `proj-del`).

## Связи

- Модалки/шторка mobile: [mobile-ui.md](mobile-ui.md).
- Инспектор/поля: [block-editor.md](block-editor.md).
- Проекты/сохранение/undo: [project-storage.md](project-storage.md).
- Настройки UI/visual editor runtime: `reference/src/shared/45-ui-settings.js`.
- Мост и compat-стили: [tauri-bridge.md](tauri-bridge.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Новая кнопка/пункт меню | `data-act` в разметке/шаблоне + `case` в click-обработчике обоих HTML |
| Новая тема/цвет | CSS-переменные `:root`/`[data-theme="light"]`, правило `theme` |
| Модальное окно/подтверждение | `openModal`/`openPrompt`/`openConfirm` + соответствующие `data-act` |
| Плагины (UI) | `data-act="plugins"/plugin-*` + `openPlugins()`/`pluginsHTML()` (см. [plugins.md](plugins.md)) |
| Тосты/действие в тосте | `toast`, `toast-act` |
| Шорткаты desktop | `keydown`-обработчик desktop |
| Внешний вид нативных select | `color-scheme`, правила `select option` (не ломать тему) |
| Визуальный редактор интерфейса (desktop) | `#uiEdPage`/`#splitL/#splitR` в `reference/src/desktop/20-body.html`; `openUiEditor/closeUiEditor/syncUiEditorControls/applyUiEditorState` и `data-act="uied-*"` в `reference/src/desktop/60-ui.js`; runtime vars/keys в `reference/src/shared/45-ui-settings.js`; стили `.uiEd*` и `--ui-*` в `reference/src/desktop/10-styles.css` |
| Визуальный редактор (mobile, безопасный поднабор) | модалка `openUiEditorMobile()` в `reference/src/mobile/40-plugins.js`, обработчики `uied-*` в `reference/src/mobile/60-ui.js` (без ширин панелей/сплитов) |

## Отличия desktop / mobile

- Desktop: три панели, вкладки правой панели (`rtab`), клавиатурные шорткаты,
  hover-подсветка, рамка выделения, модалки поверх всего.
- Mobile: `#mnav` с `mtab`, `#selbar`, шторка `#sheet`; вместо клавиатуры —
  тапы/долгое удержание; модалки и шторка взаимоисключаются; `openModal`
  закрывает шторку.
- Тексты/структура делегации одинаковы, но набор действий различается:
  desktop-only `rtab`, `sel-clear`, `sel-del`, `sel-dup`; mobile-only `mtab`,
  `sheet-open`, `sheet-close`, `blk-move`, `blk-move-pick`.
- В обоих файлах `case"add-step"` есть, но `data-act="add-step"` в разметке не
  найден.

## Локальный смоук-чек

```bash
grep -n 'data-act="theme"\|color-scheme\|\.btn{' reference/src/desktop/60-ui.js reference/src/desktop/10-styles.css | head -20
# в браузере:
# 1) переключить тему: меняются data-theme и color-scheme, select/option в теме;
# 2) открыть/закрыть модалку, промпт, подтверждение, тост с «Отменить»;
# 3) в консоли нет ошибок; все data-act имеют case (см. RECON);
# 4) кнопки в tree-foot не растягиваются на всю ширину.
```
