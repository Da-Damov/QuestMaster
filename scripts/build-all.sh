#!/usr/bin/env bash
# Сборка: Linux (deb/rpm/AppImage/бинарник), Windows (lite/complex/portable),
# Android (x86-fat + arm-fat APK, автоподпись).
# Без флагов — все платформы. Примеры: ./scripts/build-all.sh --android --no-sign
set -euo pipefail
shopt -s nullglob

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SCRIPTS_DIR="$ROOT/scripts"
CONF="src-tauri/tauri.conf.json"
CARGO_TOML="src-tauri/Cargo.toml"
ART="$ROOT/artifacts"
KEYSTORE_ENV="$SCRIPTS_DIR/keystore.env"
DEV_KS="$SCRIPTS_DIR/dev.keystore"
DEV_ALIAS="questforge"
JNILIBS="src-tauri/gen/android/app/src/main/jniLibs"
APK_ROOT="src-tauri/gen/android/app/build/outputs/apk"

log()  { printf '\n==> %s\n' "$*"; }
warn() { printf 'WARN: %s\n' "$*" >&2; }
die()  { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

usage() { cat <<'EOF'
Использование: scripts/build-all.sh [флаги]
  --linux      Linux: .deb, .rpm, .AppImage, бинарник
  --windows    Windows: NSIS lite (без WebView2), complex (WebView2 внутри), portable zip
  --android    Android: x86-fat (32+64) и arm-fat (32+64) APK + подпись
  --no-sign    не подписывать APK (unsigned не установится на Android)
  -h, --help   справка
Без флагов — все платформы. Флаги комбинируются.
Подпись: KS/KS_PASS из окружения или scripts/keystore.env; иначе авто-dev-ключ.
EOF
}

WANT_LINUX=0; WANT_WINDOWS=0; WANT_ANDROID=0; NO_SIGN=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --linux)   WANT_LINUX=1 ;;
    --windows) WANT_WINDOWS=1 ;;
    --android) WANT_ANDROID=1 ;;
    --no-sign) NO_SIGN=1 ;;
    -h|--help) usage; exit 0 ;;
    *) die "Неизвестный флаг: $1 (см. --help)" ;;
  esac
  shift
done
if (( WANT_LINUX + WANT_WINDOWS + WANT_ANDROID == 0 )); then
  WANT_LINUX=1; WANT_WINDOWS=1; WANT_ANDROID=1
fi

TMP_ROOT="$(mktemp -d)"
trap 'rm -rf "$TMP_ROOT"' EXIT

for tool in cargo python3; do
  command -v "$tool" >/dev/null || die "нужен $tool"
done
command -v cargo-tauri >/dev/null || die "нужен tauri-cli: cargo install tauri-cli"
[[ -f "$CONF" ]] || die "не найден $CONF"

# Имя, версия, кандидаты имени бинарника (mainBinaryName / productName / cargo name)
mapfile -t CFG < <(python3 - "$CONF" "$CARGO_TOML" <<'PY'
import json, sys
try:
    import tomllib
except ImportError:
    tomllib = None
conf = json.load(open(sys.argv[1], encoding="utf-8"))
cargo = {}
if tomllib:
    try:
        with open(sys.argv[2], "rb") as f:
            cargo = tomllib.load(f)
    except FileNotFoundError:
        pass
pkg = cargo.get("package", {})
name = conf.get("productName") or pkg.get("name") or "app"
version = conf.get("version") or pkg.get("version") or ""
bins = [conf.get("mainBinaryName"), name, pkg.get("name"),
        (pkg.get("name") or "").replace("-", "_")]
bins += [b.get("name") for b in cargo.get("bin", [])]
seen, out = set(), []
for b in bins:
    if b and b not in seen:
        seen.add(b); out.append(b)
print(name); print(version)
print("\n".join(out))
PY
)
(( ${#CFG[@]} >= 2 )) || die "не удалось прочитать $CONF"
APP_NAME="${CFG[0]}"
APP_VERSION="${CFG[1]}"
BIN_CANDIDATES=("${CFG[@]:2}")
[[ -n "$APP_VERSION" ]] || die "не определена версия (tauri.conf.json / Cargo.toml)"
BASE="${APP_NAME// /-}-${APP_VERSION}"

ensure_targets() {
  command -v rustup >/dev/null || { warn "rustup не найден — проверь rust-таргеты вручную"; return 0; }
  local installed t
  installed="$(rustup target list --installed)"
  for t in "$@"; do
    grep -qxF "$t" <<<"$installed" || rustup target add "$t"
  done
}

# ---------- Подпись ----------
DEV_KEY_USED=0
gen_dev_key() {
  command -v keytool >/dev/null || die "нужен keytool (sudo pacman -S jdk-openjdk)"
  log "Генерирую dev-keystore: $DEV_KS"
  local pass
  pass="$(python3 -c 'import secrets; print(secrets.token_hex(16))')"
  keytool -genkeypair -keystore "$DEV_KS" -storetype PKCS12 \
    -alias "$DEV_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$pass" -keypass "$pass" \
    -dname "CN=QuestForge Dev, OU=Dev, O=QuestForge, C=RU" >/dev/null
  chmod 600 "$DEV_KS"
  ( umask 077; cat > "$KEYSTORE_ENV" <<EOF
KS="$DEV_KS"
KS_PASS="$pass"
KS_ALIAS="$DEV_ALIAS"
EOF
  )
  local e
  for e in "scripts/dev.keystore" "scripts/keystore.env"; do
    grep -qxF "$e" "$ROOT/.gitignore" 2>/dev/null || printf '%s\n' "$e" >> "$ROOT/.gitignore"
  done
  warn "Создан dev-ключ. СОХРАНИ scripts/dev.keystore + scripts/keystore.env (бэкап!)."
  warn "Обновление ставится только поверх той же подписи; потеря ключа = переустановка у всех знакомых."
}

setup_signing() {
  if [[ -n "${KS:-}" && -n "${KS_PASS:-}" ]]; then
    export KS KS_PASS
  else
    [[ -f "$KEYSTORE_ENV" ]] && { set -a; . "$KEYSTORE_ENV"; set +a; }
    if [[ -z "${KS:-}" || -z "${KS_PASS:-}" ]]; then
      gen_dev_key
      DEV_KEY_USED=1
      set -a; . "$KEYSTORE_ENV"; set +a
    fi
  fi
  [[ -f "${KS:-}" ]] || die "keystore не найден: ${KS:-}"
  export KS KS_PASS KS_ALIAS="${KS_ALIAS:-$DEV_ALIAS}"
}

# ---------- Linux ----------
build_linux() {
  log "Linux: deb, rpm, AppImage + бинарник"
  local out="$ART/linux" f c bin=""
  mkdir -p "$out"
  if ! cargo tauri build --bundles deb,rpm,appimage; then
    warn "AppImage не собрался (типично для Arch) — повторяю без него"
    cargo tauri build --bundles deb,rpm
  fi
  for f in src-tauri/target/release/bundle/deb/*.deb \
           src-tauri/target/release/bundle/rpm/*.rpm \
           src-tauri/target/release/bundle/appimage/*.AppImage; do
    cp -f "$f" "$out/"
  done
  for c in "${BIN_CANDIDATES[@]}"; do
    if [[ -x "src-tauri/target/release/$c" ]]; then bin="src-tauri/target/release/$c"; break; fi
  done
  [[ -n "$bin" ]] || bin="$(find src-tauri/target/release -maxdepth 1 -type f -executable ! -name '*.d' ! -name '*.so' -print -quit)"
  if [[ -n "$bin" ]]; then cp -f "$bin" "$out/"; else warn "сырой бинарник не найден в target/release"; fi
}

# ---------- Windows ----------
build_windows() {
  local missing=() t
  for t in cargo-xwin makensis clang lld-link; do
    command -v "$t" >/dev/null || missing+=("$t")
  done
  if (( ${#missing[@]} > 0 )); then
    warn "Windows пропущен, нет: ${missing[*]}"
    printf '  Установка: sudo pacman -S nsis clang lld && cargo install cargo-xwin\n' >&2
    return 0
  fi
  ensure_targets x86_64-pc-windows-msvc
  log "Windows: NSIS lite + complex, portable"
  local out="$ART/windows" wt=x86_64-pc-windows-msvc
  local rel="src-tauri/target/$wt/release"
  local variant setup exe="" c
  mkdir -p "$out"
  for variant in lite complex; do
    rm -rf "$rel/bundle/nsis"   # иначе второй установщик перезапишет первый
    cargo tauri build --runner cargo-xwin --target "$wt" --bundles nsis \
      --config "src-tauri/tauri.windows-${variant}.conf.json"
    setup="$(find "$rel/bundle/nsis" -name '*-setup.exe' -print -quit 2>/dev/null || true)"
    [[ -n "$setup" ]] || die "NSIS-установщик ($variant) не найден"
    cp -f "$setup" "$out/${BASE}-x64-${variant}-setup.exe"
  done
  for c in "${BIN_CANDIDATES[@]}"; do
    if [[ -f "$rel/$c.exe" ]]; then exe="$rel/$c.exe"; break; fi
  done
  [[ -n "$exe" ]] || exe="$(find "$rel" -maxdepth 1 -name '*.exe' -print -quit)"
  [[ -n "$exe" ]] || die "exe не найден в $rel"
  local stage="$TMP_ROOT/portable"
  mkdir -p "$stage"
  cp -f "$exe" "$stage/"
  ( cd "$stage" && python3 -m zipfile -c "$out/${BASE}-x64-portable.zip" * )
  if [[ "$(python3 - "$CONF" <<'PY'
import json, sys
c = json.load(open(sys.argv[1], encoding="utf-8"))
print("yes" if c.get("bundle", {}).get("resources") else "no")
PY
)" == "yes" ]]; then
    warn "В конфиге есть bundle.resources: portable может требовать файлы ресурсов рядом с exe (в zip только exe)."
  fi
  warn "Lite и portable требуют установленный WebView2 на целевом ПК (Win10/11 обычно уже есть)."
}

# ---------- Android ----------
android_family() { # $1=имя семейства, $2=rust-таргеты, $3=ожидаемые ABI
  local family="$1" targets_str="$2" abis_str="$3"
  local -a targets=($targets_str) abis=($abis_str)
  log "Android [$family]: ${targets[*]}"
  rm -rf "$JNILIBS" "$APK_ROOT"   # чужие ABI не должны протечь в universal APK
  QF_TARGET=android cargo tauri android build --apk --target "${targets[@]}"
  local dir="$APK_ROOT/universal/release" apk signed
  [[ -d "$dir" ]] || die "[$family] нет выхода: $dir"
  apk="$(find "$dir" -name '*.apk' -print -quit)"
  [[ -n "$apk" ]] || die "[$family] APK не найден"
  python3 - "$apk" "${abis[@]}" <<'PY'
import sys, zipfile
apk, expected = sys.argv[1], set(sys.argv[2:])
with zipfile.ZipFile(apk) as z:
    actual = {n.split('/')[1] for n in z.namelist()
              if n.startswith('lib/') and len(n.split('/')) > 2}
if actual != expected:
    sys.exit(f"ABI mismatch в {apk}: {sorted(actual)} != {sorted(expected)}. "
             "Удали src-tauri/gen/android/app/build и повтори.")
PY
  if (( NO_SIGN )); then
    cp -f "$apk" "$ART/android/${BASE}-${family}-unsigned.apk"
  else
    local work="$TMP_ROOT/sign-$family"
    mkdir -p "$work"
    cp -f "$apk" "$work/app-unsigned.apk"
    bash "$SCRIPTS_DIR/sign-android.sh" "$work/app-unsigned.apk"
    signed="$(find "$work" -name '*-signed.apk' -print -quit)"
    [[ -n "$signed" ]] || die "sign-android.sh не выдал *-signed.apk"
    mv -f "$signed" "$ART/android/${BASE}-${family}.apk"
  fi
}

build_android() {
  if [[ -z "${ANDROID_HOME:-}" || ! -d "${ANDROID_HOME:-}" || -z "${NDK_HOME:-}" || ! -d "${NDK_HOME:-}" ]]; then
    warn "Android пропущен: задай ANDROID_HOME и NDK_HOME"
    return 0
  fi
  command -v java >/dev/null || { warn "Android пропущен: нет java (sudo pacman -S jdk-openjdk)"; return 0; }
  [[ -d src-tauri/gen/android ]] || { warn "Android пропущен: нет gen/android — выполни: cargo tauri android init"; return 0; }
  [[ -f "$SCRIPTS_DIR/sign-android.sh" ]] || die "нет scripts/sign-android.sh"
  ensure_targets aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
  if (( NO_SIGN )); then
    warn "--no-sign: APK будут unsigned — Android их не установит"
  else
    setup_signing
    if (( DEV_KEY_USED )); then
      warn "Подпись dev-ключом: не теряй scripts/dev.keystore, иначе обновления у знакомых сломаются"
    fi
  fi
  log "Android: x86-fat (i686+x86_64) и arm-fat (armv7+aarch64)"
  mkdir -p "$ART/android"
  android_family x86 "i686 x86_64" "x86 x86_64"
  android_family arm "armv7 aarch64" "armeabi-v7a arm64-v8a"
}

# ---------- Запуск ----------
if (( WANT_LINUX ));   then build_linux;   fi
if (( WANT_WINDOWS )); then build_windows; fi
if (( WANT_ANDROID )); then build_android; fi

log "Готово. Артефакты:"
for d in linux windows android; do
  if [[ -d "$ART/$d" ]]; then
    printf '\n-- %s --\n' "$d"
    ls -lh "$ART/$d" | tail -n +2
  fi
done