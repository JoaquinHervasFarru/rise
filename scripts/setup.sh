#!/usr/bin/env bash
# Prepara el equipo para ejecutar Rise from the Graveyard en local (macOS y Linux).
#
#   bash scripts/setup.sh           revisa, ofrece instalar lo que falte e instala dependencias
#   bash scripts/setup.sh --check   solo revisa; no instala ni modifica nada
#   bash scripts/setup.sh --yes     instala lo que falte sin preguntar
#
# Compatible con el bash 3.2 que trae macOS.

set -u

MIN_NODE="22.12.0"
MIN_RUST="1.85.0"

CHECK_ONLY=0
ASSUME_YES=0
for arg in "$@"; do
  case "$arg" in
    --check) CHECK_ONLY=1 ;;
    --yes | -y) ASSUME_YES=1 ;;
    -h | --help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Opción desconocida: $arg" >&2; exit 2 ;;
  esac
done

cd "$(dirname "$0")/.." || exit 1
OS="$(uname -s)"
MISSING=0

if [ -t 1 ]; then
  GREEN=$'\033[32m'; RED=$'\033[31m'; YELLOW=$'\033[33m'; BOLD=$'\033[1m'; DIM=$'\033[2m'; RESET=$'\033[0m'
else
  GREEN=""; RED=""; YELLOW=""; BOLD=""; DIM=""; RESET=""
fi

ok()   { printf '  %s✓%s %-28s %s%s%s\n' "$GREEN" "$RESET" "$1" "$DIM" "$2" "$RESET"; }
bad()  { printf '  %s✗%s %-28s %s\n' "$RED" "$RESET" "$1" "$2"; MISSING=$((MISSING + 1)); }
note() { printf '    %s%s%s\n' "$YELLOW" "$1" "$RESET"; }
have() { command -v "$1" >/dev/null 2>&1; }

# ver_ge A B → verdadero si la versión A es mayor o igual que B.
ver_ge() {
  local IFS=.
  local a=($1) b=($2) i x y
  for i in 0 1 2; do
    x=${a[$i]:-0}; y=${b[$i]:-0}
    x=${x%%[!0-9]*}; y=${y%%[!0-9]*}
    if [ "${x:-0}" -gt "${y:-0}" ]; then return 0; fi
    if [ "${x:-0}" -lt "${y:-0}" ]; then return 1; fi
  done
  return 0
}

confirm() {
  [ "$CHECK_ONLY" -eq 1 ] && return 1
  [ "$ASSUME_YES" -eq 1 ] && return 0
  [ -t 0 ] || return 1
  printf '    %s [s/N] ' "$1"
  read -r reply
  case "$reply" in s | S | si | sí | y | Y) return 0 ;; *) return 1 ;; esac
}

# rustup instala en ~/.cargo/bin, que puede no estar aún en el PATH de esta terminal.
[ -d "$HOME/.cargo/bin" ] && PATH="$HOME/.cargo/bin:$PATH"

check_git() {
  if have git; then ok "Git" "$(git --version | awk '{print $3}')"; else
    bad "Git" "no instalado"
    [ "$OS" = Darwin ] && note "Se instala junto con Xcode Command Line Tools." || note "Instálalo con el gestor de paquetes de tu sistema."
  fi
}

check_xcode() {
  [ "$OS" = Darwin ] || return 0
  if xcode-select -p >/dev/null 2>&1; then ok "Xcode Command Line Tools" "$(xcode-select -p)"; return; fi
  bad "Xcode Command Line Tools" "no instaladas"
  if confirm "¿Abrir el instalador de Apple ahora?"; then
    xcode-select --install
    note "Termina la instalación en la ventana que se abrió y vuelve a ejecutar este script."
    exit 1
  else
    note "Instálalas con: xcode-select --install"
  fi
}

node_version() { node --version 2>/dev/null | sed 's/^v//'; }

check_node() {
  local v; v="$(node_version)"
  if [ -n "$v" ] && ver_ge "$v" "$MIN_NODE"; then ok "Node.js" "$v"; return; fi
  if [ -n "$v" ]; then bad "Node.js" "$v (se necesita $MIN_NODE o superior)"; else bad "Node.js" "no instalado"; fi
  if have brew && confirm "¿Instalar Node.js con Homebrew?"; then
    brew install node && v="$(node_version)"
    if [ -n "$v" ] && ver_ge "$v" "$MIN_NODE"; then MISSING=$((MISSING - 1)); ok "Node.js" "$v (recién instalado)"; fi
  else
    note "Descarga el instalador LTS desde https://nodejs.org y vuelve a ejecutar este script."
  fi
}

rust_version() { rustc --version 2>/dev/null | awk '{print $2}'; }

check_rust() {
  local v; v="$(rust_version)"
  if [ -n "$v" ] && have cargo && ver_ge "$v" "$MIN_RUST"; then ok "Rust" "$v"; return; fi
  if [ -n "$v" ]; then
    bad "Rust" "$v (se necesita $MIN_RUST o superior)"
    if have rustup && confirm "¿Actualizar Rust con rustup?"; then
      rustup update stable && v="$(rust_version)"
      if ver_ge "$v" "$MIN_RUST"; then MISSING=$((MISSING - 1)); ok "Rust" "$v (actualizado)"; fi
    else
      note "Actualízalo con: rustup update stable"
    fi
    return
  fi
  bad "Rust" "no instalado"
  if have curl && confirm "¿Instalar Rust con rustup (instalador oficial)?"; then
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
    PATH="$HOME/.cargo/bin:$PATH"
    v="$(rust_version)"
    if [ -n "$v" ]; then
      MISSING=$((MISSING - 1)); ok "Rust" "$v (recién instalado)"
      note "Abre una terminal nueva después para que 'cargo' quede en tu PATH."
    fi
  else
    note "Instálalo desde https://rustup.rs y vuelve a ejecutar este script."
  fi
}

check_linux_libs() {
  [ "$OS" = Linux ] || return 0
  if have pkg-config && pkg-config --exists webkit2gtk-4.1 gtk+-3.0 2>/dev/null; then
    ok "Bibliotecas de Tauri" "webkit2gtk $(pkg-config --modversion webkit2gtk-4.1)"
  else
    bad "Bibliotecas de Tauri" "faltan webkit2gtk-4.1 o gtk3"
    note "Debian/Ubuntu: sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev build-essential pkg-config libssl-dev"
    note "Otras distribuciones: https://tauri.app/start/prerequisites/#linux"
  fi
}

printf '\n%sRise from the Graveyard — revisión del equipo%s\n' "$BOLD" "$RESET"
printf '%sSistema: %s %s (%s)%s\n\n' "$DIM" "$OS" "$(uname -r)" "$(uname -m)" "$RESET"

case "$OS" in
  Darwin | Linux) ;;
  *) echo "Este script es para macOS y Linux. En Windows, sigue la sección de requisitos del README."; exit 1 ;;
esac

check_git
check_xcode
check_node
check_rust
check_linux_libs

if [ -d node_modules ] && [ node_modules -nt package-lock.json ]; then
  ok "Dependencias del proyecto" "instaladas"
  DEPS_OK=1
else
  DEPS_OK=0
fi

echo
if [ "$MISSING" -gt 0 ]; then
  printf '%sFaltan %d requisito(s).%s Resuélvelos y vuelve a ejecutar: bash scripts/setup.sh\n\n' "$RED" "$MISSING" "$RESET"
  exit 1
fi

if [ "$DEPS_OK" -eq 0 ]; then
  if [ "$CHECK_ONLY" -eq 1 ]; then
    printf '%sRequisitos completos.%s Faltan las dependencias del proyecto: ejecuta bash scripts/setup.sh\n\n' "$YELLOW" "$RESET"
    exit 1
  fi
  printf 'Instalando dependencias del proyecto (npm ci)…\n'
  npm ci || { printf '\n%snpm ci falló.%s Revisa el error de arriba.\n\n' "$RED" "$RESET"; exit 1; }
  touch node_modules
  echo
fi

printf '%sTodo listo.%s\n\n' "$GREEN" "$RESET"
printf '  Abrir la app de escritorio:     %snpm run tauri dev%s\n' "$BOLD" "$RESET"
printf '  Generar el instalador:          %snpm run tauri build%s\n' "$BOLD" "$RESET"
printf '\n%sLa primera compilación tarda unos minutos; las siguientes, segundos.%s\n\n' "$DIM" "$RESET"
