# Карточка: сборка и зоны QF

Актуально на 2027-01-01 (ветка `slop`). Назад: [INDEX](../INDEX.md).

## Назначение

Source of truth — `reference/src/shared/` + `reference/src/<target>/` (desktop/mobile).
`scripts/assemble.py` детерминированно склеивает shared + target части в монолитный HTML.
`scripts/prepare-web.sh` собирает source, подставляет YAML-реестр/словари/bundled-плагины
и встроенные проекты в зоны `QF-*`, внедряет `bridge.js` перед `</body>`, копирует мост/шрифты в `dist/`.

## Входной якорь

- `scripts/prepare-web.sh` — `# ── реестр ──`

## Быстрый вход

```bash
grep -n 'QF-REGISTRY-BEGIN\|QF-DATA-BEGIN\|QF-BUNDLED-PLUGINS-BEGIN\|QF-BUNDLED-PROJECTS-BEGIN' \
  reference/src/desktop/30-registry-data-state.js reference/src/desktop/40-plugins.js \
  reference/src/mobile/30-registry-data-state.js reference/src/mobile/40-plugins.js
ls reference/src/shared/
sed -n '1,120p' scripts/prepare-web.sh
sed -n '1,120p' scripts/assemble.py
python3 scripts/qf-sym.py reference/src/desktop/60-ui.js | grep -i render
bash scripts/qf-build-check.sh
```

## Границы

| Файл | Что |
|---|---|
| `scripts/assemble.py` | merge `reference/src/shared/*` + `reference/src/<target>/*` по basename, проверка маркеров/хвоста |
| `scripts/prepare-web.sh` | выбор target, вызов ассемблера, инъекции, bridge, fonts, named artifact |
| `scripts/qf-sym.py` / `scripts/qf-slice.py` | поиск JS-символов и печать только нужного диапазона строк (`qf_symbols.py` — общий парсер) |
| `scripts/qf-build-check.sh` | сборка desktop+mobile, якоря, `git diff --check`, headless-загрузка |
| `reference/src/shared/*.js` | общий JS: `28-text-model-utils.js`, `29-qf-yaml.js`, `31-registry-runtime.js`, `35-plugin-core.js`, `39-plugin-shared.js`, `45-ui-settings.js`, `49-block-render.js`, `50-validate.js`, `50-xml-core.js` |
| `reference/src/desktop/30-registry-data-state.js` | маркеры `QF-REGISTRY-*`, `QF-DATA-*` (данные/реестр-заглушка; runtime вынесен в shared) |
| `reference/src/desktop/32-editor-state.js` | target-состояние (`S/ui/sel*` desktop) |
| `reference/src/desktop/40-plugins.js` | маркеры `QF-BUNDLED-PLUGINS-*`/`QF-BUNDLED-PROJECTS-*` + mutable plugin globals + target UI-state/settings helpers |
| `reference/src/mobile/30-registry-data-state.js` | маркеры `QF-REGISTRY-*`, `QF-DATA-*` |
| `reference/src/mobile/32-editor-state.js` | target-состояние (`S/ui/touchDrag` mobile) |
| `reference/src/mobile/40-plugins.js` | маркеры `QF-BUNDLED-PLUGINS-*`/`QF-BUNDLED-PROJECTS-*` + mutable plugin globals + target UI-state/settings helpers |
| `reference/src/*/99-tail.html` | `</script></body></html>` (хвост для bridge-инъекции) |

## Инварианты

- Зоны `QF-REGISTRY-*`, `QF-DATA-*`, `QF-BUNDLED-PLUGINS-*`, `QF-BUNDLED-PROJECTS-*` заменяются целиком;
  маркеры не двигать/не удалять/не добавлять внутрь код.
- `</body>` — последний значимый тег собранного HTML; мост вставляется перед ним.
- Реестр берётся из `data/registry.yaml`; отсутствие обязательных маркеров/зон — явная ошибка сборки.
- Словари читаются из `data/dictionaries/*.yaml` (`rows: [...]`) только при наличии файла;
  отсутствующие молча пропускаются.
- Новый справочный список: YAML + маппинг в `prepare-web.sh` + константа внутри
  зоны `QF-DATA-*` в source JS-модулях обоих таргетов (правило 8 `AGENTS.md`).
- Bundled-плагины читаются из `data/plugins/builtin/*/` и `data/plugins/global/*/`
  (манифест YAML + quest-файлы), вшиваются как `const BUNDLED_PLUGINS=[...]`.
- Встроенные проекты читаются из `data/projects/builtin/*/` (папка-экспорт:
  `.questforge/project.json` обязателен + XML), вшиваются как `const BUNDLED_PROJECTS=[...]`
  (`[{folder,data}]`); нет папки/подпапок — пустой список, сборка не ломается.
- `dist/` — генерируемый артефакт, не коммитится.
- Сборка зависит от Python 3 + PyYAML (`python3 -c 'import yaml'`).
- `60-ui.js` таргета разбит на модули `60-ui*.js` (desktop: до `60-ui5.js`, mobile: до `60-ui6.js`); ассемблер склеивает их по basename.

## Входы, выходы, структуры

- Входы: `reference/src/<target>/*`, `data/registry.yaml`, `data/dictionaries/*.yaml`,
  `data/plugins/*`, `data/projects/builtin/*`, `web/bridge.js`, `reference/fonts/`.
- Выходы: `dist/index.html`, `dist/bridge.js`, `dist/fonts/`, именованный web-артефакт
  (`dist/web-version.html` для desktop, `dist/web-mobile.html` для mobile).
- Шрифты: `reference/fonts/JetBrainsMonoNF-base.woff2` (non-PUA) + `JetBrainsMonoNF-icons.woff2` (BMP PUA, U+E000-F8FF)
  — производные сабсеты официального `JetBrainsMonoNerdFont-Regular.woff2` (source, OFL; лежит рядом, в `dist/` не копируется).
  Пересборка сабсетов (dev-only): `scripts/subset-font.py` (fonttools+brotli).
- Именованный web-артефакт самодостаточен: `prepare-web.sh` встраивает data URI для всех `./fonts/*.woff2` из CSS;
  `dist/index.html` (Tauri) оставляет `./fonts/...` и использует `dist/fonts/`.
- Поведение web-артефактов `dist/`:
  - `dist/index.html` — результат последней сборки (таргет зависит от `QF_TARGET`);
    это же путь использует Tauri (`frontendDist`).
  - `dist/web-version.html` — последний desktop web-монолит.
  - `dist/web-mobile.html` — последний mobile web-монолит.
  - Именованные web-файлы не удаляются при сборке другого таргета (могут оставаться
    от предыдущей сборки этого же таргета) — `prepare-web.sh` только перезаписывает
    `index.html` и именованный файл текущего таргета.
  - Старые файлы в `dist/` можно удалить локально вручную перед проверкой; `dist/` не коммитится.
- Target: `QF_TARGET=desktop|mobile|android` (или `--target ...`), по умолчанию desktop;
  `android` = alias mobile.
- Маппинг словарей: `items.yaml→ITEMS`, `mobs.yaml→MOBS`, `npcs.yaml→NPC`,
  `pets.yaml→PETS`, `colors_text.yaml→COLORS`, `ui_ids.yaml→UIIDS`,
  `recipes_*.yaml→RECIPES` (объединение+сортировка), `sprites.yaml→SPRITES`.

## Связи

- Реестр/справочники: [registry-dicts.md](registry-dicts.md).
- Плагины: [plugins.md](plugins.md).
- Мост Tauri и фолбэки: [tauri-bridge.md](tauri-bridge.md).
- Настройки UI: [ui-core.md](ui-core.md), `reference/src/shared/45-ui-settings.js`.

## Типовая задача → куда править

| Задача | Где править |
|---|---|
| Добавить словарь в сборку | `data/dictionaries/<имя>.yaml` + `scripts/prepare-web.sh` (маппинг) + константа в `QF-DATA-*` в обоих source-модулях |
| Добавить встроенный проект | папка-экспорт в `data/projects/builtin/<имя>/`; сборка сама вшивает `BUNDLED_PROJECTS` |
| Поменять теги/атрибуты | `data/registry.yaml` (не source-литерал) |
| Изменить порядок/состав source-частей | файлы в `reference/src/<target>/` (лексикографический порядок) / `scripts/assemble.py` |
| Изменить подключение моста | `scripts/prepare-web.sh` (блок внедрения `bridge.js`) |
| Проверить mobile-сборку | `QF_TARGET=android bash scripts/prepare-web.sh` или `bash scripts/qf-build-check.sh` |
| Найти/прочитать один JS-символ | `python3 scripts/qf-sym.py <file>` → `python3 scripts/qf-slice.py <file> <symbol>` |
| Пересобрать шрифты (сабсеты) | `scripts/subset-font.py` (dev: fonttools+brotli) → `reference/fonts/*-base/icons.woff2`; обновить `@font-face` в `10-styles.css` обоих таргетов при смене имён/диапазонов |
| Поменять Tauri-сборку | `src-tauri/tauri.conf.json` / `src-tauri/Cargo.toml` |

## Отличия desktop / mobile

- Desktop-исходник по умолчанию; `QF_TARGET=android`/`mobile` выбирает mobile.
- В обоих таргетах `REGISTRY_YAML` — пустая заглушка между маркерами; рабочий реестр
  попадает в `dist/index.html` при сборке.
- Именованный артефакт: desktop → `web-version.html`, mobile → `web-mobile.html`.

## Локальный смоук-чек

```bash
bash scripts/prepare-web.sh
grep -n 'REGISTRY_YAML\|const NPC=\|bridge.js' dist/index.html | head
QF_TARGET=android bash scripts/prepare-web.sh
grep -n 'bridge.js' dist/index.html
git status --short  # dist/ не должен появиться в изменениях
```
