# Stage 1 — Ассемблер + разрезание desktop/mobile (Stage A, механика)

Начать с этого этапа.

## Цель

Разбить `reference/questforge-desktop.html` и `reference/questforge-mobile.html` на source-модули в `reference/src/`, добавить детерминированный ассемблер, сохранить текущее поведение и формат выхода (монолитный HTML).

## Ограничения

- **Без рефакторинга логики.** Только механическое разрезание и склейка.
- Не менять поведение, тексты, CSS, JS-логику.
- Маркеры `QF-REGISTRY/DATA/BUNDLED-PLUGINS` должны остаться в тех же смысловых позициях и попасть в собранный HTML.
- `</body>` остаётся последним тегом собранного HTML.
- Не трогать `data/`, `web/bridge.js`, игровой формат XML.
- `dist/` не коммитить.

## Рекомендуемая структура source

```text
reference/src/
  desktop/
    00-head.html      # от <!DOCTYPE ...> до <style> включительно
    10-styles.css     # содержимое между <style> и </style>
    20-body.html      # </style></head><body> ... до <script> включительно + "use strict"/шапка JS НЕ дублировать
    30-app.js         # (или 30-*.js ... 39-*.js) содержимое <script>...</script>
    99-tail.html      # </script></body></html>
  mobile/
    00-head.html
    10-styles.css
    20-body.html
    30-app.js         # (или 30-*.js ... 39-*.js)
    99-tail.html
```

Допустимо вместо одного `30-app.js` использовать несколько JS-частей с числовыми префиксами (`30-registry-data-state.js`, `40-plugins.js`, `50-xml-validate.js`, `60-ui-main.js`) — **предпочтительно**, т.к. это и есть выигрыш по контексту. В этом случае конкатенация идёт в лексикографическом порядке по имени.

Если используется разбиение JS на несколько файлов, границы выбирать по якорям-комментариям/функциям, а не по номерам строк.

## Рекомендуемые якоря для разрезания JS (desktop/mobile)

Ориентиры (проверить `grep -n` в обоих файлах перед резкой):

- Начало JS: `"use strict";` и комментарий реестра.
- Блок реестра: `/*QF-REGISTRY-BEGIN*/ ... /*QF-REGISTRY-END*/` (обязан целиком попасть в JS-часть).
- Блок данных: `/*QF-DATA-BEGIN*/ ... /*QF-DATA-END*/`.
- State/утилиты: `/* ══════════ STATE ══════════ */` (или `const $=s=>document.querySelector` / `let S,view=`).
- Плагины: `/* ══════════ ПЛАГИНЫ ══════════ */` и блок `/*QF-BUNDLED-PLUGINS-BEGIN*/...END*/` внутри.
- XML/экспорт/импорт/валидация: `function nodeXML`, `function questXML`, `function parseQuestXML`, `function validate`.
- UI/рендер/события/boot: `function renderCanvas`, `function renderTree`, обработчики/инициализация в хвосте.

Важно: границы могут немного отличаться между desktop/mobile. Делить каждый файл по его собственным якорям.

## Шаги

1. **Создать `scripts/assemble.py`.**
   - Вход: `--target desktop|mobile` (или `--src reference/src/desktop`).
   - Выход: путь к HTML-файлу (по умолчанию stdout не нужен; писать файл).
   - Алгоритм: прочитать части target-директории в детерминированном порядке (сначала top-level файлы по имени, затем `js/*.js` по имени; либо один плоский список по имени — выбрать один простой вариант и задокументировать в docstring).
   - Конкатенация строго байт/текст в UTF-8 без добавления/удаления содержимого, кроме нормализации перевода строк **не делать**.
   - Проверки ассемблера (fail fast): в результате есть все 3 пары маркеров, есть `</script>`, `</body>` — последний значимый тег, есть `id="app"`.

2. **Механически разрезать desktop.**
   - Взять текущий `reference/questforge-desktop.html` как источник.
   - Разрезать по якорям (`<style>`, `</style>`, `<script>`, `</script></body>`), затем JS — по секционным якорям.
   - Записать в `reference/src/desktop/`.
   - Собрать обратно через `assemble.py` во временный файл и сравнить с оригиналом.

3. **Механически разрезать mobile.**
   - То же для `reference/questforge-mobile.html` → `reference/src/mobile/`.
   - Сравнить сборку с оригиналом.

4. **Критерий эквивалентности Stage 1.**
   - Предпочтительно: побайтово идентичный HTML после сборки (кроме допустимого отсутствия/наличия финального newline — зафиксировать один вариант).
   - Если побайтово не получилось из-за нормализации переносов — убедиться, что `diff` показывает только это, и задокументировать.
   - Не «улучшать» форматирование при разрезании.

5. **Обновить `scripts/prepare-web.sh` для работы с source.**
   - Сохранить поддержку `QF_TARGET=android` → mobile, иначе desktop.
   - Вместо чтения `reference/questforge-*.html` собирать source через `python3 scripts/assemble.py ...` во временный файл/в память, затем применять существующие инъекции REGISTRY/DATA/BUNDLED и дописывание `bridge.js`.
   - Не менять логику инъекций/маппингов словарей.
   - `dist/index.html` по-прежнему должен получаться.

6. **Решить судьбу старых reference-монолитов.**
   - Удалить `reference/questforge-desktop.html` и `reference/questforge-mobile.html` из репозитория, если Stage 2/3 будут обновлять контракты. (Пользователь выбрал: не коммитить собранные монолиты как source of truth.)
   - Если удаление ломает текущие привычки — можно добавить генерацию в `dist/`/временный путь, но не в `reference/` как исходник.

7. **Обновить `.gitignore` при необходимости.**
   - Игнорировать временные собранные файлы, если они появляются вне `dist/`.

## Проверки

```bash
python3 scripts/assemble.py --target desktop --out /tmp/qf-desktop.html
python3 scripts/assemble.py --target mobile --out /tmp/qf-mobile.html
# сравнить с оригиналами до удаления (сохранить копии в /tmp перед разрезанием)

bash scripts/prepare-web.sh
QF_TARGET=android bash scripts/prepare-web.sh

bash scripts/agent-check-anchors.sh
git diff --check
```

Ручной смоук на `dist/index.html` (desktop сборка): открыть в браузере, открыть проект, добавить блок, вкладка XML показывает правку, экспорт отдаёт файл. Для mobile-сборки — открыть `dist/index.html` после `QF_TARGET=android` сборки, проверить тап/добавление блока/экспорт.

## Коммит

Отдельный коммит(ы), например:

- `build: add assembler and split reference html into source modules`

Если удобнее разделить на `build: add assembler` и `refactor: split desktop/mobile sources` — допустимо, но каждый коммит должен оставлять репозиторий в рабочем состоянии.

## Критерий готовности

- Source лежит в `reference/src/desktop|mobile`.
- `assemble.py` собирает оба таргета детерминированно.
- `prepare-web.sh` собирает `dist/index.html` для desktop и android/mobile режимов.
- Поведение не изменено (механический перенос).
