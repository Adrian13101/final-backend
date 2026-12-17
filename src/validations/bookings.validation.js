import { z } from "zod";
import { emailField, fieldError, isValidDate, isValidTime, objectIdParam, requiredText } from "./common.js";

const dateMessage = "date debe tener formato YYYY-MM-DD y ser una fecha válida";
const timeMessage = "time debe tener formato HH:mm (24 hs)";

// ---------- Parámetros de ruta ----------
export const bookingIdParamsSchema = z.object({ bid: objectIdParam("bid") });
export const bookingServiceParamsSchema = z.object({ bid: objectIdParam("bid"), sid: objectIdParam("sid") });

// ---------- POST /api/bookings ----------
// `status` y `services` no se aceptan acá (se descartan): toda reserva nace "pending" y sin servicios;
// los servicios se asocian después con POST /api/bookings/:bid/services/:sid
export const createBookingSchema = z.object(
  {
    clientName: requiredText("clientName"),
    clientEmail: emailField("clientEmail"),
    date: z.string(fieldError("date", dateMessage)).refine(isValidDate, dateMessage),
    time: z.string(fieldError("time", timeMessage)).refine(isValidTime, timeMessage),
  },
  { error: "El body debe ser un objeto JSON" }
);
