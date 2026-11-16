# Reclaim

Aplicación de escritorio para recuperar archivos de discos, tarjetas e imágenes de disco.
Nombre provisional. Estado: esqueleto del proyecto con interfaz sobre datos simulados.

**Stack:** Tauri 2 · Rust · React · TypeScript · Tailwind CSS · SQLite

## Requisitos

- [Node.js](https://nodejs.org) 22 o superior
- [Rust](https://rustup.rs) estable
- macOS: Xcode Command Line Tools (`xcode-select --install`)
- Windows: Microsoft C++ Build Tools y WebView2 (incluido en Windows 11)
- Linux: las [dependencias de sistema de Tauri](https://tauri.app/start/prerequisites/#linux)

## Ejecutar en local

```bash
npm install
npm run tauri dev      # abre la app de escritorio con recarga en caliente
```

Solo la interfaz, en el navegador (`http://localhost:1420`):

```bash
npm run dev
```

## Generar la aplicación instalable

```bash
npm run tauri build
```

El resultado queda en `target/release/bundle/`: un `Reclaim.app` y un `.dmg` en macOS,
o un instalador `.exe` en Windows. Se instala y se abre con doble clic, sin Node ni Rust.

Para que GitHub la compile sola en cada push (macOS y Windows), copia
`ci/github-build-workflow.yml` a `.github/workflows/build.yml`. Los instaladores se
descargan desde la pestaña **Actions** → última ejecución → **Artifacts**.

> La app aún no está firmada. En macOS, la primera vez hay que abrirla con
> clic derecho → **Abrir**. Para distribuirla hará falta firma y notarización de Apple.

## Comprobaciones

```bash
npm run lint
npm run build              # tipos + build de la interfaz
cargo test --workspace
```

## Estructura

```
src/                 Interfaz (React + TypeScript + Tailwind)
  routes/            Una carpeta por vista
  components/        Componentes compartidos
  stores/            Estado (Zustand)
  lib/ipc.ts         Única puerta hacia los datos (hoy, simulados)
  mocks/             Datos simulados deterministas
  styles/            Variables de diseño y estilos globales
src-tauri/           Shell de escritorio: comandos, SQLite, trabajos
crates/engine/       Motor de recuperación (independiente de la interfaz)
fixtures/            Imágenes de disco para tests
supabase/            Reservado para licencias (fase 2)
```

Regla de oro del motor: el disco de origen se abre siempre en solo lectura.
