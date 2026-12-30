# Карточка: UI-ядро, делегация и модалки

Актуально на 2026-12-30 (ветка `slop`). Назад: [INDEX](../INDEX.md).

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
| desktop | `<style>` (переменные, тема, `.btn`, clip-path, `.tnode .caret[data-act="fold"]` 20px) | 1–330 (root 4–19, `.btn` 34, clip-path 156/164) |
| mobile | `<style>` (root 4–19, `.btn` 34, `.tree-foot .btn` 103, clip-path 149/157, caret 22px) | 1–332 |
| desktop | разметка `#modalRoot` / `#toasts` | 111–112 (`20-body.html`) |
| desktop | click-делегация `data-act` | 927–1133 |
| desktop | change / input / scroll / keydown / pointer | 1134–1266 |
| desktop | выбор/рамка/drop-слушатели | 1293–1470 |
| desktop | `renderHome`, `renderAll` | 163–187 / 188–210 |
| desktop | `trashKey`/`trashPurge`/`afterProjectRemoved`, `openModal`/`pushModal`…`closeModal`, `openTrash`, `openPrompt`, `openQuestRename` | 211–305 / 302–353 |
| mobile | click / change / input / scroll / keydown / pointer | 834–1163 |
| mobile | `renderHome` / `renderAll` | 184–209 / 210–236 |
| mobile | `closeSheet`/`goTab`, `openModal`/`pushModal`…`openTrash`, `toast` | 237–389 |
| mobile | Android Back `handleAndroidBack` | 1379–1386 |
| mobile | canvas-click / touch-слушатели | 1184–1378 |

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
- `openModal(html, wide)`: scrim `modal-close`, `.dialog`, `✕`; фокус на `#modalInput`; в mobile дополнительно `closeSheet`. `closeModal` очищает `confirmFn`, `promptFn`, `renameQ`, `_snipPending`, стек слоёв и `modalGuard`.
- Слои модалок: `pushModal(html, wide, opts)` добавляет `.modal-layer`, `openLayerConfirm(title, text, ok, onConfirm, onCancel)` — подтверждение поверх текущей модалки; `layer-cancel`/`layer-ok` → `cancelModalLayer`/`confirmModalLayer` (снимают только верхний слой). Отмена не закрывает базовую модалку (корзина остаётся открытой). Esc и Android Back (`handleAndroidBack`) закрывают верхний слой, затем `requestModalClose`.
- `requestModalClose()`: при `modalGuard.dirty()` показывает подтверждение «Выйти без сохранения?»; отмена возвращает фокус на `guard.focusSel` и оставляет ввод открытым. Guard: `#psName` в настройках проекта (`confirmRenameProject`), промпты переименования проекта/папки (`confirmRenameProject`/`confirmRenameFolder`), `openQuestRename` (`confirmRenameQuest`). X/фон/Отмена/Esc/Android Back идут через этот путь.
- «Сбросить вид» (`uied-reset`, `settings-reset-view`) вызывает `confirmResetView`: при `S.confirmResetView!==false` спрашивает через `openLayerConfirm`, иначе сбрасывает сразу.
- Диалог выбора настроек «Программы/Проекта» (`openEditorSettingsChoice`) центрирован (desktop `justify-content:center`, mobile ещё `padding-left:30px`). Caret папок (`data-act="fold"`) увеличен: 20px desktop, 22px mobile.
- Поясняющие блоки/подсказки в интерфейсе убраны (палитра без `.ctxhint`/`.legend`/tooltip,
  инспектор без `.insp-desc`/`.fhint`, модалки без вводных абзацев и `.regnote`-пояснений);
  `.fhint`/`.regnote` остаются только для коротких состояний и служебных данных.
  Новые поясняющие тексты не добавлять.
- `openPrompt`/`openConfirm` сохраняют колбэк в `promptFn`/`confirmFn`; клики `prompt-ok`/`confirm-ok`/`modal-close` вызывают его. `openPrompt` принимает `guard` (`{setting,text}`) — при изменённом поле и включённой настройке выход спрашивает подтверждение.
  `openQuestRename` заполняет `#ri-title`/`#ri-file`, действия — `qrename-ok`; при изменении полей и `confirmRenameQuest` действует `modalGuard`.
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
| Плагины (UI) | `data-act="plugins"/plugin-*` + `openPlugins()`/`pluginsHTML()` в `shared/39-plugin-shared.js` (см. [plugins.md](plugins.md)) |
| Тосты/действие в тосте | `toast`, `toast-act` |
| Шорткаты desktop | `keydown`-обработчик desktop |
| Внешний вид нативных select | `color-scheme`, правила `select option` (не ломать тему) |
| Визуальный редактор интерфейса (desktop) | `#uiEdPage`/`#splitL/#splitR` в `reference/src/desktop/20-body.html`; `openUiEditor/closeUiEditor/syncUiEditorControls/applyUiEditorState` и `data-act="uied-*"` в `reference/src/desktop/60-ui.js`; runtime vars/keys в `reference/src/shared/45-ui-settings.js`; стили `.uiEd*` и `--ui-*` в `reference/src/desktop/10-styles.css` |
| Визуальный редактор (mobile, безопасный поднабор) | модалка `openUiEditorMobile()` в `reference/src/mobile/40-plugins.js`, обработчики `uied-*` в `reference/src/mobile/60-ui.js` (без ширин панелей/сплитов); свайпы/анимация (`uied-swipe-*`, `S.swipe*`) |
| Настройки проекта/программы (модалки) | `openProjectSettings/openSettings/openNewProjectModal` в `shared/39-plugin-shared.js`; `openEditorSettingsChoice/resetAllSettings/normalizeSettings` в `desktop|mobile/40-plugins.js` |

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
