# План: разбиение монолитных HTML на исходные модули

Статус: план (не начат).  
Решения зафиксированы пользователем: «всё по рекомендованному» (см. раздел «Зафиксированные решения»).

## Зачем

- Снизить объём контекста для ИИ-агентов: не перечитывать 1.6 МБ на задачу.
- Упростить точечные правки и ревью (меньше случайных затрагиваний чужого кода).
- Подготовить почву для устранения дублирования desktop/mobile (самая дорогая часть поддержки).
- **Не цель:** ускорение рантайма приложения. На выходе по-прежнему монолитный HTML.

## Зафиксированные решения

- Выходы сборки остаются **монолитными** HTML.
- Web-артефакт по умолчанию: **desktop UI** (`dist/web-version.html`). Дополнительно собирать mobile web-артефакт (`dist/web-mobile.html`) для проверки/распространения.
- Собранные `reference/questforge-*.html` **не коммитить** как источник истины; source of truth — модули в `reference/src/`. Для локального запуска использовать сборку.
- Ассемблер — **python3** (уже зависимость `prepare-web.sh`), без новых зависимостей.
- Делить на **крупные модули по естественным швам**, не на десятки мелких файлов.
- Поведение/фичи не менять: только структурная миграция.
- Сначала Stage A (разрезание), потом Stage B (общий core). Не смешивать «разрезание» и «рефакторинг логики» в одном коммите.

## Текущее состояние (база)

- Источники: `reference/questforge-desktop.html` (~2939 строк), `reference/questforge-mobile.html` (~2956 строк).
- Сборка: `scripts/prepare-web.sh` берёт один источник (`QF_TARGET=android` → mobile, иначе desktop), инжектит маркеры `QF-REGISTRY-*`, `QF-DATA-*`, `QF-BUNDLED-PLUGINS-*`, дописывает `bridge.js` перед `</body>`, копирует в `dist/`.
- Tauri: `src-tauri/tauri.conf.json` (`frontendDist: ../dist`, `beforeBuildCommand: bash scripts/prepare-web.sh`).
- CI/сборка: `scripts/build-all.sh`, `.github/workflows/build-all-in-one.yml`.
- Контракт: `AGENTS.md` (single-file, маркеры, `</body>` последний, без внешних ресурсов, правка в оба файла).

## Целевая структура source

```text
reference/
  src/
    desktop/
      template.html      # каркас документа (doctype/head/meta/font hook)
      styles.css         # содержимое <style>...</style>
      body.html          # разметка <body> (без <script> и без </body></html>)
      app.js             # JS (см. этап B: может быть разбит на модули)
    mobile/
      template.html
      styles.css
      body.html
      app.js
    shared/              # появляется на Stage 4 (Stage B)
      ...
scripts/
  assemble.py            # детерминированная склейка source -> monolith html
  prepare-web.sh         # как сейчас: инъекции + bridge + fonts + dist
```

> Имена файлов — рекомендованные. Если агенту удобнее разбить `app.js` на 3–5 крупных JS-модулей уже на Stage 1 (например `registry.js`, `data.js`, `main.js`), это допустимо при соблюдении инвариантов ниже. Не дробить на мелкие файлы без необходимости.

## Инварианты (нельзя нарушать)

1. Маркеры `/*QF-REGISTRY-BEGIN*/…/*QF-REGISTRY-END*/`, `/*QF-DATA-BEGIN*/…/*QF-DATA-END*/`, `/*QF-BUNDLED-PLUGINS-BEGIN*/…/*QF-BUNDLED-PLUGINS-END*/` присутствуют в source и попадают в собранный HTML в корректных позициях. Содержимое зон по-прежнему генерируется `prepare-web.sh`.
2. `</body>` — последний значимый тег собранного HTML; `bridge.js` инжектится перед `</body>`.
3. Никаких внешних ресурсов/CDN/fetch в рантайме. Локальные шрифты — как сейчас (`reference/fonts/` → `dist/fonts/`).
4. Собранный HTML работает при открытии напрямую в браузере (file://) и в Tauri.
5. Desktop и mobile поведение не меняется (Stage A — механическая перестановка).
6. `data/registry.yaml`, `data/dictionaries/*.yaml`, `web/bridge.js` — не менять без отдельной причины.
7. Порядок конкатенации JS-модулей детерминирован и документирован (один общий глобальный scope).

## Карта артефактов (цель)

| Цель | Источник UI | Выход |
|---|---|---|
| Web (основной) | desktop | `dist/web-version.html` (+ совместимый `dist/index.html` при необходимости) |
| Web (mobile проверка) | mobile | `dist/web-mobile.html` |
| Linux/Windows (Tauri) | desktop | `dist/index.html` (frontendDist) |
| Android (Tauri, `QF_TARGET=android`) | mobile | `dist/index.html` (frontendDist) |

Конкретный механизм именования/копирования фиксируется в Stage 2.

## Порядок выполнения

1. **Stage 1 — Ассемблер + разрезание desktop/mobile (Stage A, механика).** ← НАЧАТЬ С ЭТОГО.
2. **Stage 2 — Сборка/таргеты/артефакты/CI.**
3. **Stage 3 — Документация/контракты/якоря.**
4. **Stage 4 — Общий shared-core desktop/mobile (Stage B, рефакторинг).**

Каждый этап — отдельная сессия/ветка работы агента, со своими проверками и коммитом(ами). Не начинать следующий этап, если текущий не собран и не проверен.

## Проверки (минимум на каждый этап)

```bash
bash scripts/agent-check-anchors.sh
git diff --check
# сборка (конкретные команды — в этапе)
```

Для этапов, меняющих source/сборку: собрать desktop и mobile варианты, открыть собранный HTML в браузере, выполнить смоук (проект открывается, блок добавляется, вкладка XML показывает правку, экспорт отдаёт файл).

## Ограничение процесса

- Правки вносить в ветку `slop` (не `main`), пушить в удалённый репозиторий после каждого этапа.
- `dist/` не коммитить.
- Перед коммитом читать `docs/agent/HANDOFF.md` и обновлять его по факту сделанного.
