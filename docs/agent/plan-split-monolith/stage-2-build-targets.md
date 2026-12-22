# Stage 2 — Сборка, таргеты, имена артефактов

Выполнять после успешного Stage 1.

## Цель

Закрепить новую схему сборки: source-модули → monolith → `dist/` артефакты под web/linux/win/android, без изменения поведения приложения.

## Зависимости

- Stage 1 завершён: `scripts/assemble.py` есть, `reference/src/desktop|mobile` есть, `prepare-web.sh` умеет собирать из source.

## Задачи

1. **Зафиксировать интерфейс `scripts/prepare-web.sh`.**
   - Поддержать явный режим/параметр (например `QF_TARGET=desktop|mobile|android` или `--target`), сохранив обратную совместимость с текущим `QF_TARGET=android`.
   - По умолчанию — desktop.
   - Поведение инъекций REGISTRY/DATA/BUNDLED и дописывания `bridge.js` не менять.

2. **Именование web-артефактов.**
   - Основной web: `dist/web-version.html` (desktop UI, монолит).
   - Mobile web: `dist/web-mobile.html` (монолит, для проверки/распространения).
   - Для Tauri-совместимости оставить `dist/index.html` как артефакт выбранного таргета сборки (desktop по умолчанию, mobile при android). Не ломать `frontendDist: ../dist`.
   - `dist/bridge.js` и `dist/fonts/` — как сейчас.

   Рекомендуемый способ: `prepare-web.sh` собирает `dist/index.html` (как сейчас) и дополнительно копирует/пишет именованный файл в зависимости от target; либо принимает флаг `--named-output`. Выбрать самый простой вариант без дублирования логики инъекций.

3. **Tauri / Android / Desktop совместимость.**
   - `src-tauri/tauri.conf.json` не менять без нужды (`frontendDist` остаётся `../dist`).
   - Убедиться, что `beforeBuildCommand`/`beforeDevCommand` (`bash scripts/prepare-web.sh`) работает с новой структурой.
   - Android-путь: сборка должна использовать mobile source (`QF_TARGET=android` или эквивалент). Проверить `scripts/build-all.sh` — он уже использует QF_TARGET; сохранить совместимость.

4. **`scripts/build-all.sh`.**
   - Проверить, что Linux/Windows собираются с desktop source, Android — с mobile.
   - При необходимости добавить явную установку `QF_TARGET` перед android-сборкой (если уже есть — не трогать).
   - Не добавлять новые зависимости.

5. **CI (`.github/workflows/build-all-in-one.yml`).**
   - Убедиться, что workflow не ссылается на удалённые `reference/questforge-*.html`.
   - Если workflow вызывает `prepare-web.sh` напрямую — достаточно совместимости скрипта.
   - Не менять логику публикации/матрицы, если это не требуется для новой структуры.

6. **Локальная команда для разработчика/агента.**
   - Задокументировать в README/stage (коротко): как собрать desktop web, mobile web, android dist.
   - Пример:
     - `bash scripts/prepare-web.sh` → desktop `dist/index.html` (+ `dist/web-version.html`)
     - `QF_TARGET=android bash scripts/prepare-web.sh` → mobile `dist/index.html` (+ `dist/web-mobile.html`)

## Не делать

- Не менять игровой XML/bridge/registry/data.
- Не менять UI/логику.
- Не менять `frontendDist` и структуру Tauri, если текущая работает.
- Не коммитить `dist/`.

## Проверки

```bash
bash scripts/prepare-web.sh
# ожидание: dist/index.html и dist/web-version.html существуют

QF_TARGET=android bash scripts/prepare-web.sh
# ожидание: dist/index.html (mobile) и dist/web-mobile.html существуют

bash scripts/agent-check-anchors.sh
git diff --check
```

Проверка содержимого:
- в `dist/index.html`/`web-version.html` есть `QF-REGISTRY-BEGIN/END`, `QF-DATA-BEGIN/END`, `QF-BUNDLED-PLUGINS-BEGIN/END`.
- перед `</body>` есть `<script src="./bridge.js"></script>`.
- `dist/bridge.js` и `dist/fonts/` на месте.

Ручной смоук: desktop web и mobile web открываются, базовый сценарий работает.

## Коммит

`build: support split-source targets and web-version artifacts`

(или эквивалентный по смыслу; если было несколько мелких коммитов — каждый с рабочим состоянием.)

## Критерий готовности

- Сборка desktop/mobile работает одной командой.
- Есть именованный web-артефакт `dist/web-version.html`.
- Tauri/android пути не сломаны.
- CI не зависит от старых monolith reference файлов.
