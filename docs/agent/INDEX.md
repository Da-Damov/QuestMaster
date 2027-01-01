# INDEX — карта навигации QuestForge

Старт сессии: `AGENTS.md` → `docs/agent/HANDOFF.md` → этот файл → нужная карточка.
Якоря первичны, номера строк в карточках — ориентир на момент коммита.

## Область задачи → карточка → стартовая команда

| Область / симптом | Карточка | Стартовая grep-команда |
|---|---|---|
| Сборка `dist/`, ассемблер, зоны QF, маппинг словарей, bundled-плагины и встроенные проекты | `cards/build-pipeline.md` | `grep -n 'QF-REGISTRY-BEGIN\|QF-DATA-BEGIN\|QF-BUNDLED-PLUGINS-BEGIN\|QF-BUNDLED-PROJECTS-BEGIN' reference/src/desktop/30-registry-data-state.js reference/src/desktop/40-plugins.js scripts/prepare-web.sh` |
| Реестр тегов, `attributes`, справочники, палитра | `cards/registry-dicts.md` | `grep -n 'const TAGS={}\|buildPalette\|CATS\|TINT\|SYS_STEPS' reference/src/shared/31-registry-runtime.js; grep -n 'QF-REGISTRY-BEGIN\|QF-DATA-BEGIN' reference/src/desktop/30-registry-data-state.js` |
| Плагины: манифест YAML, установка, builtin/global bundled, экспорт expand | `cards/plugins.md` | `grep -n 'parsePluginManifest\|syncPluginTags\|pluginExpandNode\|pluginValidateNode' reference/src/shared/35-plugin-core.js; grep -n 'function openPlugins\|function removePlugin' reference/src/shared/39-plugin-shared.js; grep -n 'BUNDLED_PLUGINS\|PLUGIN_STORE_KEY' reference/src/desktop/40-plugins.js` |
| Экспорт квеста, `questXML/nodeXML/attrStr`, пустые строки | `cards/xml-export.md` | `grep -n 'function attrStr\|function nodeXML\|function questXML\|function zipStore\|function download' reference/src/shared/50-xml-core.js` |
| Импорт XML, парсер, валидатор, тексты ошибок | `cards/xml-import.md` | `grep -n 'function parseQuestXML\|function cleanWrappedXMLText\|function buildImportedProject' reference/src/shared/50-xml-core.js; grep -n 'function validate' reference/src/shared/50-validate.js` |
| Дерево шагов, палитра, DnD, уникальность системных шагов | `cards/step-tree.md` | `python3 scripts/qf-sym.py reference/src/desktop/60-ui1.js \| rg 'insertPal|makePresetNode|delBlk|openMoveTree'; grep -n 'dragstart\|drop' reference/src/desktop/60-ui4.js \| head` |
| Редактор опций/наград/условий, инспектор, поля | `cards/block-editor.md` | `python3 scripts/qf-sym.py reference/src/desktop/60-ui.js \| rg 'inspectorHTML|fieldHTML'; grep -n 'opt-mode\|rew-mode\|data-fkey' reference/src/desktop/60-ui4.js \| head` |
| Текст, маркеры `[RRGGBB]`/`[-]`, «Служебные символы» | `cards/text-editor.md` | `grep -n 'paintText\|stripMarkers\|textTokens' reference/src/shared/28-text-model-utils.js | head; grep -n 'toggle-syms\|ins-color' reference/src/desktop/60-ui4.js | head` |
| Tauri, `window.QF`/`__TAURI__`, сохранение/скачивание, фолбэки | `cards/tauri-bridge.md` | `grep -n 'window.QF\|__TAURI__\|pickImportFolder\|saveProjectFolder' web/bridge.js; grep -n 'function importProjectFromFolder' reference/src/shared/49-block-render.js` |
| Mobile: selbar, шторка, тап, тач-драг, color-scheme | `cards/mobile-ui.md` | `python3 scripts/qf-sym.py reference/src/mobile/60-ui.js \| rg 'renderSelbar|renderCanvas'; grep -n 'touchstart\|updateTouchDrop' reference/src/mobile/60-ui4.js \| head` |
| UI-ядро: делегация `data-act`, модалки, тосты, CSS/clip-path | `cards/ui-core.md` | `grep -n 'document.addEventListener("click"' reference/src/desktop/60-ui4.js; grep -n 'clip-path\|\.btn{' reference/src/desktop/10-styles.css \| head` |
| Настройки UI / визуальный редактор (preset/плотность/шрифт/панели) | `cards/ui-core.md`, `cards/project-storage.md` | `python3 scripts/qf-sym.py reference/src/desktop/60-ui3.js \| rg 'openUiEditor|syncUiEditorControls'; grep -n 'uied-' reference/src/desktop/60-ui4.js \| head` |
| Проекты, модель узлов, undo/redo, сохранение, дерево проекта | `cards/project-storage.md` | `grep -n 'const LS=\|modalStack\|modalGuard' reference/src/shared/31-registry-runtime.js; grep -n 'function load\|function commit\|function save\|function syncProjectFolder' reference/src/shared/39-plugin-shared.js; grep -n 'setSel\|pruneSel\|const ui=' reference/src/desktop/32-editor-state.js` |
| Формат XML-квестов игры: теги, атрибуты, шаблоны, авто-опции | `DOMAIN.md`, `../guide-quest-xml.md` | `grep -n 'name:\|key:' data/registry.yaml \| head` |
| Протокол сессии, багфикс, фичи, смоук, resume | `PROTOCOL.md` | `sed -n '1,120p' docs/agent/PROTOCOL.md` |
| Состояние передачи между сессиями | `HANDOFF.md` | `cat docs/agent/HANDOFF.md` |
| Плейбуки (скиллы OpenCode V2) | `.opencode/skills/*/SKILL.md` | `ls .opencode/skills` |
| Рецепты типовых фич (action/UI-setting/поле/плагин) | `.opencode/skills/feature/recipes/` | `ls .opencode/skills/feature/recipes` |
| Разведка и инвентаризация | `RECON.md` | `sed -n '1,80p' docs/agent/RECON.md` |
| Найти символ в JS и напечатать только его | `RECON.md` | `python3 scripts/qf-sym.py reference/src/desktop/60-ui.js \| grep -i render; python3 scripts/qf-slice.py reference/src/desktop/60-ui.js renderTree` |
| Быстрая сборка + якоря + headless-загрузка | `cards/build-pipeline.md` | `bash scripts/qf-build-check.sh` |
| План оптимизации по этапам (отдельные сессии) | `plans/optimization/README.md` | `cat docs/agent/plans/optimization/README.md` |
| Производительность, замеры «до/после», цели | `cards/performance.md` | `cat docs/agent/cards/performance.md; python3 scripts/qf-sym.py reference/src/desktop/60-ui1.js \| rg renderAll` |

## Карточки

- `cards/build-pipeline.md` — `scripts/assemble.py`, `scripts/prepare-web.sh`, source в `reference/src/`, зоны `QF-*`, `dist/`.
- `cards/registry-dicts.md` — `data/registry.yaml`, парсер `TAGS`/палитра (`shared/31-registry-runtime.js`), data-зоны в `30-registry-data-state.js`.
- `cards/plugins.md` — манифест YAML, установка, блоки `@plugin/block`, экспорт `expand` (`shared/35-plugin-core.js`, `shared/39-plugin-shared.js`, target `40-plugins.js` markers/globals).
- `cards/xml-export.md` — `attrStr`, `nodeXML`, `questXML`, ZIP/скачивание (`shared/50-xml-core.js`).
- `cards/xml-import.md` — `parseQuestXML/buildImportedProject` (`shared/50-xml-core.js`), `importProjectFromFolder` (`shared/49-block-render.js`), target-обвязка (`50-xml-io.js`), `validate` (`shared/50-validate.js`).
- `cards/step-tree.md` — палитра, добавление/удаление/дубли/перемещение, DnD (`60-ui.js`).
- `cards/block-editor.md` — инспектор, `fieldHTML`, option/reward, условия (`60-ui.js`).
- `cards/text-editor.md` — `paintText` (`shared/28-text-model-utils.js`), фокус/маркеры (`shared/31-registry-runtime.js`/`60-ui.js`).
- `cards/tauri-bridge.md` — мост, нативные диалоги/fs, браузерные фолбэки.
- `cards/mobile-ui.md` — `#selbar`, `#sheet`, `#mnav`, тач-жесты (mobile `60-ui.js`/`10-styles.css`).
- `cards/ui-core.md` — делегация, модалки, тосты, тема, CSS/геометрия, визуальный редактор UI.
- `cards/project-storage.md` — `S`, `LS`, undo/redo, `commit`, `save`, проекты.
- `cards/performance.md` — метрики «до/после» этапов оптимизации, методика `bench-snippet.js`, цели этапов 1–4.

## Обязательные проверки перед ответом

```bash
bash scripts/qf-build-check.sh
git diff --stat
git status --short
```

Смоук (вручную в браузере): собрать `bash scripts/prepare-web.sh`, открыть `dist/index.html`,
создать/открыть проект, добавить блок, убедиться, что вкладка XML обновилась, и скачать XML/ZIP.
