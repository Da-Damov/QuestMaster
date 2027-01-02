#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${QF_TARGET:-desktop}"
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET="${2:?--target requires a value}"; shift 2 ;;
    --target=*) TARGET="${1#--target=}"; shift ;;
    -h|--help)
      echo "Usage: bash scripts/prepare-web.sh [--target desktop|mobile|android]"
      echo "  Env: QF_TARGET=desktop|mobile|android (default: desktop)."
      echo "  Outputs: dist/index.html (+ dist/web-version.html for desktop, dist/web-mobile.html for mobile), dist/bridge.js, dist/fonts/"
      exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done
case "$TARGET" in
  android|mobile) TARGET="mobile" ;;
  desktop|"") TARGET="desktop" ;;
  *) echo "Unknown target: $TARGET (expected desktop|mobile|android)" >&2; exit 2 ;;
esac

mkdir -p dist
TMP="$(mktemp /tmp/qf-assemble.XXXXXX.html)"
trap 'rm -f "$TMP"' EXIT
python3 scripts/assemble.py --target "$TARGET" --out "$TMP"

python3 - "$TMP" "$TARGET" <<'PY'
import json, re, sys, pathlib

try:
    import yaml
except Exception as e:
    print('  [!] PyYAML is required for build: python3 -m pip install pyyaml', file=sys.stderr)
    raise

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='backslashreplace')
    sys.stderr.reconfigure(encoding='utf-8', errors='backslashreplace')
except Exception:
    pass

src = pathlib.Path(sys.argv[1])
html = src.read_text(encoding='utf-8')
target = sys.argv[2]
D = pathlib.Path('data')

def rows(name):
    p = D/'dictionaries'/name
    if not p.exists(): return None
    raw = yaml.safe_load(p.read_text(encoding='utf-8')) or {}
    tr = lambda s: s.strip() if isinstance(s, str) else s
    return [{tr(k): tr(v) for k, v in r.items()} for r in raw.get('rows', [])]

def names(rs): return [r['Системное имя'] for r in rs if r.get('Системное имя')]
def pairs(rs): return [[r['Системное имя'], r.get('Русский перевод', r['Системное имя'])] for r in rs if r.get('Системное имя')]
def mobdata(rs):
    out = []
    for i, r in enumerate(rs):
        nm = r.get('Системное имя')
        if not nm: continue
        num = r.get('Номер', i)
        try: num = int(str(num).strip())
        except Exception: num = i
        out.append([num, nm, r.get('Русский перевод', nm)])
    return out
J = lambda v: json.dumps(v, ensure_ascii=False)

# ── реестр ──
reg = D/'plugins'/'builtin'/'System'/'registry.yaml'
if not reg.exists():
    reg = D/'registry.yaml'
if reg.exists():
    body = reg.read_text(encoding='utf-8').rstrip()
    new = 'const REGISTRY_YAML=`' + body + '`;'
    m = re.search(r'/\*QF-REGISTRY-BEGIN\*/[\s\S]*?/\*QF-REGISTRY-END\*/', html)
    if not m:
        raise SystemExit('  [!] REGISTRY_YAML: маркеры /*QF-REGISTRY-BEGIN*/…/*QF-REGISTRY-END*/ не найдены в собранном HTML')
    html = html[:m.start()] + '/*QF-REGISTRY-BEGIN*/\n' + new + '\n/*QF-REGISTRY-END*/' + html[m.end():]
    print('  [ok] REGISTRY_YAML (маркеры)')

# ── словари ──
consts = {}
for file, const, fn in [
    ('items.yaml',       'ITEMS',   names),
    ('mobs.yaml',        'MOBS',    names),
    ('spawners.yaml',    'SPAWNERS',names),
    ('npcs.yaml',        'NPC',     pairs),
    ('pets.yaml',        'PETS',    pairs),
    ('colors_text.yaml', 'COLORS',  names),
    ('ui_ids.yaml',      'UIIDS',   names),
    ('music.yaml',       'MUSIC',   names),
]:
    rs = rows(file)
    if rs is not None: consts[const] = J(fn(rs))

rs = rows('mobs.yaml')
if rs is not None: consts['MOB_DATA'] = J(mobdata(rs))

allr = []
recipe_seen = False
for f in ['recipes_all.yaml','recipes_table.yaml','recipes_furnace.yaml','recipes_cauldron.yaml']:
    rs = rows(f)
    if rs is not None:
        recipe_seen = True
        allr += names(rs)
if recipe_seen: consts['RECIPES'] = J(sorted(set(allr)))

rs = rows('sprites.yaml')
if rs is not None:
    atl = {}
    for r in rs:
        if r.get('Системное имя'):
            atl.setdefault(r.get('Атлас','GUI'), []).append(r['Системное имя'])
    consts['SPRITES'] = J(atl)

m = re.search(r'/\*QF-DATA-BEGIN\*/[\s\S]*?/\*QF-DATA-END\*/', html)
if not m:
    raise SystemExit('  [!] Словари: маркеры /*QF-DATA-BEGIN*/…/*QF-DATA-END*/ не найдены в собранном HTML')
old = m.group(0)
keep = {}
for ln in old.splitlines():
    mm = re.match(r'\s*const (\w+)=', ln)
    if mm and mm.group(1) not in consts:
        keep[mm.group(1)] = ln.strip()
lines = [f'const {k}={v};' for k, v in consts.items()] + list(keep.values())
html = html[:m.start()] + '/*QF-DATA-BEGIN*/\n' + '\n'.join(lines) + '\n/*QF-DATA-END*/' + html[m.end():]
msg = '  [ok] словари (маркеры): ' + ', '.join(consts)
if keep: msg += ' | без словаря оставлены как в HTML: ' + ', '.join(keep)
print(msg)

# ── bundled plugins ──
bundled = []
for origin, base in [('builtin', D/'plugins'/'builtin'), ('bundled-global', D/'plugins'/'global')]:
    if not base.exists():
        continue
    for pdir in sorted([p for p in base.iterdir() if p.is_dir()]):
        mf = None
        for nm in ('manifest.yaml','manifest.yml','plugin.yaml','plugin.yml'):
            cand = pdir / nm
            if cand.exists():
                mf = cand
                break
        if not mf:
            print(f'  [!] bundled plugin: нет манифеста в {pdir}')
            continue
        raw = yaml.safe_load(mf.read_text(encoding='utf-8')) or {}
        quest_files = {}
        for qp in (raw.get('quests') or []):
            if not isinstance(qp, str) or not qp.strip():
                continue
            rel = qp.replace('\\','/').lstrip('./').strip()
            if rel.startswith('/') or '..' in rel.split('/'):
                print(f'  [!] bundled plugin {pdir.name}: пропуск небезопасного пути quest {qp!r}')
                continue
            qf = pdir / rel
            if qf.exists():
                quest_files[rel] = qf.read_text(encoding='utf-8')
            else:
                print(f'  [!] bundled plugin {pdir.name}: quest не найден {rel}')
        bundled.append({'origin': origin, 'folder': pdir.name, 'manifest': raw, 'questFiles': quest_files})
        print(f'  [ok] bundled plugin ({origin}): {pdir.name}')

new = 'const BUNDLED_PLUGINS=' + J(bundled) + ';'
m = re.search(r'/\*QF-BUNDLED-PLUGINS-BEGIN\*/[\s\S]*?/\*QF-BUNDLED-PLUGINS-END\*/', html)
if not m:
    raise SystemExit('  [!] BUNDLED_PLUGINS: маркеры /*QF-BUNDLED-PLUGINS-BEGIN*/…/*QF-BUNDLED-PLUGINS-END*/ не найдены в собранном HTML')
html = html[:m.start()] + '/*QF-BUNDLED-PLUGINS-BEGIN*/\n' + new + '\n/*QF-BUNDLED-PLUGINS-END*/' + html[m.end():]
print('  [ok] BUNDLED_PLUGINS (маркеры): ' + str(len(bundled)))

# ── встроенные проекты ──
projects = []
pbase = D/'projects'/'builtin'
if pbase.exists():
    for pdir in sorted([p for p in pbase.iterdir() if p.is_dir()]):
        meta = pdir/'.questforge'/'project.json'
        if not meta.exists():
            print(f'  [!] builtin project {pdir.name}: нет .questforge/project.json')
            continue
        try:
            raw = json.loads(meta.read_text(encoding='utf-8'))
        except Exception as e:
            raise SystemExit(f'  [!] builtin project {pdir.name}: некорректный JSON ({e})')
        proj = raw.get('project') if isinstance(raw, dict) and raw.get('format')=='questforge-project' and isinstance(raw.get('project'), dict) else raw
        if not isinstance(proj, dict) or not isinstance(proj.get('tree'), list):
            raise SystemExit(f'  [!] builtin project {pdir.name}: project.json без дерева проекта')
        projects.append({'folder': pdir.name, 'data': raw})
        print(f'  [ok] builtin project: {pdir.name}')

safe = json.dumps(projects, ensure_ascii=False).replace('<', '\\u003c')
new = 'const BUNDLED_PROJECTS=' + safe + ';'
m = re.search(r'/\*QF-BUNDLED-PROJECTS-BEGIN\*/[\s\S]*?/\*QF-BUNDLED-PROJECTS-END\*/', html)
if not m:
    raise SystemExit('  [!] BUNDLED_PROJECTS: маркеры /*QF-BUNDLED-PROJECTS-BEGIN*/…/*QF-BUNDLED-PROJECTS-END*/ не найдены в собранном HTML')
html = html[:m.start()] + '/*QF-BUNDLED-PROJECTS-BEGIN*/\n' + new + '\n/*QF-BUNDLED-PROJECTS-END*/' + html[m.end():]
print('  [ok] BUNDLED_PROJECTS (маркеры): ' + str(len(projects)))

html = html.replace('</body>', '<script src="./bridge.js"></script>\n</body>')
pathlib.Path('dist/index.html').write_text(html, encoding='utf-8')
print('dist/index.html <-', target, '(assembled)')
PY

cp web/bridge.js dist/bridge.js
rm -rf dist/fonts
mkdir -p dist/fonts
# Копируем шрифты в dist/fonts. Полный исходный Nerd Font (source для scripts/subset-font.py)
# не копируем, если рядом есть производные сабсеты — в dist нужны только подключаемые файлы.
for f in reference/fonts/*; do
  name="$(basename "$f")"
  if [ "$name" = "JetBrainsMonoNerdFont-Regular.woff2" ] && [ -f reference/fonts/JetBrainsMonoNF-base.woff2 ]; then
    continue
  fi
  cp -r "$f" "dist/fonts/$name"
done
printf '  [ok] fonts -> dist/fonts\n'

# Именованный web-артефакт публикуется одним файлом: встраиваем все font URL из CSS как data URI,
# чтобы PUA-иконки Nerd Font не пропадали без соседней папки fonts/.
python3 - "$TARGET" <<'PY'
import base64, pathlib, re, sys

target = sys.argv[1]
html = pathlib.Path('dist/index.html').read_text(encoding='utf-8')
urls = list(dict.fromkeys(re.findall(r"url\('\./fonts/([^']+)'\)", html)))
if not urls:
    raise SystemExit('  [!] named web artifact: ссылки на шрифты в @font-face не найдены')
for name in urls:
    font = pathlib.Path('reference/fonts') / name
    if not font.exists():
        raise SystemExit('  [!] named web artifact: не найден reference/fonts/' + name)
    data_uri = 'data:font/woff2;base64,' + base64.b64encode(font.read_bytes()).decode('ascii')
    html = html.replace(f"url('./fonts/{name}')", f"url('{data_uri}')")
out = pathlib.Path('dist/web-mobile.html' if target == 'mobile' else 'dist/web-version.html')
out.write_text(html, encoding='utf-8')
print('  [ok] named web artifact (embedded ' + str(len(urls)) + ' font(s)) -> ' + str(out))
PY