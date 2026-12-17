# Sistema Backend de Turnos y Reservas

Backend de un sistema de turnos y reservas: permite administrar un catálogo de **servicios** y registrar **reservas** de clientes, asociándoles servicios con su cantidad. Es la entrega final del curso e integra:

- API REST con **Node.js, Express y módulos ESM**.
- Persistencia en **MongoDB Atlas con Mongoose**.
- **Arquitectura en capas**: routes, controllers, services, repositories, DAO, models, middlewares, validations, config y views.
- Consultas avanzadas de servicios (filtros, paginación y ordenamiento).
- Relaciones entre colecciones con **`populate`**.
- Validación de datos con **Zod** mediante middlewares reutilizables.
- Vistas dinámicas con **Handlebars**.
- Comunicación en tiempo real con **Socket.io**.

Además de `services` y `bookings`, el proyecto conserva el recurso `messages` (mensajes de consulta de los clientes) trabajado en módulos anteriores.

## Tecnologías

| Tecnología          | Uso                                                        |
|---------------------|------------------------------------------------------------|
| Node.js (ESM)       | Entorno de ejecución (`"type": "module"`)                  |
| Express 4           | API REST y servidor de las vistas                          |
| MongoDB Atlas       | Base de datos                                              |
| Mongoose 8          | Modelos, consultas y `populate`                            |
| Zod 4               | Esquemas de validación                                     |
| express-handlebars  | Vistas renderizadas en el servidor                         |
| Socket.io           | Actualizaciones en tiempo real                             |
| dotenv              | Variables de entorno                                       |

## Requisitos

- Node.js 18 o superior.
- Una base de datos en MongoDB Atlas (el plan gratuito alcanza).

## Instalación

```bash
git clone <URL-DEL-REPOSITORIO>
cd <nombre-del-repositorio>
npm install
cp .env.example .env     # en Windows: copy .env.example .env
```

Después completá el archivo `.env` con tus valores (ver la siguiente sección).

### Configurar MongoDB Atlas

1. Creá un cluster gratuito en [MongoDB Atlas](https://www.mongodb.com/atlas).
2. En **Database Access**, creá un usuario con contraseña.
3. En **Network Access**, agregá tu IP (o `0.0.0.0/0` solo para desarrollo).
4. En **Connect > Drivers**, copiá la connection string y pegala en `MONGO_URI`, reemplazando `<usuario>` y `<password>` y dejando el nombre de la base (por ejemplo `turnos-reservas`) antes del `?`.

> El archivo `.env` contiene credenciales: está en el `.gitignore` y no se sube al repositorio. En el repositorio solo está `.env.example`, con valores de ejemplo.

## Variables de entorno

| Variable    | Descripción                          | Ejemplo                                                                                          |
|-------------|--------------------------------------|--------------------------------------------------------------------------------------------------|
| `PORT`      | Puerto del servidor                  | `8080`                                                                                           |
| `NODE_ENV`  | Entorno de ejecución                 | `development`                                                                                    |
| `MONGO_URI` | Connection string de MongoDB Atlas   | `mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/turnos-reservas?retryWrites=true&w=majority` |

Si falta alguna, la aplicación termina al iniciar con un mensaje que indica cuál. La conexión a MongoDB se establece **antes** de que el servidor empiece a escuchar; si no puede conectarse, termina con un mensaje de error (sin mostrar la URI, que contiene credenciales).

## Comandos

```bash
npm start        # inicia el servidor (node src/server.js)
npm run dev      # inicia el servidor y lo reinicia al guardar cambios
npm run seed     # opcional: carga servicios y una reserva de ejemplo si la base está vacía
```

El servidor queda escuchando en `http://localhost:8080` (según el `PORT` del `.env`). La raíz `/` redirige a `/views/services`.

## Arquitectura

Los datos fluyen así:

```
Request -> Router -> Middlewares (validación) -> Controller -> Service -> Repository -> DAO -> MongoDB (Mongoose)
```

| Capa         | Carpeta             | Responsabilidad                                                                                           |
|--------------|---------------------|-----------------------------------------------------------------------------------------------------------|
| Routes       | `src/routes`        | Definen los endpoints y encadenan sus middlewares y su controller. Sin lógica ni consultas.               |
| Middlewares  | `src/middlewares`   | Validación reutilizable con esquemas de Zod (`validateBody`, `validateParams`, `validateQuery`) y manejo de errores y de rutas inexistentes. |
| Validations  | `src/validations`   | Esquemas de Zod: qué datos se aceptan al crear, modificar o consultar.                                    |
| Controllers  | `src/controllers`   | Capa HTTP: leen el request ya validado, llaman al service y responden con el código de estado correcto.   |
| Services     | `src/services`      | Reglas de negocio (existencia de recursos, asociación de servicios, paginación). No conocen `req` ni `res`. |
| Repositories | `src/repositories`  | Interfaz de persistencia que usa el negocio. No saben cómo se guardan los datos.                          |
| DAO          | `src/dao`           | Único lugar con acceso a MongoDB, a través de los modelos de Mongoose.                                    |
| Models       | `src/models`        | Schemas de Mongoose de cada colección.                                                                    |
| Config       | `src/config`        | Variables de entorno y conexión a la base de datos.                                                       |
| Views        | `src/views`         | Plantillas Handlebars (layout, páginas y partials).                                                       |
| Realtime     | `src/realtime`      | Socket.io: avisa a los navegadores cuando cambian los datos.                                              |

`src/container.js` es el único lugar donde se arma la cadena DAO → Repository → Service. Los errores se lanzan con las clases de `src/utils/errors.js` (`ValidationError` 400, `NotFoundError` 404) y un único middleware (`src/middlewares/error.middleware.js`) los convierte en la respuesta HTTP.

## Estructura

```
.
├── public/                       # archivos estáticos del navegador
│   ├── css/styles.css
│   └── js/                       # dom.js, services.js, availability.js, bookings.js, realtimeservices.js
├── src/
│   ├── config/                   # env.config.js, db.config.js
│   ├── controllers/              # services, bookings, messages, views
│   ├── dao/                      # services, bookings, messages
│   ├── events/event-bus.js       # eventos de dominio ("algo cambió")
│   ├── middlewares/              # validate.middleware.js, error.middleware.js
│   ├── models/                   # service, booking, message
│   ├── realtime/socket.js        # Socket.io
│   ├── repositories/             # services, bookings, messages
│   ├── routes/                   # services, bookings, messages, views
│   ├── scripts/seed.js           # datos de ejemplo
│   ├── services/                 # services, bookings, messages, views
│   ├── utils/errors.js           # AppError, ValidationError, NotFoundError
│   ├── validations/              # common, parse, services, bookings, messages
│   ├── views/                    # layouts, partials y páginas Handlebars
│   ├── app.js                    # configura Express
│   ├── container.js              # arma DAO -> Repository -> Service
│   └── server.js                 # conecta a MongoDB y levanta el servidor HTTP + Socket.io
├── .env.example
├── .gitignore
└── package.json
```

## Modelos

### Service (colección `services`)

| Campo         | Tipo     | Descripción                                   |
|---------------|----------|-----------------------------------------------|
| `_id`         | ObjectId | Identificador (se expone como `id`)           |
| `name`        | String   | Nombre del servicio                           |
| `description` | String   | Descripción                                   |
| `duration`    | Number   | Duración en minutos, entero mayor que 0       |
| `price`       | Number   | Precio, mayor o igual a 0                     |
| `category`    | String   | Categoría                                     |
| `available`   | Boolean  | Si está disponible                            |

### Booking (colección `bookings`)

| Campo         | Tipo                                               | Descripción                                                                  |
|---------------|----------------------------------------------------|------------------------------------------------------------------------------|
| `_id`         | ObjectId                                           | Identificador (se expone como `id`)                                          |
| `clientName`  | String                                             | Nombre del cliente                                                           |
| `clientEmail` | String                                             | Correo electrónico del cliente                                               |
| `date`        | String                                             | Fecha en formato `YYYY-MM-DD`                                                |
| `time`        | String                                             | Hora en formato `HH:mm` (24 hs)                                              |
| `status`      | String                                             | `pending` (inicial), `confirmed`, `cancelled` o `completed`                  |
| `services`    | Array de `{ service: ObjectId, quantity: Number }` | Servicios asociados. `service` referencia a la colección `services`.         |

Toda reserva se crea con `status: "pending"` y `services: []`. El cliente no puede fijar esos dos campos al crearla.

## Endpoints de la API REST

Todas las respuestas son JSON con `status` (`"success"` o `"error"`). Los errores incluyen `message` y, en las validaciones, la lista `errors`.

### Servicios (`/api/services`)

| Método | Endpoint              | Descripción                                   | Respuestas        |
|--------|-----------------------|-----------------------------------------------|-------------------|
| GET    | `/api/services`       | Lista servicios (filtros, paginación, orden)  | 200, 400          |
| GET    | `/api/services/:sid`  | Consulta un servicio                          | 200, 400, 404     |
| POST   | `/api/services`       | Crea un servicio                              | 201, 400          |
| PUT    | `/api/services/:sid`  | Actualiza un servicio (parcial)               | 200, 400, 404     |
| DELETE | `/api/services/:sid`  | Elimina un servicio                           | 200, 400, 404     |

### Reservas (`/api/bookings`)

| Método | Endpoint                            | Descripción                                                 | Respuestas        |
|--------|-------------------------------------|-------------------------------------------------------------|-------------------|
| POST   | `/api/bookings`                     | Crea una reserva (`pending`, sin servicios)                 | 201, 400          |
| GET    | `/api/bookings/:bid`                | Consulta una reserva con sus servicios completos (populate) | 200, 400, 404     |
| POST   | `/api/bookings/:bid/services/:sid`  | Asocia un servicio existente a una reserva                  | 200, 400, 404     |

### Mensajes (`/api/messages`) — complementario

| Método | Endpoint              | Descripción                                   | Respuestas    |
|--------|-----------------------|-----------------------------------------------|---------------|
| GET    | `/api/messages`       | Lista los mensajes                            | 200           |
| GET    | `/api/messages/:mid`  | Consulta un mensaje                           | 200, 400, 404 |
| POST   | `/api/messages`       | Crea un mensaje (`customerEmail` y `message`) | 201, 400      |

### Códigos de estado

| Código | Cuándo                                                                            |
|--------|-----------------------------------------------------------------------------------|
| 200    | Operación realizada correctamente                                                 |
| 201    | Recurso creado                                                                    |
| 400    | Petición o datos inválidos (body, ids, parámetros de consulta, JSON mal formado)  |
| 404    | El recurso (servicio, reserva) o la ruta no existe                                |
| 500    | Error inesperado del servidor                                                     |

## Consultas avanzadas de servicios

`GET /api/services` admite los siguientes parámetros, que se pueden combinar entre sí:

| Parámetro   | Descripción                                              | Valor por defecto |
|-------------|----------------------------------------------------------|-------------------|
| `category`  | Filtra por categoría (no distingue mayúsculas ni tildes) | —                 |
| `available` | Filtra por disponibilidad: `true` o `false`              | —                 |
| `page`      | Número de página (entero ≥ 1)                            | `1`               |
| `limit`     | Resultados por página (entero entre 1 y **100**)         | `10`              |
| `sortBy`    | Campo de orden: `price` o `duration`                     | `price`           |
| `order`     | Sentido del orden: `asc` o `desc`                        | `asc`             |

Parámetros complementarios (opcionales): `search` (texto contenido en el nombre o la descripción), `minPrice` y `maxPrice`.

**Ejemplos**

```bash
# Primera página, con los valores por defecto (page=1, limit=10, sortBy=price, order=asc)
curl "http://localhost:8080/api/services"

# Servicios de peluquería, ordenados por duración de mayor a menor
curl "http://localhost:8080/api/services?category=peluquería&sortBy=duration&order=desc"

# Solo disponibles, de a 2 por página, segunda página
curl "http://localhost:8080/api/services?available=true&limit=2&page=2"

# Todo combinado
curl "http://localhost:8080/api/services?category=peluquería&available=true&sortBy=price&order=desc&page=1&limit=5"
```

**Respuesta**

```json
{
  "status": "success",
  "payload": [
    { "id": "6741...", "name": "Corte de pelo", "description": "Corte clásico con lavado incluido", "duration": 30, "price": 5000, "category": "peluquería", "available": true }
  ],
  "total": 5,
  "page": 2,
  "limit": 2,
  "totalPages": 3,
  "hasPrevPage": true,
  "hasNextPage": true,
  "prevLink": "/api/services?available=true&limit=2&page=1",
  "nextLink": "/api/services?available=true&limit=2&page=3"
}
```

`total` es la cantidad de documentos que cumplen los filtros (no la de la página), y `totalPages = ceil(total / limit)`. Si ningún servicio coincide, la respuesta es `200` con `payload: []`, `total: 0` y `totalPages: 0`. `prevLink` y `nextLink` conservan los demás filtros y son `null` si no hay página anterior o siguiente.

## Validaciones

Las validaciones usan **esquemas de Zod** (`src/validations`) aplicados mediante **middlewares reutilizables** (`src/middlewares/validate.middleware.js`) en cada ruta. Un dato inválido nunca llega al controller: se responde `400` con `message` y la lista `errors`.

```json
{ "status": "error", "message": "Datos inválidos", "errors": ["duration debe ser un entero positivo (minutos)", "price es obligatorio"] }
```

| Endpoint                                  | Qué se valida                                                                                                   |
|-------------------------------------------|-----------------------------------------------------------------------------------------------------------------|
| `POST /api/services`                      | Todos los campos obligatorios; `name`, `description` y `category` son textos no vacíos; `duration` es un entero > 0; `price` es un número ≥ 0; `available` es booleano. Los campos desconocidos (por ejemplo `id`) se descartan: el id lo genera MongoDB. |
| `PUT /api/services/:sid`                  | `sid` con formato ObjectId. Modificación **parcial**: cualquier campo permitido es opcional con las mismas reglas que al crear, pero el body no puede estar vacío. Si se envía un campo no permitido (por ejemplo `id`) se responde `400`: el identificador no se puede modificar. |
| `GET/DELETE /api/services/:sid`           | `sid` con formato ObjectId.                                                                                     |
| `GET /api/services`                       | `page` y `limit` enteros (`limit` ≤ 100), `sortBy` ∈ {`price`, `duration`}, `order` ∈ {`asc`, `desc`}, `available` ∈ {`true`, `false`}, `category` no vacío, `minPrice`/`maxPrice` numéricos y coherentes. |
| `POST /api/bookings`                      | `clientName` (texto no vacío), `clientEmail` (email válido), `date` (`YYYY-MM-DD` y fecha real: se rechaza `2026-02-30`), `time` (`HH:mm`, de `00:00` a `23:59`). `status` y `services` se ignoran. |
| `GET /api/bookings/:bid`                  | `bid` con formato ObjectId.                                                                                     |
| `POST /api/bookings/:bid/services/:sid`   | `bid` y `sid` con formato ObjectId (se informan los dos errores si ambos son inválidos).                        |

> Validar el formato de un ObjectId **no garantiza que el documento exista**. Por eso, además, los services comprueban la existencia en la base: si la reserva o el servicio no existen, se responde `404`.

Las acciones recibidas por Socket.io se validan con los mismos esquemas.

## Relación entre reservas y servicios

Las reservas guardan los servicios asociados como **referencias** a la colección `services`, junto con la cantidad. En MongoDB un documento de reserva se ve así:

```json
{
  "_id": "6741...",
  "clientName": "Ana Gómez",
  "clientEmail": "ana@example.com",
  "date": "2026-12-20",
  "time": "10:30",
  "status": "pending",
  "services": [
    { "service": "6741a1...", "quantity": 2 },
    { "service": "6741b7...", "quantity": 1 }
  ]
}
```

No se guarda una copia de los datos del servicio: si el servicio cambia, la reserva refleja el cambio.

**Asociar un servicio** (`POST /api/bookings/:bid/services/:sid`):

1. Se comprueba que la reserva exista (si no, `404`).
2. Se comprueba que el servicio exista (si no, `404`).
3. Si el servicio **no estaba** asociado, se agrega con `quantity: 1`.
4. Si **ya estaba** asociado, se incrementa su `quantity` en 1, sin duplicar la referencia en el arreglo.

Ambos pasos se hacen con operaciones atómicas de MongoDB (`$inc` sobre el elemento existente o `$push` solo si todavía no está), por lo que varios pedidos simultáneos no generan referencias duplicadas.

**Consultar una reserva** (`GET /api/bookings/:bid`) usa `populate("services.service")` de Mongoose solo para **recuperar** la información: cada elemento de `services` trae el servicio completo y su cantidad, sin modificar lo que está guardado.

```json
{
  "status": "success",
  "payload": {
    "id": "6741...",
    "clientName": "Ana Gómez",
    "clientEmail": "ana@example.com",
    "date": "2026-12-20",
    "time": "10:30",
    "status": "pending",
    "services": [
      {
        "service": { "id": "6741a1...", "name": "Corte de pelo", "description": "Corte clásico con lavado incluido", "duration": 30, "price": 5000, "category": "peluquería", "available": true },
        "quantity": 2
      }
    ]
  }
}
```

Si un servicio se elimina después de haber sido asociado, la reserva conserva la referencia y `service` se devuelve como `null` (la vista de reservas lo muestra como "Servicio eliminado").

## Vistas y tiempo real

Las páginas se renderizan en el servidor con Handlebars (los datos reales vienen de MongoDB a través de los services) y después un pequeño script del navegador (`public/js`) mantiene la información al día con Socket.io. Cada página muestra en el encabezado si la conexión en vivo está activa.

| Vista                          | Qué muestra                                                                                         |
|--------------------------------|-----------------------------------------------------------------------------------------------------|
| `GET /views/services`          | Listado de todos los servicios, disponibles o no.                                                   |
| `GET /views/availability`      | Listado de servicios disponibles.                                                                   |
| `GET /views/bookings`          | Reservas con cliente, estado, fecha, hora y servicios con su cantidad. Permite crear una reserva y asociarle servicios. |
| `GET /views/realtimeservices`  | Gestión de servicios por Socket.io: crear, cambiar la disponibilidad y eliminar.                    |

### Cómo comprobar el tiempo real

1. Iniciá el servidor (`npm start`) y abrí en **dos ventanas** del navegador `http://localhost:8080/views/availability` y `http://localhost:8080/views/realtimeservices`.
2. En `/views/realtimeservices`, creá un servicio, cambiá su disponibilidad o eliminalo.
3. La lista de `/views/availability` (y la de `/views/services`) se actualiza **sin recargar la página**.
4. Funciona igual si el cambio viene de la API REST: creá, modificá o eliminá un servicio desde Postman y mirá las ventanas abiertas. Lo mismo ocurre en `/views/bookings` al crear una reserva o asociarle un servicio.

**Cómo funciona**

1. Cuando un service **termina de guardar** un cambio en la base (crear, modificar o eliminar un servicio; crear una reserva o asociarle un servicio), emite un evento interno (`src/events/event-bus.js`). Si la operación falla, no se emite nada.
2. `src/realtime/socket.js` escucha esos eventos y envía a todos los navegadores la información actualizada.
3. Los services no conocen Socket.io. Las consultas avanzadas de la API REST no se ven afectadas.

| Evento                | Dirección           | Contenido                                                                            |
|-----------------------|---------------------|--------------------------------------------------------------------------------------|
| `services:updated`    | servidor → clientes | Lista completa de servicios                                                          |
| `bookings:updated`    | servidor → clientes | `{ bookings, services }`: reservas con nombres de servicios y servicios disponibles  |
| `services:create`     | cliente → servidor  | Datos del servicio nuevo                                                             |
| `services:update`     | cliente → servidor  | `{ id, data }` con los campos a modificar                                            |
| `services:delete`     | cliente → servidor  | `id` del servicio                                                                    |

Los eventos del cliente responden con un acknowledgement `{ status: "success" }` o `{ status: "error", message, errors? }`, con los mismos mensajes que la API REST. El contenido que cargan los usuarios se escapa tanto en el servidor (Handlebars) como en el navegador (`textContent`), por lo que no puede ejecutarse como HTML.

## Ejemplos de uso con curl

Reemplazá los ids por los reales (los devuelven las respuestas anteriores).

```bash
# Crear un servicio
curl -X POST http://localhost:8080/api/services -H "Content-Type: application/json" \
  -d '{"name":"Corte de pelo","description":"Corte clásico con lavado incluido","duration":30,"price":5000,"category":"peluquería","available":true}'

# Modificar solo el precio
curl -X PUT http://localhost:8080/api/services/<SID> -H "Content-Type: application/json" -d '{"price":5500}'

# Crear una reserva (nace "pending" y sin servicios)
curl -X POST http://localhost:8080/api/bookings -H "Content-Type: application/json" \
  -d '{"clientName":"Ana Gómez","clientEmail":"ana@example.com","date":"2026-12-20","time":"10:30"}'

# Asociar un servicio (repetir el pedido aumenta la cantidad)
curl -X POST http://localhost:8080/api/bookings/<BID>/services/<SID>

# Ver la reserva con los servicios completos
curl http://localhost:8080/api/bookings/<BID>

# Enviar un mensaje
curl -X POST http://localhost:8080/api/messages -H "Content-Type: application/json" \
  -d '{"customerEmail":"ana@example.com","message":"¿Tienen turnos el sábado?"}'
```

## Pruebas manuales recomendadas

Con Postman, Thunder Client o similar:

- CRUD completo de servicios (incluyendo `404` con un id inexistente y `400` con un id mal formado).
- Creación y consulta de reservas.
- Asociación de servicios y aumento de la cantidad al repetir el pedido.
- Filtros, paginación y ordenamiento de `GET /api/services`, solos y combinados; `400` con parámetros inválidos.
- Validaciones de los cuerpos de `POST /api/services`, `PUT /api/services/:sid` y `POST /api/bookings`.
- `populate` en `GET /api/bookings/:bid`.
- Desde el navegador: las vistas y las actualizaciones en tiempo real (ver arriba).
