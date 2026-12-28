# Bruma

Un reproductor de música para Windows, liviano y sin cuentas en Bruma. Mostrás las tendencias, buscás, armás tus listas y escuchás. La búsqueda usa la API oficial de YouTube con una clave gratuita que conecta cada persona.

**[⬇ Descargar Bruma para Windows](https://github.com/nazareno11414/bruma/releases/latest)**

![Pantalla de inicio de Bruma](docs/captura.png)

## Bruma frente a otros reproductores

Mediana de seis rondas por servicio. En todas las filas, un valor menor es mejor.

| Métrica | Bruma | YouTube Music | Spotify Web |
|---|---:|---:|---:|
| Primer texto o imagen visible | 1,50 s | 1,49 s | 2,55 s |
| Contenido principal del inicio | 1,50 s | 2,21 s | 2,89 s |
| Contenido principal al recargar | 0,10 s | 1,63 s | 2,41 s |
| Primer resultado musical | 838 ms | 900 ms | 1.335 ms |
| Memoria privada a los 6 segundos | 394 MiB | 716 MiB | 857 MiB |
| Tiempo de CPU acumulado en los primeros 6 segundos | 4,16 s | 7,56 s | 9,83 s |

Cuánto redujo Bruma el tiempo o el consumo:

| Métrica | Frente a YouTube Music | Frente a Spotify Web |
|---|---:|---:|
| Carga del contenido principal | 32 % | 48 % |
| Memoria privada | 45 % | 54 % |
| Trabajo de CPU inicial | 45 % | 58 % |
| Tiempo de búsqueda | 7 % | 37 % |

Medido el 16 de diciembre de 2026 con Bruma 3.0, en un solo equipo y con las tres páginas abiertas en Chrome. El método y sus límites están en [Rendimiento en detalle](#rendimiento-en-detalle).

## Cómo instalarla, paso a paso

1. Entrá a la [página de descargas](https://github.com/nazareno11414/bruma/releases/latest).
2. En "Assets", hacé clic en el archivo que empieza con **Bruma-Setup** y termina en `.exe`.
3. Abrí el archivo descargado.
4. Si Windows muestra un cartel azul que dice "Windows protegió su PC", hacé clic en **Más información** y después en **Ejecutar de todas formas**. Aparece porque Bruma es un proyecto nuevo y su instalador no está firmado; más abajo se explica [cómo comprobar el archivo](#cómo-comprobar-la-descarga).
5. Seguí el instalador. No pide permisos de administrador. Si tu PC no tiene Microsoft WebView2, lo instala en el mismo paso.
6. Abrí Bruma desde el menú Inicio.

**Para actualizar:** cuando haya una versión nueva, Bruma muestra un aviso arriba. Bajá el instalador nuevo y abrilo; tus favoritos y listas se conservan.

**Para desinstalar:** Configuración → Aplicaciones → Aplicaciones instaladas → Bruma → Desinstalar. Te pregunta si querés borrar también tus favoritos, listas e historial; si respondés que no, se conservan.

**Sin instalar:** en la misma página hay un ZIP. Descomprimilo en una carpeta y abrí `Bruma.exe`, dejando los demás archivos al lado.

## Instalarla con ayuda de Claude u otra IA

Si usás un asistente que puede trabajar en tu computadora (Claude Code, Claude en el escritorio u otro), copiá y pegá este pedido:

```text
Quiero instalar Bruma, un reproductor de música para Windows.
El repositorio es https://github.com/nazareno11414/bruma
Leé el archivo AGENTS.md del repositorio y seguí sus instrucciones para
instalarla desde la última versión publicada. Antes de descargar o ejecutar
cualquier cosa, decime qué vas a hacer y esperá mi confirmación.
```

Si tu asistente solo conversa y no puede ejecutar nada, pegale el mismo texto y pedile que te guíe paso a paso.

## Qué hace

- Muestra las tendencias de video en Argentina y lo más escuchado en 19 países.
- Con tu clave de YouTube, suma las tendencias de música de YouTube en Argentina, que cambian varias veces por día. Se renuevan cada hora.
- Explora por género y arma una portada que se renueva sola.
- Busca con la API oficial de YouTube, usando tu propia clave, y reproduce con el reproductor oficial de YouTube.
- "Mix infinito": una cola que se va completando sola.
- Favoritos, historial y listas propias, guardados en tu PC.
- Perfil local con tu nombre y tu foto. No hay cuentas ni inicio de sesión: queda en tu PC.
- Exportar e importar tus datos (perfil, favoritos, listas e historial) en un archivo, para pasarte a otra PC. Se hace desde el botón de tu perfil, arriba a la derecha. Los audios que importaste no se incluyen.
- "Abrir mis favoritos en YouTube": arma una lista temporal con hasta 50 favoritos y la abre en tu navegador, donde podés guardarla en tu cuenta de YouTube. Bruma no accede a tu cuenta.
- Transmisiones en vivo de YouTube: dejá un vivo sonando mientras usás la PC para otra cosa, con el modo mini siempre a la vista.
- Letra sincronizada: con el botón "Letra", la línea que está sonando se resalta y avanza sola. Tocás una línea y el tema salta a ese momento. Las letras vienen de [LRCLIB](https://lrclib.net), una base abierta y comunitaria; no todas las canciones la tienen.
- Radios en vivo y tus propios archivos de audio, sin video.
- Modo mini compacto siempre visible y temporizador de apagado.
- Opción para abrir Bruma al iniciar Windows, desde el botón de tu perfil.

Bruma no pide cuenta ni inicio de sesión, y no envía tus datos a ningún servidor del proyecto: cada copia consulta directamente a los servicios desde tu PC. Lo único que consulta del proyecto es la página pública de versiones en GitHub, para avisarte si hay una nueva.

## Rendimiento en detalle

### Bruma de escritorio durante la reproducción

En una sesión breve con WebView2 se midieron tres intervalos de unos tres segundos cada uno. La memoria es la mediana del intervalo y la CPU el promedio sobre los 12 procesadores lógicos.

| Actividad | Memoria privada | CPU del equipo |
|---|---:|---:|
| Video de tendencias | 506 MiB | 3,06 % |
| Video del ranking | 517 MiB | 1,74 % |
| Radio sin video | 453 MiB | 0,68 % |

Estas mediciones corresponden solo a Bruma de escritorio; no hay pruebas equivalentes de los otros reproductores.

### Método y límites

- **Equipo.** AMD Ryzen 5 4500, 12 procesadores lógicos y 15,8 GiB de RAM.
- **Entorno.** Chrome 159.0.8154.59, ventana de 1366 × 768, perfiles nuevos sin iniciar sesión y sonido silenciado. Se alternó el orden de los servicios.
- **Inicio.** La medición comenzó con Chrome abierto y, para Bruma, con su servidor local iniciado. Se observó la carga inicial durante 6 segundos y la recarga durante 4. El contenido principal se midió con LCP.
- **Búsquedas.** Las mismas seis consultas en cada servicio, desde que se envía la consulta hasta que se ve un resultado musical.
- **Recursos.** La memoria privada incluye los procesos de Chrome y, para Bruma, su servidor. El tiempo de CPU suma varios núcleos, por eso puede superar el tiempo transcurrido.
- **Alcance.** Bruma incluye un catálogo inicial local, lo que explica buena parte de su ventaja al cargar. Los resultados dependen del equipo, la conexión y la caché, y pueden cambiar con cada versión de cualquiera de los tres. La prueba no evalúa catálogo, calidad de audio ni funciones.
- **Precisión del buscador.** Al buscar Queen y Soda Stereo, Bruma mostró recopilaciones primero; los otros servicios ofrecieron canciones individuales.

Material completo: [informe](docs/rendimiento/informe.md), [las 18 mediciones en CSV](docs/rendimiento/mediciones.csv) y [scripts para repetir la prueba](docs/rendimiento/scripts/).

Spotify y YouTube Music son marcas de sus respectivos dueños. Se nombran solo para identificar con qué se comparó.

## Requisitos

- Windows 10 u 11 de 64 bits.
- Microsoft WebView2 (viene con Windows 11 y con Windows 10 actualizado; si falta, el instalador lo agrega).
- Conexión a internet.

## Cómo comprobar la descarga

Cada versión publica la huella SHA-256 de sus archivos. Para comparar, abrí PowerShell en la carpeta de descargas y ejecutá (cambiando el número por el de tu versión):

```powershell
Get-FileHash .\Bruma-Setup-3.4.0.exe -Algorithm SHA256
```

El resultado tiene que coincidir con el que figura en la página de la versión. Los archivos publicados los compila GitHub a partir de este código, no una computadora personal.

## Aviso

Bruma es un proyecto personal. No está afiliado ni respaldado por YouTube, Google, Apple, Spotify, LRCLIB ni por las radios que incluye.

Los rankings se obtienen de las listas públicas de Apple Music, y la búsqueda, de la API oficial de YouTube. Si alguno cambia, partes de Bruma pueden dejar de cargar hasta que se publique una versión nueva. La disponibilidad de cada video depende de YouTube y de su titular. Las letras pertenecen a sus autores: Bruma no las incluye ni las distribuye, sino que las pide a LRCLIB en el momento y las muestra solo en tu PC.

## Compilar desde el código

Hace falta Rust estable `x86_64-pc-windows-gnu`, MinGW-w64 (con `windres`), CMake, NASM y .NET Framework 4.

```powershell
.\compilar.ps1
```

La app queda en `dist\Bruma`. Para generar el instalador, con Inno Setup 6.3 o posterior:

```powershell
& "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" /DAppVersion=3.4.0 instalador\bruma.iss
```

## Conectar tu clave de YouTube

Bruma busca y reproduce canciones con la API oficial de YouTube. Para eso cada persona conecta su propia clave, que es gratuita y se saca una sola vez, en unos cinco minutos:

1. Entrá a [Google Cloud Console](https://console.cloud.google.com/) con tu cuenta de Google y creá un proyecto.
2. En "APIs y servicios" → "Biblioteca", buscá **YouTube Data API v3** y habilitala.
3. En "APIs y servicios" → "Credenciales", elegí "Crear credenciales" → "Clave de API".
4. En Bruma, abrí tu perfil (arriba a la derecha), pegá la clave y tocá "Guardar y probar". La primera vez que abrís Bruma, esa ventana aparece sola.

Sin clave se pueden ver las tendencias y los rankings, escuchar las radios y tus propios audios, y volver a reproducir canciones que ya habías escuchado. Para buscar o reproducir una canción nueva hace falta la clave.

Google da 10.000 unidades gratis por día y cada búsqueda gasta unas 100, así que alcanza para cerca de 100 búsquedas o canciones nuevas diarias. Las canciones que ya escuchaste no vuelven a gastar. La fila de tendencias de YouTube gasta 1 unidad por hora, unas 24 por día. La cuota se renueva cada día.

Al usar la búsqueda aceptás las [Condiciones del Servicio de YouTube](https://www.youtube.com/t/terms). Bruma usa los Servicios de API de YouTube.

## Privacidad

Bruma no tiene cuentas, publicidad ni telemetría, y no envía ningún dato al autor.

- **Tus datos quedan en tu PC:** perfil, favoritos, listas, historial y audios importados se guardan en `%LOCALAPPDATA%\Bruma`. Solo salen de ahí si usás "Exportar", y el archivo lo guardás vos.
- **Conexiones que hace la app:** para mostrar música se conecta desde tu PC a YouTube (API oficial de búsqueda y reproductor oficial), a Apple Music (tendencias y rankings), a la radio que elijas y, solo si abrís la letra, a LRCLIB (se envían el artista y el título de la canción). Esos servicios ven tu dirección IP como cualquier sitio que visitás, y aplican sus propias políticas de privacidad.
- **Clave de YouTube:** queda guardada solo en tu PC, no se incluye al exportar y se envía únicamente a Google para hacer las búsquedas. Google trata esas búsquedas según su [Política de Privacidad](https://policies.google.com/privacy). Para dejar de usarla, quitala desde tu perfil; también podés borrarla o revocarla en Google Cloud Console.
- **Aviso de versión nueva:** al abrirse, Bruma consulta a GitHub cuál es la última versión publicada. Esa consulta solo lleva el número de versión que tenés instalada.
- **Instalación:** si tu PC no tiene Microsoft WebView2, el instalador lo descarga desde Microsoft.

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it, other than the connections described above.

## Code signing policy

Las versiones publicadas no están firmadas, y por eso Windows muestra un aviso al instalarlas. El proyecto todavía no cuenta con un certificado de firma; cuando lo tenga, los instaladores se firmarán bajo esta política:

- **Qué se firma:** solo los archivos que este proyecto compila a partir de este repositorio (`Bruma.exe`, `Ventana.exe` y el instalador). Los archivos de Microsoft de `runtime/` ya vienen firmados por Microsoft y no se vuelven a firmar.
- **Cómo se compila:** cada versión la compila GitHub Actions desde una etiqueta de este repositorio, con el flujo [`release.yml`](.github/workflows/release.yml). Ninguna versión se arma en una computadora personal.
- **Equipo:** el proyecto lo mantiene una sola persona, [nazareno11414](https://github.com/nazareno11414), que cumple los tres roles: autor (committer), revisor de los cambios propuestos por terceros y aprobador de cada pedido de firma. La cuenta usa verificación en dos pasos.
- **Privacidad:** ver la sección [Privacidad](#privacidad).

## Cómo se hizo

Bruma fue desarrollada por [nazareno11414](https://github.com/nazareno11414) con la ayuda de asistentes de IA: Claude Fable y GPT 6.3 Astra.

## Licencia

[MIT](LICENSE). Los archivos de `runtime/` son de Microsoft y se distribuyen bajo sus propios términos (`runtime/LICENSE.txt`).
