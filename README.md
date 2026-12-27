# Game Rank

[![Tests](https://github.com/Alan3420/Game-Rank/actions/workflows/tests.yml/badge.svg)](https://github.com/Alan3420/Game-Rank/actions/workflows/tests.yml)
[![Demo](https://img.shields.io/badge/demo-game--rank--2h1.pages.dev-1a1a22?style=flat-square)](https://game-rank-2h1.pages.dev/)

Plataforma web para descubrir, valorar y organizar videojuegos. Los usuarios pueden explorar un catálogo extenso de juegos obtenido desde la API de RAWG, añadir juegos a favoritos, escribir comentarios, asignar valoraciones y gestionar su colección personal mediante estados de juego. El proyecto incluye un panel de administración para la gestión de usuarios y moderación de comentarios.

**Página web:** https://game-rank-2h1.pages.dev/

| Inicio | Catálogo | Detalle de juego |
|---|---|---|
| <img src="docs/capturas/inicio.jpg" width="260" alt="Inicio con sesión: el tráiler en exposición a pantalla completa"> | <img src="docs/capturas/catalogo.jpg" width="260" alt="Catálogo de juegos en cuadrícula, galería de noche"> | <img src="docs/capturas/detalle.jpg" width="260" alt="Detalle de The Witcher 3: la portada colgada en su marco"> |

### Aspectos técnicos destacados

- **Migración de Flask a FastAPI sin romper el frontend:** tests de contrato que comparan las respuestas de las 35 rutas con referencias grabadas desde la versión Flask.
- **API REST con seguridad básica de producción:** autenticación JWT, roles de administrador, límite de peticiones con SlowAPI y saneado con DOMPurify del HTML que llega de RAWG antes de mostrarlo.
- **Arquitectura por capas:** routers, servicios, repositorios y un cliente de RAWG con caché.
- **Recomendaciones propias:** un perfil de gustos calculado con los géneros y etiquetas de RAWG de la galería, ponderado por estado y por las reseñas del jugador (las malas restan). Cada sugerencia explica a qué juego de la galería se parece y el reparto evita que un solo juego las explique todas. En la ficha, una sala de juegos parecidos que excluye la saga y lo que ya está en la galería.
- **Textos de RAWG en español:** la interfaz está en inglés y español, y en español las descripciones, las biografías de autor y los logros se traducen con [Google Translate](https://cloud.google.com/translate) (Cloud Translation API). Cada texto se traduce una vez y se guarda en la base; un tope mensual de caracteres evita salir del tramo gratuito. Las descripciones que ya traen su versión en español se cortan por el idioma elegido sin traducir nada.
- **Acceso con Google:** además del correo y la contraseña. El backend comprueba el token de Google; si ya había una cuenta con ese correo, pide su contraseña una vez antes de vincularlas (la web no verifica correos al registrarse) y, si no la había, pide el apodo antes de crearla.
- **Galería pública:** cada jugador tiene una página en `/u/<nickname>` con sus juegos, sus estados y sus reseñas, sin nombre real ni correo. Es pública por defecto y se oculta desde los ajustes de la cuenta; la API responde lo mismo para una galería oculta que para un apodo que no existe.
- **Vistas previas al compartir:** cada enlace a un juego, una comparación, un autor o la galería de un jugador lleva su título, sus notas y una lámina propia de 1200×630, dibujada en el backend con Pillow. Una función de Cloudflare Pages escribe las etiquetas Open Graph solo para los bots; las personas reciben el HTML estático sin esperas.
- **Despliegue real:** backend en Google Cloud Run, base de datos en TiDB Cloud (compatible con MySQL), frontend en Cloudflare Pages y migraciones con Alembic.
- **Sistema de diseño propio:** "Galería de coleccionista" documentado en `DESIGN.md`, con tema de noche y de día, animaciones ligadas al scroll con GSAP y versión estática completa para `prefers-reduced-motion`.
- **Tests en CI:** 112 tests unitarios y 94 de contrato, ejecutados con GitHub Actions en cada push.

---

## Tecnologías

### Backend
| Tecnología | Versión |
|---|---|
| Python | 3.13 |
| FastAPI | 0.142.2 |
| Uvicorn | 0.54.0 |
| Pydantic | 2.13.5 |
| SQLAlchemy | 2.0.48 |
| Alembic | 1.18.4 |
| PyJWT | 2.12.1 |
| SlowAPI | 0.1.10 |
| Werkzeug (hash de contraseñas) | 3.1.6 |
| PyMySQL | 1.1.2 |
| pytest | 9.0.3 |
| python-dotenv | 1.2.2 |

### Frontend
| Tecnología | Versión |
|---|---|
| Vue | 3.5.30 |
| Vite | 8.0.0 |
| Vue Router | 5.0.4 |
| PrimeVue | 4.5.5 |
| PrimeIcons | 7.0.0 |
| Axios | 1.15.2 |
| DOMPurify | 3.4.3 |
| GSAP (ScrollTrigger) | 3.15.1 |
| Gloock y Hanken Grotesk (Fontsource) | 5.3.1 |

### Base de datos
- MySQL

### API externa
- [RAWG Video Games Database](https://rawg.io/apidocs)
- [Google Cloud Translation](https://cloud.google.com/translate)

---

## Organización del proyecto

```
Game-Rank/
├── README.md
├── docker-compose.yml
├── backend/
│   ├── app/
│   │   ├── main.py            # aplicación FastAPI (middlewares, CORS, routers)
│   │   ├── cli.py             # crear-tablas, seed, hacer-admin y nueva-clave
│   │   ├── api/
│   │   │   ├── routers/       # endpoints: acceso, contenido, cuenta, comentarios, favoritos, tendencias, jugador, compartir
│   │   │   ├── esquemas.py    # cuerpos de las peticiones (Pydantic)
│   │   │   ├── seguridad.py   # tokens JWT y permisos de admin
│   │   │   ├── limites.py     # límite de peticiones (SlowAPI)
│   │   │   └── respuestas.py  # formato JSON de las respuestas
│   │   ├── assets/fuentes/    # tipografías de las láminas (licencia OFL)
│   │   ├── client/            # cliente de RAWG con caché
│   │   ├── database/          # motor, sesión y seed (SQLAlchemy)
│   │   ├── models/
│   │   ├── repositories/
│   │   └── services/
│   ├── migrations/            # Alembic
│   ├── tests/                 # tests unitarios de servicios
│   └── tests_contrato/        # tests de contrato de la API
└── frontend/
    ├── functions/             # rutas de Cloudflare Pages para las vistas previas
    ├── compartir/             # etiquetas Open Graph que usan esas funciones
    └── src/
        ├── assets/            # imágenes; brand/ con el logo y sus variantes
        ├── base/              # App.vue: cabecera, menú y pie
        ├── components/
        │   ├── Admin/
        │   ├── CardWorld/     # MiniCard e iconos de estado (StatusIcon)
        │   ├── Cards/         # menú de estado
        │   ├── Confirm/
        │   ├── Content/       # catálogo
        │   ├── Filters/
        │   ├── GameDetail/
        │   ├── Home/
        │   ├── Image/
        │   ├── Legal/
        │   ├── LoginRegister/
        │   ├── NotFound/
        │   ├── Notifications/
        │   ├── Pagination/
        │   ├── Skeleton/
        │   ├── Tendencias/
        │   └── User/          # perfil
        ├── router/
        ├── services/
        ├── store/
        ├── styles/            # card-world.css: tokens del sistema de diseño
        └── utils/
```

---

## Variables de entorno

El backend necesita un archivo `.env` para funcionar. Sin él, el servidor no arranca.

**Ubicación exacta:** `backend/app/.env`

```
Game-Rank/
└── backend/
    └── app/
        └── .env
```

Crea el archivo con el siguiente contenido y rellena cada valor:

```env
DB_URI=mysql+pymysql://usuario:contraseña@host:3306/game_rank
SECRET_KEY=tu_clave_secreta
RAWG_API_KEY=tu_api_key_de_rawg
FRONTEND_ORIGIN=http://localhost:5173
RECARGA=true
```

| Variable | Descripción | Requerida |
|---|---|---|
| `DB_URI` | URI de conexión a MySQL. Formato: `mysql+pymysql://usuario:contraseña@host:puerto/nombre_bd` | Sí |
| `SECRET_KEY` | Clave para firmar los tokens JWT. Usa una cadena larga y aleatoria. | Sí |
| `RAWG_API_KEY` | API key de RAWG. Obtenerla en [rawg.io/apidocs](https://rawg.io/apidocs) (registro gratuito). | Sí |
| `TRADUCTOR_PROYECTO` | Proyecto de Google Cloud para traducir. Solo hace falta si las credenciales no lo indican. | No |
| `TRADUCTOR_LIMITE_MENSUAL` | Caracteres que se pueden traducir al mes (450000 por defecto; Google regala 500000). | No |
| `GOOGLE_CLIENT_ID` | ID de cliente OAuth para el acceso con Google. Sin él queda desactivado. | No |
| `FRONTEND_ORIGIN` | URL del frontend en producción. En local no es necesaria. | No |
| `RECARGA` | Reinicia el servidor al guardar cambios al arrancar con `python -m app.main` (`true`/`false`). Solo para desarrollo. | No |
| `MOSTRAR_DOCS` | Publica la documentación interactiva de la API en `/docs` y `/redoc` (`true` por defecto; `false` para ocultarla, que es lo que hace el script de despliegue). | No |
| `RAWG_TOPE_MES` / `RAWG_TOPE_DIA` / `RAWG_TOPE_DIA_ANONIMOS` | Tope de llamadas a RAWG al mes, al día y al día sin sesión (19000, 1500 y 500). Al llegar se sirve lo guardado. | No |
| `PASARELA_SECRETO` | Secreto compartido con las funciones de Cloudflare Pages (misma variable allí) para que las vistas previas se limiten por visitante. | No |
| `PORT` / `WEB_CONCURRENCY` | Puerto y número de workers de uvicorn en el contenedor (por defecto 5000 y 2). | No |
| `DB_SSL` | Fuerza (`true`) o desactiva (`false`) la conexión cifrada a la base. Sin ella se cifra solo con servidores remotos. | No |
| `DB_SSL_CA` | Ruta a un certificado CA propio. Sin ella se usan las CA públicas de `certifi` (las que necesita TiDB Cloud) o `ca.pem` si el servidor es de Aiven. | No |

El archivo `.env` está en `.gitignore` y nunca debe subirse al repositorio.

La traducción no usa ninguna clave: se autentica con las credenciales de Google Cloud de la máquina. En local, una sola vez:

```bash
gcloud services enable translate.googleapis.com
gcloud auth application-default login
```

Sin ese paso la web funciona igual, con los textos de RAWG en inglés.

### Acceso con Google

Necesita un ID de cliente OAuth, que no es secreto y no requiere facturación:

1. En [Google Cloud Console](https://console.cloud.google.com/auth/clients), configura la pantalla de consentimiento y crea un cliente de tipo **Aplicación web**.
2. En **Orígenes de JavaScript autorizados** añade `http://localhost`, `http://localhost:5173` y la URL del frontend publicado. No hace falta ninguna URI de redirección.
3. Pon el mismo ID en `backend/app/.env` (`GOOGLE_CLIENT_ID=...`) y en `frontend/.env.local` (`VITE_GOOGLE_CLIENT_ID=...`; para producción, en `frontend/.env.production`).

Sin esas variables el botón no aparece.

---

## Instalación y ejecución

### Prerrequisitos
- Python 3.13
- Node.js 18 o superior y npm
- MySQL con una base de datos creada llamada `game_rank`
- API key de RAWG (ver Variables de entorno)

### Backend

Desde la carpeta `backend/`:

> **Importante:** antes de instalar las dependencias debes crear un entorno virtual. Si instalas todo directamente en el sistema Python global puedes romper otras herramientas instaladas y tendrás conflictos de versiones. No te saltes este paso.

**Paso 1 — Crear el entorno virtual** (solo la primera vez):

```bash
python -m venv .venv
```

Esto crea una carpeta `.venv/` dentro de `backend/`. Ahí se instalarán todas las dependencias del proyecto de forma aislada.

**Paso 2 — Activar el entorno virtual** (cada vez que abras una terminal nueva):

```bash
# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

Sabrás que está activo porque el prompt de la terminal mostrará `(.venv)` al principio.

**Paso 3 — Instalar dependencias:**

```bash
pip install -r requirements.txt
```

**Paso 4 — Crear `backend/app/.env`** con las variables de entorno (ver sección anterior). Sin este archivo el servidor no arranca.

**Paso 5 — Crear las tablas.**

En una base que ya existe (por ejemplo la de producción), aplica las migraciones pendientes:

```bash
alembic -c migrations/alembic.ini upgrade head
```

En una base **nueva y vacía** crea el esquema desde los modelos y márcalo como actualizado. La cadena histórica de migraciones no se puede aplicar desde cero: la migración `2008b9a14636` falla en MySQL 8 con un error de columna autoincremental, y ya fallaba igual con Flask-Migrate.

```bash
python -m app.cli crear-tablas
alembic -c migrations/alembic.ini stamp head
```

**Paso 6 — Cargar datos de prueba** (opcional):

```bash
python -m app.cli seed
```

Crea 39 jugadores ficticios con sus gustos, su galería, 172 reseñas y partidas del reto diario (`app/database/seed_datos.py`). Se puede repetir: borra solo los suyos y los vuelve a crear. Cada uno recibe una contraseña aleatoria que no se guarda; para entrar con ellos en local, define `SEED_CLAVE` y usa `apodo@example.com`:

```bash
SEED_CLAVE=UnaClaveLocal1 python -m app.cli seed
```

La seed solo crea usuarios normales. Para tener un administrador, regístrate en la web y da el rol a tu cuenta:

```bash
python -m app.cli hacer-admin tu-correo@gmail.com
```

La web no recupera contraseñas olvidadas. Para poner una nueva a una cuenta, desde la base a la que apunte `DB_URI` (el comando la nombra antes de pedir nada; la contraseña se escribe oculta, dos veces, y solo se guarda su hash):

```bash
python -m app.cli nueva-clave tu-correo@gmail.com
```

**Paso 7 — Arrancar el servidor:**

```bash
python -m app.main
```

El backend queda disponible en `http://localhost:5000` y la documentación interactiva de la API en `http://localhost:5000/docs`.

> Si no aplicas las migraciones antes del primer arranque, las rutas devolverán error porque las tablas no existen.

### Frontend

Desde la carpeta `frontend/`:

```bash
# 1. Instalar dependencias
npm install

# 2. Arrancar el servidor de desarrollo
npm run dev
```

El frontend queda disponible en `http://localhost:5173`.

Si encuentras problemas al arrancar:

```bash
npm cache clean --force
npm install
npm run dev
```

---

## Tests unitarios

Ejecuta los tests antes de arrancar el backend para verificar que todo funciona correctamente:

```bash
# Desde la carpeta backend/ (con el entorno virtual activo)

# Ejecutar solo los tests
python -m pytest tests/ -v

# Ejecutar con cobertura (recomendado)
python -m coverage run --source=app -m pytest

# Ver reporte de cobertura en consola
python -m coverage report

# Generar reporte HTML detallado (se crea en backend/htmlcov/index.html)
python -m coverage html
```

Los tests cubren los servicios principales: comentarios, favoritos, usuarios, recomendaciones, la cartela de la ficha, el orden de la saga, las retrospectivas de autor, tal día como hoy y el reto diario y su partida guardada (112 tests en total).

### Tests de contrato de la API

`backend/tests_contrato/` recorre las rutas con una base SQLite temporal y RAWG simulado, y compara cada respuesta (código, cuerpo y formato de fechas) con las referencias de `tests_contrato/referencias/`. Las de las 35 rutas originales se grabaron desde la versión Flask antes de migrar a FastAPI y garantizan que el frontend recibe exactamente lo mismo; las de las rutas de recomendaciones (`/content/para-ti` y `/content/overview/{id}/parecidos`), las de retrospectivas de autor (`/content/autor/{tipo}/{id}`), las de tal día como hoy (`/content/tal-dia`) y el reto diario (`/content/adivina` y `/content/adivina/intento`) se grabaron ya con FastAPI. La ficha (`/content/overview/{id}`) se regrabó al añadir los datos de la cartela ampliada: solo ganó campos, los que tenía no cambiaron. La saga (`/content/overview/{id}/saga`) se regrabó al ordenarla por fecha: cada juego gana el campo `tba`. El reto diario se regrabó al guardar la partida en el servidor: el reto y cada intento ganan los campos `play` (intentos, estado y respuesta al terminar) y `stats` (récord, racha y cifras anónimas del día). Con la galería pública llegaron `/player/{nickname}` y `/settings/gallery`, y se regrabaron las respuestas con datos de usuario o reseñas: los usuarios ganan `gallery_public` y las reseñas `has_gallery`. La ficha y sus reseñas responden también sin sesión, y en ese caso las reseñas llegan sin nombre real ni identificador de usuario.

```bash
# SQLite temporal (no toca ninguna base real)
python -m pytest tests_contrato -q

# Contra MySQL (por ejemplo, el contenedor de docker-compose)
CONTRATO_DB_URI=mysql+pymysql://root:rootpassword@localhost:3307/game_rank python -m pytest tests_contrato -q
```

Si un cambio de la API es intencionado, las referencias se regraban con `CONTRATO_GRABAR=1`.

### Tests de extremo a extremo del frontend

`frontend/e2e/` recorre en Chromium (escritorio y móvil) el reto diario, el registro, el inicio de sesión, las rutas protegidas, las páginas legales, la 404, el cambio de tema, el borrado de la cuenta, la galería pública y la ficha sin sesión, y comprueba las funciones de las vistas previas. La API va simulada en cada test (`e2e/apiFalsa.js`), así que no hace falta backend y nunca se toca una base real.

```bash
cd frontend
npx playwright install chromium   # solo la primera vez
npm run test:e2e
```

---

## Migraciones de base de datos

El proyecto utiliza Alembic para gestionar cambios en la estructura de la base de datos.

```bash
# Crear una nueva migración a partir de los modelos
alembic -c migrations/alembic.ini revision --autogenerate -m "Descripción del cambio"

# Aplicar migraciones pendientes
alembic -c migrations/alembic.ini upgrade head

# Ver la versión aplicada
alembic -c migrations/alembic.ini current
```

---

## Despliegue

| Parte | Dónde | URL |
|---|---|---|
| Frontend | Cloudflare Pages (proyecto `game-rank`) | https://game-rank-2h1.pages.dev |
| Backend | Google Cloud Run (`game-rank-api`, región `europe-west4`, Países Bajos) | https://game-rank-api-931293666046.europe-west4.run.app |
| Base de datos | TiDB Cloud Starter (Fráncfort), compatible con MySQL | — |

### Backend (Cloud Run)

Requisitos: [Google Cloud SDK](https://cloud.google.com/sdk) con sesión iniciada (`gcloud auth login`) y el proyecto activo (`gcloud config set project game-rank-91173`).

```powershell
# desde backend/
powershell -ExecutionPolicy Bypass -File scripts\desplegar-cloudrun.ps1
```

El script lee `DB_URI`, `SECRET_KEY` y `RAWG_API_KEY` de `backend/app/.env` (nunca se suben al repositorio; `.gcloudignore` también los excluye), construye la imagen con el `Dockerfile` y la publica. Cloud Run escala a cero sin tráfico: la primera petición tras un rato sin uso tarda unos segundos en arrancar el contenedor. Para que no se apague nunca: `gcloud run services update game-rank-api --region europe-west4 --min-instances 1` (tiene coste).

- **Variables opcionales:** `FRONTEND_ORIGIN` (orígenes permitidos por CORS, separados por comas), `PASARELA_SECRETO` (ver arriba), `WEB_CONCURRENCY` (workers de uvicorn). El script oculta `/docs`; `-MostrarDocs true` lo publica.
- **Base de datos:** la conexión remota va siempre cifrada y verifica el certificado; con una MySQL local (por ejemplo la del `docker-compose`) no se cifra. Aiven retiró su plan gratuito de MySQL el 21 de diciembre de 2026.
- **Base nueva y vacía:** no se recorren las migraciones antiguas, que parten de un esquema anterior. Se crean las tablas con `python -m app.cli crear-tablas` y se marca la versión con `alembic -c migrations/alembic.ini stamp head`.
- **Traducción:** el script activa la Cloud Translation API. La cuenta de servicio de Cloud Run necesita permiso para usarla (rol `roles/cloudtranslate.user` si no tiene ya uno más amplio); sin él se sirve el inglés y el log muestra un 403.
- **Sesiones:** los tokens emitidos por la versión anterior (Flask) siguen siendo válidos, así que desplegar no cierra la sesión de nadie.

### Frontend (Cloudflare Pages)

La URL del backend está en `frontend/.env.production` (`VITE_API_URL`). Desde `frontend/`:

```bash
pnpm deploy
```

Compila con Vite y publica `dist` con `wrangler pages deploy` (la primera vez pide iniciar sesión en Cloudflare). Las rutas de la SPA (`/game/123`, `/terminos`...) funcionan al recargar sin configuración extra.

### Local con Docker

Con `docker-compose up` se levantan juntos MySQL y el backend en `http://localhost:5000`.

---

## Páginas disponibles

| Ruta | Acceso | Descripción |
|---|---|---|
| `/` | Público | Home. Invitado: tráiler de un juego y prueba de los estados. Con sesión: Discover (juegos que aún no tienes), resumen del álbum, listas del año y del mes, tendencias y próximos lanzamientos |
| `/login` | Público | Inicio de sesión |
| `/register` | Público | Registro de usuario |
| `/terminos` | Público | Términos y condiciones |
| `/content/overview` | Autenticado | Catálogo de juegos con filtros |
| `/game/:id` | Público | Detalle de juego y sus reseñas. Guardarlo, puntuarlo o reseñarlo pide iniciar sesión |
| `/u/:nickname` | Público | Galería pública de un jugador: juegos por estado y reseñas. Si la oculta, solo la ve su dueño |
| `/profile` | Autenticado | Perfil del usuario |
| `/tendencias` | Autenticado | Juegos en tendencia |
| `/admin/users` | Admin | Gestión de usuarios |
| `/admin/comments` | Admin | Moderación de comentarios |
