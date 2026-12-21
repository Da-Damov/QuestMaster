# Карточка: сборка и зоны QF

Актуально на момент этапа 5 YAML-миграции (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

`scripts/prepare-web.sh` превращает single-file HTML из `reference/` в
`dist/index.html` для Tauri/браузера: подставляет YAML-реестр, YAML-словари и
встроенные плагины в зоны `QF-*`, внедряет `bridge.js` перед `</body>`,
копирует мост в `dist/`.

## Входной якорь

- `scripts/prepare-web.sh` — `# ── реестр ──`

## Быстрый вход

```bash
grep -n 'QF-REGISTRY-BEGIN\|QF-REGISTRY-END\|QF-DATA-BEGIN\|QF-DATA-END\|QF-BUNDLED-PLUGINS-BEGIN\|QF-BUNDLED-PLUGINS-END\|</body>' \
  reference/questforge-desktop.html reference/questforge-mobile.html scripts/prepare-web.sh
sed -n '1,160p' scripts/prepare-web.sh
```

## Границы и строки

| Файл | Что | Строки (ориентир) |
|---|---|---:|
| `scripts/prepare-web.sh` | выбор исходника, реестр, словари, bundled-плагины, мост | 1–160 |
| `scripts/prepare-web.sh` | выбор desktop/mobile (`QF_TARGET=android`) | 5–8 |
| `scripts/prepare-web.sh` | вставка `REGISTRY_YAML` | ~43–59 |
| `scripts/prepare-web.sh` | маппинг словарей YAML | ~61–97 |
| `scripts/prepare-web.sh` | зона `QF-DATA-*` | ~99+ |
| `scripts/prepare-web.sh` | зона `QF-BUNDLED-PLUGINS-*` | ~после DATA, до `</body>` |
| `reference/questforge-desktop.html` | маркеры реестра/данных/bundled-плагинов и `</body>` | 412/414, 636/644, рядом с `PLUGIN_STORE_KEY`, 2526 |
| `reference/questforge-mobile.html` | маркеры реестра/данных/bundled-плагинов и `</body>` | 422/424, 644/652, рядом с `PLUGIN_STORE_KEY`, 2548 |
| `src-tauri/tauri.conf.json` | `frontendDist`, `beforeDev/BuildCommand`, `withGlobalTauri` | 1–40 |
| `.gitignore` | `dist/` игнорируется | — |

## Инварианты

- Зоны между `/*QF-REGISTRY-BEGIN*/…/*QF-REGISTRY-END*/`,
  `/*QF-DATA-BEGIN*/…/*QF-DATA-END*/` и
  `/*QF-BUNDLED-PLUGINS-BEGIN*/…/*QF-BUNDLED-PLUGINS-END*/` заменяются целиком;
  маркеры не двигать, не удалять и не добавлять внутрь код.
- `</body>` — последний тег исходника; мост вставляется перед ним.
- Реестр берётся из `data/registry.yaml`; при отсутствии маркеров есть
  regex-фолбэк (`const REGISTRY_YAML=\`…\`;`).
- Словари читаются из `data/dictionaries/*.yaml` (табличный формат `rows: [...]`)
  только при наличии файла; отсутствующие молча пропускаются, старые `const`
  из HTML сохраняются, если для них нет нового значения (`keep`).
- Новый справочный список: файл YAML + строка маппинга здесь + константа внутри
  зоны `QF-DATA-*` (правило 8 `AGENTS.md`). Правки в `data/` — только после
  согласования с пользователем.
- Bundled-плагины читаются из `data/plugins/builtin/*/` и `data/plugins/global/*/`
  (манифест YAML + quest-файлы по списку `quests`), вшиваются как
  `const BUNDLED_PLUGINS=[...]` в зону `QF-BUNDLED-PLUGINS-*`.
- `dist/` — генерируемый артефакт, не коммитится (`.gitignore`).
- Сборка зависит от Python 3 + PyYAML (`python3 -c 'import yaml'`).

## Входы, выходы, структуры

- Входы: `reference/questforge-desktop.html` (или mobile при
  `QF_TARGET=android`), `data/registry.yaml`, `data/dictionaries/*.yaml`,
  `web/bridge.js`.
- Выходы: `dist/index.html`, `dist/bridge.js`.
- Маппинг словарей (имена берутся из колонки «Системное имя», `npcs/pets` —
  пары `[имя, русский перевод]`, `sprites` — атлас → список):
  `items.yaml→ITEMS`, `mobs.yaml→MOBS`, `npcs.yaml→NPC`, `pets.yaml→PETS`,
  `colors_text.yaml→COLORS`, `ui_ids.yaml→UIIDS`,
  `recipes_all/table/furnace/cauldron.yaml→RECIPES` (объединение + сортировка),
  `sprites.yaml→SPRITES`.

## Связи

- Реестр/справочники: [registry-dicts.md](registry-dicts.md).
- Мост Tauri и фолбэки: [tauri-bridge.md](tauri-bridge.md).
- Экспорт/импорт: [xml-export.md](xml-export.md), [xml-import.md](xml-import.md).

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить словарь в сборку | `data/dictionaries/<имя>.yaml` + `scripts/prepare-web.sh` (список `file, const, fn`) + константа в `QF-DATA-*` |
| Поменять теги/атрибуты | `data/registry.yaml` (не HTML-литерал) |
| Изменить подключение моста | `scripts/prepare-web.sh` (блок внедрения `bridge.js`) |
| Проверить выбор mobile | `QF_TARGET=android bash scripts/prepare-web.sh` |
| Поменять Tauri-сборку | `src-tauri/tauri.conf.json` |

## Отличия desktop / mobile

- Desktop-исходник по умолчанию; `QF_TARGET=android` выбирает mobile.
- В обоих source-файлах `REGISTRY_YAML` — пустой литерал-заглушка; рабочий реестр
  попадает в `dist/index.html` при сборке.
- Оба файла имеют одинаковые имена зон и один `</body>`.

## Локальный смоук-чек

```bash
bash scripts/prepare-web.sh
grep -n 'REGISTRY_YAML\|const NPC=\|bridge.js' dist/index.html | head
QF_TARGET=android bash scripts/prepare-web.sh
grep -n 'bridge.js' dist/index.html
git status --short  # dist/ не должен появиться в изменениях
```
