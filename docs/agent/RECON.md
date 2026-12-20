# RECON — разведка QuestForge

Состояние на начало работы: ветка `slop`, HEAD `674f028`, OpenCode `v2.5.1`.
`.gitignore` уже содержит `dist/` — менять не потребовалось.
В рабочем дереве ДО начала документации уже были незакоммиченные правки:
`AGENTS.md` (формат ответа), `reference/questforge-desktop.html` и
`reference/questforge-mobile.html` (по 1 строке: `paintText` для `q.gate.quest`),
сгенерированный `dist/` (ignored). Эти правки не наши и не коммитились.

Инвентаризация: отслеживаемые исходники вне `.git/` и `dist/`. Игнорируемые
артефакты (`src-tauri/target/`, `src-tauri/gen/android/app/build/`,
`ManualBuild/`, `node_modules/`) не перечислялись. Бинарные и ресурсные файлы
сгруппированы.

## Файлы

| Путь | Строк | Роль |
|---|---:|---|
| `AGENTS.md` | 58 | жёсткий контракт для агента |
| `data/registry.xml` | 261 | реестр тегов квестов: `<tag>`, `<attr>`, `<allowed>`, `<description>` |
| `data/dictionaries/items.json` | 2168 | справочник предметов (табличный JSON) |
| `data/dictionaries/mobs.json` | 597 | справочник мобов (номер, ru, системное имя) |
| `data/dictionaries/npcs.json` | 72 | справочник квестовых NPC (пары ru→id) |
| `data/dictionaries/pets.json` | 70 | справочник питомцев (в `prepare-web.sh` НЕ маппится) |
| `data/dictionaries/recipes_all.json` | 2105 | все рецепты |
| `data/dictionaries/recipes_cauldron.json` | 107 | рецепты котла |
| `data/dictionaries/recipes_furnace.json` | 239 | рецепты печи |
| `data/dictionaries/recipes_table.json` | 1691 | рецепты верстака |
| `reference/questforge-desktop.html` | 1609 | single-file десктопный редактор (HTML+CSS+JS) |
| `reference/questforge-mobile.html` | 1816 | single-file мобильный редактор |
| `scripts/prepare-web.sh` | 92 | генератор `dist/index.html` и `dist/bridge.js` |
| `scripts/build-all.sh` | 28 | сборка Tauri-бандлов (Linux/Windows/Android) |
| `scripts/sign-android.sh` | 17 | подпись APK |
| `web/bridge.js` | 123 | Tauri-мост: a.download, window.QF, compat-стили |
| `src-tauri/tauri.conf.json` | 40 | Tauri 2 конфиг (`withGlobalTauri: true`, `frontendDist: ../dist`) |
| `src-tauri/capabilities/default.json` | 21 | разрешения dialog/fs/shell |
| `src-tauri/Cargo.toml` | 27 | Rust-манифест |
| `src-tauri/Cargo.lock` | 4147 | lock-файл |
| `src-tauri/build.rs` | 3 | build script Tauri |
| `src-tauri/src/main.rs` | 6 | точка входа Rust |
| `src-tauri/src/lib.rs` | 18 | инициализация Tauri-приложения |
| `.github/workflows/build-all-in-one.yml` | 361 | CI-сборка (вызывает `scripts/prepare-web.sh`) |
| `xlsx2json.py` | 374 | конвертер `GigaListBS-10.xlsx` → `data/dictionaries/*.json` |
| `GigaListBS-10.xlsx` | — | исходная таблица-источник справочников (бинарник) |
| `.gitignore` | 59 | игнорирование `dist/`, target, артефактов |
| `LICENSE` | 661 | лицензия |
| `README.md` | 0 | пустой |
| `src-tauri/gen/android/**` (gradle, manifests, kotlin, res, icons) | — | Android-обвязка Tauri и иконки (ресурсы) |
| `src-tauri/icons/*.png|*.ico|*.icns` | — | иконки приложения (бинарники) |

Гайда `docs/guide-quest-xml.md` в репозитории **не обнаружено** (поиск по
`*guide*` вне build/target ничего не дал). `DOMAIN.md` составлен только по
`data/registry.xml`, `reference/*.html` и `scripts/prepare-web.sh`.

## Маркеры и зоны сборки

| Файл | `QF-REGISTRY-BEGIN` | `QF-REGISTRY-END` | `QF-DATA-BEGIN` | `QF-DATA-END` | `</body>` |
|---|---:|---:|---:|---:|---:|
| `reference/questforge-desktop.html` | 376 | 378 | 450 | 458 | 1609 |
| `reference/questforge-mobile.html` | 379 | 641 | 711 | 719 | 1816 |

- Desktop-зона реестра — пустой литерал `const REGISTRY_XML=``;`, mobile —
  встроенный XML с тегами `<attribute>` (262 строки). Парсер реестра читает
  селектор `attr,attribute` (desktop:384, mobile:645) — оба формата валидны.
- `scripts/prepare-web.sh` подменяет содержимое зон (regex с маркерами),
  добавляет `<script src="./bridge.js"></script>` перед `</body>`, кладёт
  результат в `dist/index.html`; `web/bridge.js` копируется в `dist/bridge.js`.
  `QF_TARGET=android` переключает исходник на `questforge-mobile.html`.
- Маппинг словарей в `prepare-web.sh`: `items.json→ITEMS`, `mobs.json→MOBS`,
  `npcs.json→NPC` (пары), `colors_text.json→COLORS`, `ui_ids.json→UIIDS`,
  `recipes_all/table/furnace/cauldron.json→RECIPES` (объединение),
  `sprites.json→SPRITES` (атлас→список). Отсутствующие файлы справочников
  молча пропускаются; константы без файла сохраняются как в HTML.
  В `data/dictionaries/` сейчас НЕТ `colors_text.json`, `ui_ids.json`,
  `sprites.json`; `pets.json` есть, но в маппинг не входит.

## Карта подсистем (desktop → mobile)

| Подсистема | Desktop (якорь / диапазон) | Mobile (якорь / диапазон) |
|---|---|---|
| CSS-тема, переменные | `<style>` 7–302; `:root` 8–19; `color-scheme` 14/19; select 30–32; `.btn` 37 | 7–291; `:root` 8–19; select 30–32; `.btn` 37; `.tree-foot` 95–96; `#sheet` 260–266 |
| Разметка | `<body>` 304–372 | `<body>` 293–376 (`#selbar` 343, `#sheet` 364, `#mnav` 359) |
| Скрипт | `<script>` 373–1608 | `<script>` 377–1814 |
| Парсер реестра | `const TAGS={}` 379; IIFE 380–395 | 642–658; `COND/STEP_TAGS/TPL_COND` 659–663 |
| Категории/палитра | `CATS` 401; `TINT` 408; `buildPalette` 420–448; `resolveTarget` 1017–1031; `shapeFor`/`SHAPES` 1027–1032; `renderPalette` 1033–1045 | `CATS` 664; `TINT` 665; `buildPalette` 682–710; `resolveTarget` 1287–1301; `renderPalette` 1303–1314 |
| Состояние/undo/сохранение | `STATE` 471–534; `seed` 535–586; `load` 587; `snap` 588; `restore` 589; `commit` 590; `undo/redo` 591–592; `save` 593–600; `queueFolderSave` 601–613; `syncProjectFolder` 615–637 | `STATE` 732–792; `seed` 793–844; `load` 845; `snap` 846; `restore` 849; `commit` 850; `undo/redo` 851–852; `save` 853–860; `queueFolderSave` 861–873; `syncProjectFolder` 875–897 |
| Модель проекта | `B/F/Q` 517–519; `proj/kidsOf` 636–637; `findIn/findTree/findBlk` 638–640; `activeQuest` 641; `allQuests` 642; `renameQuestRefs` 646–648; `uniqStepId` 649; `cloneIds` 650; `topSelected` 651–657 | `B/F/Q` 778–780; `proj/kidsOf` 896–897; `findIn/findTree/findBlk` 898–900; `activeQuest` 901; `allQuests` 902; `renameQuestRefs` 906–908; `uniqStepId` 910; `cloneIds` 911; `walkSkip` 909 |
| XML-экспорт | `attrStr` 658–665; `nodeXML` 666–676; `questXML` 677–682; `hlXML` 683–697; `xmlOfTag` 698–703 | `attrStr` 916–923; `nodeXML` 924–934; `questXML` 935–940; `hlXML` 941–955; `xmlOfTag` 956–961 |
| ZIP/скачивание | `crc32` 704; `zipStore` 705–714; `download` 715–717; `safeName` 716 | `crc32` 962; `zipStore` 963–972; `download` 973–975 |
| Импорт XML | `cleanWrappedXMLText` 718–728; `cleanMixedXMLText` 729–737; `parseQuestXML` 738–767; `buildImportedProject` 768–786; `finishImportProject` 787–796; `openImportInput` 797–823; `importProjectFromFolder` 824–857 | `cleanWrappedXMLText` 976–986; `cleanMixedXMLText` 987–995; `parseQuestXML` 996–1025; `buildImportedProject` 1026–1044; `finishImportProject` 1045–1054; `openImportInput` 1055–1081; `importProjectFromFolder` 1082–1115 |
| Валидатор | `validate` 858–917 | `validate` 1116–1176 |
| Рендер блоков/выбор | `sum` 919–940; `ctlHTML` 941; `label` 944–949; `blkHTML` 950–987; `renderCanvas` 988–1000; `renderTree` 1001–1016; `renderRight` 1126–1132; `renderAll` 1160–1170 | `sum` 1177–1198; `label` 1200–1205; `blkHTML` 1206–1243; `renderCanvas` 1244–1255; `renderSelbar` 1256–1270; `renderTree` 1271–1286; `renderAll` 1420–1441 |
| Инспектор/редакторы | `fieldHTML` 1049–1058; `cpickerHTML` 1059–1064; `inspectorHTML` 1075–1121; `problemsHTML` 1122–1123; `xmlTabHTML` 1124–1125 | `fieldHTML` 1318–1327; `cpickerHTML` 1328–1333; `inspectorHTML` 1344–1386; `problemsHTML` 1387–1388; `xmlTabHTML` 1389–1390 |
| Текст и цветовые маркеры | `paintText` 476–482; `stripMarkers` 483; `textTokens` 484–487; `stackAt/stackDiff/insertTokenIdx/replaceVisible/applyVisibleEdit/visibleUnits/serializeUnits/wrapVisibleColor` 489–515; `input` 1391–1399; `ins-color/ins-nl/toggle-syms` 1305–1337 | `paintText` 737–744; `textTokens` 745–748; `...` 750–775; `input` 1665–1676; `ins-color/ins-nl/toggle-syms` 1572–1611 |
| Модалки/тосты | `openModal` 1171; `closeModal` 1172; `openPrompt` 1173; `openConfirm` 1174; `openQuestRename` 1175–1180; `toast` 1181–1204; `openRegistry` 1208–1215 | `openModal` 1445; `closeModal` 1446; `openPrompt` 1447; `openConfirm` 1448; `openQuestRename` 1449–1454; `toast` 1455–1477; `openRegistry` 1481–1488; шторка `closeSheet` 1442, `ui.sheet` 1423/1436 |
| Дерево/палитра/мутации | `renderTree` 1001–1016; `insertPal` 1235–1243; `delBlk` 1244–1246; `deleteSelected` 1247–1251; `dupBlk` 1252–1254; `duplicateSelected` 1255–1260; `shiftBlk` 1261–1262; `openMoveTree` 1263–1266 | `renderTree` 1271–1286; `insertPal` 1508–1516; `delBlk` 1517–1519; `dupBlk` 1520–1522; `shiftBlk` 1523–1524; `openMoveTree` 1525–1527; `openMoveBlk` 1528–1534 |
| DnD | `dragstart` 1542–1553; `dragend` 1554; `dragover` 1555–1562; `drop` 1563–1595; `updateDrop` 1500–1533; `payloadSteps` 1495–1499 | Тач-драг: `touchstart` 1767–1774; `touchmove` 1775–1784; `touchend` 1785–1800; `touchcancel` 1801; `startTouchDrag` 1755–1766; `updateTouchDrop` 1717–1748; `tdCleanup` 1714–1716 |
| События-делегация | click 1278–1369; change 1370–1390; input 1391–1399; scroll 1400–1402; keydown 1403–1420; pointer 1421–1429; canvas/marquee 1431–1487 | click 1546–1643; change 1644–1664; input 1665–1673; scroll 1674–1676; keydown 1677–1688; pointer 1689–1697; canvas/tap 1699–1704; touch 1706–1802 |
| Tauri-мост | `syncProjectFolder` 615–637; `importProjectFromFolder` 824–857; `download` 715; `web/bridge.js` | `syncProjectFolder` 875–897; `importProjectFromFolder` 1082–1115; `download` 973; `web/bridge.js` |

## `data-act` и case в document-click

Все `data-act` из шаблонов имеют `case` в единственном `document`-обработчике
`click`. Формат: `действие — строка data-act / строка case` (desktop; mobile).

| action | desktop | mobile |
|---|---:|---:|
| `b-col` | 972 / 1300 | 1228 / 1567 |
| `b-del` | 942 / 1296 | 1269 / 1566 |
| `b-down` | 942 / 1295 | 1266 / 1565 |
| `b-dup` | 942 / 1296 | 1268 / 1566 |
| `b-up` | 942 / 1295 | 1265 / 1565 |
| `confirm-ok` | 1174 / 1365 | 1448 / 1639 |
| `copy-xml` | 1125 / 1338 | 1390 / 1612 |
| `cp-pre` | 1063 / 1306 | 1332 / 1573 |
| `cp-toggle` | 1086 / 1304 | 1351 / 1571 |
| `export` | 331 / 1340 | 316 / 1614 |
| `export-dst` | 1270 / 1362 | 1538 / 1636 |
| `export-xml` | 1095 / 1343 | 1360 / 1617 |
| `export-zip` | 1276 / 1341 | 1544 / 1615 |
| `fold` | 1011 / 1289 | 1281 / 1557 |
| `go-home` | 324 / 1283 | 313 / 1551 |
| `ins-color` | 1062 / 1330 | 1331 / 1604 |
| `ins-nl` | 1113 / 1335 | 1378 / 1609 |
| `modal-close` | 1171 / 1364 | 1445 / 1638 |
| `move-pick` | 1265 / 1324 | 1527 / 1598 |
| `new-folder` | 343 / 1309 | 328 / 1583 |
| `new-quest` | 344 / 1310 | 329 / 1584 |
| `node-del` | 1004 / 1321 | 1274 / 1595 |
| `node-move` | 1004 / 1323 | 1274 / 1597 |
| `node-rename` | 1004 / 1311 | 1274 / 1585 |
| `open-quest` | 1004 / 1288 | 1274 / 1556 |
| `opt-mode` | 1103 / 1326 | 1368 / 1600 |
| `pal-ins` | 1043 / 1287 | 1312 / 1555 |
| `pcat` | 1034 / 1286 | 1304 / 1554 |
| `prob-goto` | 1123 / 1344 | 1388 / 1618 |
| `proj-del` | 1156 / 1355 | 1415 / 1629 |
| `proj-dup` | 1155 / 1352 | 1414 / 1626 |
| `proj-import` | 316 / 1347 | 304 / 1621 |
| `proj-new` | 317 / 1349 | 305 / 1623 |
| `proj-new-choice` | 1158 / 1348 | 1417 / 1622 |
| `proj-open` | 1153 / 1346 | 1412 / 1620 |
| `proj-rename` | 1154 / 1351 | 1413 / 1625 |
| `prompt-ok` | 1173 / 1366 | 1447 / 1640 |
| `qrename-ok` | 1179 / 1314 | 1453 / 1588 |
| `quest-props` | 996 / 1290 | 1252 / 1558 |
| `redo` | 329 / 1284 | 336 / 1552 |
| `reg-dl` | 1214 / 1363 | 1487 / 1637 |
| `reg-sel` | 1209 / 1361 | 1482 / 1635 |
| `reg-tab` | 1213 / 1362 | 1486 / 1636 |
| `rew-mode` | 1106 / 1328 | 1371 / 1602 |
| `rtab` | 330 / 1285 | — (в mobile `mtab`) |
| `sel-clear` | 1079 / 1299 | — |
| `sel-del` | 1079 / 1298 | — |
| `sel-dup` | 1079 / 1297 | — |
| `sheet-close` | — | 365 / 1560 |
| `sheet-open` | — | 1264 / 1559 |
| `theme` | 315 / 1282 | 303 / 1550 |
| `toast-act` | 1182 / 1367 | 1456 / 1641 |
| `toggle-syms` | 1087 / 1305 | 1352 / 1572 |
| `undo` | 328 / 1284 | 335 / 1552 |
| `zoom-in` | 353 / 1307 | 339 / 1581 |
| `zoom-out` | 351 / 1308 | 338 / 1582 |
| `blk-move` | — | 1267 / 1574 |
| `blk-move-pick` | — | 1533 / 1575 |
| `mtab` | — | 356 / 1553 |
| `add-step` | case 1291, НЕТ `data-act="add-step"` в разметке | case 1561, НЕТ `data-act` |

Отличия наборов: desktop-only `rtab, sel-clear, sel-del, sel-dup`;
mobile-only `blk-move, blk-move-pick, mtab, sheet-close, sheet-open`.
`add-step` объявлен в switch, но кнопки/шаблона с ним не найдено (мёртвый код
либо подключается извне — не обнаружено).

## Экспорт / импорт — определения

- `attrStr(n)` — сериализация атрибутов по `TAGS[n.tag].attrs`; спец-правила
  для `option` (взаимоисключение `to/text` vs `auto/check/start`), `complete`
  (count vs quest/step), `reward` (по `mode`), `color` (имя вместо r/g/b/a).
- `nodeXML(n,dep)` — рекурсивный вывод; `sep = dep===1 && tag==="step" ? "\n\n" : "\n"`.
- `questXML(q)` — `<?xml ...?>`, `<quest npc title>`, опциональные `<complete>`
  и `<daily/>`, пустая строка, шаги через `\n\n`, `</quest>`.
- `parseQuestXML(text,file)` — DOMParser, проверка `parsererror`, root `quest`;
  `complete`/`daily` выносятся в `gate/daily`, остальные дети — шаги.
- `validate()` — кэш `_valCache`, возвращает массив `{sev,msg,q,file,uid}`;
  правила см. карточку `xml-import` и `DOMAIN.md`.

## `window.QF` / `window.__TAURI__` и фолбэки

| Место | Использование | Фолбэк |
|---|---|---|
| `web/bridge.js` | перехват `HTMLAnchorElement.prototype.click` для `blob:` + `a.download`; `T.dialog.save` + `T.fs.writeFile` | если мост недоступен/ошибка — исходный `origClick` (Blob+download) |
| `web/bridge.js` | `window.QF = {pickImportFolder, saveProjectFolder}` (только если `T` есть) | без Tauri `window.QF` не создаётся |
| `web/bridge.js` | compat-стили при отсутствии `color-mix` / `calc()` в `clip-path` | инлайн-стили `#qf-compat-mix`, `#qf-compat-clip` |
| desktop 620–621, mobile 880–881 | `syncProjectFolder`: `window.QF.saveProjectFolder(...)` | затем `window.__TAURI__.fs.writeFile/mkdir/remove`; если нет — ошибка → `queueFolderSave` тост «сохранено локально», данные уже в `localStorage` |
| desktop 825–827, mobile 1083–1085 | `importProjectFromFolder`: `window.QF.pickImportFolder()` | затем прямой `T.dialog.open` + `T.fs.readDir/readTextFile`; затем `<input webkitdirectory>` (`openImportInput`) |
| desktop 587/596/634, mobile 845/856/894 | `localStorage` ключ `questforge_v5` | try/catch, при ошибке — работа в памяти |
| `download()` (desktop 715, mobile 973) | создаёт `<a download>` с `URL.createObjectURL(blob)` | в Tauri перехватывается мостом; в браузере скачивается штатно |
| `beforeunload` (desktop 1596, mobile 1803) | `localStorage.setItem` + `syncProjectFolder(p)` если `p.dir` | `.catch(()=>{})` |

## Mobile-специфичное

- `REGISTRY_XML` — один шаблонный литерал строго внутри
  `/*QF-REGISTRY-BEGIN*/…/*QF-REGISTRY-END*/` (379–641), теги `<attribute>`.
  Старых массивов `PALETTE` с данными нет — палитра строится из реестра.
- `selbar` (`#selbar`, разметка 343, `renderSelbar` 1256–1270): при выбранном
  блоке показывает «Свойства», ↑, ↓, ⤴ (переместить), ⧉, ✕; для квеста —
  «⚙ Свойства». Скрывается при снятии выделения/выходе.
- Шторка `#sheet` (364–371): `ui.sheet`, `openModal` принудительно закрывает
  шторку; `renderAll` рендерит `inspectorHTML()` в `#sheetBody`.
- Навигация вкладками `#mnav` + `mtab` (tree/canvas/blocks/xml/check);
  `goTab(t)` закрывает шторку.
- Тач-взаимодействие: тап по блоку — выделение (1700–1704); долгое удержание
  ~320 мс (`touchstart` 1767, таймер `tdTimer`) и перетаскивание с ghost;
  после drag `suppressClick` на 350 мс. Перемещение блока также доступно
  кнопкой ⤴ → `openMoveBlk` 1528–1534 (модальный список допустимых мест).
- Клавиатурных шорткатов undo/redo/delete/Ctrl+S в mobile нет; keydown только
  `Escape`, Enter в модалках/`qrename`, easter egg `iddqd`.
- `color-scheme: dark` в `:root` и `light` в `[data-theme="light"]`;
  у `select/option/optgroup` явные цвета (строки 14, 19, 30, 32).
- `.btn { flex:none }` (37), `.tree-foot .btn { flex:0 1 auto }` (96).

## Отличия desktop ↔ mobile

| Аспект | Desktop | Mobile |
|---|---|---|
| Компоновка | 3 панели (дерево/холст/правая панель с вкладками) | одна вкладка `ui.mtab` + `#mnav`, шторка свойств, selbar |
| Выбор | клик, Ctrl+клик, marquee ЛКМ, `selIds` (множественный) | только один блок (`sel`), тап; множественного выбора нет |
| DnD | HTML5 dragstart/dragover/drop + `updateDrop` | touchstart/touchmove/touchend с удержанием 320 мс + `openMoveBlk` |
| Undo/redo/delete | кнопки + Ctrl+Z/Y/Shift+Z, Delete, Ctrl+S | только кнопки undo/redo и пункты selbar |
| Экспорт | `openExport` с `wide`-модалкой | `openExport` без `wide`, та же логика; `export-xml` в XML-вкладке |
| Разметка текста | `renderRight` сохраняет фокус текста | `renderAll` рендерит `#sheetBody`, сохраняет фокус |
| Реестр в reference | пустой `REGISTRY_XML` (заполняется только в `dist`) | встроенный XML-литерал `<attribute>` |

## Гипотезы и вопросы

1. `docs/guide-quest-xml.md` отсутствует — формат восстанавливался из реестра,
   валидатора, палитры и `scripts/prepare-web.sh`.
2. В `data/dictionaries/` нет `colors_text.json`, `ui_ids.json`, `sprites.json`,
   хотя `prepare-web.sh` их ожидает (просто пропускает). `pets.json` не
   маппится. Это зона `data/` — только зафиксировано, не правилось.
3. `reference/questforge-desktop.html` с пустым `REGISTRY_XML` при открытии
   напрямую в браузере показывает оверлей «Реестр тегов не загружен…» и бросает
   `QF: empty registry`. Рабочий desktop-вид получается через `prepare-web.sh`
   (`dist/index.html`). Нужно уточнить, считать ли это нормой для шаблона.
4. `case"add-step"` не имеет `data-act="add-step"` ни в одном файле.
5. В рабочем дереве есть незакоммиченные правки `reference/*.html` (2 строки,
   `paintText` у гейта) и `AGENTS.md` — они существовали до этой задачи.
6. Механика скиллов OpenCode V2 подтверждена официальной документацией
   (`https://opencode.ai/docs/skills/`) и установленной версией `v2.5.1`:
   проектные скиллы лежат в `.opencode/skills/<id>/SKILL.md`.
