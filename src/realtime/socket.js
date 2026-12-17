import { Server } from "socket.io";
import { servicesService, viewsService } from "../container.js";
import { eventBus, EVENTS } from "../events/event-bus.js";
import { AppError } from "../utils/errors.js";
import { parseWith } from "../validations/parse.js";
import {
  createServiceSchema,
  updateServiceSchema,
  serviceIdParamsSchema,
} from "../validations/services.validation.js";

// Socket.io: escucha los eventos de dominio (cambios en servicios y reservas, vengan de la API REST
// o de un socket) y avisa a todos los navegadores conectados. Las acciones que llegan por socket
// se validan con los mismos esquemas de Zod y pasan por los mismos services que la API REST,
// así que las reglas y los mensajes de error son los mismos.
export const initSocket = (httpServer) => {
  const io = new Server(httpServer);

  const broadcastServices = async () => io.emit("services:updated", await servicesService.getAllServices());
  const broadcastBookings = async () => io.emit("bookings:updated", await viewsService.getBookingsData());

  // Un error al emitir no debe tirar el servidor (ni afectar la operación que ya se guardó)
  const safe = (fn) => async () => {
    try {
      await fn();
    } catch (error) {
      console.error("Error al emitir evento en tiempo real:", error);
    }
  };

  eventBus.on(
    EVENTS.SERVICES_CHANGED,
    safe(async () => {
      await broadcastServices();
      await broadcastBookings(); // los nombres de servicios aparecen también en las reservas
    })
  );
  eventBus.on(EVENTS.BOOKINGS_CHANGED, safe(broadcastBookings));

  io.on("connection", (socket) => {
    // Cada evento del cliente responde con un "acknowledgement": { status, message?, errors? }
    const handle = (event, action) =>
      socket.on(event, async (payload, ack) => {
        const reply = typeof ack === "function" ? ack : () => {};
        try {
          await action(payload);
          reply({ status: "success" });
        } catch (error) {
          if (error instanceof AppError) {
            reply({ status: "error", message: error.message, errors: error.errors });
          } else {
            console.error(error);
            reply({ status: "error", message: "Error interno del servidor" });
          }
        }
      });

    handle("services:create", (data) => servicesService.createService(parseWith(createServiceSchema, data)));
    handle("services:update", (payload) => {
      const { sid } = parseWith(serviceIdParamsSchema, { sid: payload?.id });
      return servicesService.updateService(sid, parseWith(updateServiceSchema, payload?.data));
    });
    handle("services:delete", (id) => {
      const { sid } = parseWith(serviceIdParamsSchema, { sid: id });
      return servicesService.deleteService(sid);
    });
  });

  return io;
};
