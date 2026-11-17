# Rise from the Graveyard

Aplicación de escritorio para recuperar archivos de discos, tarjetas e imágenes de disco.
Estado: interfaz completa y funcional; el motor de lectura está en construcción.

Lo que creas o cambias (escaneos, clonados, tipos de archivo, ajustes, archivos marcados) se
guarda en el equipo y sobrevive a reinicios. Los discos, los archivos encontrados y el avance
de escaneos y clonados son todavía simulados.

Herramientas: escaneo rápido, escaneo profundo, archivos borrados, salud del disco y clonado.

**Stack:** Tauri 2 · Rust · React · TypeScript · Tailwind CSS · SQLite

## Idioma

La app toma el idioma del sistema operativo al arrancar. Idiomas disponibles: español, inglés,
alemán, francés, árabe, portugués, sueco, croata, chino mandarín (simplificado), japonés y ruso.
Con cualquier otro idioma se muestra en inglés. Fechas y números siguen la configuración
regional del sistema, y en árabe la interfaz se dispone de derecha a izquierda.

El texto de origen es el español (`t('Escaneos guardados')`) y cada idioma es un diccionario en
`src/i18n/locales/`. Solo se carga el del idioma en uso. Para añadir uno: copia `en.ts` como
`<código>.ts`, traduce los valores y añade el código a `supported` en `src/i18n/index.ts`.
Un texto sin traducir en cualquier idioma es un error de compilación.

Al maquetar, usa clases lógicas de Tailwind (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`,
`text-start`, `text-end`) en lugar de las de izquierda y derecha, para que el árabe se refleje bien.

## Preparar el equipo

En macOS o Linux, un solo comando revisa los requisitos, ofrece instalar lo que falte
(pidiendo confirmación antes de cada instalación) y descarga las dependencias del proyecto:

```bash
bash scripts/setup.sh
```

Para revisar sin instalar nada:

```bash
bash scripts/setup.sh --check
```

Requisitos que comprueba:

- Git
- macOS: Xcode Command Line Tools
- [Node.js](https://nodejs.org) 22.12 o superior
- [Rust](https://rustup.rs) 1.85 o superior
- Linux: las [dependencias de sistema de Tauri](https://tauri.app/start/prerequisites/#linux)

En Windows hay que instalarlos a mano: Node.js, Rust y Microsoft C++ Build Tools
(WebView2 ya viene con Windows 11).

## Ejecutar en local

```bash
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

El resultado queda en `target/release/bundle/`: un `Rise from the Graveyard.app` y un `.dmg` en macOS,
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
  lib/ipc.ts         Única puerta hacia los datos
  i18n/              Idioma: detección y diccionarios
  lib/storage.ts     Base de datos local (localStorage)
  lib/validation.ts  Reglas de validación compartidas
  mocks/             Datos simulados deterministas
  styles/            Variables de diseño y estilos globales
src-tauri/           Shell de escritorio: comandos, SQLite, trabajos
crates/engine/       Motor de recuperación (independiente de la interfaz)
fixtures/            Imágenes de disco para tests
supabase/            Reservado para licencias (fase 2)
```

Regla de oro del motor: el disco de origen se abre siempre en solo lectura.
