# Этап 3 — Манифесты плагинов: только YAML

## Цель

Сделать формат манифеста плагина только YAML. JSON-манифесты не поддерживать. JSON-парсер/ветку для манифестов не добавлять и не оставлять как поддерживаемый формат.

## Затрагиваемые файлы

- `reference/questforge-desktop.html`
- `reference/questforge-mobile.html`
- (опционально) тестовая папка-плагин для ручного смоука локально, не коммитить мусор

Не трогать: формат игрового XML, реестр/словари (если уже сделаны), экспорт квестов.

## Текущее состояние (якоря)

Desktop (`reference/questforge-desktop.html`):
- `PLUGIN_MANIFEST_NAMES=["manifest.json","plugin.json","questforge-plugin.json"]` (~574)
- `parsePluginManifest(text,sourceName)` (~666) — `JSON.parse(...)` + `validatePluginManifest(...)`
- `loadPluginsFromEntries(...)` (~718+) ищет манифест по `PLUGIN_MANIFEST_NAMES`
- Ошибка: `Некорректный JSON: ...` / `Не найден manifest.json ...`

Mobile — те же функции (сдвинутые строки).

## Шаги

1. **Переключить имена манифестов на YAML.**
   - `PLUGIN_MANIFEST_NAMES = ["manifest.yaml","manifest.yml","plugin.yaml","plugin.yml"]`
   - Не включать `.json`.

2. **Переключить парсинг на YAML.**
   - В `parsePluginManifest(text,sourceName)`:
     - убрать BOM (`replace(/^\uFEFF/,"")` можно оставить)
     - парсить через общий `parseYAML`/`qfYamlParse` (из этапа 2; если этап 2 не выполнен — реализовать общий helper здесь и потом переиспользовать в этапе 2)
   - Ошибка парсинга должна быть нейтральной/про YAML (например `Некорректный YAML: ...`), без упоминания поддержки JSON.

3. **Не добавлять спец-обработку JSON.**
   - Не делать fallback на `JSON.parse`.
   - Не добавлять сообщение вида «JSON не поддерживается» (по решению пользователя).

4. **Обновить тексты диагностики.**
   - `Не найден manifest.json (или plugin.json) ...` → `Не найден manifest.yaml (или plugin.yaml) ...`
   - Аналогично в desktop и mobile.

5. **Схема манифеста (YAML).**
   Поддерживаемая структура (как сейчас, только YAML):
   ```yaml
   name: my-plugin
   version: "1.0.0"
   author: ""
   description: ""
   blocks:
     - name: my_block
       ru: Мой блок
       category: act
       description: ""
       attributes:
         - key: foo
           ru: Foo
           type: text
           required: false
           default: ""
       expand: |
         <spawn .../>
   quests:
     - quests/example.xml
   ```
   - Для единообразия с реестром использовать `attributes` (основное имя).
   - Поле `attrs` в манифесте не требуется (JSON не поддерживаем). Можно не усложнять код дополнительными alias-ами.

6. **Сохранить остальную логику плагинов без изменений.**
   - `validatePluginManifest`, `loadPluginsFromEntries`, `syncPluginTags`, `pluginExpandNode`, экспорт квестов плагинов, глобальные/локальные плагины — без смысловых изменений.

## Не делать

- Не добавлять поддержку JSON.
- Не добавлять ошибку «используйте JSON/YAML» или специальное сообщение про JSON.
- Не менять игровой XML.
- Не менять структуру хранения установленных плагинов в localStorage (там внутри может оставаться JSON-сериализация браузера — это нормально).

## Проверки перед коммитом

```bash
bash scripts/prepare-web.sh
bash scripts/agent-check-anchors.sh
git diff --check
git diff --stat
```

Ручной смоук (`dist/index.html`):
- Создать временную папку плагина с `manifest.yaml` и простым блоком (`expand: |`).
- Импортировать через `🧩 Плагины` → плагин появляется.
- Блок виден в палитре, вставляется, поля видны в инспекторе.
- Экспорт разворачивает `expand` в нормальный XML.
- Плагин с `quests:` добавляет файлы в экспорт/синк (если проверяется).

## Формат коммита

`plugins: switch plugin manifests to yaml-only`
