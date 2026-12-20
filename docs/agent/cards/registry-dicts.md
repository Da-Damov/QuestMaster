# Карточка: реестр тегов и справочники

Актуально на момент коммита `0e4e5e0`. Назад: [INDEX](../INDEX.md).

## Назначение

Реестр `data/registry.xml` — единственный источник описания тегов, их
атрибутов, категорий, семейств и допустимых детей. HTML-редакторы парсят его в
глобальный `TAGS` и строят из него палитру, инспектор, валидатор и экспорт.
Справочники `data/dictionaries/*.json` дают значения пикеров и datalist'ов.

## Входной якорь

- `reference/questforge-desktop.html` — `const TAGS={};`

## Быстрый вход

```bash
grep -n 'const TAGS={}\|querySelectorAll("tag")\|querySelectorAll("attr,attribute")\|buildPalette\|const CATS=\|const TINT=' reference/*.html
sed -n '376,449p' reference/questforge-desktop.html
sed -n '1,261p' data/registry.xml
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| `reference/questforge-desktop.html` | пустой `REGISTRY_XML`, парсер `TAGS` | 376–379 |
| `reference/questforge-desktop.html` | IIFE парсера, оверлей при пустом реестре | 380–395 |
| `reference/questforge-desktop.html` | `COND`, `STEP_TAGS`, `PARAM_TAGS`, `PARAM_INNER`, `TPL_COND` | 396–400 |
| `reference/questforge-desktop.html` | `CATS`, `catInfo`, `TINT`, `buildPalette`, `PALETTE` | 401–449 |
| `reference/questforge-mobile.html` | встроенный `REGISTRY_XML` (`<attribute>`) | 380–641 |
| `reference/questforge-mobile.html` | парсер и производные | 642–663 |
| `reference/questforge-mobile.html` | `CATS`, `TINT`, `buildPalette`, `PALETTE` | 664–710 |
| `data/registry.xml` | реестр тегов (59 `<tag>`) | 1–261 |
| `reference/questforge-desktop.html` | просмотр реестра `openRegistry` / `GUIDE` | 1185–1215 |
| `reference/questforge-mobile.html` | просмотр реестра | 1459–1488 |

## Инварианты

- Парсер читает `doc.querySelectorAll("tag")` и вложенные
  `attr,attribute`: поддерживаются оба тега атрибутов.
- `TAGS[name] = {ru, cat, fam, kind, hasinside, text, condAttr, desc, attrs, allow}`;
  `attrs[i] = {k, ru, t, req, def, ph, list, opts}`.
- Если `TAGS` пуст — показывается оверлей «Реестр тегов не загружен…» и
  бросается `Error("QF: empty registry")`.
- `buildPalette` строит палитру из `TAGS`; в mobile нет старых массивов
  `PALETTE` с данными — только результат `buildPalette()`. `PALETTE` — `let`:
  плагины пересобирают её через `rebuildPalette()` (`syncPluginTags()`).
- Блоки плагинов добавляются в `TAGS` как `@<плагин>/<блок>` с полем `plug`
  и `base`; удалённый плагин помечает их `orphan`. См. [plugins.md](plugins.md).
- Спец-пресеты палитры: «Свой шаг» (`new_step`, desc + option `to:#close`);
  системные `#start`, `#end`, `#end_dark_side`; шаблоны `new_<tag>` с
  `intro/desc/finish`, `__cond`, `__rewards` (`reward exp 50`), кнопкой `#end`;
  «Кнопка» `to:#close,text:Ок`; «Авто-опция» `auto:"",check:"0.5"`;
  `rewards` `type:Display`; `reward` `mode:exp,exp:100`.
- `TAGS[...].allow` управляет вложенностью в палитре, DnD, мобильном переносе
  и валидаторе.
- Новые справочники — только через `data/dictionaries/<имя>.json` +
  `scripts/prepare-web.sh` + константа в зоне `QF-DATA-*`.
- Не менять зоны `QF-REGISTRY-*`/`QF-DATA-*` в `reference/*.html` вручную.

## Входы, выходы, структуры

- Вход: XML реестра (`<registry game="Cube Story" version="15.0">`).
- Выход парсера: `TAGS`, массивы `COND`, `STEP_TAGS`, множества `PARAM_TAGS`,
  `PARAM_INNER`, объект `TPL_COND` (шаблон → имя условия).
- Категории отображения: `step`, `tpl`, `option`, `cond`, `act`, `text`,
  `journal`, `reward`, `fx`; неизвестная категория получает цвет из `catInfo`.
- Справочники загружаются в константы `ITEMS`, `MOBS`, `NPC` (пары),
  `RECIPES`, `COLORS`, `SPRITES` (объект атлас→массив), `UIIDS`.
- При старте datalist'ы `dl-mob`, `dl-item`, `dl-recipe`, `dl-color`, `dl-ui`,
  `dl-npc`, `dl-quest` заполняются из этих констант.

## Связи

- Сборка и маппинг JSON: [build-pipeline.md](build-pipeline.md).
- Использование тегов в редакторе: [step-tree.md](step-tree.md),
  [block-editor.md](block-editor.md), [xml-export.md](xml-export.md).
- Семантика тегов и ограничений: [DOMAIN.md](../DOMAIN.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить/изменить тег или атрибут | `data/registry.xml` (только по согласованию) |
| Добавить значение пикера | `data/dictionaries/*.json` + маппинг `prepare-web.sh` |
| Изменить цвет/категорию блока | `CATS`/`TINT` в обоих HTML |
| Изменить стартовый набор палитры | `buildPalette` в обоих HTML |
| Изменить описание/помощь реестра | `GUIDE` / `openRegistry` в обоих HTML |

## Отличия desktop / mobile

- Desktop `REGISTRY_XML` пустой (заполняется сборкой), mobile содержит
  встроенную копию с `<attribute>` — оба варианта валидны для парсера.
- В mobile парсер и палитра сдвинуты на ~260 строк и разбиты иначе, логика
  `TAGS`/`buildPalette` та же.
- В desktop просмотр реестра — вкладка правой панели/модалка; в mobile — та же
  модалка `openRegistry`, вызывается из шторки/меню.

## Локальный смоук-чек

```bash
node --check /tmp/qf-desktop.js 2>/dev/null || true
python3 - <<'PY'
import re,pathlib
s=pathlib.Path('data/registry.xml').read_text()
print('tags:', len(re.findall(r'<tag\b', s)))
PY
# после сборки:
grep -c 'const TAGS={}' dist/index.html
grep -o 'Реестр тегов не загружен' dist/index.html
```
