# Этап 3. DOM, ввод текста и drag&drop

Зависит от: этапа 1 (регионы рендера и кэш `paintText` уже есть). Статус: [ ] (отметить в [README.md](README.md)).
Цель: убрать лишние перерисовки/чтения layout в горячих интерактивных путях: набор текста в
инспекторе, перетаскивание блоков (desktop и touch mobile), прокрутка больших квестов.

## Что известно на старте (проверять символы)

- `desktop/60-ui4.js` (mobile — соответствующие `touch*` в `mobile/60-ui4.js`/`60-ui5.js`):
  - `input`-обработчик для `.tafront`: обновляет `dataset.raw` (`applyVisibleEdit`/`stripMarkers`
    при выключенных «Служебных символах») и на каждый ввод делает
    `back.innerHTML = paintText(raw)` (плюс синхронизация скролла);
  - `scroll` (capture) синхронизирует `.tafront` → `.taback`;
  - drag&drop: `dragstart` (ставит `dragCtx`, запускает autoscroll `asStart`), `dragover`
    (обновляет `AS.x/y`, вызывает `updateDrop`), `drop`, `dragend`;
  - `asTick` — rAF-autoscroll, при прокрутке вызывает `updateDrop(AS.x, AS.y)`;
  - `updateDrop(x, y)`: `$$(".drop-inside")` по всему документу, для `payloadSteps` —
    `q.steps.map(s => document.querySelector('#canvas [data-uid=…]'))` и `getBoundingClientRect()`
    по каждому шагу на каждый кадр/событие; для вложений — `document.elementFromPoint`,
    `closest("[data-drop]")`, `findBlk`, rect-ы; `showLineAt`/`hideLine`/`clearHints`.
- `desktop/50-xml-io.js` / `mobile/50-xml-io.js`: `blkHTML` строит `.blk` с shape/ctl/кнопками;
  `shared/28-text-model-utils.js`: `paintText` (регулярка маркеров), `stripMarkers`.
- CSS: `desktop/10-styles.css`, `mobile/10-styles.css` (`.blk`, `.shape`, `clip-path`,
  `--c`, `.drop-inside`, `.drop-hint`, `.dragging`, `#dropLine`); общие CSS-переменные и
  clip-path-геометрию не менять.
- Mobile: touch-драг (`touchstart/touchmove/touchend`, `touchDrag`, `updateTouchDrop`), шторка
  `#sheet`, `#selbar`; без hover/клавиатуры.
- `shared/31-registry-runtime.js`: `captureTextFocus/restoreTextFocus` (поиск `.tafront`).

## Базовые цифры этапа 0 (2027-01-01)

- Ввод в `.tafront` (текст 7 561 символ с маркерами, одно `input`-событие в конце строки):
  desktop 6.3/5.6/4.8 мс (S/M/L), mobile 5.6/4.4/4.2. Цель этапа — <4 мс на одно
  input-событие (один введённый символ) при длинном тексте; это не стоимость обработки всех
  символов строки.
- Разбор подопераций на desktop (тот же текст): `applyVisibleEdit` ~1.8 мс, `paintText` ~0.2,
  `stripMarkers` ~0.1, запись `back.innerHTML` ~0.4; полный обработчик ~4.7 мс — остаток
  (~2 мс) дают чтение `scrollTop`/синхронный layout после записи innerHTML и выделение.
  Оптимизировать сначала дифф `applyVisibleEdit` и layout-чтения, а не `paintText`.
- `dropFrame` в стенде — только прямой вызов `updateDrop(x,y)`/`updateTouchDrop(x,y)` с
  подготовленным `dragCtx`/`touchDrag`: 0.0–0.1 мс. Это не полный кадр: не учитываются
  `dragover`/`touchmove`-обёртка, движение ghost, autoscroll `asTick`, реальные события и
  стиль/layout после записи классов. На этапе 3 добавить в `bench-snippet.js` замер полного
  кадра: диспатч реального `DragEvent("dragover",{clientX,clientY,bubbles:true})` (desktop)
  и/или замер через rAF вокруг обработчика `touchmove` (mobile; TouchEvent синтезировать
  осторожно, при невозможности — измерить тело обработчика через вынесенную функцию), плюс
  `requestAnimationFrame` после него; цель <8 мс на кадр.
- Mobile-цифры — Chromium-эмуляция android-сборки, не WebKitGTK; абсолютные значения на
  устройстве могут отличаться, но «до/после» сравнимы в одном окружении.

## Задачи

1. Разведка (делегировать `explore`): собрать точный список обработчиков/функций drag&drop и
   touch-драга для desktop и mobile, порядок вызовов `updateDrop`, где читается layout и где
   пишется DOM; разметить `blkHTML`/CSS-классы, от которых зависит отображение блока; замерить
   (если этап 0 не покрыл) стоимость `updateDrop` и ввода в `.tafront` на длинном тексте.
2. Текстовый редактор `.tafront`:
   - обновление подсветки `back.innerHTML = paintText(raw)` коалесцировать через `requestAnimationFrame`
     (хранить последний `raw`; один рендер на кадр; при `change`/blur — досрочный сброс);
   - не перерисовывать, если `raw` не изменился; сохранить текущую логику `applyVisibleEdit`/
     `stripMarkers` и позицию каретки (`setSelectionRange`) — не ломать IME/ввод кириллицы;
   - при необходимости (подтверждено замером) оптимизировать `paintText` для длинных строк:
     например, не создавать лишние `<span>` для текста без маркеров (уже один span/esc), либо
     обновлять только изменившуюся строку; без изменения результата `paintText`;
   - синхронизацию скролла оставить как есть; проверить, что при скролле не происходит
     принудительный reflow в каждом событии (throttle через rAF, если нужно).
3. Drag&drop desktop:
   - на `dragstart` кэшировать элементы шагов/блоков и (при необходимости) их rect-ы; не делать
     `querySelector` по каждому шагу на каждый `dragover`;
   - убрать глобальный `$$(".drop-inside")` из `updateDrop`: хранить последнюю подсвеченную зону
     и снимать класс точечно (как и `drop-hint`/`#dropLine`);
   - коалесцировать `dragover`/autoscroll-обновления: одно вычисление на кадр через rAF (хранить
     последние `AS.x/AS.y`, в rAF вызывать `updateDrop`), при этом `drop` должен использовать
     актуальный план — перед `drop` при необходимости пересчитать синхронно;
   - батчить чтения/записи: сначала собрать rect-ы/цели, потом менять классы/позицию линии;
     кэш элементов и rect-ов сбрасывать при прокрутке/изменении DOM (например, пересчитывать
     rect-ы в начале кадра, если был scroll/resize);
   - сохранить все текущие правила: `payloadSteps`, вложение в `body` с `edge`/`indentOk`,
     сохранение прошлого плана в промежутках, мультивыделение, запрет вложения папки в себя и
     квеста в квест, `canNestPayload`.
4. Drag&drop mobile (touch):
   - тот же подход: кэш элементов, точечное снятие подсветки, rAF-коалесцинг `touchmove`/
     autoscroll, синхронный пересчёт перед `touchend`/drop; учесть, что палец перекрывает область и
     используется `elementFromPoint`/смещение; не сломать прокрутку страницы и `#sheet`.
5. Прокрутка/отрисовка больших деревьев и canvas (только если замеры показывают проблему):
   - попробовать `content-visibility:auto` + `contain-intrinsic-size` для `.blk` и/или строк
     дерева (в общих/таргетных CSS) — проверить, что DnD (`getBoundingClientRect`), поиск по DOM,
     выделение и скролл работают; при скачках layout/ломании кликов — откатить;
   - никаких новых CSS-переменных/изменений clip-path-геометрии.
6. `captureTextFocus`/`restoreTextFocus`: прямой поиск по `[data-tafront]` (если не сделано на
   этапе 1); убедиться, что фокус не теряется при точечных рендерах и переключении вкладок.
7. Замеры «после» по методике этапа 0 тем же `bench-snippet.js` (расширить, не ломая базовые
   метрики): время обработки `input` в `.tafront` на 5–10 тыс. символов (база 4.2–6.3 мс на
   событие; отдельно измерить `applyVisibleEdit` и полный обработчик), стоимость полного кадра
   drag (см. раздел «Базовые цифры»: реальное событие + rAF, а не только `updateDrop`),
   плавность прокрутки L-сценария (Performance-профиль или длинный скролл с rAF-метками).
   Цели: ввод < 4 мс на событие, кадр DnD < 8 мс.

## Проверки и смоук

- `bash scripts/qf-build-check.sh`, `bash scripts/agent-check-anchors.sh`, `git diff --check`.
- Desktop: перетаскивание блока до/после/внутрь контейнера (в т.ч. вложение с отступом и у края),
  перетаскивание шагов, мультивыделение, отмена drag (Esc/отпускание вне), autoscroll у краёв
  контейнера, перетаскивание из палитры, удаление/дублирование; ввод длинного текста с маркерами
  `[RRGGBB]`/`[-]`, переносами `\n` и без них, переключение «Служебные символы» (`ui.syms`),
  вставка/IME, undo/redo, переключение вкладок с сохранением фокуса.
- Mobile: touch-драг (перемещение, вложение, autoscroll), тап-выделение, шторка, свайп вкладок,
  ввод текста в шторке, отсутствие «залипания» подсветки drop.
- Экспорт XML/ZIP не изменился; смоук по `skills/smoke`.

## Документация и завершение

- Обновить `cards/step-tree.md` (кэш DnD/rAF), `cards/text-editor.md` (подсветка/rAF/фокус),
  `cards/mobile-ui.md` (touch-драг), при CSS-правках — `cards/ui-core.md`; `cards/performance.md`
  — цифры; `HANDOFF.md`; README плана — `[x]`.
- Коммиты `perf: ...` по группам (текст, desktop DnD, mobile DnD, CSS), push в `slop`;
  отчёт по формату `AGENTS.md`.
