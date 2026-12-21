# INDEX — карта навигации QuestForge

Старт сессии: `AGENTS.md` → `docs/agent/HANDOFF.md` → этот файл → нужная карточка.
Якоря первичны, номера строк в карточках — ориентир на момент коммита.

## Область задачи → карточка → стартовая команда

| Область / симптом | Карточка | Стартовая grep-команда |
|---|---|---|
| Сборка `dist/`, зоны QF, маппинг словарей, bundled-плагины, `</body>` | `cards/build-pipeline.md` | `grep -n 'QF-REGISTRY-BEGIN\|QF-REGISTRY-END\|QF-DATA-BEGIN\|QF-DATA-END\|QF-BUNDLED-PLUGINS-BEGIN\|</body>' reference/*.html scripts/prepare-web.sh` |
| Реестр тегов, `attributes`, справочники, палитра | `cards/registry-dicts.md` | `grep -n 'REGISTRY_YAML\|qfYamlParse\|const TAGS\|buildPalette\|QF-DATA' reference/*.html` |
| Плагины: манифест YAML, установка, builtin/global bundled, экспорт expand | `cards/plugins.md` | `grep -n 'BUNDLED_PLUGINS\|parsePluginManifest\|PLUGIN_MANIFEST_NAMES\|syncPluginTags\|pluginExpandNode\|openPlugins\|PLUGIN_STORE_KEY' reference/questforge-desktop.html` |
| Экспорт квеста, `questXML/nodeXML/attrStr`, пустые строки | `cards/xml-export.md` | `grep -n 'function attrStr\|function nodeXML\|function questXML\|function zipStore\|function download' reference/*.html` |
| Импорт XML, парсер, валидатор, тексты ошибок | `cards/xml-import.md` | `grep -n 'function parseQuestXML\|function cleanWrappedXMLText\|function validate' reference/*.html` |
| Дерево шагов, палитра, DnD, уникальность системных шагов | `cards/step-tree.md` | `grep -n 'SYS_STEPS\|uniqStepId\|function resolveTarget\|function insertPal\|dragstart\|touchstart' reference/*.html` |
| Редактор опций/наград/условий, инспектор, поля | `cards/block-editor.md` | `grep -n 'function inspectorHTML\|function fieldHTML\|opt-mode\|rew-mode\|data-fkey' reference/*.html` |
| Текст, маркеры `[RRGGBB]`/`[-]`, «Служебные символы» | `cards/text-editor.md` | `grep -n 'function paintText\|stripMarkers\|textTokens\|ui.syms\|toggle-syms\|ins-color' reference/*.html` |
| Tauri, `window.QF`/`__TAURI__`, сохранение/скачивание, фолбэки | `cards/tauri-bridge.md` | `grep -n 'window.QF\|__TAURI__\|localStorage\|function syncProjectFolder\|function importProjectFromFolder' reference/*.html web/bridge.js` |
| Mobile: selbar, шторка, тап, тач-драг, color-scheme | `cards/mobile-ui.md` | `grep -n 'selbar\|#sheet\|ui.sheet\|renderSelbar\|touchstart\|color-scheme' reference/questforge-mobile.html` |
| UI-ядро: делегация `data-act`, модалки, тосты, CSS/clip-path | `cards/ui-core.md` | `grep -n 'document.addEventListener("click"\|openModal\|function toast\|clip-path\|\.btn{' reference/*.html` |
| Проекты, модель узлов, undo/redo, сохранение, дерево проекта | `cards/project-storage.md` | `grep -n 'const LS=\|function seed\|function commit\|function undo\|function save\|function syncProjectFolder' reference/*.html` |
| Формат XML-квестов игры: теги, атрибуты, шаблоны, авто-опции | `DOMAIN.md`, `../guide-quest-xml.md` | `grep -n 'name:\|key:' data/registry.yaml \| head` |
| Протокол сессии, багфикс, фичи, смоук, resume | `PROTOCOL.md` | `sed -n '1,120p' docs/agent/PROTOCOL.md` |
| Состояние передачи между сессиями | `HANDOFF.md` | `cat docs/agent/HANDOFF.md` |
| Плейбуки (скиллы OpenCode V2) | `.opencode/skills/*/SKILL.md` | `ls .opencode/skills` |
| Разведка и инвентаризация | `RECON.md` | `sed -n '1,80p' docs/agent/RECON.md` |

## Карточки

- `cards/build-pipeline.md` — `scripts/prepare-web.sh`, зоны `QF-*`, `dist/`.
- `cards/registry-dicts.md` — `data/registry.yaml`, парсер `TAGS`, словари.
- `cards/plugins.md` — манифест YAML, установка, блоки `@plugin/block`, экспорт `expand`.
- `cards/xml-export.md` — `attrStr`, `nodeXML`, `questXML`, ZIP/скачивание.
- `cards/xml-import.md` — `parseQuestXML`, `buildImportedProject`, `validate`.
- `cards/step-tree.md` — палитра, добавление/удаление/дубли/перемещение, DnD.
- `cards/block-editor.md` — инспектор, `fieldHTML`, option/reward, условия.
- `cards/text-editor.md` — `paintText`, видимый текст vs raw-маркеры.
- `cards/tauri-bridge.md` — мост, нативные диалоги/fs, браузерные фолбэки.
- `cards/mobile-ui.md` — `#selbar`, `#sheet`, `#mnav`, тач-жесты.
- `cards/ui-core.md` — делегация, модалки, тосты, тема, CSS/геометрия.
- `cards/project-storage.md` — `S`, `LS`, undo/redo, `commit`, `save`, проекты.

## Обязательные проверки перед ответом

```bash
bash scripts/agent-check-anchors.sh
git diff --stat
git status --short
```

Смоук (вручную в браузере): открыть `dist/index.html` (после
`bash scripts/prepare-web.sh`), создать/открыть проект, добавить блок,
убедиться, что вкладка XML обновилась, и скачать XML/ZIP.
