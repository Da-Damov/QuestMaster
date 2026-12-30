# HANDOFF

Обновлён: 2026-12-30. Ветка `slop`.

## Текущее состояние

- Редактор квестов Cube Story 15: desktop + mobile, чистый JS/CSS/HTML, без внешних зависимостей.
- Source of truth: `reference/src/shared/` + `reference/src/desktop|mobile/`; старые монолиты `reference/questforge-*.html` удалены.
- Сборка: `bash scripts/prepare-web.sh` (desktop) / `QF_TARGET=android bash scripts/prepare-web.sh` (mobile). Ассемблер: `scripts/assemble.py`. Выход: `dist/index.html` + именованный web-артефакт; `dist/` не коммитится.
- Реестр — `data/registry.yaml`; словари — `data/dictionaries/*.yaml`; встроенные плагины — `data/plugins/builtin|global/*` (манифест YAML). В source эти данные подставляются в зоны `QF-REGISTRY/DATA/BUNDLED-PLUGINS`.

## Что уже сделано (сводно)

- Агентская навигация: `AGENTS.md`, `docs/agent/{INDEX,DOMAIN,PROTOCOL,RECON,HANDOFF}.md`, карточки `docs/agent/cards/*.md`, скиллы `.opencode/skills/*`.
- Split monolith: `reference/src/` + `scripts/assemble.py` + target-aware `scripts/prepare-web.sh` (Stage 1–3).
- Shared-core (Stage 4): вынесены `28-text-model-utils.js`, `29-qf-yaml.js`, `35-plugin-core.js`, `45-ui-settings.js`, `50-validate.js`, `50-xml-core.js`; target-обвязка осталась в `30/40/50/60`.
- YAML-миграция: словари/реестр/манифесты плагинов на YAML, рантайм-парсер `qfYamlParse`.
- Плагины: установка/хранение/блоки `@plugin/block`/expand при экспорте/диагностика/проектные и глобальные плагины/квесты плагинов в ZIP+sync.
- UI settings: настройки вида, пресеты, экспорт/импорт настроек JSON, визуальный редактор интерфейса (desktop полноэкранный, mobile безопасный поднабор), персистентность `uiState`.
- Чистки/фиксы: удалены лишние поясняющие надписи UI; исправлены overflow desktop/mobile, `--muted`→`--dim`, лимит `dragHoldMs`, дубли обработчиков настроек.
- Фикс плагинов (2026-12-26): вставка блока глобального плагина больше не добавляет дублирующий локальный ref в проект (`insertPal`/drop в desktop+mobile проверяют `pl.global/builtin`); чекбоксы глобальных плагинов в настройках проекта/нового проекта получили фиксированную ширину (`width:auto;flex:0 0 auto`) вместо растягивания на 100%.
- Экспорт/выход (2026-12-29): `go-home-confirmed` в desktop закрывает модалку подтверждения; в окне экспорта desktop+mobile три режима — только JSON, только XML (ZIP без `.questforge/project.json`) и JSON+XML (ZIP).
- Проекты/корзина (2026-12-30): убран фантомный проект «Мой проект»; `load()` принимает пустой `projects: []`, удаление/корзина последнего проекта оставляют `S.projects=[]`, `S.pid=null`, `renderAll()` переводит в home. Корзина — 3 ряда на карточку, массовый выбор `trashSel` по ключу `deletedAt|project.id`, «Выбрать все»/«Удалить выбранные (N)»; подтверждения идут стеком слоёв (`pushModal`/`openLayerConfirm`/`cancelModalLayer`/`confirmModalLayer`), отмена не закрывает корзину.
- Свайпы разделов (2026-12-30): в mobile `#stage` свайп влево/вправо переключает видимые вкладки `#mnav` (`S.swipeTabs`, порог `S.swipeTabsPx` 20–200 px, по умолчанию 60); вынесено в визуальный редактор (mobile-модалка и desktop `#uiEdPage`, секция «Навигация»), учитывается в normalize/reset/export/import настроек. Анимация перехода (2026-12-30): `S.swipeAnim` (вкл/выкл), `S.swipeAnimType` (`slide`/`parallax`/`fade`/`zoom`), `S.swipeAnimMs` (80–800, шаг 10), `S.swipeFollow` (живое следование за пальцем с превью целевой вкладки); при отключённой анимации — мгновенное переключение; controls `uied-swipe-anim*`/`uied-swipe-follow` в обоих таргетах. Задержка анимации на больших проектах (2026-12-30): `beginTabFx` не рендерит цель синхронно, `renderTabContent` цели запускается один раз после старта settle-анимации (2×rAF/fallback 120 мс), `endTabFx` при commit переключает панели/nav/`persistUiState` без полного `renderAll()`; `focus` исключает `check` из свайп-порядка.
- Главное меню (2026-12-30): кнопка создания в списке проектов переименована в «Добавить проект» desktop/mobile; в mobile `.newCard:active` подсвечивает обводку `--acc` как карточки проектов. Заголовок окна выбора — «Добавить проект»; в окне «Импорт проекта» кнопки «Проект JSON» и «Папка XML» сгруппированы в одну строку, «← Назад» без изменений.
- Подтверждения/UI (2026-12-30): настройки `confirmRenameProject/Folder/Quest/ResetView` в `QF_PROGRAM/BOOL_SETTING_KEYS`, `normalizeSettings`/`resetAllSettings` и разделе «Предупреждения»; guard выхода без сохранения для `#psName`, промптов переименования проекта/папки и `openQuestRename` через `modalGuard`/`requestModalClose` (отмена/X/Esc/фон/Android Back возвращают к вводу); «Сбросить вид» (`uied-reset`/`settings-reset-view`) подтверждается по `confirmResetView`; caret папок 20px desktop/22px mobile; диалог настроек «Программы/Проекта» центрирован.
- Контекст/сборка (2026-12-30): шрифт `JetBrainsMono NF` вынесен из `10-styles.css` обоих таргетов в `./fonts/JetBrainsMonoNerdFont-Regular.woff2` (файл уже копируется `prepare-web.sh` в `dist/fonts/`); data URI убран, CSS-файлы уменьшились с ~1,4 МБ до ~33 КБ.
- Агентский тулинг (2026-12-30): добавлены `scripts/qf-symbols.py`, `scripts/qf-sym.py` (top-level JS-символы с диапазонами строк), `scripts/qf-slice.py` (печать одного символа), `scripts/qf-build-check.sh` (сборка desktop+mobile + якоря + headless-загрузка); команды прописаны в `AGENTS.md`, `INDEX.md`, `PROTOCOL.md`, `RECON.md`, карточке `build-pipeline.md` и скиллах.

## Ключевые якоря

- Shared: `reference/src/shared/28-text-model-utils.js` (`esc`/`paintText`/`stripMarkers`/text tokens/`clone`/`uid`/`B`/`F`/`Q`), `29-qf-yaml.js` (`qfYamlParse`), `35-plugin-core.js` (plugin parse/expand/validate/diag + storage/project-plugin helpers), `45-ui-settings.js` (UI settings keys/apply/preset/export-import), `50-validate.js` (`validate`), `50-xml-core.js` (`attrStr`/`nodeXML`/`questXML`/`hlXML`/zip + import core).
- Desktop: `30-registry-data-state.js` (state/registry/data zones), `40-plugins.js` (bundled marker + UI/state mix), `50-xml-io.js` (import-обвязка), `60-ui.js` (UI/делегация/визуальный редактор), `99-tail.html`.
- Mobile: те же роли в `reference/src/mobile/*`; есть `#selbar/#sheet/#mnav`, touch-drag, безопасный visual-editor subset.
- Сборка/мост: `scripts/assemble.py`, `scripts/prepare-web.sh`, `web/bridge.js` (`window.QF`, `__TAURI__`, `saveSettingsFile`).

## Открытые вопросы / следующий шаг

- Открытые вопросы: `docs/OPEN_QUESTION.md` (removePlugin в target, смешанный блок в 40-plugins.js, ручной смоук).
- При изменении якорей/подсистем обновлять карточку + `INDEX.md`/`HANDOFF.md`.
- Перед релизными правками: ручной смоук desktop+mobile (импорт/валидация/маркеры/плагины/настройки UI/экспорт).
