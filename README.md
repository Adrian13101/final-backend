# Sistema Backend de Turnos y Reservas

Primera versión del backend de un sistema de turnos y reservas, hecho con Node.js, Express (ESM) y persistencia en archivos JSON. Gestiona dos recursos: `services` (servicios disponibles) y `bookings` (reservas de los clientes). La lógica de datos vive en `ServiceManager` y `BookingManager`; los routers solo reciben la request, validan y responden.

## Requisitos

- Node.js 18 o superior

## Instalación

```bash
git clone <URL-DEL-REPOSITORIO>
cd turnos-reservas
npm install
cp .env.example .env     # en Windows: copy .env.example .env
```

Después revisá los valores del archivo `.env`.

## Ejecución

```bash
npm start
```

El servidor queda escuchando en `http://localhost:8080` (según el `PORT` del `.env`). También está disponible `npm run dev`, que reinicia al guardar cambios.

| Script        | Descripción                                   |
|---------------|-----------------------------------------------|
| `npm start`   | Inicia el servidor                            |
| `npm run dev` | Inicia el servidor y lo reinicia ante cambios |

## Variables de entorno

| Variable   | Descripción             | Ejemplo       |
|------------|-------------------------|---------------|
| `PORT`     | Puerto del servidor     | `8080`        |
| `NODE_ENV` | Entorno de ejecución    | `development` |

Si falta alguna, la aplicación termina al iniciar con un mensaje que indica cuál.

## Estructura

```
src/
  config/env.config.js          # carga y valida variables de entorno
  managers/
    ServiceManager.js           # lógica y persistencia de servicios
    BookingManager.js           # lógica y persistencia de reservas
  routes/
    services.router.js
    bookings.router.js
  data/
    services.json               # persistencia de servicios
    bookings.json               # persistencia de reservas
  app.js                        # configuración de Express
  server.js                     # arranque del servidor
```

Los datos se guardan en `src/data/*.json`, por lo que no se pierden al reiniciar el servidor.

## Servicios

```json
{
  "id": 1,
  "name": "Corte de pelo",
  "description": "Corte clásico con lavado incluido",
  "duration": 30,
  "price": 5000,
  "category": "peluquería",
  "available": true
}
```

`duration` está en minutos.

| Método | Ruta                  | Descripción                                        | Códigos        |
|--------|-----------------------|----------------------------------------------------|----------------|
| GET    | /api/services         | Lista servicios. Filtros: `category`, `available`  | 200, 400       |
| GET    | /api/services/:sid    | Obtiene un servicio por id                         | 200, 400, 404  |
| POST   | /api/services         | Crea un servicio                                   | 201, 400       |
| PUT    | /api/services/:sid    | Actualiza un servicio (parcial)                    | 200, 400, 404  |
| DELETE | /api/services/:sid    | Elimina un servicio                                | 200, 400, 404  |

El filtro `category` no distingue mayúsculas ni tildes (`?category=estetica` encuentra "estética").

## Reservas

```json
{
  "id": 1,
  "serviceId": 1,
  "customerName": "Ana Gómez",
  "customerEmail": "ana@example.com",
  "date": "2026-11-02",
  "time": "10:00",
  "status": "confirmed"
}
```

- `status`: `pending` (por defecto), `confirmed` o `cancelled`.
- `date`: formato `YYYY-MM-DD`. `time`: formato `HH:MM` (24 hs).
- El servicio indicado en `serviceId` debe existir y estar disponible.
- No puede haber dos reservas activas (no canceladas) para el mismo servicio, fecha y hora.

| Método | Ruta                  | Descripción                                                  | Códigos             |
|--------|-----------------------|--------------------------------------------------------------|---------------------|
| GET    | /api/bookings         | Lista reservas. Filtros: `serviceId`, `status`, `date`       | 200, 400            |
| GET    | /api/bookings/:bid    | Obtiene una reserva por id                                   | 200, 400, 404       |
| POST   | /api/bookings         | Crea una reserva                                             | 201, 400, 409       |
| PUT    | /api/bookings/:bid    | Actualiza una reserva (parcial)                              | 200, 400, 404, 409  |
| DELETE | /api/bookings/:bid    | Elimina una reserva                                          | 200, 400, 404       |

En ambos recursos el `id` se genera automáticamente: no se envía en el POST y no se puede modificar en el PUT.

## Ejemplos

```bash
# Servicios con filtros
curl "http://localhost:8080/api/services?category=estetica&available=true"

# Crear un servicio
curl -X POST http://localhost:8080/api/services \
  -H "Content-Type: application/json" \
  -d '{"name":"Depilación","description":"Depilación con cera","duration":40,"price":6000,"category":"estética","available":true}'

# Crear una reserva
curl -X POST http://localhost:8080/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"serviceId":1,"customerName":"Luis Pérez","customerEmail":"luis@example.com","date":"2026-11-03","time":"11:30"}'

# Reservas de un servicio
curl "http://localhost:8080/api/bookings?serviceId=1"

# Cancelar una reserva
curl -X PUT http://localhost:8080/api/bookings/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"cancelled"}'

# Eliminar una reserva
curl -X DELETE http://localhost:8080/api/bookings/1
```

## Uso de los managers

Los managers también se pueden usar directamente, sin servidor. Todos los métodos son asíncronos.

```js
import ServiceManager from "./src/managers/ServiceManager.js";

const manager = new ServiceManager("./src/data/services.json");

await manager.getServices();                     // todos (acepta { category, available })
await manager.getServiceById(1);                 // el servicio o null
await manager.addService({ /* campos */ });      // lanza error si faltan campos; el id se genera solo
await manager.updateService(1, { price: 5500 }); // actualizado o null; no modifica el id
await manager.deleteService(1);                  // el servicio eliminado o null
```

`BookingManager` funciona igual (`getBookings`, `getBookingById`, `addBooking`, `updateBooking`, `deleteBooking`).
