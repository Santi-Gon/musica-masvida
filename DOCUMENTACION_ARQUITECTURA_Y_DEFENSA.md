# Arquitectura y defensa técnica — Música Más Vida

> Documento elaborado a partir del código y las evidencias del repositorio. Describe lo que está implementado; no sustituye la evaluación del docente ni afirma que las pruebas hayan sido ejecutadas en producción.

## 1. Resumen del proyecto

Música Más Vida es una solución digital para una escuela de música. El sitio público permite conocer la escuela, sus instrumentos, docentes, precios y eventos. Las personas con cuenta pueden usar la aplicación móvil para consultar eventos e inscribirse. El sistema también contiene una aplicación administrativa y una aplicación Wear OS.

La web **no procesa pagos**. Publica información de precios y sirve como presencia digital de la escuela. Por tanto, el modelo de ingresos de la escuela no debe confundirse con un modelo de monetización de la aplicación.

### Tipo de proyecto

- Proyecto de desarrollo de software y sistema de información cliente-servidor.
- Sitio web informativo/promocional para una escuela de música.
- Gestión de eventos e inscripciones mediante API.
- Aplicación móvil complementaria para usuarios registrados.
- Cliente de smartwatch para consultar eventos después de autenticarse.

### ODS

El proyecto se alinea principalmente con el **ODS 4: Educación de calidad**, al facilitar el acceso a información y actividades de una escuela de música. La alineación es una contribución potencial del producto; para afirmar impacto, habría que medir resultados como participación, acceso o continuidad de los alumnos.

## 2. Arquitectura implementada

La solución utiliza una arquitectura cliente-servidor de tres capas con un backend organizado como **monolito modular**. No es una arquitectura de microservicios: los módulos funcionales se compilan y despliegan dentro de una API NestJS.

```text
Visitantes ──> Web pública (React + Vite) ─────┐
Administración ──> Web administrativa ─────────┤
App móvil Flutter ── QR/JWT y API REST ─────────┤
App Wear OS ─────── PIN/JWT y API REST ─────────┤
                                                v
                                  API NestJS (REST, módulos)
                                                |
                                         Prisma ORM
                                                |
                                           PostgreSQL
```

### Capas y responsabilidades

1. **Presentación:** la web pública y la consola administrativa están desarrolladas como aplicaciones React/Vite separadas. La aplicación móvil y el cliente de reloj están desarrollados con Flutter.
2. **Lógica de aplicación:** la API NestJS organiza funciones como autenticación, eventos, usuarios, docentes, precios y notificaciones en módulos.
3. **Persistencia:** Prisma accede a PostgreSQL. `docker-compose.yml` define PostgreSQL para desarrollo local; la configuración de despliegue de la API contempla una base PostgreSQL externa.
4. **Comunicación:** los clientes consumen endpoints HTTP/JSON. La autenticación utiliza tokens JWT. El inicio móvil puede generarse desde la sesión web con un QR temporal; el reloj utiliza un PIN temporal.

### Flujo móvil

1. Un usuario inicia sesión en el portal web y genera un QR de uso único.
2. La app Flutter lee el QR con la cámara y envía el código a la API.
3. La API valida expiración y uso, y devuelve un JWT.
4. La app consulta eventos y permite solicitar una inscripción.
5. El servidor valida la inscripción; la app también permite agregar el evento al calendario del dispositivo.

El QR tiene expiración y se invalida al consumirse. El uso del calendario es una integración nativa del cliente móvil; la comunicación con el backend ocurre por Internet, no por Bluetooth.

### Experiencia de usuario

La interfaz y la experiencia se evalúan **mientras se usa la aplicación**, no requieren por sí mismas un documento adicional. En el repositorio ya existen páginas públicas responsivas, navegación, formularios, estados de carga/error, reintentos, detalle e inscripción a eventos.

Para demostrar este criterio, conviene grabar un recorrido real: explorar el sitio en móvil, consultar precios/eventos, iniciar sesión, generar y escanear el QR, abrir un evento, inscribirse y verificar el resultado en administración. Debe añadirse evidencia de pruebas con tamaños de pantalla y dispositivos concretos.

## 3. PWA de la web pública

La aplicación React de `apps/web` queda configurada como PWA con:

- Manifiesto con nombre, colores, alcance, modo standalone e iconos provisionales.
- Service worker generado mediante `vite-plugin-pwa` e `injectManifest`.
- Precaché de la aplicación compilada y fallback de navegación a `index.html` para rutas SPA.
- Caché **Network First** de los endpoints públicos GET de eventos, docentes y precios. Si no hay red o la API responde con error 5xx, se intenta servir la última respuesta exitosa guardada.
- Límite de una hora y 30 entradas para la caché de datos públicos.
- Sin caché de inicios de sesión, tokens, perfiles, inscripciones ni operaciones de escritura.

Offline significa que la web puede abrir su interfaz y mostrar datos públicos consultados previamente. No significa que iniciar sesión, generar un QR, inscribirse, enviar notificaciones o actualizar datos funcione sin conexión. Esas operaciones requieren la API.

Los iconos incluidos son provisionales, generados con los colores existentes del sitio. Para sustituirlos por los oficiales, entregar:

- Logotipo original en SVG o PNG, preferiblemente cuadrado y con fondo transparente.
- Nombre corto que debe aparecer bajo el icono instalado.
- Confirmación de los colores de fondo y tema.
- Si se cuenta con ellos, versiones oficiales adaptadas para icono maskable y Apple Touch Icon.

## 4. Ejecución y prueba de instalación/offline

Desde la raíz del repositorio:

```powershell
pnpm --filter web build
pnpm --filter web preview -- --host 127.0.0.1
```

Abrir la URL que indique Vite Preview (normalmente `http://127.0.0.1:4173`). `localhost` y `127.0.0.1` se consideran orígenes seguros para probar service workers localmente. Para producción, el sitio debe servirse por HTTPS.

### Verificación online

1. Abrir la web y navegar por `/`, `/eventos`, `/maestros` y `/precios`.
2. Abrir las herramientas del navegador: **Application → Manifest**. Comprobar nombre, colores, modo standalone e iconos sin errores.
3. En **Application → Service Workers**, comprobar que hay un service worker activo y que controla la página.
4. En **Application → Cache Storage**, comprobar la caché de precarga y `public-api-v1`.
5. En Lighthouse, ejecutar la auditoría PWA/instalabilidad y guardar el reporte.

### Verificación offline

1. Con la API disponible, visitar las páginas de eventos, docentes y precios para que las respuestas públicas se guarden.
2. Confirmar que no hay errores de carga y que las respuestas GET aparecen en `public-api-v1`.
3. En DevTools → **Network**, seleccionar **Offline** y recargar la web.
4. Verificar que abre la interfaz y que los datos públicos visitados previamente siguen visibles.
5. Probar una ruta directa como `/eventos` después de recargar. Debe resolver mediante el fallback SPA.
6. Volver a modo online y confirmar que la caché se actualiza.
7. Probar explícitamente que el login y las acciones de escritura no aparentan éxito offline; deben informar que requieren conexión.

La prueba local de consultas públicas requiere configurar `VITE_API_URL` con una API de pruebas accesible desde el navegador. No apuntar los scripts de carga ni las pruebas que crean/eliminan registros a producción.

### Validación local de esta entrega

- `pnpm --filter web build` terminó correctamente y generó `manifest.webmanifest`, `sw.js` y 13 entradas de precaché.
- En el navegador local se confirmó que el manifiesto se enlaza y el service worker queda activo.
- Con una API local simulada, se consultó `/eventos`, se guardó una respuesta pública GET y se recargó esa ruta en modo offline; la interfaz y el evento previamente consultado siguieron visibles.
- Esta prueba no valida la API desplegada, la instalación en Android/iOS ni la cámara de un teléfono real.

## 5. Prompt reutilizable para que otra IA revise la PWA

```text
Trabaja en el repositorio Música Más Vida, especialmente en apps/web (React,
Vite y vite-plugin-pwa ya instalado). Revisa primero su arquitectura, rutas,
API y service worker existente. Completa C2/C3/C4 sin reemplazar el stack ni
romper las notificaciones push existentes:

1. Configura un manifiesto PWA en español con nombre, short_name, description,
   start_url, scope, display standalone, theme/background colors e iconos 192,
   512 y maskable. Usa los iconos provisionales existentes si no hay marca
   oficial.
2. Configura el service worker para precachear los archivos estáticos del
   build y devolver index.html para navegación SPA offline.
3. Cachea con Network First únicamente los GET anónimos de /api/v1/events,
   /api/v1/teachers y /api/v1/pricing, con expiración limitada y fallback a
   la última respuesta correcta ante falta de red o HTTP 5xx.
4. Nunca cachees login, JWT, datos de perfil, endpoints administrativos,
   inscripciones ni operaciones POST/PUT/PATCH/DELETE. No muestres éxito si
   una escritura falla offline.
5. Conserva y verifica los handlers de push/notificación del service worker.
6. Añade metadata necesaria para instalación móvil y asegúrate de no duplicar
   el enlace al manifiesto.
7. Ejecuta build y lint existentes. Explica qué queda disponible offline,
   cómo probarlo en DevTools y qué compatibilidad real no pudiste verificar.
No hagas cambios en la API ni agregues dependencias sin justificarlo.
```

## 6. Cómo demostrar E2: pruebas y validación

Una demo convincente combina **comando reproducible, resultado, caso probado y evidencia guardada**. No basta con mostrar una captura de que el proyecto compila.

### White-box (caja blanca)

El equipo conoce el código y prueba unidades, ramas y colaboración entre componentes.

```powershell
cd apps/mobile
flutter test
flutter analyze
cd ../..
pnpm --filter api test
```

Mostrar en la terminal el resumen de pruebas aprobadas y, cuando se ejecute cobertura, el reporte de cobertura y las rutas cubiertas. Archivos de evidencia existentes:

- `evidencias/practica11/flutter_test_final.txt`
- `evidencias/practica11/api_jest_final.txt`
- `apps/mobile/test/` y `apps/api/src/**/*.spec.ts`

El reporte de Práctica 11 indica 48 pruebas Flutter y 57 pruebas API; confirmar con una ejecución nueva antes de presentar esos números como actuales.

### Black-box (caja negra)

Se prueba el sistema por sus entradas y salidas, sin depender de su implementación interna: página, formulario o endpoint HTTP, respuesta, código y mensaje visible.

```powershell
node evidencias/practica11/scripts/http_whitebox.mjs
```

Aunque el archivo tenga “whitebox” en el nombre, las verificaciones HTTP pueden servir como evidencia de caja negra si se presentan por sus solicitudes/respuestas observables. El script crea y elimina datos temporales: ejecutarlo únicamente contra un entorno de pruebas controlado con credenciales y base de datos de prueba. No ejecutarlo contra producción sin autorización y plan de limpieza.

Mostrar `evidencias/practica11/http_results.json` y `db_results.json`, junto con una demostración de login correcto/incorrecto, consulta de eventos, inscripción válida y rechazo de inscripción duplicada.

### Caja gris (gray-box)

Como “red box” no es una categoría estándar equivalente a white-box/black-box en pruebas de software, para esta guía se usa **gray-box**: pruebas funcionales con conocimiento parcial del sistema, por ejemplo, validar roles y permisos con cuentas de prueba y observar respuestas HTTP esperadas.

Hay un archivo `evidencias/practica11/authz_results.json` que registra respuestas 200/204 para algunas operaciones de una cuenta cuyo JWT declara rol `USER`. No presentarlo como “autorización correcta” sin explicar esos resultados: revisar el caso, el endpoint, el entorno y si se trataba de una prueba de defecto antes de la defensa.

Las pruebas de seguridad deben limitarse a la instancia propia/local o de staging, con autorización explícita y datos de prueba. Para la defensa basta mostrar el caso, el resultado esperado y el resultado observado; no hace falta ejecutar ataques contra servicios públicos.

## 7. Cómo demostrar E3: rendimiento, estabilidad y recuperación

Presentar resultados antes/después con la misma máquina, dataset, API y carga; indicar fecha, entorno, número de solicitudes, concurrencia, errores y percentiles. Evitar comparar una prueba local con una prueba de producción como si fueran condiciones equivalentes.

Evidencias disponibles:

- `evidencias/practica12/api_stress_antes_local.json` y `api_stress_despues_local.json`: latencias, p90/p95, rendimiento, éxito/error por concurrencia.
- `evidencias/practica12/mobile_bench_antes.json` y `mobile_bench_despues.json`: medición de operación móvil; el archivo posterior registra la operación `registerForEvent`.
- `evidencias/practica12/resilience_results.json`: nueve escenarios de fallo, timeout, 5xx, caché y recuperación.
- `evidencias/practica12/db_stress.json`: resultados de carga de base de datos.
- `evidencias/practica11/README.md`: inventario y reproducción de evidencias previas.

Para exponerlo: abrir los JSON/logs, resumirlos en una tabla o gráfica, explicar qué cambió y mostrar una prueba controlada de recuperación. Aclarar las limitaciones del entorno y no presentar la caché de memoria del móvil como almacenamiento offline persistente.

## 8. Preguntas frecuentes para la defensa

**¿Qué arquitectura eligieron?**  
Cliente-servidor de tres capas. El backend es un monolito modular NestJS que expone una API REST; web, administración, móvil y smartwatch son clientes separados. Prisma conecta la lógica con PostgreSQL.

**¿Por qué no es microservicios?**  
Los módulos del backend se despliegan como una API NestJS, no como servicios independientes con despliegue y ciclo de vida propios.

**¿Qué tipo de proyecto es?**  
Una solución de software educativo para presencia web y gestión de eventos de una escuela, acompañada por aplicaciones para alumnos y administración.

**¿Cuál es el modelo de negocio?**  
La web publica información de la escuela y sus costos, pero no cobra. El proyecto no implementa comercio electrónico ni pagos. El modelo comercial de las clases pertenece a la escuela y no se debe inventar con base en el código.

**¿Qué ODS aborda?**  
ODS 4, Educación de calidad, por su relación con el acceso a formación musical y actividades educativas. Presentarlo como alineación del proyecto, no como impacto demostrado sin métricas.

**¿Qué funciona sin conexión?**  
La PWA puede cargar el shell y presentar información pública consultada previamente. Login, QR, inscripciones y demás escrituras requieren conectividad con la API.

**¿Cómo se autentica el móvil?**  
El usuario genera un QR temporal desde la web; Flutter lo escanea, la API valida que no haya expirado ni se haya usado y devuelve un JWT.

**¿Qué falta validar en dispositivos reales?**  
Instalación y offline en Android Chrome y iOS Safari, permisos de cámara, diseño en varios tamaños y comportamiento de la API desde redes externas.

## 9. Evidencia que conviene llevar a la exposición

- Laptop con DevTools mostrando manifiesto, service worker y cachés.
- Teléfono Android y, si está disponible, iPhone para instalar/probar la PWA.
- Video corto del flujo móvil y de una consulta offline previamente cacheada.
- Terminal con una ejecución reciente de Flutter y API tests.
- Tabla de resultados E3 con ambiente y fecha claramente indicados.
- Copia de los JSON/logs citados en esta guía y explicación de las limitaciones detectadas.
