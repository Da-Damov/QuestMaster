# Этап 2 — Реестр: `registry.xml` → монолитный `registry.yaml`

## Цель

Заменить `data/registry.xml` на один монолитный `data/registry.yaml`, обновить сборку и рантайм-парсинг реестра в обоих `reference/*.html`. При этом `attr` → `attributes` в формате реестра.

## Затрагиваемые файлы

- `data/registry.xml` → `data/registry.yaml` (один монолитный файл)
- `scripts/prepare-web.sh` (вшивание реестра)
- `reference/questforge-desktop.html`
- `reference/questforge-mobile.html`
- `AGENTS.md` (правило №1: ссылка на `data/registry.xml` → `data/registry.yaml`)

Не трогать: импорт/экспорт игрового XML квестов (`parseQuestXML`, `questXML`, `nodeXML`), словари (этап 1), плагины (этап 3).

## Текущее состояние (якоря)

- `data/registry.xml` — монолитный XML со списком `<tag>`, внутри `<attr .../>` и `<allowed>`.
- `scripts/prepare-web.sh` читает `data/registry.xml` и подставляет:
  - `const REGISTRY_XML=\`...\`;` внутрь `QF-REGISTRY-BEGIN/END` (или regex fallback).
- `reference/questforge-desktop.html` ~417-440:
  - `const REGISTRY_XML=\`\`;` в зоне QF-REGISTRY
  - `new DOMParser().parseFromString(REGISTRY_XML,"application/xml")`
  - `t.querySelectorAll("attr,attribute")`
  - строит `TAGS` с полями `ru/cat/fam/kind/hasinside/text/condAttr/desc/attrs/allow`
- `reference/questforge-mobile.html` — тот же паттерн (другие строки).

## Целевой формат `data/registry.yaml` (монолитный)

```yaml
game: Cube Story
version: "15.0"
tags:
  - name: step
    ru: Шаг
    category: step
    family: step
    kind: c
    hasinside: false
    text: false
    condition: ""
    description: "Страница квеста..."
    attributes:
      - key: id
        ru: ID шага
        type: text
        required: true
        default: ""
        placeholder: ""
        list: ""
    allowed:
      - intro
      - desc
      - label
      # ...
```

Правила конвертации:
- `<tag name="..." ru="..." ...>` → элемент списка `tags`.
- `<attr .../>` → элемент списка `attributes` (имя поля **`attributes`**, не `attr`).
- `<allowed>intro desc ...</allowed>` → `allowed:` YAML-список строк.
- `<description>...</description>` → `description: |` или обычная строка (сохранить текст).
- `hasinside="true"` / `text="true"` / `required="true"` → булевы YAML `true/false`.
- Отсутствующие необязательные атрибуты можно опускать (парсер должен давать дефолты как сейчас).

## Шаги

1. **Конвертировать `registry.xml` → `registry.yaml`.**
   - Делать скриптом/аккуратно вручную, но результат проверить на совпадение количества тегов и атрибутов.
   - Один файл `data/registry.yaml`. Никаких `data/registry/*.yaml`.
   - После проверки удалить `data/registry.xml`.

2. **Обновить `scripts/prepare-web.sh`.**
   - Читать `data/registry.yaml`.
   - Вшивать в `QF-REGISTRY-BEGIN/END` как:
     ```js
     const REGISTRY_YAML=`...`;
     ```
   - Обновить regex fallback/поиск константы под `REGISTRY_YAML` (и убрать зависимость от `REGISTRY_XML`).
   - Не ломать существующую логику вшивания словарей.

3. **Обновить рантайм в `reference/questforge-desktop.html`.**
   - В зоне `QF-REGISTRY-BEGIN/END` заменить `REGISTRY_XML` на `REGISTRY_YAML`.
   - Заменить DOMParser-парсинг XML на YAML-парсинг (маленький inline YAML parser; можно общий helper, который будет использоваться и в этапе 3).
   - Построение `TAGS` сохранить по семантике:
     - `name/ru/category/family/kind/hasinside/text/condition/description/attributes/allowed`
     - `attributes` читать из `tag.attributes` (массив). Для каждого атрибута брать `key,ru,type,required,default,placeholder,list,options` с теми же дефолтами.
     - `allowed`: принимать массив (нормальный случай) или строку (устойчивость).
   - `COND/STEP_TAGS/PARAM_TAGS/allowed` и остальная логика не меняются.

4. **Синхронно обновить `reference/questforge-mobile.html`.**
   - Те же изменения, что в desktop.
   - Сохранить валидность JS (один шаблонный литерал для `REGISTRY_YAML`, корректные маркеры).

5. **Обновить AGENTS.md правило №1.**
   - Упоминание `data/registry.xml` → `data/registry.yaml`.
   - Формулировку про «содержимое зоны» оставить (зоны по-прежнему генерируются сборкой).

6. **Не ломать DOMParser для квестов.**
   - `parseQuestXML` продолжает парсить игровой XML квеста через `DOMParser` — это нормально и обязательно.

## YAML-парсер (подмножество)

Нужен минимум:
- объекты (отступы-пробелы)
- списки `- item`
- скаляры: строки, числа, bool (`true/false`), null
- quoted strings `"..."` / `'...'`
- блочные строки `|` и `>` (для description/expand в будущем)
- комментарии `#`

Не нужно: anchors/aliases/tags/merge/custom types.

Рекомендуется сделать один helper, например `parseYAML(text)` / `qfYamlParse(text)`, и использовать его и для реестра, и для плагинов (этап 3).

## Не делать

- Не разбивать реестр на много файлов.
- Не менять семантику TAGS/allowed/attrs.
- Не менять формат игрового XML.
- Не добавлять JSON-поддержку манифестов.
- Не трогать `QF-DATA`/словари (кроме необходимости).

## Проверки перед коммитом

```bash
bash scripts/prepare-web.sh
bash scripts/agent-check-anchors.sh
git diff --check
git diff --stat
```

Ручной смоук (`dist/index.html`):
- нет оверлея «Реестр тегов не загружен»;
- палитра показывает категории/блоки;
- добавить `step`, `option`, `if`, `reward`, текстовый блок;
- инспектор показывает атрибуты (проверить блоки, у которых раньше были `<attr .../>`);
- вкладка XML обновляется;
- импорт существующего XML работает;
- экспорт работает.

## Формат коммита

`registry: migrate monolithic xml registry to yaml`

В теле: `registry.xml -> registry.yaml`, `attr -> attributes`, DOMParser для реестра заменён на YAML-парсер, DOMParser для импорта квестов сохранён.
