# Этап 0. Замеры, цели, карточка performance

Зависит от: —. Статус: [ ] (отметить в [README.md](README.md)).
Цель: получить воспроизводимую базу «до» и зафиксировать целевые значения, чтобы этапы 1–4
сравнивались по цифрам, а не по ощущениям. Код приложения на этом этапе не меняется.

## Контекст

- Точка старта — `AGENTS.md`, `docs/agent/HANDOFF.md`, `docs/agent/INDEX.md`, `RECON.md`,
  карточки `cards/project-storage.md`, `cards/ui-core.md`, `cards/build-pipeline.md`.
- Известные горячие пути (подробнее — в [README.md](README.md)): `commit()` → `snap()` +
  `renderAll()` + `save()`; `renderAll()` пересобирает canvas/tree/right/validate;
  `syncProjectFolder` перезаписывает все файлы папки; `renderTree`/`renderHome` на каждый ввод
  поиска; `blkHTML` рекурсивно строит весь canvas; `.tafront` перерисовывает подсветку на каждый
  символ; `updateDrop` делает layout-чтения на каждый `dragover`.
- Уже есть `docs/agent/plans/optimization/bench-snippet.js` — черновой стенд для DevTools.
  Он проверен headless-загрузкой (выполняется без ошибок), но таймеры надо снимать в обычном
  Chromium/DevTools (виртуальное время headless обнуляет `performance.now`).

## Задачи

1. Разведка (можно делегировать `explore`):
   - выписать все вызовы `renderAll()` в `reference/src/desktop/*` и `reference/src/mobile/*`
     (`grep -n`), сгруппировать: навигация/проекты, структурные операции, правки атрибутов/текста,
     настройки/UI, поиск;
   - выписать цепочку `commit`/`save`/`queueFolderSave`/`syncProjectFolder` и все места, где
     вызывается `persistSNow`, `save`, `renderCanvas`, `renderTree`, `renderRight`/`renderTabContent`;
   - выписать все обработчики `input`/`change`/`dragover`/`touchmove` в обоих таргетах и что они
     вызывают (для этапов 1 и 3).
   Результат — короткие таблицы в рабочем отчёте/комментарии к коммиту, не в карточках (объём).
2. Доработать и проверить `bench-snippet.js`:
   - запустить `bash scripts/prepare-web.sh` (и `QF_TARGET=android bash scripts/prepare-web.sh`),
     открыть `dist/index.html` в Chromium, вставить скрипт в DevTools; желательно снять 2–3 прогона
     на машине и убедиться, что медианы стабильны (±15%);
   - при необходимости добавить замеры: `commit(()=>{})` на правке атрибута/текста (с корректным
     восстановлением состояния), ввод в `.tafront` (событие `input` на тексте 5–10 тыс. символов),
     `updateDrop` на кадр, старт приложения (см. п.3), запись в папку (см. п.3);
   - для mobile-сборки — прогнать в эмуляции/реальном WebView хотя бы `renderAll`/`renderCanvas`/
     `renderTree`/`paintTextLong`; отличия mobile (`ui.mtab`, отсутствие `renderRight`) учесть.
3. Снять базовые метрики:
   - `bench-snippet.js`: сценарии S (встроенный проект), M (50 квестов, активный ~20 блоков),
     L (200 квестов, активный ~100 блоков): `renderAll`, `renderCanvas`, `renderTree`, `validate`,
     `snap`, `stringifyS`, `questXML`, `xmlTabHTML`, `paintTextLong`, `treeSearch`, `renderRightPal`,
     `renderRightXml`;
   - старт: в DevTools Performance (или временной меткой `performance.now()` в копии `dist/index.html`)
     — время от начала навигации до появления карточек/первого `renderAll`; отдельно — первый запуск
     без localStorage (сид встроенных проектов) и повторный;
   - запись в папку (если есть Tauri dev-сборка или mock `window.QF.saveProjectFolder`): число
     файлов и время `syncProjectFolder` на одно изменение в L-сценарии;
   - размеры: `dist/index.html`, `dist/fonts/*.woff2`, `dist/web-version.html`,
     `dist/web-mobile.html`, release-бинарник Linux (`src-tauri/target/release/app` или `cargo build --release`).
4. Зафиксировать цели (уточнить по факту базовых цифр, не занижать):
   - `renderAll` L < 50 мс; правка атрибута/текста в M < 16 мс; ввод в поиск < 16 мс;
   - ввод в `.tafront` (10 тыс. символов) < 4 мс на символ; кадр DnD < 8 мс;
   - старт до интерактива < 500 мс (повторный) и < 1000 мс (первый, с сидом);
   - шрифт/вес: суммарный вес `dist` и бинарника — по факту этапа 4 (ориентир: шрифт ≤ 300 КБ
     на типовой экран, бинарник −30% и более).
5. Создать карточку `docs/agent/cards/performance.md` (≤150 строк):
   - обязательный `## Входной якорь` с уникальными строками; проверить `grep -c` по каждому якорю
     (кандидаты: `- reference/src/shared/39-plugin-shared.js — function commit(fn){`,
     `- reference/src/desktop/60-ui1.js — function renderAll(){`,
     `- reference/src/mobile/60-ui1.js — function renderAll(){`);
     примечание: фактический `renderAll` mobile на 2027-01-01 — в `mobile/60-ui1.js`
     (в `mobile/60-ui2.js` только вызовы из `requestModalClose`).
   - таблица базовых метрик (S/M/L), методика замера (ссылка на `bench-snippet.js`), цели,
     дата/машина/сборка; в дальнейшем сюда дописываются цифры «после» каждого этапа.
   Добавить карточку в список карточек `docs/agent/INDEX.md` (следить за лимитом 100 строк).
6. Обновить `docs/agent/HANDOFF.md` (пункт о плане и базовых метриках), отметить этап 0 выполненным
   в README плана.

## Ограничения

- Никаких правок продуктового кода (только `docs/agent/plans/optimization/*`,
  `docs/agent/cards/performance.md`, `INDEX.md`, `HANDOFF.md`); `dist/` не коммитить.
- Замеры не должны сохранять состояние в localStorage (скрипт не вызывает `save()`); после
  замеров перезагрузи страницу, чтобы убедиться, что данные не испорчены.
- Карточка — только факты, подтверждённые запуском/`grep`; числа подписывать окружением (браузер,
  ОС, размеры S/M/L).

## Проверки и завершение

- `bash scripts/qf-build-check.sh` (карточка с якорями проходит `agent-check-anchors.sh`),
  `git diff --check`, `git status --short`.
- Коммит: `docs(perf): план оптимизации и базовые метрики (этап 0)`, push в `slop`.
- Отчёт по формату `AGENTS.md`; в «Незакрытых вопросах» — что из целей выглядит недостижимым или
  какой этап по замерам стоит поменять местами.
