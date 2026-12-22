# План миграции внутренней части на YAML

Цель: перевести внутренние исходные данные QuestForge на YAML там, где это формат источников/конфигов. Миграцию выполняют ИИ-агенты OpenCode 2, **по одному этапу за сессию**.

## Границы (важно)

- **XML квеста игры остаётся XML.** Это контракт игры и существующих `.quest`/`.xml`: импорт (`parseQuestXML`, `DOMParser`) + экспорт/превью (`questXML`/`nodeXML`) не меняем под этот рефактор.
- **JSON в localStorage/undo/snapshot остаётся.** Это внутренняя сериализация браузера (`JSON.stringify/parse`), не пользовательский формат исходников.
- **Внешних CDN/fetch/зависимостей в рантайме нет.** Всё инлайн в `reference/*.html`; приложение должно открываться напрямую в браузере.
- **Сборка:** `dist/index.html` генерируется `scripts/prepare-web.sh` из `reference/*.html` + данных в `data/`. Правки в `reference/*.html` и `data/`, не в `dist/`.
- **Обе сборки:** правки, затрагивающие логику, вносить в `reference/questforge-desktop.html` и `reference/questforge-mobile.html` синхронно.
- **QF-зоны:** `QF-REGISTRY-BEGIN/END` и `QF-DATA-BEGIN/END` — маркеры сборки; их не удалять и не двигать. Содержимое зон генерируется `prepare-web.sh`.

## Решения (зафиксированы)

- Плагинные манифесты: **только YAML** (`manifest.yaml`/`manifest.yml`/`plugin.yaml`/`plugin.yml`). JSON-формат манифестов **не поддерживаем** и не добавляем для него спец-ошибку (плагинов на JSON не существует).
- `data/registry.xml` → **один монолитный** `data/registry.yaml` (без разбиения на отдельные файлы/пакеты).
- В реестре поле атрибутов: `attr` → `attributes` (в YAML). Внутренние ключи атрибута (`key,ru,type,required,default,placeholder,list,options`) сохраняются.
- Словари `data/dictionaries/*.json` → `data/dictionaries/*.yaml` с сохранением табличной семантики (`rows: [...]`).
- YAML-парсер — маленький, встроенный инлайн (общее подмножество для реестра и манифестов). Не CDN.

## Этапы

| Этап | Файл | Цель | Зависимости |
|---|---|---|---|
| 1 | [stage-1-dictionaries.md](stage-1-dictionaries.md) | Словари `data/dictionaries/*.json` → `.yaml`, обновить `prepare-web.sh` | нет |
| 2 | [stage-2-registry.md](stage-2-registry.md) | `data/registry.xml` → монолитный `data/registry.yaml`, `attr`→`attributes`, runtime-парсинг YAML в обоих HTML | этап 1 желателен (общая YAML-инфра в Python уже есть) |
| 3 | [stage-3-plugin-manifests.md](stage-3-plugin-manifests.md) | Манифесты плагинов только YAML (JS), убрать JSON-путь | этап 2 желателен (общий JS YAML-парсер уже есть) |
| 4 | [stage-4-docs-smoke.md](stage-4-docs-smoke.md) | Доки/AGENTS/карточки/якоря, финальный смоук | после 1–3 |
| 5 | [stage-5-bundled-plugins.md](stage-5-bundled-plugins.md) | Встроенные плагины из `data/plugins/builtin/` и `data/plugins/global/` | после 1–4 |

Рекомендуемый порядок: 1 → 2 → 3 → 4 → 5. Этапы 2 и 3 можно объединить в одну сессию, если делать общий JS YAML-парсер сразу (но проще раздельно). Этап 5 — отдельная фича после миграции.

## Как запускать агентов (OpenCode 2)

Ниже — практический запуск для человека. Команды выполнять из корня репозитория:

```bash
cd /home/user/Проекты/CubeQuestForge
```

### Вариант A: интерактивная сессия (рекомендуется)

1. Откройте OpenCode в проекте:
   ```bash
   opencode
   ```
2. В новом чате вставьте промпт для нужного этапа (шаблоны ниже). Для каждого этапа — **новая сессия/новый чат**, чтобы контекст был чистым.
3. После завершения этапа проверьте результат руками (сборка + смоук), затем начните следующую сессию для следующего этапа.

### Вариант B: неинтерактивный запуск (CLI)

Если ваша версия OpenCode 2 поддерживает запуск с сообщением из CLI, используйте шаблон:

```bash
cd /home/user/Проекты/CubeQuestForge
opencode run "$(cat docs/agent/plan-yaml-migration/prompts/stage-1.txt)"
```

(Если команда `opencode run`/флаги отличаются в вашей установке — используйте `opencode --help` и подставьте актуальный синтаксис. Смысл тот же: передать промпт этапа в новую сессию.)

### Шаблоны промптов для этапов

#### Этап 1
```text
Прочитай AGENTS.md, docs/agent/HANDOFF.md, docs/agent/INDEX.md и docs/agent/plan-yaml-migration/stage-1-dictionaries.md. Выполни только этап 1 по этому плану. Не начинай этапы 2-4. Соблюдай AGENTS.md. Перед ответом выполни проверки из этапа и дай краткую сводку: что изменено / что не трогалось / проверки / коммиты.
```

#### Этап 2
```text
Прочитай AGENTS.md, docs/agent/HANDOFF.md, docs/agent/INDEX.md и docs/agent/plan-yaml-migration/stage-2-registry.md. Выполни только этап 2 по этому плану. Не начинай этапы 3-4. Соблюдай AGENTS.md. Перед ответом выполни проверки из этапа и дай краткую сводку: что изменено / что не трогалось / проверки / коммиты.
```

#### Этап 3
```text
Прочитай AGENTS.md, docs/agent/HANDOFF.md, docs/agent/INDEX.md и docs/agent/plan-yaml-migration/stage-3-plugin-manifests.md. Выполни только этап 3 по этому плану. Не начинай этап 4. Соблюдай AGENTS.md. Перед ответом выполни проверки из этапа и дай краткую сводку: что изменено / что не трогалось / проверки / коммиты.
```

#### Этап 4
```text
Прочитай AGENTS.md, docs/agent/HANDOFF.md, docs/agent/INDEX.md и docs/agent/plan-yaml-migration/stage-4-docs-smoke.md. Выполни только этап 4 по этому плану. Соблюдай AGENTS.md. Перед ответом выполни проверки из этапа и дай краткую сводку: что изменено / что не трогалось / проверки / коммиты.
```

#### Этап 5
```text
Прочитай AGENTS.md, docs/agent/HANDOFF.md, docs/agent/INDEX.md и docs/agent/plan-yaml-migration/stage-5-bundled-plugins.md. Выполни только этап 5 по этому плану. Соблюдай AGENTS.md. Перед ответом выполни проверки из этапа и дай краткую сводку: что изменено / что не трогалось / проверки / коммиты.
```

## Правила для каждого агента

- Работать только в рамках своего этапа.
- Не трогать `QF-REGISTRY-BEGIN/END`, `QF-DATA-BEGIN/END` как маркеры (только через сборку/оговорённую замену содержимого).
- Не менять формат игрового XML квеста, тексты валидатора без причины, экспорт/импорт семантику.
- После этапа: `bash scripts/prepare-web.sh`, `bash scripts/agent-check-anchors.sh` (если применимо), `git diff --check`, ручной смоук.
- Коммит + push после завершённого этапа (по договорённости проекта; см. AGENTS.md).
- Если этап упирается в неоднозначность — остановиться и записать вопрос в ответе/`docs/OPEN_QUESTION.md`, не гадать.
