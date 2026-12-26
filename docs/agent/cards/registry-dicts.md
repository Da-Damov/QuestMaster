# Карточка: реестр тегов и справочники

Актуально на 2026-12-26 (ветка `slop`, после YAML-миграции/Stage 4). Назад: [INDEX](../INDEX.md).

## Назначение

Реестр `data/registry.yaml` — единственный источник описания тегов, их
атрибутов, категорий, семейств и допустимых детей. HTML-редакторы парсят его в
глобальный `TAGS` и строят из него палитру, инспектор, валидатор и экспорт.
Справочники `data/dictionaries/*.yaml` дают значения пикеров и datalist'ов.

## Входной якорь

- `reference/src/desktop/30-registry-data-state.js` — `const TAGS={};`

## Быстрый вход

```bash
grep -n 'function qfYamlParse' reference/src/shared/29-qf-yaml.js
grep -n 'const TAGS={}\|REGISTRY_YAML\|buildPalette\|const CATS=\|const TINT=' reference/src/desktop/30-registry-data-state.js reference/src/mobile/30-registry-data-state.js
sed -n '412,470p' reference/src/desktop/30-registry-data-state.js
sed -n '1,120p' data/registry.yaml
```

## Границы и строки

| Файл | Что | Строки (ориентир) |
|---|---|---:|
| `reference/src/shared/29-qf-yaml.js` | `qfYamlParse` (общий) | — |
| `reference/src/desktop/30-registry-data-state.js` | `REGISTRY_YAML` (заглушка), `TAGS`, разбор/палитра | 3–7, далее |
| `reference/src/desktop/30-registry-data-state.js` | парсинг реестра в `TAGS`, оверлей при пустом реестре | ~567–610 |
| `reference/src/desktop/30-registry-data-state.js` | `CATS`, `buildPalette`, `PALETTE` | ниже парсера (по grep) |
| `reference/src/mobile/30-registry-data-state.js` | те же якоря (сдвиг) | 422–430, ~577+ |
| `data/registry.yaml` | монолитный YAML-реестр (`tags[].attributes[]`) | 1+ |
| `reference/src/desktop/30-registry-data-state.js` | просмотр реестра `openRegistry` / `GUIDE` | по grep |

## Инварианты

- Формат реестра: YAML с `tags[]`; у тега — `name`, `ru`, `cat`, `fam`, `kind`, `text`, `condAttr`, `hasinside`, `desc`, `attributes[]`, `allowed[]`.
- В атрибутах используется ключ `attributes` (не `attr`).
- Рантайм-парсинг реестра — через встроенный `qfYamlParse(REGISTRY_YAML)`, не через DOMParser/XML.
- `TAGS[name] = {ru, cat, fam, kind, hasinside, text, condAttr, desc, attrs, allow}`;
  `attrs[i] = {k, ru, t, req, def, ph, list, opts}`.
- Если `TAGS` пуст — показывается оверлей «Реестр тегов не загружен…» с подсказкой открыть `dist/index.html` после сборки; бросается `Error("QF: empty registry")`.
- `buildPalette` строит палитру из `TAGS`; `PALETTE` — `let`: плагины пересобирают её через `rebuildPalette()` (`syncPluginTags()`).
- Блоки плагинов добавляются в `TAGS` как `@<плагин>/<блок>` с полем `plug`
  и `base`; удалённый плагин помечает их `orphan`. См. [plugins.md](plugins.md).
- Спец-пресеты палитры: «Свой шаг» (`new_step`, desc + option `to:#close`);
  системные `#start`, `#end`, `#end_dark_side`; шаблоны `new_<tag>` с
  `intro/desc/finish`, `__cond`, `__rewards` (`reward exp 50`), кнопкой `#end`;
  «Кнопка» `to:#close,text:Ок`; «Авто-опция» `auto:"",check:"0.5"`;
  `rewards` `type:Display`; `reward` `mode:exp,exp:100`.
- `TAGS[...].allow` управляет вложенностью в палитре, DnD, мобильном переносе
  и валидаторе.
- Новые справочники — только через `data/dictionaries/<имя>.yaml` +
  `scripts/prepare-web.sh` + константа в зоне `QF-DATA-*`.
- Не менять зоны `QF-REGISTRY-*`/`QF-DATA-*` в `reference/src/desktop/30-registry-data-state.js reference/src/mobile/30-registry-data-state.js` вручную.

## Входы, выходы, структуры

- Вход: YAML-реестр (`data/registry.yaml`, поле `tags`).
- Выход парсера: `TAGS`, массивы/множества `COND`, `STEP_TAGS`, `PARAM_TAGS`,
  `PARAM_INNER`, `TPL_COND` (шаблон → имя условия).
- Категории отображения: `step`, `tpl`, `option`, `cond`, `act`, `text`,
  `journal`, `reward`, `fx`; неизвестная категория получает цвет из `catInfo`.
- Справочники загружаются в константы `ITEMS`, `MOBS`, `NPC` (пары), `PETS` (пары),
  `RECIPES`, `COLORS`, `SPRITES` (объект атлас→массив), `UIIDS`.
- При старте datalist'ы `dl-mob`, `dl-item`, `dl-recipe`, `dl-color`, `dl-ui`,
  `dl-npc`, `dl-quest` заполняются из этих констант.

## Связи

- Сборка и маппинг YAML: [build-pipeline.md](build-pipeline.md).
- Использование тегов в редакторе: [step-tree.md](step-tree.md),
  [block-editor.md](block-editor.md), [xml-export.md](xml-export.md).
- Семантика тегов и ограничений: [DOMAIN.md](../DOMAIN.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить/изменить тег или атрибут | `data/registry.yaml` (только по согласованию) |
| Добавить значение пикера | `data/dictionaries/*.yaml` + маппинг `prepare-web.sh` |
| Изменить цвет/категорию блока | `CATS`/`TINT` в обоих HTML |
| Изменить стартовый набор палитры | `buildPalette` в обоих HTML |
| Изменить описание/помощь реестра | `GUIDE` / `openRegistry` в обоих HTML |

## Отличия desktop / mobile

- Desktop/mobile source-файлы оба содержат пустую заглушку `REGISTRY_YAML`; рабочий реестр подставляется сборкой.
- Логика `qfYamlParse` → `TAGS` → `buildPalette` общая; рантайм-парсер вынесен в `reference/src/shared/29-qf-yaml.js` (Stage 4).
- Просмотр реестра — модалка `openRegistry`/`GUIDE` в обоих вариантах.

## Локальный смоук-чек

```bash
bash scripts/prepare-web.sh
python3 - <<'PY'
from pathlib import Path
s = Path('data/registry.yaml').read_text(encoding='utf-8')
print('tags:', s.count('\n- name:'))
PY
grep -n 'REGISTRY_YAML\|qfYamlParse' dist/index.html | head
```
