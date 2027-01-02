# Карточка: UI-ядро, делегация и модалки

Актуально на 2027-01-02 (ветка `slop`, аудит настроек программы). Назад: [INDEX](../INDEX.md).

## Назначение

Общая оболочка интерфейса: тема/`color-scheme`, CSS-переменные и геометрия
блоков, единственный обработчик кликов по `data-act`, модалки/промпты/тосты,
главный экран проектов, общий `renderAll`, клавиатурные шорткаты desktop,
внешний вид нативных контролов.

## Входной якорь

- `reference/src/desktop/60-ui4.js` — `document.addEventListener("click",e=>{`

## Быстрый вход

```bash
python3 scripts/qf-sym.py reference/src/desktop/60-ui1.js | rg 'renderHome|renderAll|openModal|pushModal|requestModalClose|toast|openTrash'
python3 scripts/qf-sym.py reference/src/desktop/60-ui4.js | rg 'cpMove|updateDrop|asStart|asStop'
grep -n 'document.addEventListener("click"\|document.addEventListener("change"\|document.addEventListener("keydown"' reference/src/desktop/60-ui4.js | head -10
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/desktop/10-styles.css` / `mobile/10-styles.css` | тема/переменные/`.btn`/clip-path/селекторы |
| `reference/src/desktop/20-body.html` / `mobile/20-body.html` | `#modalRoot`, `#toasts`, `#sheet/#mnav/#selbar` (mobile) |
| desktop `60-ui.js` | `renderCanvas/renderTree/renderPalette/inspectorHTML/problemsHTML/xmlTabHTML/renderRight`, `refreshCanvasHead/refreshTreeQuestRow` |
| desktop `60-ui1.js` | `renderHome/renderAll/renderCommitRegions/renderIdleUpdates/renderProbBadges`, trash/modals/prompt/toast/registry, мутации блоков |
| desktop `60-ui2.js` | экспорт/импорт/JSON/XML/ZIP, сниппеты, коллизии |
| desktop `60-ui3.js` | UI Editor (`openUiEditor/closeUiEditor/syncUiEditorControls/applyUiEditorState`, split) |
| desktop `60-ui4.js` | делегация click/change/input/scroll/keydown/pointer/drop, DnD/автоскролл |
| desktop `60-ui5.js` | стартовый IIFE |
| mobile `60-ui1..6.js` | аналогично (home/tabs/sheet, модалки, экспорт/импорт, handlers/touch, tab-swipe anim, старт) |

## Инварианты

- **Новые кнопки/пункты меню/контролы** подключать только через
  `data-act="имя"` + `case "имя":` в единственном `document`-обработчике
  `click`; инлайн `onclick` не использовать.
- `renderAll`: сбрасывает `_valCache`/`_aqHas`, отменяет отложенный idle-рендер
  (`qfCancelIdle`), выставляет `document.documentElement.dataset.theme = S.theme`,
  прячет/показывает `#home`/`#app`, обновляет бейджи валидатора, datalist `dl-quest`
  и вызывает рендер текущего представления (desktop — `renderTree/renderCanvas/renderRight`;
  mobile — активную вкладку `ui.mtab` и при необходимости шторку через `renderSheet`).
- Регионы (этап 1): после `commit(fn,opts)` вызывается target
  `renderCommitRegions(o)` вместо полного `renderAll`; при отсутствии `opts` поведение
  старое (полный рендер). Точечные примитивы: `refreshBlock(uid)` (один `.blk`,
  фолбэк на `renderCanvas`), `refreshCanvasHead()` (`#crumb`+`.hat`),
  `refreshTreeQuestRow(qid)` (одна строка дерева; в поиске/при свёрнутом предке —
  полный `renderTree`), `renderProbBadges()`, mobile `renderSheet()`.
- `renderIdleUpdates()` (через `qfScheduleIdle`, 140 мс после scoped-коммита)
  обновляет бейдж проблем и перерисовывает только открытую вкладку XML/Проблем;
  инспектор/палитру не трогает, чтобы не красть фокус.
- Поиск `hq`/`tq` коалесцируется `qfDebounce(...,90)` (`qfHomeSearchDeb`/
  `qfTreeSearchDeb` в `60-ui.js` обоих таргетов); очистка поля — без задержки.
  `pq` фильтруется на месте (`filterPalette`).
- Тема: `S.theme` (`dark` по умолчанию), `S.themeAuto` (по умолчанию `true`). При `themeAuto` тема следует `prefers-color-scheme` (`qfInitThemeAuto`/`qfApplyThemeAuto` в `shared/45-ui-settings.js`), слушается смена темы устройства; ручной тумблер `settings-theme` выключает `themeAuto`, чекбокс `settings-theme-auto` в настройках программы включает/выключает автоподстройку. В `:root` `color-scheme: dark`, в
  `[data-theme="light"]` — `color-scheme: light`; нативные `<select>` следуют теме.
- `.btn` не растягивается (`flex:none`); `.tree-foot .btn` — компактный.
- CSS-переменные и clip-path-геометрия блоков не меняются без прямого требования.
- Никаких внешних ресурсов/CDN/`fetch`; `bridge.js` внедряется сборкой перед `</body>`.
- `openModal`/`closeModal` управляют базовой модалкой; `pushModal`/`openLayerConfirm` — стек слоёв.
  `requestModalClose()` при `modalGuard.dirty()` спрашивает «Выйти без сохранения?». X/фон/Отмена/Esc/Android Back идут через этот путь.
- `openPrompt`/`openConfirm` хранят колбэк в `promptFn`/`confirmFn`; `toast` — до 3, 4200 мс, action через `data-act="toast-act"`.
- Desktop-шорткаты (`keydown`, в `60-ui4.js`): Esc, Ctrl/Cmd+Z, Shift+Z/Ctrl+Y, Ctrl/Cmd+S, Delete, Enter в промптах/полях. Easter egg `iddqd` открывает реестр. В mobile шорткатов редактирования нет (Esc/Enter/`iddqd`).

## Входы, выходы, структуры

- Вход: события DOM (`click`, `change`, `input`, `scroll`, `keydown`,
  `pointer*`, `touch*`, `drag*`), `ui`, `S`, `view`, `sel`/`selIds`.
- Выход: мутации через `commit`, обновление DOM/классов, модалки/тосты,
  переключение вкладок (`ui.rtab` desktop / `ui.mtab` mobile).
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
| Новая кнопка/пункт меню | `data-act` в разметке/шаблоне + `case` в click-обработчике (`60-ui4.js` обоих таргетов) |
| Новая тема/цвет | CSS-переменные `:root`/`[data-theme="light"]` |
| Модальное окно/подтверждение | `openModal`/`openPrompt`/`openConfirm` (`60-ui1.js` desktop, `60-ui2.js` mobile) |
| Плагины (UI) | `data-act="plugins"/plugin-*` + `openPlugins()`/`pluginsHTML()` в `shared/39-plugin-shared.js` (см. [plugins.md](plugins.md)) |
| Тосты/действие в тосте | `toast` (`60-ui1.js` desktop / `60-ui2.js` mobile), `toast-act` |
| Шорткаты desktop | `keydown` в `reference/src/desktop/60-ui4.js` |
| Визуальный редактор интерфейса (desktop) | `#uiEdPage`/`#splitL/#splitR` в `20-body.html`; `openUiEditor/...` в `reference/src/desktop/60-ui3.js`; обработчики `uied-*` в `60-ui4.js`; runtime `shared/45-ui-settings.js` |
| Визуальный редактор (mobile) | `openUiEditorMobile()` в `reference/src/mobile/40-plugins.js`; обработчики `uied-*` в `reference/src/mobile/60-ui4.js`; свайпы/выделение разделов: `uied-swipe-*`, `uied-nav-ind-*` |
| Настройки проекта/программы (модалки) | `openProjectSettings/openSettings/openNewProjectModal` в `shared/39-plugin-shared.js`; `openEditorSettingsChoice/resetAllSettings/normalizeSettings` в `desktop|mobile/40-plugins.js` |

## Отличия desktop / mobile

- Desktop: три панели, `rtab`, клавиатурные шорткаты, hover/marquee, DnD мышью.
- Mobile: `#mnav` с `mtab`, `#selbar`, шторка `#sheet`; тапы/долгое удержание; модалки и шторка взаимоисключаются.
- Набор действий различается: desktop-only `rtab/sel-clear/sel-del/sel-dup`; mobile-only `mtab/sheet-open/sheet-close/blk-move/blk-move-pick`.
- Capabilities таргета: `QF_TARGET_CAPS` (`desktop|mobile/40-plugins.js`). Mobile-only контролы (удержание drag, свайпы/анимации `#mnavInd`, кнопка «Переместить» у блоков) не показываются в desktop `openSettings`/виз. редакторе; `resetUiEditorViewSettings` есть в обоих таргетах и сбрасывает также боковые/нижние кнопки и `showBlockMoveButton`.

## Локальный смоук-чек

```bash
grep -n 'data-act="theme"\|document.addEventListener("click"' reference/src/desktop/60-ui4.js | head -10
# в браузере: переключить тему; открыть/закрыть модалку/промпт/тост; консоль без ошибок.
```
