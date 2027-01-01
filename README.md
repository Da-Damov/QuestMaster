# CubeQuestForge

Редактор квестов для Cube Story 15 (Tauri + single-file web UI).

## Сборка веб-артефактов

Source of truth — модули в `reference/src/` (desktop/mobile). `dist/` генерируется, не коммитится.

```bash
# Desktop (по умолчанию): dist/index.html + dist/web-version.html
bash scripts/prepare-web.sh

# Mobile / Android UI: dist/index.html + dist/web-mobile.html
QF_TARGET=android bash scripts/prepare-web.sh
# или: bash scripts/prepare-web.sh --target mobile
```

Скрипт также собирает монолит из `reference/src/<target>/` через `scripts/assemble.py`,
инжектит `data/registry.yaml`, `data/dictionaries/*.yaml`, bundled-плагины и `web/bridge.js`,
копирует шрифты в `dist/fonts/` для `dist/index.html` (Tauri), а в именованный web-артефакт
(`web-version.html` / `web-mobile.html`) встраивает шрифт data URI — он самодостаточен одним файлом.

Для Tauri (`frontendDist: ../dist`) используется `dist/index.html` выбранного таргета;
Linux/Windows сборки используют desktop по умолчанию, Android — `QF_TARGET=android`.
