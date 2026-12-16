# Rendimiento de Bruma 3.0

**16 de diciembre de 2026 · Windows · 18 pruebas web y una sesión de escritorio**

Bruma mostró el contenido principal en **1,50 segundos**. Tardó un 32 % menos que YouTube Music y un 48 % menos que Spotify Web. La mayor diferencia apareció al recargar el inicio, cuando Bruma pudo reutilizar el catálogo local.

## Comparación en Chrome

Cada cifra es la mediana de seis rondas por servicio. En todas las filas, un valor menor es mejor.

| Métrica | Bruma | YouTube Music | Spotify Web |
|---|---:|---:|---:|
| Primer texto o imagen visible | 1,50 s | 1,49 s | 2,55 s |
| Contenido principal del inicio | 1,50 s | 2,21 s | 2,89 s |
| Contenido principal al recargar | 0,10 s | 1,63 s | 2,41 s |
| Primer resultado musical | 838 ms | 900 ms | 1.335 ms |
| Memoria privada a los 6 segundos | 394 MiB | 716 MiB | 857 MiB |
| Tiempo de CPU acumulado en los primeros 6 segundos | 4,16 s | 7,56 s | 9,83 s |

### Cuánto redujo Bruma el tiempo o el consumo

| Métrica | Frente a YouTube Music | Frente a Spotify Web |
|---|---:|---:|
| Carga del contenido principal | 32 % | 48 % |
| Memoria privada | 45 % | 54 % |
| Trabajo de CPU inicial | 45 % | 58 % |
| Tiempo de búsqueda | 7 % | 37 % |

Los porcentajes se calcularon antes de redondear las medianas.

## Bruma de escritorio durante la reproducción

En una sesión breve con WebView2, se midieron tres intervalos de unos tres segundos cada uno. La memoria corresponde a la mediana del intervalo y la CPU al promedio sobre los 12 procesadores lógicos.

| Actividad | Memoria privada | CPU del equipo |
|---|---:|---:|
| Video de tendencias | 506 MiB | 3,06 % |
| Video del ranking | 517 MiB | 1,74 % |
| Radio sin video | 453 MiB | 0,68 % |

Estas mediciones corresponden solo a Bruma de escritorio. Para comparar el consumo durante sesiones largas harían falta pruebas equivalentes en los otros reproductores.

## Qué conviene mejorar

Bruma y YouTube Music tardaron casi lo mismo en mostrar el primer contenido. La ventaja de Bruma fue mayor al cargar el contenido principal y al recargar el inicio.

**La precisión del buscador merece atención.** Al buscar Queen y Soda Stereo, Bruma mostró recopilaciones primero. Los otros servicios ofrecieron canciones individuales. La prueba midió el tiempo hasta el primer resultado, que puede diferir del tiempo necesario para encontrar y escuchar la canción deseada.

### Objetivos propuestos para Bruma 4.0

- Reducir la memoria privada durante la reproducción a menos de 350 MiB.
- Lograr una mediana de búsqueda inferior a 500 ms.
- Priorizar canciones individuales cuando la consulta no pida recopilaciones.
- Medir y reducir el tiempo entre seleccionar una canción y escucharla.
- Repetir las pruebas después de cada actualización.

## Método y límites

- **Equipo.** AMD Ryzen 5 4500, 12 procesadores lógicos y 15,8 GiB de RAM.
- **Entorno.** Chrome 159.0.8154.59, ventana de 1366 × 768, perfiles nuevos sin iniciar sesión y sonido silenciado. Se alternó el orden de los servicios.
- **Inicio.** La medición comenzó con Chrome abierto y, para Bruma, con el servidor Rust iniciado. Se observó la carga inicial durante 6 segundos y la recarga durante 4 segundos. El contenido principal se midió con LCP, el tiempo hasta que se muestra el elemento visible de mayor tamaño.
- **Búsquedas.** Se usaron las mismas seis consultas en cada servicio. Se midió desde que se completó el campo y se envió la consulta hasta detectar un resultado musical visible.
- **Recursos.** La memoria privada comprometida incluye los procesos de Chrome y, para Bruma, el servidor de prueba. Puede diferir de la RAM física en uso. El tiempo de CPU suma el trabajo de varios núcleos, por eso puede superar el tiempo transcurrido.
- **Alcance.** Bruma incluye un catálogo inicial local. La conexión, la caché y otros procesos del equipo pueden afectar los resultados. La comparación web no permite atribuir toda la diferencia a Rust ni evaluar la calidad del audio.

## Archivos de la prueba

- [Informe interactivo](informe.html)
- [Las 18 mediciones en CSV](mediciones.csv)
- [Scripts y datos originales](scripts/)
