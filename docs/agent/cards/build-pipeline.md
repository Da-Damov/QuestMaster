# Карточка: сборка и зоны QF

Актуально на момент коммита `0e4e5e0` (код `reference/`, `scripts/`, `web/`
не менялся). Назад: [INDEX](../INDEX.md).

## Назначение

`scripts/prepare-web.sh` превращает single-file HTML из `reference/` в
`dist/index.html` для Tauri/браузера: подставляет реестр и словари в зоны
`QF-*`, внедряет `bridge.js` перед `</body>`, копирует мост в `dist/`.

## Входной якорь

- `scripts/prepare-web.sh` — `# ── реестр ──`

## Быстрый вход

```bash
grep -n 'QF-REGISTRY-BEGIN\|QF-REGISTRY-END\|QF-DATA-BEGIN\|QF-DATA-END\|</body>' \
  reference/questforge-desktop.html reference/questforge-mobile.html scripts/prepare-web.sh
sed -n '1,92p' scripts/prepare-web.sh
```

## Границы и строки

| Файл | Что | Строки |
|---|---|---:|
| `scripts/prepare-web.sh` | выбор исходника, реестр, словари, мост | 1–92 |
| `scripts/prepare-web.sh` | выбор desktop/mobile (`QF_TARGET=android`) | 5–6 |
| `scripts/prepare-web.sh` | вставка `REGISTRY_XML` | 27–40 |
| `scripts/prepare-web.sh` | маппинг словарей | 42–64 |
| `scripts/prepare-web.sh` | зона `QF-DATA-*` | 66–86 |
| `scripts/prepare-web.sh` | `<script src="./bridge.js">` и запись `dist/` | 88–93 |
| `reference/questforge-desktop.html` | маркеры и `</body>` | 376/378, 450/458, 1609 |
| `reference/questforge-mobile.html` | маркеры и `</body>` | 379/641, 711/719, 1816 |
| `src-tauri/tauri.conf.json` | `frontendDist`, `beforeDev/BuildCommand`, `withGlobalTauri` | 1–40 |
| `.gitignore` | `dist/` уже игнорируется | — |

## Инварианты

- Зоны между `/*QF-REGISTRY-BEGIN*/…/*QF-REGISTRY-END*/` и
  `/*QF-DATA-BEGIN*/…/*QF-DATA-END*/` заменяются целиком; маркеры не двигать,
  не удалять и не добавлять внутрь код.
- `</body>` — последний тег исходника; мост вставляется перед ним.
- Реестр берётся из `data/registry.xml`; при отсутствии маркеров есть
  regex-фолбэк (`const REGISTRY_XML=\`…\`;`).
- Словари читаются из `data/dictionaries/*.json` только при наличии файла;
  отсутствующие молча пропускаются, старые `const` из HTML сохраняются, если
  для них нет нового значения (`keep`).
- Новый справочный список: файл JSON + строка маппинга здесь + константа внутри
  зоны `QF-DATA-*` (правило 8 `AGENTS.md`). Правки в `data/` — только после
  согласования с пользователем.
- `dist/` — генерируемый артефакт, не коммитится (`.gitignore`).

## Входы, выходы, структуры

- Входы: `reference/questforge-desktop.html` (или mobile при
  `QF_TARGET=android`), `data/registry.xml`, `data/dictionaries/*.json`,
  `web/bridge.js`.
- Выходы: `dist/index.html`, `dist/bridge.js`.
- Маппинг словарей (имена берутся из колонки «Системное имя», `npcs.json` —
  пары `[имя, русский перевод]`, `sprites.json` — атлас → список):
  `items.json→ITEMS`, `mobs.json→MOBS`, `npcs.json→NPC`,
  `colors_text.json→COLORS`, `ui_ids.json→UIIDS`,
  `recipes_all/table/furnace/cauldron.json→RECIPES` (объединение + сортировка),
  `sprites.json→SPRITES`.
- В текущем дереве отсутствуют `colors_text.json`, `ui_ids.json`,
  `sprites.json`; `pets.json` есть, но в маппинг не входит.

## Связи

- Реестр/справочники: [registry-dicts.md](registry-dicts.md).
- Мост Tauri и фолбэки: [tauri-bridge.md](tauri-bridge.md).
- Экспорт/импорт: [xml-export.md](xml-export.md), [xml-import.md](xml-import.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить словарь в сборку | `data/dictionaries/<имя>.json` + `scripts/prepare-web.sh` (список `file, const, fn`) + константа в `QF-DATA-*` |
| Поменять теги/атрибуты | `data/registry.xml` (не HTML-литерал) |
| Изменить подключение моста | `scripts/prepare-web.sh:88` |
| Проверить выбор mobile | `QF_TARGET=android bash scripts/prepare-web.sh` |
| Поменять Tauri-сборку | `src-tauri/tauri.conf.json` |

## Отличия desktop / mobile

- Desktop-исходник по умолчанию; `QF_TARGET=android` выбирает mobile.
- В desktop `REGISTRY_XML` — пустой литерал-заглушка; в mobile — встроенный
  XML с тегами `<attribute>` (парсер читает и `<attr>`, и `<attribute>`).
- Оба файла имеют одинаковые имена зон и один `</body>`.

## Локальный смоук-чек

```bash
bash scripts/prepare-web.sh
grep -n 'REGISTRY_XML\|const NPC=\|bridge.js' dist/index.html | head
QF_TARGET=android bash scripts/prepare-web.sh
grep -n 'bridge.js' dist/index.html
git status --short  # dist/ не должен появиться в изменениях
```
