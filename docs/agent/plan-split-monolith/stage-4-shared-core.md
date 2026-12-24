# Stage 4 — Shared core (Stage B, уменьшение дублирования)

Выполнять после успешного Stage 3. Это рефакторинг с риском регрессии — не смешивать с механическим разрезанием.

## Цель

Вынести общий код desktop/mobile в `reference/src/shared/`, оставив в target-специфичных файлах только реальные различия (layout/CSS/поведение ввода).

## Зависимости

- Stage 1–3 завершены: source разрезан, сборка работает, доки/якоря актуальны.

## Принцип

- Общим становится только то, что **действительно одинаково** или параметризуется без усложнения.
- UI-расхождения mobile (тап/selbar/шторка/нет hover/клавиатуры) не ломать.
- Любое вынесение проверять на обоих таргетах.

## Предварительный анализ (сделать в начале сессии)

1. Посчитать различия:
   ```bash
   diff -u reference/src/desktop/30-*.js reference/src/mobile/30-*.js | wc -l
   # или по фактическим именам после Stage 1
   ```
2. Определить одинаковые блоки по якорям (`qfYamlParse`, `nodeXML`, `questXML`, `parseQuestXML`, `validate`, plugin functions, model constructors, text utils).
3. Сначала выносить «чистую» логику без DOM-зависимостей/без target-специфичных веток.

## Кандидаты на вынос (в порядке безопасности)

1. **`shared/js/registry-runtime.js`** — `qfYamlParse`, разбор REGISTRY_YAML, построение TAGS/PALETTE/CATS/TINT/SYS_STEPS (если код идентичен). Маркеры REGISTRY остаются внутри этого файла/блока и инжектятся сборкой как раньше.
2. **`shared/js/text-utils.js`** — `paintText`, `textTokens`, `stripMarkers`, `applyVisibleEdit`, `wrapVisibleColor` и связанные чистые функции (если идентичны).
3. **`shared/js/model.js`** — конструкторы `B/F/Q`, uid/clone/esc, состояние-утилиты без DOM.
4. **`shared/js/xml-io.js`** — `nodeXML`, `questXML`, `exportFiles`, `parseQuestXML` (проверить отсутствие target-веток).
5. **`shared/js/validate.js`** — `validate` (проверить различия).
6. **`shared/js/plugins.js`** — плагинная логика (если идентична; UI-часть модалки может отличаться — тогда разделить на core + UI).

CSS выносить осторожно: токены/общие компоненты можно вынести в `shared/styles-base.css`, но layout различается сильно. Не пытаться объединить layout desktop/mobile в Stage 4.

## Целевая схема

```text
reference/src/
  shared/
    js/...        # общий JS, подключается в обоих таргетах
    styles/...    # только реально общие стили (опционально)
  desktop/
    ...           # desktop shell + desktop-specific JS/CSS
  mobile/
    ...           # mobile shell + mobile-specific JS/CSS
```

Ассемблер должен поддерживать включение shared-частей (например список в manifest/конфиге target или фиксированный порядок: shared -> target).

## Правила выполнения

- Один небольшой вынос = один коммит.
- После каждого выноса: сборка desktop и mobile + смоук.
- Если блок «почти одинаковый», но отличается 1–2 строками — не объединять насильно; либо параметризовать явно, либо оставить раздельным.
- Не переносить BUNDLED/DATA/REGISTRY маркеры в неожиданное место; prepare-web.sh должен их находить.

## Изменение контракта после Stage 4

После завершения обновить `AGENTS.md`:
- Правки общего поведения — в `reference/src/shared/...`.
- Правки target-специфичного UI — только в соответствующем target.
- Любая правка shared проверяется на desktop и mobile.

## Проверки

```bash
bash scripts/prepare-web.sh
QF_TARGET=android bash scripts/prepare-web.sh
bash scripts/agent-check-anchors.sh
git diff --check
```

Ручной смоук на обоих:
- desktop: открыть проект, добавить блок, drag/drop (если есть в сценарии), XML-вкладка, экспорт.
- mobile: то же тапом, без hover/клавиатуры, selbar/шторка не сломаны.

Дополнительно: сравнить ключевые экспортируемые XML до/после на одном и том же тестовом проекте (ручная проверка).

## Коммит(ы)

Примеры:
- `refactor: extract shared text/model utilities`
- `refactor: extract shared xml and validation`
- `refactor: extract shared plugin core`
- `docs(agent): update contract for shared source layout`

## Критерий готовности

- Общая логика вынесена в `reference/src/shared/`.
- Desktop/mobile собираются и проходят смоук.
- Дублирование заметно уменьшено (по крайней мере чистые утилиты/XML/валидация/плагин-core или эквивалентный согласованный набор).
- Контракты/якоря обновлены.

## Стоп-условия / эскалация

- Если различия desktop/mobile в блоке существенные — не выносить блок, записать в HANDOFF.
- Если prepare-web.sh не может инжектить маркеры после переезда — остановиться, не чинить «обходом» с правкой генерируемых зон.
- Если поведение расходится — откатить конкретный вынос, а не весь этап.
