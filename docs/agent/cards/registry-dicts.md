# Карточка: реестр тегов и справочники

Актуально на 2026-12-30 (ветка `slop`, после дедупликации 30/50 в shared). Назад: [INDEX](../INDEX.md).

## Назначение

Реестр `data/registry.yaml` — единственный источник описания тегов, их
атрибутов, категорий, семейств и допустимых детей. HTML-редакторы парсят его в
глобальный `TAGS` и строят из него палитру, инспектор, валидатор и экспорт.
Справочники `data/dictionaries/*.yaml` дают значения пикеров и datalist'ов.

## Входной якорь

- `reference/src/shared/31-registry-runtime.js` — `const TAGS={};`

## Быстрый вход

```bash
grep -n 'function qfYamlParse' reference/src/shared/29-qf-yaml.js
grep -n 'const TAGS={}\|buildPalette\|const CATS=\|const TINT=\|SYS_STEPS\|PRESET_HEX' reference/src/shared/31-registry-runtime.js
grep -n 'QF-REGISTRY-BEGIN\|QF-DATA-BEGIN' reference/src/desktop/30-registry-data-state.js reference/src/mobile/30-registry-data-state.js
sed -n '1,90p' data/registry.yaml
```

## Границы

| Файл | Что |
|---|---|
| `reference/src/shared/29-qf-yaml.js` | `qfYamlParse` (общий YAML-парсер) |
| `reference/src/shared/31-registry-runtime.js` | `TAGS`, парсинг `REGISTRY_YAML`, `COND/STEP_TAGS/PARAM_*`/`TPL_COND`, `CATS/TINT/catInfo/buildPalette/PALETTE`, `SYS_STEPS/PRESET_HEX`, helpers (`npcRu`/`clamp`/`hexToHsv`/`hsvToHex`/`$`/`$$`/`LS`), focus/modal state (`captureTextFocus`/`restoreTextFocus`/`modalStack`/`modalGuard`) |
| `reference/src/desktop/30-registry-data-state.js` | только зона `QF-REGISTRY-*` (`REGISTRY_YAML` заглушка) + зона `QF-DATA-*` (пустые `NPC/MOBS/ITEMS/RECIPES/COLORS/SPRITES/UIIDS/MUSIC`) |
| `reference/src/mobile/30-registry-data-state.js` | то же для mobile |
| `data/registry.yaml` | монолитный YAML-реестр (`tags[].attributes[]`) |
| `reference/src/desktop/60-ui1.js` / `reference/src/mobile/60-ui2.js` | просмотр реестра `openRegistry` / `GUIDE` |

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
  `scripts/prepare-web.sh` + константа в зоне `QF-DATA-*` в source `30-registry-data-state.js` обоих таргетов.
- Не менять зоны `QF-REGISTRY-*`/`QF-DATA-*` в `reference/src/desktop/30-registry-data-state.js reference/src/mobile/30-registry-data-state.js` вручную.

## Входы, выходы, структуры

- Вход: YAML-реестр (`data/registry.yaml`, поле `tags`).
- Выход парсера: `TAGS`, массивы/множества `COND`, `STEP_TAGS`, `PARAM_TAGS`,
  `PARAM_INNER`, `TPL_COND` (шаблон → имя условия).
- Категории отображения: `step`, `tpl`, `option`, `cond`, `act`, `text`,
  `journal`, `reward`, `fx`; неизвестная категория получает цвет из `catInfo`.
- Справочники загружаются в константы `ITEMS`, `MOBS`, `SPAWNERS` (список
  имён из `spawners.yaml`), `MOB_DATA` (`[номер, системное имя, русское имя]`
  из `mobs.yaml`), `NPC` (пары), `PETS` (пары), `RECIPES`, `COLORS`,
  `SPRITES` (объект атлас→массив), `UIIDS`.
- `QF_BLOCK_COLORS` (64 hex в порядке RGB32 из `colors.cs`) и
  `qfDataAttrHTML`/`qfIsSpawnerItem` в `shared/31-registry-runtime.js`
  обслуживают виджет `data` тегов с предметным атрибутом (`collect/remove/place`);
  реестр при этом не меняется (подписи формируются UI). По умолчанию виджет
  выключен и показывает только чекбокс «Расширенный режим» (`cdata-adv`);
  ключ `attrs.data` (даже `""`) включает контрол — см.
  [block-editor.md](block-editor.md).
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
| Изменить цвет/категорию блока | `CATS`/`TINT` в `reference/src/shared/31-registry-runtime.js` |
| Изменить стартовый набор палитры | `buildPalette` в `reference/src/shared/31-registry-runtime.js` |
| Изменить описание/помощь реестра | `GUIDE` / `openRegistry` в `reference/src/desktop|mobile/60-ui.js` |

## Отличия desktop / mobile

- Desktop/mobile source `30-registry-data-state.js` содержат только пустые заглушки зон `REGISTRY_YAML`/data; рабочий реестр/словари подставляются сборкой.
- Логика `qfYamlParse` → `TAGS` → `buildPalette`/CATS/TINT/SYS_STEPS общая и живёт в `reference/src/shared/31-registry-runtime.js` (YAML-парсер — в `29-qf-yaml.js`).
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
